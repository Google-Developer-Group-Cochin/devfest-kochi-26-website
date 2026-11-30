import { fail, guard } from "@/lib/http";
import { allow, enabled, isOpen, record, startRun } from "@/lib/leaderboard";

/** Registers a Monsoon run as it starts and hands out the seed for its randomness. */
export async function POST(request: Request) {
  if (!enabled) return fail("The leaderboard is offline.", 503);
  return guard(async () => {
    if (!(await allow(request, "start", 60))) return fail("Too many runs. Try again in a minute.", 429);
    if (!(await isOpen())) return fail("The leaderboard has closed.", 403);
    const { id, seed } = await startRun();
    await record(request, "start");
    return Response.json({ run: id, seed });
  });
}
