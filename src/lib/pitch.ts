// Server only. The "pitch a talk" draw: who entered, who has been picked and whether entries are open.
// Stored in the same Redis database as the leaderboard, under keys of its own.
import { environment, pipeline, redis } from "@/lib/redis";


/** Everything is deleted this long after the last change. */
const KEEP_SECONDS = 60 * 60 * 24 * 30;

const prefix = `pitch:${environment}`;
const ENTRIES = `${prefix}:entries`; // hash: entry id -> Entry as JSON
const TOKENS = `${prefix}:tokens`; // hash: the random code a device got when it entered -> entry id
const STATE = `${prefix}:state`; // "closed" while entries are closed; anything else means open

export type Entry = { id: string; name: string; title: string; pitch: string; token: string; at: string };
export type Entrant = { id: string; name: string; title: string };
export type Draw = { open: boolean; pool: Entrant[] };

/** A draw isn't kept for ever: each change pushes the deletion 30 days out. */
async function expire() {
  await pipeline([ENTRIES, TOKENS, STATE].map((key) => ["EXPIRE", key, KEEP_SECONDS]));
}

const older = (a: { at: string }, b: { at: string }) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);

/** Everything stored, with anything unreadable left out. */
async function read() {
  const [flat, state] = (await pipeline([["HGETALL", ENTRIES], ["GET", STATE]])) as [string[], string | null];
  const all: Entry[] = [];
  for (let i = 0; i + 1 < (flat?.length ?? 0); i += 2) {
    try {
      all.push(JSON.parse(flat[i + 1]) as Entry);
    } catch {
      // an entry that can't be read is no entry
    }
  }
  // Oldest first, so the list keeps its order between refreshes.
  all.sort((a, b) => older(a, b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { all, open: state !== "closed" };
}

function shape({ all, open }: Awaited<ReturnType<typeof read>>): Draw {
  return { open, pool: all.map(({ id, name, title }) => ({ id, name, title })) };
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
/** Takes an entry out of the draw for good. */
export async function remove(id: string) {
  const raw = await redis<string | null>("HGET", ENTRIES, id);
  if (!raw) return false;
  const { token } = JSON.parse(raw) as Entry;
  await pipeline([
    ["HDEL", ENTRIES, id],
    ["HDEL", TOKENS, token],
  ]);
  return true;
}

export async function setOpen(open: boolean) {
  await redis("SET", STATE, open ? "open" : "closed");
  await expire();
}

/** Clears the whole draw and opens it again. */
export async function reset() {
  await redis("DEL", ENTRIES, TOKENS, STATE);
}
