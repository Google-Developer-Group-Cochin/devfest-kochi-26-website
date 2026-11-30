import { googleUser } from "@/lib/google";
import { body, fail, guard } from "@/lib/http";
import { allow, claimRun, enabled, isBanned, isOpen, playerCount, record, restoreRun, runInfo, submit, top } from "@/lib/leaderboard";
import { packRecording, readRecording } from "@/lib/recording";
import { LIMITS, MIN_SECONDS, scoreRun } from "@/game/score.mjs";

const whole = (n: unknown, max: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;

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

/** Posts a finished Monsoon run under a Google account. The browser sends what happened and its input recording; the
    score is computed here. A missing or malformed recording never stops a post: organisers see it when they check. */
export async function POST(request: Request) {
  if (!enabled) return fail("The leaderboard is offline.", 503);

  const sent = await body(request);
  const { credential, run, time, deaths, chips, gems, stomps } = sent;
  const name = typeof sent.name === "string" ? sent.name.normalize("NFC").replace(/\s+/g, " ").trim() : "";
  if (!validName(name)) return fail("Names are 2 to 24 letters or numbers.", 422);

  if (typeof run !== "string" || !/^[0-9a-f-]{36}$/.test(run)) return fail("Bad request.");
  if (typeof time !== "number" || !(time >= MIN_SECONDS && time <= 86_400 * 30)) return fail("That time isn't possible.");
  if (!whole(deaths, 100_000) || !whole(chips, LIMITS.chips) || !whole(gems, LIMITS.gems) || !whole(stomps, LIMITS.stomps))
    return fail("Those numbers aren't possible.");

  return guard(async () => {
    if (!(await allow(request, "submit", 30))) return fail("Too many tries. Wait a minute.", 429);
    if (!(await isOpen())) return fail("The leaderboard has closed.", 403);

    const user = await googleUser(credential);
    if (!user) return fail("Sign in with Google again.", 401);
    if (await isBanned(user.id)) return fail("This account was removed by the organisers.", 403);

    const info = await runInfo(run);
    if (info === null) return fail("This run was already posted or has expired. Check the leaderboard.", 409);
    const { startedAt } = info;
    // Play time can't exceed the time since the run began (2s of slack for the network).
    const elapsed = (Date.now() - startedAt) / 1000;
    if (elapsed < time - 2) return fail("That time isn't possible.");
    if (!(await claimRun(run))) return fail("This run was already posted or has expired. Check the leaderboard.", 409);

    try {
      const score = scoreRun({ chips, gems, stomps, deaths, time, finished: true });
      const rec = readRecording(sent.rec);
      const { you, key } = await submit(
        user.id,
        {
        name,
        email: user.email,
        account: user.name,
        score,
        time: Math.round(time * 10) / 10,
        deaths,
        gems,
        chips,
        stomps,
        elapsed: Math.round(elapsed),
        at: new Date().toISOString(),
        seed: info.seed,
        recording: rec ? "stored" : sent.rec == null ? "none" : "bad",
      },
        rec ? packRecording(rec) : "",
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
