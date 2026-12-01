import { googleUser } from "@/lib/google";
import { body, fail, guard } from "@/lib/http";
import { allow, claimRun, enabled, isBanned, isOpen, playerCount, record, restoreRun, runInfo, submit, top } from "@/lib/leaderboard";
import { packRecording, readRecording } from "@/lib/recording";
import { replayRun } from "@/lib/replay";
import { MIN_SECONDS, scoreRun } from "@/game/score.mjs";

// Replaying a long run takes a few seconds of server time.
export const maxDuration = 60;

/** Longest run the server will replay: far beyond any real one, and well inside maxDuration. */
const MAX_PLAY_STEPS = 120 * 60 * 90;
// Deliberately vague: says nothing about what was checked.
const UNVERIFIED = "This run couldn't be verified, so it wasn't posted.";

// Letters and marks of any script (Malayalam included, with its joiners), digits and a little punctuation.
// Rejects names padded with invisible characters or stacked with marks.
function validName(name: string) {
  const visible = name.replace(/[‌‍]/g, "");
  return (
    /^[\p{L}\p{M}\p{N}‌‍ ._'-]{2,24}$/u.test(name) &&
    [...visible].length >= 2 &&
    /[\p{L}\p{N}]/u.test(visible) &&
    !/\p{Default_Ignorable_Code_Point}|\p{M}{4}/u.test(visible) &&
    !/^[‌‍]|[‌‍]{2}/.test(name)
  );
}

export async function GET(request: Request) {
  // Query strings would skip the edge cache and let anyone run up database commands.
  if (new URL(request.url).search) return fail("Bad request.");
  if (!enabled) return fail("The leaderboard is offline.", 503);
  // Cached at the edge so a busy venue doesn't hit the database on every look: others' new scores show within 90 seconds.
  return guard(async () => {
    const [rows, players] = await Promise.all([top(), playerCount()]);
    return Response.json({ top: rows, players }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
  });
}

/** Posts a finished Monsoon run under a Google account. The browser sends its input recording; the server replays it
    through the game and ranks what the replay produces. The totals the browser sends are not used. */
export async function POST(request: Request) {
  if (!enabled) return fail("The leaderboard is offline.", 503);

  const sent = await body(request);
  const { credential, run } = sent;
  const name = typeof sent.name === "string" ? sent.name.normalize("NFC").replace(/\s+/g, " ").trim() : "";
  if (!validName(name)) return fail("Names are 2 to 24 letters or numbers.", 422);

  if (typeof run !== "string" || !/^[0-9a-f-]{36}$/.test(run)) return fail("Bad request.");
  const rec = readRecording(sent.rec);
  if (!rec || rec.end > MAX_PLAY_STEPS || rec.end < MIN_SECONDS * 120) return fail(UNVERIFIED);

  return guard(async () => {
    if (!(await allow(request, "submit", 30))) return fail("Too many tries. Wait a minute.", 429);
    if (!(await isOpen())) return fail("The leaderboard has closed.", 403);

    const user = await googleUser(credential);
    if (!user) return fail("Sign in with Google again.", 401);
    if (await isBanned(user.id)) return fail("This account was removed by the organisers.", 403);

    const info = await runInfo(run);
    if (info === null) return fail("This run was already posted or has expired. Check the leaderboard.", 409);
    if (info.seed === null) return fail(UNVERIFIED);
    // The recording can't hold more play than the time since the run began (a little slack for the network).
    const elapsed = (Date.now() - info.startedAt) / 1000;
    if (rec.end / 120 > elapsed + 5) return fail(UNVERIFIED);
    if (!(await claimRun(run))) return fail("This run was already posted or has expired. Check the leaderboard.", 409);

    try {
      let played;
      try {
        played = await replayRun(rec, info.seed);
      } catch (error) {
        // The check itself failed, not the run: hand the run back so the player can try again.
        console.error("replay failed", error);
        await restoreRun(run, info.raw);
        return fail("Couldn't post right now. Your score is kept: try again in a minute.", 503);
      }
      if (!played) return fail(UNVERIFIED);
      const score = scoreRun(played);
      const { you, key } = await submit(
        user.id,
        {
        name,
        email: user.email,
        account: user.name,
        score,
        time: Math.round(played.time * 10) / 10,
        deaths: played.deaths,
        gems: played.gems,
        chips: played.chips,
        stomps: played.stomps,
        elapsed: Math.round(elapsed),
        at: new Date().toISOString(),
        seed: info.seed,
        recording: "stored",
      },
        packRecording(rec),
      );
      await record(request, "post");
      // The fresh board goes back too, so the player sees themselves without waiting for the edge cache.
      return Response.json({ score, you, key, top: await top(), players: await playerCount() });
    } catch (error) {
      await restoreRun(run, info.raw);
      throw error;
    }
  });
}
