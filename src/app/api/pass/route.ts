import { googleUser } from "@/lib/google";
import { body, fail, guard } from "@/lib/http";
import { allow, enabled, passFor } from "@/lib/leaderboard";

/** A signed-in player's own pass, so it can be fetched again on any device. */
export async function POST(request: Request) {
  if (!enabled) return fail("The leaderboard is offline.", 503);
  const { credential } = await body(request);
  return guard(async () => {
    if (!(await allow(request, "pass", 60))) return fail("Too many tries. Wait a minute.", 429);
    const user = await googleUser(credential);
    if (!user) return fail("Sign in with Google again.", 401);
    const pass = await passFor(user.id);
    return pass ? Response.json({ pass }) : fail("No score posted with this account yet.", 404);
  });
}
