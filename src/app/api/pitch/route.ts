import { body, fail, guard } from "@/lib/http";
import { draw, enter, entryFor, entryIdFor, isOpen } from "@/lib/pitch";
import { checkEntry, validToken } from "@/lib/pitch-rules";
import { allow } from "@/lib/rate-limit";
import { enabled } from "@/lib/redis";

const OFFLINE = "The draw is offline.";

/** The draw as the big screen shows it: who is in and who has been picked, without the pitch texts. A device that has
    entered can ask whether its own entry is still in (`mine`) and whether it has been picked to come up (`picked`). */
export async function GET(request: Request) {
  if (!enabled) return fail(OFFLINE, 503);
  const token = request.headers.get("x-pitch-token");
  return guard(async () => {
    // Generous: a whole venue can share one address, the big screen asks every two seconds and every phone that has
    // entered checks in every few seconds.
    if (!(await allow(request, "pitch-read", 3000, 300_000))) return fail("Too many requests. Wait a minute.", 429);
    const state = await draw();
    if (!token || !validToken(token)) return Response.json(state, { headers: { "Cache-Control": "no-store" } });
    const id = await entryIdFor(token);
    const picked = Boolean(id) && state.picked.some((e) => e.id === id);
    return Response.json({ ...state, mine: Boolean(id), picked }, { headers: { "Cache-Control": "no-store" } });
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
