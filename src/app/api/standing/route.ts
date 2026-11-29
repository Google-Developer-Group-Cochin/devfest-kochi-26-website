import { body, fail, guard } from "@/lib/http";
import { allow, enabled, standingFor } from "@/lib/leaderboard";

/** A device's own place on the board, by the random code it was given when it posted. A POST, so the answer is never
    served from the shared cache the way GET /api/leaderboard is. */
export async function POST(request: Request) {
  if (!enabled) return fail("The leaderboard is offline.", 503);
  const { key } = await body(request);
  if (typeof key !== "string" || !/^[\w-]{22}$/.test(key)) return fail("Bad request.");
  return guard(async () => {
    // Generous, because a whole venue can share one address.
    if (!(await allow(request, "standing", 120, 5000))) return fail("Too many tries. Wait a minute.", 429);
    const you = await standingFor(key);
    return you ? Response.json({ you }, { headers: { "Cache-Control": "no-store" } }) : fail("No score for this device.", 404);
  });
}
