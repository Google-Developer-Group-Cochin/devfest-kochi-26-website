// Server only. The "pitch a talk" draw: who entered, who has been picked and whether entries are open.
// Stored in the same Redis database as the leaderboard, under keys of its own.
import { randomInt } from "node:crypto";
import { environment, pipeline, redis } from "@/lib/redis";

/** Everything is deleted this long after the last change. */
const KEEP_SECONDS = 60 * 60 * 24 * 30;

const prefix = `pitch:${environment}`;
const ENTRIES = `${prefix}:entries`; // hash: entry id -> Entry as JSON
const PICKS = `${prefix}:picks`; // hash: entry id -> when it was picked (ISO)
const TOKENS = `${prefix}:tokens`; // hash: the random code a device got when it entered -> entry id
const STATE = `${prefix}:state`; // "closed" while entries are closed; anything else means open

export type Entry = { id: string; name: string; title: string; pitch: string; token: string; at: string };
export type Entrant = Pick<Entry, "id" | "name" | "title">;
export type Picked = Entrant & { at: string };
export type Draw = { open: boolean; pool: Entrant[]; picked: Picked[] };

/** A draw isn't kept for ever: each change pushes the deletion 30 days out. */
async function expire() {
  await pipeline([ENTRIES, PICKS, TOKENS, STATE].map((key) => ["EXPIRE", key, KEEP_SECONDS]));
}

const older = (a: { at: string }, b: { at: string }) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);

/** Everything stored, with anything unreadable left out. */
async function read() {
  const [flat, picks, state] = (await pipeline([["HGETALL", ENTRIES], ["HGETALL", PICKS], ["GET", STATE]])) as [string[], string[], string | null];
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
  return { all, pickedAt, open: state !== "closed" };
}

function shape({ all, pickedAt, open }: Awaited<ReturnType<typeof read>>): Draw {
  const pool = all.filter((e) => !pickedAt.has(e.id)).map(({ id, name, title }) => ({ id, name, title }));
  const picked = all
    .filter((e) => pickedAt.has(e.id))
    .map((e) => ({ id: e.id, name: e.name, title: e.title, at: pickedAt.get(e.id)! }))
    .sort(older);
  return { open, pool, picked };
}

/** The draw as the big screen shows it: who is in, who has been picked. No pitch texts. */
export const draw = async (): Promise<Draw> => shape(await read());

/** The same, with every pitch text, for the organisers only. */
export async function snapshot() {
  const data = await read();
  return { ...shape(data), pitches: Object.fromEntries(data.all.map((e) => [e.id, e.pitch])) };
}

export const isOpen = async () => (await redis<string | null>("GET", STATE)) !== "closed";

/** Whether a device has already entered. */
export const hasEntered = async (token: string) => (await redis<number>("HEXISTS", TOKENS, token)) === 1;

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
export async function spin() {
  for (let attempt = 0; attempt < 3; attempt++) {
    const before = await draw();
    if (!before.pool.length) return null;
    const winner = before.pool[randomInt(before.pool.length)];
    const at = new Date().toISOString();
    // Only the first caller picks this person, so two screens spinning at once can't land on the same one.
    if (!(await redis<number>("HSETNX", PICKS, winner.id, at))) continue;
    await expire();
    return { winner: { ...winner, at }, draw: before };
  }
  return null;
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
  return true;
}

export async function setOpen(open: boolean) {
  await redis("SET", STATE, open ? "open" : "closed");
  await expire();
}

/** Clears the whole draw and opens it again. */
export async function reset() {
  await redis("DEL", ENTRIES, PICKS, TOKENS, STATE);
}
