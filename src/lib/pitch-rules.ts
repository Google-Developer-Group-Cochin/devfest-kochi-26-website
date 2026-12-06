// What counts as a pitch for the talk draw. Pure rules, shared by the form, the server and the tests.

export const LIMITS = { name: 60, title: 80, pitch: 600 } as const;

export type Draft = { name: string; title: string; pitch: string };
export type Checked = { ok: true; value: Draft } | { ok: false; error: string };

const length = (text: string) => [...text].length;
const tidy = (value: unknown) => (typeof value === "string" ? value.normalize("NFC").replace(/\s+/g, " ").trim() : "");

// Zero-width non-joiner and joiner: Malayalam script uses them inside words.
const JOINERS = /[\u200c\u200d]/g;

// Letters and marks of any script, digits and a little punctuation. Rejects names padded with invisible characters
// or stacked with marks.
function validName(name: string) {
  const visible = name.replace(JOINERS, "");
  return (
    /^[\p{L}\p{M}\p{N}\u200c\u200d ._'-]+$/u.test(name) &&
    length(visible) >= 2 &&
    /[\p{L}\p{N}]/u.test(visible) &&
    !/\p{Default_Ignorable_Code_Point}|\p{M}{4}/u.test(visible) &&
    !/^[\u200c\u200d]|[\u200c\u200d]{2}/.test(name)
  );
}

// Anything printable. Tidy has already turned line breaks into spaces; what is left of the control characters is junk.
const printable = (text: string) => !/\p{Cc}/u.test(text);

/** Tidies what someone typed and says what is wrong with it, if anything. */
export function checkEntry(sent: { name?: unknown; title?: unknown; pitch?: unknown }): Checked {
  const name = tidy(sent.name);
  const title = tidy(sent.title);
  const pitch = tidy(sent.pitch);
  if (!validName(name) || length(name) > LIMITS.name) return { ok: false, error: `Enter your name: 2 to ${LIMITS.name} letters or numbers.` };
  if (length(title) < 3 || length(title) > LIMITS.title || !printable(title)) return { ok: false, error: `Give your talk a title: 3 to ${LIMITS.title} characters.` };
  if (length(pitch) < 10 || length(pitch) > LIMITS.pitch || !printable(pitch)) return { ok: false, error: `Tell us about your talk: 10 to ${LIMITS.pitch} characters.` };
  return { ok: true, value: { name, title, pitch } };
}

/** The random code a device gets when it enters, so it can't enter twice. */
export const validToken = (value: unknown): value is string => typeof value === "string" && /^[\w-]{16,64}$/.test(value);
