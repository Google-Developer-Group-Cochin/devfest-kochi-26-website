// Editable content lives in the JSON files next to this one (edited through Pages CMS, see /.pages.yml).
import agendaJson from "./agenda.json";
import eventJson from "./event.json";
import faqsJson from "./faqs.json";
import filmJson from "./film.json";
import partnersJson from "./partners.json";
import roadJson from "./road.json";
import roomsJson from "./rooms.json";
import speakersJson from "./speakers.json";
import tracksJson from "./tracks.json";

// The CMS stores local Kochi time (yyyy-MM-ddTHH:mm); IST is UTC+05:30.
const ist = (local: string) => `${local}:00+05:30`;

export const event = { ...eventJson, start: ist(eventJson.start), end: ist(eventJson.end) };

// The one address search engines and share cards should use. Other domains on the project redirect here
// (see next.config.ts). Fixed on purpose: Vercel's own production-URL variable picks whichever domain it likes.
export const siteUrl = "https://devfestkochi.in";

export const year = event.start.slice(0, 4);
const day = new Date(event.start).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
export const seoTitle = `DevFest Kochi ${year} · ${day}, ${event.place} | ${event.host}`;
/** Title for an inner page, e.g. "Speakers · DevFest Kochi 2026 | GDG Cochin". */
export const pageTitle = (name: string) => `${name} · DevFest Kochi ${year} | ${event.host}`;
export const seoDescription = `DevFest Kochi ${year} by ${event.host}: a full day of talks and hands-on workshops on AI, Android, Flutter, Cloud and Web. ${event.dateLabel} at ${event.place}.`;

export type TrackId = "ai" | "mobile" | "cloud" | "web";

export const tracks = tracksJson as { id: TrackId; name: string; blurb: string; topics: string[] }[];

export type Session = {
  start: string;
  end: string;
  title: string;
  kind: "keynote" | "talk" | "lightning" | "workshop" | "panel" | "sponsor" | "break" | "community";
  /** Empty for sessions everyone attends; otherwise the hall it runs in. */
  room?: string;
  /** Session code from the organisers' sheet, e.g. T01-S01. */
  code?: string;
  /** Names exactly as on the speakers list, so the agenda can show their photo and title. */
  speakers?: string[];
  /** Who leads a session that has no speaker card (sponsor talk, closing note). */
  host?: string;
  /** Photo for the host, under public/; shown beside the host like a speaker's. */
  hostPhoto?: string;
  /** Leaves out the kind label, e.g. "Everyone" under the opening note. */
  hideLabel?: boolean;
};

export type Room = { name: string; where?: string; about?: string; allDay?: boolean };

/** Halls that run sessions, in rooms.json order; an agenda entry's room is one of these names. */
export const rooms = (roomsJson as Room[]).filter((r) => !r.allDay);
/** Spaces open the whole day (the Experience Zone), shown once above the schedule rather than in it. */
export const allDayRooms = (roomsJson as Room[]).filter((r) => r.allDay);

// Sorted by start time; sessions that start together keep their agenda.json order.
export const agenda = [...(agendaJson as Session[])].sort((a, b) => a.start.localeCompare(b.start));

export type Speaker = {
  name: string;
  role: string;
  org: string;
  badges?: string[];
  talk: string;
  track?: TrackId | "";
  photo?: string;
  bio?: string;
  linkedin?: string;
};

export const speakers = speakersJson as { intro: string; editions: { year: string; title: string; comingSoon?: boolean; list: Speaker[] }[] };

/* TODO before the event: "TBA" blocks that are still pending. Set one to false to hide it, true to show it.
   Hidden code is kept, not deleted, so we don't forget it.
   - lineup (hidden): the "The lineup drops soon" section (ComingSoon.tsx) and its nav link. Tracks are still to be announced. */
export const showTba = { lineup: false };

export const road: { date: string; title: string; detail: string; photo?: string; caption?: string }[] = roadJson;

export const film: { photo: string; caption?: string }[] = filmJson;

export const faqs: { q: string; a: string }[] = faqsJson;

export const partners: { name: string; role: string; logo: string; url?: string }[] = partnersJson;

// Illustrations live in public/kochi/<id>.svg; w and h are their viewBox sizes.
// KochiArt animates them piece by piece: the first <path> must be the black silhouette, the rest the fills.
export const kochi: { id: string; name: string; w: number; h: number }[] = [
  { id: "cheenavala", name: "Chinese fishing nets", w: 886, h: 629 },
  { id: "synagogue", name: "Paradesi Synagogue", w: 480, h: 912 },
  { id: "jewstreet", name: "Jew Street", w: 902, h: 713 },
  { id: "mattancherry", name: "Mattancherry Palace", w: 955, h: 420 },
  { id: "ferry", name: "Fort Kochi ferry", w: 828, h: 454 },
  { id: "houseboat", name: "Kettuvallam houseboat", w: 907, h: 560 },
  { id: "kathakali", name: "Kathakali", w: 669, h: 883 },
  { id: "edappally", name: "Edappally church", w: 425, h: 914 },
  { id: "malayattoor", name: "Malayattoor hill", w: 784, h: 633 },
];

export function gcalUrl(title: string, start: string, end: string, details = event.theme) {
  const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(start)}/${fmt(end)}`,
    location: `${event.venue}, ${event.venueArea}`,
    details,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export const at = (hhmm: string) => ist(`${eventJson.start.slice(0, 10)}T${hhmm}`);
