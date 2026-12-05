import { body, fail, guard } from "@/lib/http";
import { draw, enter, entryFor, hasEntered, isOpen } from "@/lib/pitch";
import { checkEntry, validToken } from "@/lib/pitch-rules";
import { allow } from "@/lib/rate-limit";
import { enabled } from "@/lib/redis";

const OFFLINE = "The draw is offline.";

/** The draw as the big screen shows it: who is in and who has been picked, without the pitch texts. A device that has
    entered can ask whether its own entry is still in. */
export async function GET(request: Request) {
  if (!enabled) return fail(OFFLINE, 503);
  const token = request.headers.get("x-pitch-token");
  return guard(async () => {
    // Generous: a whole venue can share one address, and every phone that scans the code reads this once.
    if (!(await allow(request, "pitch-read", 600, 20_000))) return fail("Too many requests. Wait a minute.", 429);
    const state = await draw();
    const mine = token && validToken(token) ? await hasEntered(token) : undefined;
    return Response.json(mine === undefined ? state : { ...state, mine }, { headers: { "Cache-Control": "no-store" } });
  }, "The draw is unreachable.");
}

/** Enters the draw. One device, one entry. */
export async function POST(request: Request) {
  if (!enabled) return fail(OFFLINE, 503);
  const sent = await body(request);
  const token = sent.token;
  if (!validToken(token)) return fail("Bad request.");
  const checked = checkEntry(sent);
  if (!checked.ok) return fail(checked.error, 422);

  return guard(async () => {
    // Generous: a whole venue can share one address, and a hall full of people may enter within a minute or two.
    if (!(await allow(request, "pitch-enter", 240, 5000))) return fail("Too many tries. Wait a minute.", 429);
    if (!(await isOpen())) return fail("Entries are closed.", 403);
    const fresh = await enter({ ...checked.value, token });
    // A device that has already entered gets its own entry back, so it can show what it entered with.
    const entry = fresh ?? (await entryFor(token));
    if (!entry) return fail("This device has already entered.", 409);
    const { id, name, title } = entry;
    return Response.json({ entry: { id, name, title } }, { status: fresh ? 201 : 200 });
  }, "The draw is unreachable.");
}
