import { googleClientId } from "@/lib/google";
import { fail, guard } from "@/lib/http";
import { closesAt, enabled } from "@/lib/leaderboard";

/** What the game needs before offering a ranked run. The client id is public by design. */
export async function GET(request: Request) {
  // Query strings would skip the edge cache and let anyone run up database commands.
  if (new URL(request.url).search) return fail("Bad request.");
  if (!enabled || !googleClientId) return fail("The leaderboard is offline.", 503);
  return guard(async () => {
    const closes = await closesAt();
    return Response.json(
      { clientId: googleClientId, closesAt: new Date(closes).toISOString(), open: Date.now() <= closes },
      { headers: { "Cache-Control": "public, s-maxage=15" } },
    );
  });
}
