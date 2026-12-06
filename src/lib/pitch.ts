// Server only. The "pitch a talk" draw: who entered, who has been picked and whether entries are open.
// Stored in the same Redis database as the leaderboard, under keys of its own.
import { randomInt } from "node:crypto";
import { environment, pipeline, redis } from "@/lib/redis";
import { parseStage, type Entrant, type Picked, type Stage } from "@/lib/stage";

/** Everything is deleted this long after the last change. */
const KEEP_SECONDS = 60 * 60 * 24 * 30;

const prefix = `pitch:${environment}`;
const ENTRIES = `${prefix}:entries`; // hash: entry id -> Entry as JSON
const PICKS = `${prefix}:picks`; // hash: entry id -> when it was picked (ISO)
const TOKENS = `${prefix}:tokens`; // hash: the random code a device got when it entered -> entry id
const STATE = `${prefix}:state`; // "closed" while entries are closed; anything else means open
const STAGE = `${prefix}:stage`; // what the big screen shows: the last spin and its pitch timer (Stage as JSON)

export type Entry = { id: string; name: string; title: string; pitch: string; token: string; at: string };
export type { Entrant, Picked, Stage };
/** `now` is the server's clock (ms), so screens can line their timers up with it. */
export type Draw = { open: boolean; pool: Entrant[]; picked: Picked[]; stage: Stage; now: number };

/** A draw isn't kept for ever: each change pushes the deletion 30 days out. */
async function expire() {
  await pipeline([ENTRIES, PICKS, TOKENS, STATE, STAGE].map((key) => ["EXPIRE", key, KEEP_SECONDS]));
}

const older = (a: { at: string }, b: { at: string }) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);

/** Everything stored, with anything unreadable left out. */
async function read() {
  const [flat, picks, state, stage] = (await pipeline([["HGETALL", ENTRIES], ["HGETALL", PICKS], ["GET", STATE], ["GET", STAGE]])) as [string[], string[], string | null, string | null];
  const pickedAt = new Map<string, string>();
  for (let i = 0; i + 1 < (picks?.length ?? 0); i += 2) pickedAt.set(picks[i], picks[i + 1]);
  const all: Entry[] = [];
  for (let i = 0; i + 1 < (flat?.length ?? 0); i += 2) {
    try {
      all.push(JSON.parse(flat[i + 1]) as Entry);
    } catch {
      // an entry that can't be read is no entry
    }
  }
  // Oldest first, so the wheel keeps its order between refreshes.
  all.sort((a, b) => older(a, b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { all, pickedAt, open: state !== "closed", stage: parseStage(stage) };
}

function shape({ all, pickedAt, open, stage }: Awaited<ReturnType<typeof read>>): Draw {
  const pool = all.filter((e) => !pickedAt.has(e.id)).map(({ id, name, title }) => ({ id, name, title }));
  const picked = all
    .filter((e) => pickedAt.has(e.id))
    .map((e) => ({ id: e.id, name: e.name, title: e.title, at: pickedAt.get(e.id)! }))
    .sort(older);
  return { open, pool, picked, stage, now: Date.now() };
}

/** The draw as the big screen shows it: who is in, who has been picked. No pitch texts. */
export const draw = async (): Promise<Draw> => shape(await read());

/** The same, with every pitch text, for the organisers only. */
export async function snapshot() {
  const data = await read();
  return { ...shape(data), pitches: Object.fromEntries(data.all.map((e) => [e.id, e.pitch])) };
}

export const isOpen = async () => (await redis<string | null>("GET", STATE)) !== "closed";

/** The entry a device made, by the code it got when it entered, if it is still in the draw. */
export const entryIdFor = (token: string) => redis<string | null>("HGET", TOKENS, token);

/** What a device entered with, by the code it got when it entered. */
export async function entryFor(token: string): Promise<Entrant | null> {
  const id = await redis<string | null>("HGET", TOKENS, token);
  const raw = id ? await redis<string | null>("HGET", ENTRIES, id) : null;
  if (!raw) return null;
  try {
    const { id, name, title } = JSON.parse(raw) as Entry;
    return { id, name, title };
  } catch {
    return null;
  }
}

/** Adds an entry, unless the device has already entered. Returns the entry, or null when it has. */
export async function enter(draft: { name: string; title: string; pitch: string; token: string }) {
  const entry: Entry = { ...draft, id: crypto.randomUUID(), at: new Date().toISOString() };
  // One device, one entry: only the first caller gets to write.
  if (!(await redis<number>("HSETNX", TOKENS, entry.token, entry.id))) return null;
  try {
    await redis("HSET", ENTRIES, entry.id, JSON.stringify(entry));
  } catch (error) {
    await redis("HDEL", TOKENS, entry.token);
    throw error;
  }
  await expire();
  return entry;
}

/** Picks one entrant at random from those not yet picked. Returns the winner and the draw they were picked from,
    or null when nobody is left. */
/** Picks the one speaker at random. Returns them, "taken" when someone already has the stage, or null when nobody is
    in the draw. Only one person speaks, so there is no second spin: take the pick away first (remove or put back). */
export async function spin(): Promise<Picked | "taken" | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const before = await draw();
    if (before.picked.length) return "taken";
    if (!before.pool.length) return null;
    const winner = before.pool[randomInt(before.pool.length)];
    const at = new Date().toISOString();
    // Only the first caller picks this person, so two screens spinning at once can't land on the same one.
    if (!(await redis<number>("HSETNX", PICKS, winner.id, at))) continue;
    const picked = { ...winner, at };
    // The big screen sees the new `seq` and turns the wheel to this person.
    await saveStage({ seq: before.stage.seq + 1, winner: picked, pool: before.pool, timer: null });
    await expire();
    return picked;
  }
  return null;
}

export const getStage = async () => parseStage(await redis<string | null>("GET", STAGE));
export const saveStage = (stage: Stage) => redis("SET", STAGE, JSON.stringify(stage), "EX", KEEP_SECONDS);

/** Takes whoever is on the big screen off it, if it is this entry. */
async function leaveStage(id: string) {
  const stage = await getStage();
  if (stage.winner?.id === id) await saveStage({ ...stage, winner: null, timer: null });
}

/** Takes an entry out of the draw for good. */
export async function remove(id: string) {
  const raw = await redis<string | null>("HGET", ENTRIES, id);
  if (!raw) return false;
  const { token } = JSON.parse(raw) as Entry;
  await pipeline([
    ["HDEL", ENTRIES, id],
    ["HDEL", PICKS, id],
    ["HDEL", TOKENS, token],
  ]);
  await leaveStage(id);
  return true;
}

/** Puts a picked person back in the draw. */
export async function restore(id: string) {
  const [entry, pick] = await pipeline([
    ["HEXISTS", ENTRIES, id],
    ["HEXISTS", PICKS, id],
  ]);
  if (entry !== 1 || pick !== 1) return false;
  await redis("HDEL", PICKS, id);
  await leaveStage(id);
  return true;
}

export async function setOpen(open: boolean) {
  await redis("SET", STATE, open ? "open" : "closed");
  await expire();
}

/** Clears the whole draw and opens it again. */
export async function reset() {
  await redis("DEL", ENTRIES, PICKS, TOKENS, STATE, STAGE);
}
