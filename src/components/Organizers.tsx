import type { ReactNode } from "react";
import organizersJson from "@/content/organizers.json";
import teamJson from "@/content/team.json";
import Expandable from "./Expandable";
import { Sticker } from "./Kochi";

type Organizer = { name: string; role: string; job: string; photo?: string; linkedin?: string; x?: string };
type Member = { name: string; role: string; org?: string; photo?: string; linkedin?: string };

const organizers = organizersJson as Organizer[];
// Volunteers appear in the order of team.json (the order they joined); reorder the list to change it.
const volunteers = teamJson as Member[];
// Volunteers shown before "Show all": two rows of four on desktop.
const PREVIEW = 8;

const tints = ["var(--color-pastel-blue)", "var(--color-pastel-red)", "var(--color-pastel-green)", "var(--color-pastel-yellow)"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const LinkedIn = () => (
  <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
  </svg>
);

const XLogo = () => (
  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
  </svg>
);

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

function OrganizerCard({ o, tint }: { o: Organizer; tint: string }) {
  const comma = o.job.lastIndexOf(", ");
  return (
    <li className="ink-border flex flex-col items-center gap-4 rounded-[22px] bg-white px-5 pt-6 pb-5 text-center sm:flex-row sm:gap-6 sm:p-6 sm:text-left">
      {o.photo ? (
        <img src={o.photo} alt="" loading="lazy" className="ink-border size-24 shrink-0 rounded-full object-cover sm:size-28" style={{ background: tint }} />
      ) : (
        <span aria-hidden className="ink-border grid size-24 shrink-0 place-items-center rounded-full text-3xl font-bold sm:size-28" style={{ background: tint }}>
          {initials(o.name)}
        </span>
      )}
      <div className="min-w-0">
        <span className="inline-block max-w-full rounded-full bg-(--track) px-2.5 py-0.5 font-mono text-xs transition-colors duration-500">{o.role}</span>
        <h4 className="mt-2 text-xl leading-tight font-bold [overflow-wrap:anywhere] sm:text-2xl">{o.name}</h4>
        <p className="mt-1 text-ink/70 [overflow-wrap:anywhere]">
          {comma >= 0 ? o.job.slice(0, comma + 2) : ""}
          <strong className="font-bold text-ink">{comma >= 0 ? o.job.slice(comma + 2) : o.job}</strong>
        </p>
        <div className="mt-3 flex justify-center gap-2 sm:justify-start">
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

function MemberCard({ m, tint }: { m: Member; tint: string }) {
  return (
    <li className="ink-border flex min-w-0 flex-col overflow-hidden rounded-[22px] bg-white">
      {m.photo ? (
        <img src={m.photo} alt="" loading="lazy" width={600} height={600} className="aspect-square w-full border-b-2 border-ink object-cover" style={{ background: tint }} />
      ) : (
        <span aria-hidden className="grid aspect-square w-full place-items-center border-b-2 border-ink text-4xl font-bold" style={{ background: tint }}>
          {initials(m.name)}
        </span>
      )}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h4 className="text-base leading-tight font-bold [overflow-wrap:anywhere] sm:text-lg">{m.name}</h4>
        <p className="mt-1 text-sm leading-snug text-ink/70 [overflow-wrap:anywhere]">
          {m.role}
          {m.org && (
            <>
              , <strong className="font-bold text-ink">{m.org}</strong>
            </>
          )}
        </p>
        {m.linkedin && (
          <div className="mt-auto flex pt-3">
            <Social href={m.linkedin} label={`${m.name} on LinkedIn`}>
              <LinkedIn />
            </Social>
          </div>
        )}
      </div>
    </li>
  );
}

const memberGrid = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4";

/** `heading`: h1 on the team page. */
export default function Organizers({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  const preview = volunteers.slice(0, PREVIEW);
  const rest = volunteers.slice(PREVIEW);

  return (
    <section id="team" aria-labelledby="team-title" className="mx-auto max-w-6xl px-5 pb-20 sm:pb-32">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-end gap-3 sm:gap-5">
          <Heading id="team-title" className="max-w-[12ch] text-[clamp(2.4rem,5.5vw,4.25rem)] leading-[0.98] font-bold tracking-[-0.035em]">
            Meet the team
          </Heading>
          <Sticker id="mattancherry" className="h-20 w-auto shrink-0 max-sm:hidden sm:h-28" tilt={6} />
        </div>
        <p className="max-w-[40ch] text-lg text-ink/75">DevFest Kochi is run by volunteers from GDG Cochin, the Google Developer Group for Kochi.</p>
      </div>

      <h3 className="mt-8 text-[clamp(1.6rem,3.5vw,2.4rem)] font-bold tracking-tight sm:mt-12">Core team</h3>
      <ul className="mt-4 grid gap-5 sm:grid-cols-2">
        {organizers.map((o, i) => (
          <OrganizerCard key={o.name} o={o} tint={tints[i % tints.length]} />
        ))}
      </ul>

      {volunteers.length > 0 && (
        <div className="mt-12 sm:mt-16">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-[clamp(1.6rem,3.5vw,2.4rem)] font-bold tracking-tight">Volunteers</h3>
            <span className="rounded-full bg-(--track) px-2.5 py-0.5 font-mono text-xs transition-colors duration-500">{volunteers.length}</span>
          </div>
          <p className="mt-2 max-w-[55ch] text-lg text-ink/75">The students and professionals who make the day happen.</p>
          <ul className={`mt-6 ${memberGrid}`}>
            {preview.map((m, i) => (
              <MemberCard key={m.name} m={m} tint={tints[i % tints.length]} />
            ))}
          </ul>
          {rest.length > 0 && (
            <Expandable total={volunteers.length} noun="volunteers">
              <ul aria-label="More volunteers" className={`${memberGrid} pt-3 pb-2 sm:pt-4`}>
                {rest.map((m, i) => (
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
