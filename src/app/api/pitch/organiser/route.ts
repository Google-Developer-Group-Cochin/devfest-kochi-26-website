import { body, fail, guard } from "@/lib/http";
import { isOrganiser, organiserKeySet } from "@/lib/organiser";
import { remove, reset, restore, setOpen, snapshot, spin } from "@/lib/pitch";
import { allow } from "@/lib/rate-limit";
import { enabled } from "@/lib/redis";

const json = (data: unknown) => Response.json(data, { headers: { "Cache-Control": "no-store" } });

/** Organiser tools for the draw: the list with the pitch texts, spinning, opening and closing entries, removing an
    entry, putting a picked person back in, and clearing everything. */
export async function POST(request: Request) {
  if (!enabled || !organiserKeySet()) return fail("Set ORGANISER_KEY (12 characters or more) and the database first.", 503);
  const sent = await body(request);

  return guard(async () => {
    // An unlocked stage screen asks for the list every few seconds, all day.
    if (!(await allow(request, "pitch-organiser", 60, 20_000))) return fail("Too many tries. Wait a minute.", 429);
    if (!isOrganiser(sent.key)) return fail("Wrong organiser key.", 401);

    if (sent.spin === true) {
      const result = await spin();
      return result ? json(result) : fail("Nobody left in the draw.", 409);
    }
    if (typeof sent.remove === "string") {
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
