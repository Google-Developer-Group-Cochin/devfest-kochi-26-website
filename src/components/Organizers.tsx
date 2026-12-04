import Link from "next/link";
import type { ReactNode } from "react";
import organizersJson from "@/content/organizers.json";
import teamJson from "@/content/team.json";
import Expandable from "./Expandable";
import { LinkedIn, XLogo } from "./icons";
import SectionHead, { Chip } from "./SectionHead";

type Organizer = { name: string; role: string; job: string; photo?: string; linkedin?: string; x?: string };
type Member = { name: string; role: string; org?: string; photo?: string; linkedin?: string };

const organizers = organizersJson as Organizer[];
// Volunteers appear in the order of team.json (the order they joined); reorder the list to change it.
const volunteers = teamJson as Member[];
// Volunteers shown before "Show all": four rows of three on desktop.
const PREVIEW = 12;
// Volunteers the home page shows next to the "+N" card.
const HOME_PREVIEW = 2;

const tints = ["var(--color-pastel-blue)", "var(--color-pastel-red)", "var(--color-pastel-green)", "var(--color-pastel-yellow)"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

function Social({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      aria-label={label}
      className="ink-border grid size-10 place-items-center rounded-full bg-white transition-transform hover:-rotate-6 active:scale-90"
    >
      {children}
    </a>
  );
}

/**
 * Organizers: the lead cards. White, with a big round photo in a coloured ring, so they stand above the
 * volunteers without looking like the pastel speaker cards.
 */
function OrganizerCard({ o, tint }: { o: Organizer; tint: string }) {
  const comma = o.job.lastIndexOf(", ");
  return (
    <li className="ink-border flex min-w-0 flex-col items-center gap-5 rounded-[22px] bg-white px-5 pt-7 pb-6 text-center sm:flex-row sm:gap-7 sm:p-7 sm:text-left md:row-span-4 md:grid md:grid-cols-[auto_minmax(0,1fr)] md:grid-rows-subgrid md:items-start md:gap-y-0">
      <span className="ink-border shrink-0 rounded-full p-2 md:row-span-4 md:self-center" style={{ background: tint }}>
        {o.photo ? (
          <img
            src={o.photo}
            alt=""
            loading="lazy"
            width={600}
            height={600}
            className="size-32 rounded-full border-[1.5px] border-ink bg-white object-cover object-top sm:size-36"
          />
        ) : (
          <span aria-hidden className="grid size-32 place-items-center rounded-full border-[1.5px] border-ink bg-white text-4xl font-bold sm:size-36">
            {initials(o.name)}
          </span>
        )}
      </span>
      {/* Side by side, the text joins the list's rows, so tag, name, job and links sit level across both cards. */}
      <div className="min-w-0 md:contents">
        <span className="inline-block max-w-full justify-self-start rounded-full px-2.5 py-0.5 font-mono text-xs md:col-start-2" style={{ background: tint }}>
          {o.role}
        </span>
        <h4 className="mt-2.5 text-2xl md:col-start-2 leading-tight font-bold tracking-tight [overflow-wrap:anywhere] sm:text-[1.75rem]">{o.name}</h4>
        <p className="mt-1 text-ink/75 [overflow-wrap:anywhere] md:col-start-2">
          {comma >= 0 ? o.job.slice(0, comma + 2) : ""}
          <strong className="font-bold text-ink">{comma >= 0 ? o.job.slice(comma + 2) : o.job}</strong>
        </p>
        <div className="mt-4 flex justify-center gap-2 sm:justify-start md:col-start-2">
          {o.linkedin && (
            <Social href={o.linkedin} label={`${o.name} on LinkedIn`}>
              <LinkedIn />
            </Social>
          )}
          {o.x && (
            <Social href={o.x} label={`${o.name} on X`}>
              <XLogo />
            </Social>
          )}
        </div>
      </div>
    </li>
  );
}

/** A volunteer: one compact row (small round photo, name, title) so the organizers lead the page. */
function MemberCard({ m, tint }: { m: Member; tint: string }) {
  return (
    <li className="ink-border flex min-w-0 items-center gap-3 rounded-[18px] bg-white p-2.5 pr-3">
      {m.photo ? (
        <img src={m.photo} alt="" loading="lazy" width={56} height={56} className="size-14 shrink-0 rounded-full border-[1.5px] border-ink object-cover object-top" style={{ background: tint }} />
      ) : (
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full border-[1.5px] border-ink text-lg font-bold" style={{ background: tint }}>
          {initials(m.name)}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h4 className="truncate leading-tight font-bold">{m.name}</h4>
        <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-ink/70">
          {m.role}
          {m.org && (
            <>
              , <strong className="font-bold text-ink">{m.org}</strong>
            </>
          )}
        </p>
      </div>
      {m.linkedin && (
        <a
          href={m.linkedin}
          target="_blank"
          rel="noopener"
          aria-label={`${m.name} on LinkedIn`}
          className="grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] border-ink/25 text-ink/70 transition-colors hover:border-ink hover:bg-ink hover:text-paper"
        >
          <LinkedIn size={14} />
        </a>
      )}
    </li>
  );
}

// Sub-sections under the page heading: one size, a rule above, so the page reads as one piece.
const subhead = "mt-12 flex items-center gap-3 border-t-2 border-ink/10 pt-8 text-2xl font-bold tracking-tight sm:mt-16 sm:text-3xl";

const memberGrid = "grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3";

/** `heading`: h1 on the team page. `preview`: the organizers, two volunteers and a "+N" link to /team (home page). */
export default function Organizers({ heading: Heading = "h2", preview: home = false }: { heading?: "h1" | "h2"; preview?: boolean }) {
  return (
    <section id="team" aria-labelledby="team-title" className="mx-auto max-w-6xl px-5 pb-20 sm:pb-32">
      <SectionHead
        as={Heading}
        id="team-title"
        label="Team"
        title="Meet the team"
        lead="DevFest Kochi is run by volunteers from GDG Cochin, the Google Developer Group for Kochi."
        art="mattancherry"
      >
        <Chip tone="track">{organizers.length} organizers</Chip>
        {volunteers.length > 0 && <Chip>{volunteers.length} volunteers</Chip>}
      </SectionHead>

      <h3 className={subhead}>Organizers</h3>
      <ul className="mt-6 grid gap-4 sm:gap-5 md:grid-cols-2 md:gap-y-0">
        {organizers.map((o, i) => (
          <OrganizerCard key={o.name} o={o} tint={tints[i % tints.length]} />
        ))}
      </ul>

      {volunteers.length > 0 && home && (
        <div>
          <h3 className={subhead}>Volunteers</h3>
          <ul className="mt-6 grid gap-2.5 sm:grid-cols-3 sm:gap-3">
            {volunteers.slice(0, HOME_PREVIEW).map((m, i) => (
              <MemberCard key={m.name} m={m} tint={tints[i % tints.length]} />
            ))}
            {volunteers.length > HOME_PREVIEW && (
              <li>
                <Link
                  href="/team"
                  className="group ink-border flex h-full items-center gap-3 rounded-[18px] bg-(--track-soft) p-2.5 pr-4 transition-[translate,box-shadow,background-color] duration-500 hover:-translate-y-0.5 hover:shadow-[3px_4px_0_var(--color-ink)]"
                >
                  <span className="grid size-14 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-white text-lg font-bold">
                    +{volunteers.length - HOME_PREVIEW}
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block font-bold">More volunteers</span>
                    <span className="mt-0.5 block text-xs text-ink/70">Meet the whole team</span>
                  </span>
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-white transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}

      {volunteers.length > 0 && !home && (
        <div>
          <h3 className={subhead}>Volunteers</h3>
          <p className="mt-1.5 max-w-[55ch] text-ink/70">The students and professionals who make the day happen.</p>
          <ul className={`mt-6 ${memberGrid}`}>
            {volunteers.slice(0, PREVIEW).map((m, i) => (
              <MemberCard key={m.name} m={m} tint={tints[i % tints.length]} />
            ))}
          </ul>
          {volunteers.length > PREVIEW && (
            <Expandable total={volunteers.length} noun="volunteers">
              <ul aria-label="More volunteers" className={`${memberGrid} pt-2.5 pb-2 sm:pt-3`}>
                {volunteers.slice(PREVIEW).map((m, i) => (
                  <MemberCard key={m.name} m={m} tint={tints[(i + PREVIEW) % tints.length]} />
                ))}
              </ul>
            </Expandable>
          )}
        </div>
      )}
    </section>
  );
}
