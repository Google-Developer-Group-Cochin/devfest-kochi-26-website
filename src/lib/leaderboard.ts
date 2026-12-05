// Server only. The Glitch in Kochi leaderboard, stored in Upstash Redis through its REST API (no SDK needed).
import { createHash, randomBytes, randomInt } from "node:crypto";
import { type Recording, unpackRecording } from "@/lib/recording";

// The Vercel Marketplace integration sets KV_*; a database created on upstash.com uses UPSTASH_*.
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

export const enabled = Boolean(url && token);

/** When the board closes unless organisers set another time. LEADERBOARD_CLOSES_AT overrides this default.
    4:30 PM IST on the event day, so players can keep landing scores until the closing session. */
const DEFAULT_CLOSES_AT = "2026-12-06T16:30:00+05:30";
/** Personal details are deleted this long after the board closes. */
const KEEP_SECONDS = 60 * 60 * 24 * 30;
// A saved run can be continued days later.
const RUN_TTL = 60 * 60 * 24 * 30;

// Preview and local runs get their own keys, so testing never lands on the live board.
const prefix = `gik:${process.env.VERCEL_ENV ?? "development"}`;
const SCORES = `${prefix}:scores`; // sorted set: Google account id -> rank key (score, then who got there first)
const PLAYERS = `${prefix}:players`; // hash: account id -> Entry as JSON, and rec:<account id> -> the best run's recording
const KEYS = `${prefix}:keys`; // hash: the random code a device got when it posted -> account id
const BANNED = `${prefix}:banned`; // set of account ids removed by organisers
const CLOSES = `${prefix}:closes`; // the organisers' closing time, if they set one
const STATS = `${prefix}:stats`; // hash: event -> total, and event:YYYY-MM-DD (Kochi date) -> that day's count
const QUITS = `${prefix}:quits`; // hash: mode:stop -> runs left there, and mode:score -> their scores added up
const uniqKey = (event: StatEvent) => `${prefix}:uniq:${event}`; // HyperLogLog: about how many addresses did it
const runKey = (id: string) => `${prefix}:run:${id}`;
// Kept in PLAYERS so it is written with the entry in one command and expires with it.
const recField = (player: string) => `rec:${player}`;

export type Entry = {
  name: string; // what the public board shows
  email: string;
  account: string; // the name on the Google account
  score: number;
  time: number;
  deaths: number;
  gems: number;
  chips: number;
  stomps: number;
  elapsed: number; // seconds between the run starting and being posted, by the server's clock
  at: string;
  seed: number | null; // the seed the server issued for the run; null for runs registered before seeds existed
  recording: "stored" | "none" | "bad"; // whether the run's recording was posted and well formed
};
export type Row = Pick<Entry, "name" | "score" | "time" | "deaths">;

