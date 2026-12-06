import { body, fail, guard } from "@/lib/http";
import { isOrganiser, organiserKeySet } from "@/lib/organiser";
import { getStage, remove, reset, restore, saveStage, setOpen, snapshot, spin } from "@/lib/pitch";
import { allow } from "@/lib/rate-limit";
import { enabled } from "@/lib/redis";
import { applyTimer, parseTimerAction } from "@/lib/stage";

const json = (data: unknown) => Response.json(data, { headers: { "Cache-Control": "no-store" } });

/** Organiser tools for the draw, used by /pitch/admin: the list with the pitch texts, spinning for the one speaker (or again when they aren't here), the pitch timer on the
    big screen, opening and closing entries, removing an entry, putting a picked person back in, and clearing everything. */
export async function POST(request: Request) {
  if (!enabled || !organiserKeySet()) return fail("Set ORGANISER_KEY (12 characters or more) and the database first.", 503);
  const sent = await body(request);

  return guard(async () => {
    // The admin page asks every couple of seconds, and a few organisers may share the venue's address.
    if (!(await allow(request, "pitch-organiser", 300, 50_000))) return fail("Too many tries. Wait a minute.", 429);
    if (!isOrganiser(sent.key)) return fail("Wrong organiser key.", 401);

    if (sent.spin === true || typeof sent.skip === "string") {
      // Skip: the person picked isn't here, so they leave the draw and the wheel picks again.
      if (typeof sent.skip === "string" && !(await remove(sent.skip))) return fail("That entry is no longer in the draw.", 404);
      // The big screen picks the new spin up from the stage and turns the wheel; this answers with the draw as usual.
      const picked = await spin();
      if (picked === "taken") return fail("The speaker has already been picked. Put them back in the draw to spin again.", 409);
      if (!picked) return fail("Nobody left in the draw.", 409);
    } else if (sent.timer !== undefined) {
      const action = parseTimerAction(sent.timer);
      const next = action && applyTimer(await getStage(), action, Date.now());
      if (!next) return fail("Nobody is on stage, or the timer can't do that right now.", 409);
      await saveStage(next);
    } else if (typeof sent.remove === "string") {
      if (!(await remove(sent.remove))) return fail("That entry is no longer in the draw.", 404);
    } else if (typeof sent.restore === "string") {
      if (!(await restore(sent.restore))) return fail("That entry is no longer picked.", 404);
    } else if (typeof sent.open === "boolean") {
      await setOpen(sent.open);
    } else if (sent.reset === true) {
      await reset();
    }
    return json(await snapshot());
  }, "The draw is unreachable.");
}
