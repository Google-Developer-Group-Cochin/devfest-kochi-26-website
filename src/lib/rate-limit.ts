// Server only. Rate limits count requests per address, so one source can't use up the database's allowance.
import { createHash } from "node:crypto";
import { environment, redis } from "@/lib/redis";

const prefix = `gik:${environment}`;

// Only a hash of the address is used, in keys that expire within a day.
export const address = (request: Request) =>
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

/** Limits per address, by the minute and by the day. Generous, because a whole venue or campus can share one address. */
export async function allow(request: Request, action: string, perMinute: number, perDay = perMinute * 25) {
  const key = `${prefix}:rate:${action}:${address(request)}`;
  return (
    (await count(`${key}:${Math.floor(Date.now() / 60_000)}`, perMinute, 120)) &&
    (await count(`${key}:day:${Math.floor(Date.now() / 86_400_000)}`, perDay, 90_000))
  );
}
