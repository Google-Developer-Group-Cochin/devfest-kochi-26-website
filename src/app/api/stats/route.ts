import { body, fail, guard } from "@/lib/http";
import { allow, enabled, isEvent, record } from "@/lib/leaderboard";

// Only what the browser alone knows: the game opened, a casual run started, a ranked run that couldn't be registered,
// a Google sign-in, a run reached the end.
// Ranked starts and posts are counted by the routes that handle them.
const FROM_BROWSER = new Set(["visit", "casual", "unranked", "signin", "finish"]);

/** Counts a game event for the organisers' numbers. */
export async function POST(request: Request) {
  if (!enabled) return new Response(null, { status: 204 });
  const { event } = await body(request);
  if (!isEvent(event) || !FROM_BROWSER.has(event)) return fail("Bad request.");
  return guard(async () => {
    if (await allow(request, "stats", 30)) await record(request, event);
    return new Response(null, { status: 204 });
  });
}
