import Link from "next/link";
import { event } from "@/content/site";
import { sitePages } from "./site-pages";
import { GdgLogo } from "./shapes";

const site = [{ href: "/", label: "Home" }, ...sitePages.slice(0, 3), { href: "/#venue", label: "Venue" }, ...sitePages.slice(3)];

const elsewhere = [
  { href: event.ticketsUrl, label: "Tickets on KonfHub" },
  { href: event.communityUrl, label: "GDG Cochin community" },
  { href: `mailto:${event.email}`, label: event.email },
  { href: "https://developers.google.com/community/guidelines", label: "Community guidelines" },
];

const heading = "font-mono text-sm text-paper/50";
const link = "underline-offset-4 transition-colors hover:text-(--track) hover:underline";

export default function Footer() {
  return (
    <footer className="bg-ink px-5 pt-16 pb-10 text-paper sm:pt-20">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <p className="max-w-[18ch] text-[clamp(2.4rem,6vw,4.75rem)] leading-[0.95] font-bold tracking-[-0.04em] text-balance">
            See you at {event.place.split(",")[0]} on{" "}
            {new Date(event.start).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).replace(" ", " ")}.
          </p>
          <a
            href={event.ticketsUrl}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-3 rounded-full border-2 border-paper bg-(--track) py-2 pr-2 pl-6 text-lg font-bold text-ink transition-transform hover:-rotate-1 active:scale-95"
          >
            Get tickets
            <span aria-hidden className="grid size-10 place-items-center rounded-full bg-ink text-paper">
              →
            </span>
          </a>
        </div>

        <div className="mt-14 grid gap-10 border-t border-paper/20 pt-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <GdgLogo className="h-8 w-auto" />
              <span className="text-lg font-bold">GDG Cochin</span>
            </div>
            <p className="mt-4 max-w-[34ch] text-paper/70">
              {event.dateLabel}
              <br />
              {event.venue}, {event.venueArea}
            </p>
          </div>
          <nav aria-label="Site">
            <h2 className={heading}>DevFest Kochi</h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-1">
              {site.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={link}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className={heading}>Elsewhere</h2>
            <ul className="mt-3 grid gap-y-2">
              {elsewhere.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noopener" className={link}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-start justify-between gap-x-10 gap-y-3 border-t border-paper/20 pt-6 text-sm text-paper/60">
          <p className="max-w-[80ch]">
            DevFest Kochi is organised by GDG Cochin. Google Developer Groups are independent community groups, and their activities and opinions
            are not those of Google.
          </p>
          <Link href="/privacy" className={link}>
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}
