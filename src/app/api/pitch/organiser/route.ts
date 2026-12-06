import { body, fail, guard } from "@/lib/http";
import { isOrganiser, organiserKeySet } from "@/lib/organiser";
import { remove, reset, setOpen, snapshot } from "@/lib/pitch";
import { allow } from "@/lib/rate-limit";
import { enabled } from "@/lib/redis";

const json = (data: unknown) => Response.json(data, { headers: { "Cache-Control": "no-store" } });

/** Organiser tools for the talk entries, used by /pitch/admin: the list with the pitch texts, opening and closing
    entries, removing an entry and clearing everything. */
export async function POST(request: Request) {
  if (!enabled || !organiserKeySet()) return fail("Set ORGANISER_KEY (12 characters or more) and the database first.", 503);
  const sent = await body(request);

  return guard(async () => {
    // The admin page asks every couple of seconds, and a few organisers may share the venue's address.
    if (!(await allow(request, "pitch-organiser", 300, 50_000))) return fail("Too many tries. Wait a minute.", 429);
    if (!isOrganiser(sent.key)) return fail("Wrong organiser key.", 401);

    if (typeof sent.remove === "string") {
      if (!(await remove(sent.remove))) return fail("That entry is no longer in the draw.", 404);
    } else if (typeof sent.open === "boolean") {
      await setOpen(sent.open);
    } else if (sent.reset === true) {
      await reset();
    }
    return json(await snapshot());
  }, "The draw is unreachable.");
}
