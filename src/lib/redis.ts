// Server only. Upstash Redis through its REST API (no SDK needed), shared by the leaderboard and the talk draw.

// The Vercel Marketplace integration sets KV_*; a database created on upstash.com uses UPSTASH_*.
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

export const enabled = Boolean(url && token);

/** Preview and local runs get their own keys, so testing never lands on the live data. */
export const environment = process.env.VERCEL_ENV ?? "development";

export async function redis<T = unknown>(...command: (string | number)[]): Promise<T> {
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
export async function pipeline(commands: (string | number)[][]) {
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis: ${res.status}`);
  return ((await res.json()) as { result?: unknown; error?: string }[]).map((r) => r.result);
}
