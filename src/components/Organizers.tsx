import type { ReactNode } from "react";
import organizersJson from "@/content/organizers.json";
import teamJson from "@/content/team.json";
import { showTba } from "@/content/site";
import { Sticker } from "./Kochi";

type Organizer = { name: string; role: string; job: string; photo?: string; linkedin?: string; x?: string };

const organizers = organizersJson as Organizer[];

type Member = { name: string; role: string; org: string; photo?: string; linkedin?: string };

const team = teamJson as Member[];

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const tints = ["var(--color-pastel-blue)", "var(--color-pastel-red)", "var(--color-pastel-green)", "var(--color-pastel-yellow)"];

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

export default function Organizers() {
  return (
    <section id="team" aria-labelledby="team-title" className="mx-auto max-w-6xl px-5 pb-20 sm:pb-32">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-end gap-3 sm:gap-5">
          <h2 id="team-title" className="max-w-[12ch] text-[clamp(2.4rem,5.5vw,4.25rem)] leading-[0.98] font-bold tracking-[-0.035em]">
            Meet the organizers
          </h2>
          <Sticker id="mattancherry" className="h-20 w-auto shrink-0 max-sm:hidden sm:h-28" tilt={6} />
        </div>
        <p className="max-w-[40ch] text-lg text-ink/75">DevFest Kochi is run by volunteers from GDG Cochin, the Google Developer Group for Kochi.</p>
      </div>

      <ul className="mt-8 grid gap-5 sm:mt-12 sm:grid-cols-2">
        {organizers.map((o, i) => (
          <li key={o.name} className="ink-border flex flex-col items-center gap-4 rounded-[22px] bg-white px-5 pt-6 pb-5 text-center sm:flex-row sm:gap-6 sm:p-6 sm:text-left">
            {o.photo ? (
              <img src={o.photo} alt="" loading="lazy" className="ink-border size-24 shrink-0 rounded-full object-cover sm:size-28" style={{ background: tints[i % tints.length] }} />
            ) : (
              <span aria-hidden className="ink-border size-24 shrink-0 rounded-full sm:size-28" style={{ background: tints[i % tints.length] }} />
            )}
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-(--track) px-2.5 py-0.5 font-mono text-xs transition-colors duration-500">{o.role}</span>
              <h3 className="mt-2 text-xl leading-tight font-bold sm:text-2xl">{o.name}</h3>
              <p className="mt-1 text-ink/70">
                {o.job.includes(", ") ? o.job.slice(0, o.job.lastIndexOf(", ") + 2) : ""}
                <strong className="font-bold text-ink">{o.job.includes(", ") ? o.job.slice(o.job.lastIndexOf(", ") + 2) : o.job}</strong>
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
        ))}
      </ul>

      {team.length > 0 && (
        <div className="mt-12 sm:mt-16">
          <h3 className="text-[clamp(1.6rem,3.5vw,2.4rem)] font-bold tracking-tight">The team</h3>
          <p className="mt-2 max-w-[55ch] text-lg text-ink/75">The volunteers who make DevFest Kochi happen.</p>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {team.map((m, i) => (
              <li key={m.name} className="ink-border flex flex-col overflow-hidden rounded-[22px] bg-white">
                {m.photo ? (
                  <img src={m.photo} alt="" loading="lazy" className="aspect-square w-full border-b-2 border-ink object-cover" style={{ background: tints[i % tints.length] }} />
                ) : (
                  <span aria-hidden className="grid aspect-square w-full place-items-center border-b-2 border-ink text-4xl font-bold" style={{ background: tints[i % tints.length] }}>
                    {initials(m.name)}
                  </span>
                )}
                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <h4 className="text-base leading-tight font-bold sm:text-lg">{m.name}</h4>
                  <p className="mt-1 text-sm leading-snug text-ink/70">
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
            ))}
          </ul>
        </div>
      )}

      {showTba.team && team.length === 0 && (
        <div className="mt-12 sm:mt-16">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-[clamp(1.6rem,3.5vw,2.4rem)] font-bold tracking-tight">The team</h3>
            <span className="rounded-full border-[1.5px] border-ink bg-white px-2.5 py-0.5 font-mono text-xs">TBA</span>
          </div>
          <p className="mt-2 max-w-[55ch] text-lg text-ink/75">The volunteers who make DevFest Kochi happen will be introduced here soon.</p>
          <ul aria-label="Team members to be announced" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {tints.map((tint, i) => (
              <li
                key={i}
                aria-hidden
                className={`flex aspect-[4/3] flex-col justify-end rounded-[22px] border-2 border-dashed border-ink/30 p-5 ${i > 1 ? "max-sm:hidden" : ""} ${i > 2 ? "sm:max-lg:hidden" : ""}`}
              >
                <span className="mb-auto grid size-14 place-items-center rounded-full border-2 border-dashed border-ink/30 text-2xl text-ink/40" style={{ background: tint }}>
                  ?
                </span>
                <span className="h-3 w-3/4 rounded-full bg-ink/10" />
                <span className="mt-2 h-3 w-1/2 rounded-full bg-ink/10" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
