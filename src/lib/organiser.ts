// Server only. The key that opens the organiser tools.
import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Whether ORGANISER_KEY is set to something long enough to be worth checking. */
export const organiserKeySet = () => (process.env.ORGANISER_KEY ?? "").length >= 12;

/** Whether the key sent with a request is the organisers' key. */
export function isOrganiser(sent: unknown) {
  return organiserKeySet() && typeof sent === "string" && timingSafeEqual(digest(sent), digest(process.env.ORGANISER_KEY!));
}
