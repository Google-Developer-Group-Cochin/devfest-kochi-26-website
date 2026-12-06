import { body, fail, guard } from "@/lib/http";
import { LIMITS } from "@/game/score.mjs";
import { allow, closesAt, disqualify, enabled, insights, organiserList, playerCount, replays, setClosesAt, stats } from "@/lib/leaderboard";
import { isOrganiser, organiserKeySet } from "@/lib/organiser";

/** Organiser tools: the full top 100 with contact details, the top 10's recordings, removing an entry, and setting
    when the board closes. */
export async function POST(request: Request) {
  if (!enabled || !organiserKeySet()) return fail("Set ORGANISER_KEY (12 characters or more) and the database first.", 503);
  const sent = await body(request);

  return guard(async () => {
    if (!(await allow(request, "organiser", 20))) return fail("Too many tries. Wait a minute.", 429);
    if (!isOrganiser(sent.key)) return fail("Wrong organiser key.", 401);

    if (sent.replays === true) return Response.json({ replays: await replays() }, { headers: { "Cache-Control": "no-store" } });
    if (typeof sent.remove === "string" && !(await disqualify(sent.remove))) return fail("That entry is no longer on the board.", 404);
    if ("closesAt" in sent) {
      const value = sent.closesAt;
      // The offset is required: without one the server would read the time as UTC, not Kochi time.
      const dated = typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(value) && !Number.isNaN(Date.parse(value));
      if (value !== null && !dated) return fail("That isn't a date with a time zone.");
      await setClosesAt(value === null ? null : new Date(value as string).toISOString());
    }
    return Response.json({ closesAt: new Date(await closesAt()).toISOString(), players: await organiserList(), count: await playerCount(), stats: await stats(), insights: await insights(LIMITS) }, { headers: { "Cache-Control": "no-store" } });
  });
}