async function redis<T = unknown>(...command: (string | number)[]): Promise<T> {
  const res = await fetch(url!, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  const body = (await res.json()) as { result?: T; error?: string };
  if (!res.ok || body.error) throw new Error(`Redis: ${body.error ?? res.status}`);
  return body.result as T;
}

/** Several commands in one request. A command that fails comes back as an error object in its place. */
async function pipeline(commands: (string | number)[][]) {
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis: ${res.status}`);
  return ((await res.json()) as { result?: unknown; error?: string }[]).map((r) => r.result);
}

// Rate limits count by address. Only a hash of it is used, in keys that expire within a day.
const address = (request: Request) =>
  createHash("sha256")
    .update(request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local")
    .digest("base64url")
    .slice(0, 16);

// Callers already over their limit are turned away without costing a database command.
const blocked = new Set<string>();

async function count(key: string, limit: number, ttl: number) {
  if (blocked.has(key)) return false;
  const used = await redis<number>("INCR", key);
  if (used === 1) await redis("EXPIRE", key, ttl);
  if (used >= limit) {
    if (blocked.size > 5000) blocked.clear();
    blocked.add(key);
  }
  return used <= limit;
}

/** Limits per address, by the minute and by the day, so one source can't use up the database's allowance.
    Generous, because a whole venue or campus can share one address. */
export async function allow(request: Request, action: string, perMinute: number, perDay = perMinute * 25) {
  const key = `${prefix}:rate:${action}:${address(request)}`;
  return (
    (await count(`${key}:${Math.floor(Date.now() / 60_000)}`, perMinute, 120)) &&
    (await count(`${key}:day:${Math.floor(Date.now() / 86_400_000)}`, perDay, 90_000))
  );
}

// Remembered briefly: it is read on most requests and rarely changes.
let closing: { time: number; until: number } | undefined;

export async function closesAt() {
  if (closing && closing.until > Date.now()) return closing.time;
  const set = await redis<string | null>("GET", CLOSES);
  const parsed = Date.parse(set ?? process.env.LEADERBOARD_CLOSES_AT ?? DEFAULT_CLOSES_AT);
  const time = Number.isNaN(parsed) ? Date.parse(DEFAULT_CLOSES_AT) : parsed;
  closing = { time, until: Date.now() + 15_000 };
  return time;
}

export const isOpen = async () => Date.now() <= (await closesAt());

/** Sets the closing time (an ISO date), or goes back to the default when given null. */
export async function setClosesAt(iso: string | null) {
  if (iso === null) await redis("DEL", CLOSES);
  else await redis("SET", CLOSES, iso);
  closing = undefined;
  await expireData();
}

async function expireData() {
  const at = Math.floor((await closesAt()) / 1000) + KEEP_SECONDS;
  // A closing time far in the past must not wipe the board the moment it is saved.
  if (at * 1000 <= Date.now()) return;
  await Promise.all([SCORES, PLAYERS, KEYS, BANNED, STATS, QUITS, ...EVENTS.map(uniqKey)].map((key) => redis("EXPIREAT", key, at)));
}

/** A run is registered when it starts, so a score can be checked against how long ago that was. It also gets the
    seed for its randomness, so a recording only replays correctly for the run it was made in. */
export async function startRun() {
  const id = crypto.randomUUID();
  const seed = randomInt(2 ** 32);
  await redis("SET", runKey(id), `${Date.now()}:${seed}`, "EX", RUN_TTL);
  return { id, seed };
}

/** When the run started and its seed. Runs registered before seeds existed stored only the time. */
export async function runInfo(id: string) {
  const raw = await redis<string | null>("GET", runKey(id));
  if (raw === null) return null;
  const [at, seed] = String(raw).split(":");
  return { raw: String(raw), startedAt: Number(at), seed: seed === undefined ? null : Number(seed) };
}

/** Uses a run up. Only the first caller gets true, so one run can't be submitted twice. */
export async function claimRun(id: string) {
  return (await redis<number>("DEL", runKey(id))) === 1;
}

/** Hands a claimed run back when saving the score failed, so the player can try again. */
export async function restoreRun(id: string, raw: string) {
  await redis("SET", runKey(id), raw, "EX", RUN_TTL, "NX");
}

// Higher score first; on a tie, whoever got there first. Fits well inside a double's exact integers.
const SLOT = 10_000_000;
const EPOCH = Date.parse("2026-11-01T00:00:00+05:30");
const rankKey = (score: number) => score * SLOT + (SLOT - 1 - Math.min(SLOT - 1, Math.max(0, Math.floor((Date.now() - EPOCH) / 1000))));

export const isBanned = async (player: string) => (await redis<number>("SISMEMBER", BANNED, player)) === 1;

// Entries posted before recordings were added also stored the IP address and browser; they are dropped when read, and from
// the database the next time the entry is written.
function parseEntry(raw: string) {
  const { ip, agent, ...entry } = JSON.parse(raw) as Entry & { ip?: string; agent?: string };
  void ip;
  void agent;
  return entry as Entry;
}

async function entryOf(player: string) {
  const raw = await redis<string | null>("HGET", PLAYERS, player);
  return raw ? parseEntry(raw) : null;
}

/** Keeps each account's best run and its recording (packed, or "" without one); a later, lower run only updates
    the name. Returns where the account stands, and a new code that lets this device ask again without signing in. */
export async function submit(player: string, entry: Entry, recording: string) {
  const previous = await entryOf(player);
  const improved = (await redis<number>("ZADD", SCORES, "GT", "CH", rankKey(entry.score), player)) === 1;
  if (!improved && previous) await redis("HSET", PLAYERS, player, JSON.stringify({ ...previous, name: entry.name }));
  else await redis("HSET", PLAYERS, player, JSON.stringify(entry), recField(player), recording);
  const key = randomBytes(16).toString("base64url");
  await redis("HSET", KEYS, key, player);
  await expireData();
  return { you: (await standing(player))!, key };
}

/** The account's best run and rank, and the points it needs to pass the player above (null at the top). */
async function standing(player: string) {
  const [entry, rank] = await Promise.all([entryOf(player), redis<number | null>("ZREVRANK", SCORES, player)]);
  if (!entry || rank === null) return null;
  const [above] = rank ? await redis<string[]>("ZRANGE", SCORES, rank - 1, rank - 1, "REV") : [];
  // Equal points keep whoever got there first ahead, so passing takes one point more than theirs.
  const toPass = above ? Math.floor(Number(await redis("ZSCORE", SCORES, above)) / SLOT) - entry.score + 1 : null;
  return { name: entry.name, best: entry.score, time: entry.time, gems: entry.gems, rank: rank + 1, toPass };
}

export async function standingFor(key: string) {
  const player = await redis<string | null>("HGET", KEYS, key);
  return player ? standing(player) : null;
}

export const playerCount = () => redis<number>("ZCARD", SCORES);

async function ranked(count: number) {
  const ids = await redis<string[]>("ZRANGE", SCORES, 0, count - 1, "REV");
  if (!ids.length) return [];
  const entries = await redis<(string | null)[]>("HMGET", PLAYERS, ...ids);
  return ids.flatMap((id, i) => (entries[i] ? [{ id, ...parseEntry(entries[i]) }] : []));
}

export const top = async (count = 20): Promise<Row[]> => (await ranked(count)).map(({ name, score, time, deaths }) => ({ name, score, time, deaths }));

/** Everything organisers need to check a winner. Personal details: only ever send this behind the organiser key. */
export async function organiserList() {
  return (await ranked(100)).map((entry, i) => ({ rank: i + 1, ...entry }));
}

/** The top 10 with their recordings, for organisers to replay. Personal details: only behind the organiser key. */
export async function replays() {
  const players = await ranked(10);
  if (!players.length) return [];
  const recs = await redis<(string | null)[]>("HMGET", PLAYERS, ...players.map((p) => recField(p.id)));
  return players.map(({ id, name, score, time, deaths, gems, chips, stomps, seed, recording }, i) => {
    const rec: Recording | null = unpackRecording(recs[i]);
    return { rank: i + 1, id, name, score, time, deaths, gems, chips, stomps, seed: seed ?? null, recording: recording ?? "none", rec };
  });
}

/** Removes an entry and stops that account posting again. */
export async function disqualify(id: string) {
  if (!(await entryOf(id))) return false;
  await redis("SADD", BANNED, id);
  await Promise.all([redis("ZREM", SCORES, id), redis("HDEL", PLAYERS, id, recField(id))]);
  await expireData();
  return true;
}

/* Counts for organisers: how many open the game and how far they get. Only totals are kept, and the unique counts are
   HyperLogLogs of the hashed address, which estimate how many there were but can't be turned back into addresses. */
export const EVENTS = ["visit", "casual", "start", "unranked", "signin", "finish", "quit", "post"] as const;
export type StatEvent = (typeof EVENTS)[number];
export const isEvent = (value: unknown): value is StatEvent => EVENTS.includes(value as StatEvent);

const kochiDay = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);

/** Counts an event. Never throws: a count that fails mustn't stop a run or a post. */
export async function record(request: Request, event: StatEvent) {
  try {
    await pipeline([
      ["HINCRBY", STATS, event, 1],
      ["HINCRBY", STATS, `${event}:${kochiDay()}`, 1],
      ["PFADD", uniqKey(event), address(request)],
    ]);
  } catch (error) {
    console.error(error);
  }
}

export const STOPS = 6;
export type Mode = "monsoon" | "chaya";
export type Quits = Record<Mode, { stops: number[]; score: number }>;
export type Stats = { totals: Record<StatEvent, number>; unique: Record<StatEvent, number>; days: { day: string; counts: Record<StatEvent, number> }[]; quits: Quits };

/** Where a run was left: its mode, the furthest stop (0-based) and, for Monsoon, its score so far. */
export async function recordQuit(mode: Mode, stop: number, score: number) {
  try {
    await pipeline([
      ["HINCRBY", QUITS, `${mode}:${stop}`, 1],
      ["HINCRBY", QUITS, `${mode}:score`, score],
    ]);
  } catch (error) {
    console.error(error);
  }
}

/** Totals, unique addresses and each day's counts, newest day first. */
export async function stats(): Promise<Stats> {
  const [flat, quitFlat, ...uniq] = (await pipeline([["HGETALL", STATS], ["HGETALL", QUITS], ...EVENTS.map((e) => ["PFCOUNT", uniqKey(e)])])) as [
    string[],
    string[],
    ...number[],
  ];
  const quits: Quits = { monsoon: { stops: Array(STOPS).fill(0), score: 0 }, chaya: { stops: Array(STOPS).fill(0), score: 0 } };
  for (let i = 0; i < (quitFlat?.length ?? 0); i += 2) {
    const [mode, what] = quitFlat[i].split(":") as [Mode, string];
    if (!quits[mode]) continue;
    const n = Number(quitFlat[i + 1]);
    if (what === "score") quits[mode].score = n;
    else if (Number(what) >= 0 && Number(what) < STOPS) quits[mode].stops[Number(what)] = n;
  }
  const zero = () => Object.fromEntries(EVENTS.map((e) => [e, 0])) as Record<StatEvent, number>;
  const totals = zero();
  const days = new Map<string, Record<StatEvent, number>>();
  for (let i = 0; i < (flat?.length ?? 0); i += 2) {
    const [event, day] = flat[i].split(":") as [StatEvent, string?];
    if (!isEvent(event)) continue;
    const n = Number(flat[i + 1]);
    if (day) {
      if (!days.has(day)) days.set(day, zero());
      days.get(day)![event] = n;
    } else totals[event] = n;
  }
  const unique = zero();
  EVENTS.forEach((e, i) => (unique[e] = Number(uniq[i] ?? 0)));
  return { totals, unique, quits, days: [...days].sort((a, b) => b[0].localeCompare(a[0])).map(([day, counts]) => ({ day, counts })) };
}

/* Everything the organisers' dashboard shows, worked out from what is already stored. Only totals leave the server
   here: no names or emails, apart from counts per email domain. */
const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const summary = (xs: number[]) => ({
  min: xs.length ? Math.min(...xs) : 0,
  median: median(xs),
  mean: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0,
  max: xs.length ? Math.max(...xs) : 0,
});
const kochi = (ms: number) => new Date(ms + 5.5 * 3_600_000);

/** Every ranked run that started and was never posted (kept for 30 days), as start times in ms. */
async function unpostedStarts() {
  const keys: string[] = [];
  let cursor = "0";
  do {
    const [next, batch] = await redis<[string, string[]]>("SCAN", cursor, "MATCH", runKey("*"), "COUNT", 1000);
    keys.push(...batch);
    cursor = String(next);
  } while (cursor !== "0" && keys.length < 50_000);
  const times: number[] = [];
  for (let i = 0; i < keys.length; i += 500) {
    const values = await redis<(string | null)[]>("MGET", ...keys.slice(i, i + 500));
    for (const v of values) if (v) times.push(Number(String(v).split(":")[0]));
  }
  return times.filter(Number.isFinite);
}

export async function insights(limits: { gems: number; chips: number; stomps: number }) {
  const ids = await redis<string[]>("ZRANGE", SCORES, 0, -1, "REV");
  const entries: Entry[] = [];
  for (let i = 0; i < ids.length; i += 500) {
    const raw = await redis<(string | null)[]>("HMGET", PLAYERS, ...ids.slice(i, i + 500));
    for (const r of raw) if (r) entries.push(parseEntry(r));
  }
  const [unposted, removed] = await Promise.all([unpostedStarts(), redis<number>("SCARD", BANNED)]);

  // A best run's start is its post time less the time it took; earlier runs by the same player aren't stored.
  const postedStarts = entries.map((e) => Date.parse(e.at) - e.elapsed * 1000).filter(Number.isFinite);
  const starts = [...unposted, ...postedStarts];
  const perDay = new Map<string, { starts: number; posts: number }>();
  const day = (ms: number) => {
    const d = kochi(ms).toISOString().slice(0, 10);
    if (!perDay.has(d)) perDay.set(d, { starts: 0, posts: 0 });
    return perDay.get(d)!;
  };
  for (const t of starts) day(t).starts++;
  for (const e of entries) day(Date.parse(e.at)).posts++;
  const hours = Array(24).fill(0) as number[];
  for (const t of starts) hours[kochi(t).getUTCHours()]++;

  const scores = entries.map((e) => e.score);
  const top = Math.max(0, ...scores);
  // Ten bins from 0 to the top score, rounded up to a tidy step.
  const step = Math.max(500, Math.ceil(top / 10 / 500) * 500);
  const bins = Array.from({ length: Math.max(1, Math.ceil((top + 1) / step)) }, (_, i) => ({ from: i * step, to: (i + 1) * step - 1, count: 0 }));
  for (const s of scores) bins[Math.min(bins.length - 1, Math.floor(Math.max(0, s) / step))].count++;

  const domains = new Map<string, number>();
  for (const e of entries) {
    const d = e.email.split("@")[1]?.toLowerCase() ?? "unknown";
    domains.set(d, (domains.get(d) ?? 0) + 1);
  }
  const recordings = { stored: 0, none: 0, bad: 0 };
  for (const e of entries) recordings[e.recording ?? "none"]++;

  return {
    today: kochi(Date.now()).toISOString().slice(0, 10),
    players: entries.length,
    removed,
    rankedStarts: starts.length,
    unposted: unposted.length,
    firstStart: starts.length ? new Date(Math.min(...starts)).toISOString() : null,
    days: [...perDay].sort((a, b) => a[0].localeCompare(b[0])).map(([d, v]) => ({ day: d, ...v })),
    hours,
    scoreBins: bins,
    podium: [1, 3, 10].map((rank) => ({ rank, score: scores[rank - 1] ?? null })),
    runs: {
      score: summary(scores),
      time: summary(entries.map((e) => e.time)),
      deaths: summary(entries.map((e) => e.deaths)),
      gems: summary(entries.map((e) => e.gems)),
      chips: summary(entries.map((e) => e.chips)),
      stomps: summary(entries.map((e) => e.stomps)),
    },
    perfect: {
      gems: entries.filter((e) => e.gems >= limits.gems).length,
      chips: entries.filter((e) => e.chips >= limits.chips).length,
      stomps: entries.filter((e) => e.stomps >= limits.stomps).length,
      deathless: entries.filter((e) => e.deaths === 0).length,
    },
    domains: [...domains].sort((a, b) => b[1] - a[1]).map(([domain, count]) => ({ domain, count })),
    recordings,
  };
}
export type Insights = Awaited<ReturnType<typeof insights>>;
