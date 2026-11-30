import { body, fail, guard } from "@/lib/http";
import { allow, enabled, isEvent, record, recordQuit, STOPS } from "@/lib/leaderboard";

// Only what the browser alone knows: the game opened, a casual run started, a ranked run that couldn't be registered,
// a Google sign-in, a run reached the end, a run left before the end.
// Ranked starts and posts are counted by the routes that handle them.
const FROM_BROWSER = new Set(["visit", "casual", "unranked", "signin", "finish", "quit"]);

/** Counts a game event for the organisers' numbers. */
export async function POST(request: Request) {
  if (!enabled) return new Response(null, { status: 204 });
  const { event, mode, zone, score } = await body(request);
  if (!isEvent(event) || !FROM_BROWSER.has(event)) return fail("Bad request.");
  const quit = event === "quit";
  if (quit && ((mode !== "monsoon" && mode !== "chaya") || !Number.isInteger(zone) || (zone as number) < 0 || (zone as number) >= STOPS)) return fail("Bad request.");
  return guard(async () => {
    if (await allow(request, "stats", 30)) {
      await record(request, event);
      // The score is the browser's word, so it is clamped and only ever added into an average.
      if (quit) await recordQuit(mode as "monsoon" | "chaya", zone as number, Math.min(100_000, Math.max(0, Math.round(Number(score) || 0))));
    }
    return new Response(null, { status: 204 });
  });
}
