"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { event, speakers, type Speaker } from "@/content/site";
import { LinkedIn } from "./icons";
import SectionHead, { Chip } from "./SectionHead";
import { Globe } from "./shapes";
import { trackColor } from "./Tracks";

const initials = (name: string) =>
  name
    .split(" ")
    .filter((p) => p.length > 1)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");

const editions = speakers.editions.filter((e) => e.comingSoon || e.list.length);
const currentYear = event.start.slice(0, 4);

const company = (s: Speaker) => (
  <>
    {s.role}
    {s.role && s.org && ", "}
    {s.org && <strong className="font-bold text-ink">{s.org}</strong>}
  </>
);

/**
 * This year's speaker: a pastel trading card. Photo framed in ink with their top credential on it,
 * then name, title, the rest of their credentials, and a LinkedIn link.
 * Each part sits on a row shared with its neighbours (subgrid), so they line up across the grid.
 * Empty parts still render a box to hold their row.
 */
// The four Google pastels in turn, so the grid reads as an even mix rather than whatever the name hash picks.
const cardTints = [
  { fill: "#c3ecf6", accent: "#57caff" },
  { fill: "#f8d8d8", accent: "#ff7daf" },
  { fill: "#ffe7a5", accent: "#ffd427" },
  { fill: "#ccf6c5", accent: "#5cdb6d" },
];

function SpeakerCard({ s, index }: { s: Speaker; index: number }) {
  const { fill, accent } = cardTints[index % cardTints.length];
  const [top, ...rest] = s.badges ?? [];
  return (
    <motion.li
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ type: "spring", stiffness: 300, damping: 30, delay: (index % 4) * 0.05 }}
      className="group ink-border relative row-span-5 mb-3 grid min-w-0 grid-rows-subgrid gap-y-0 rounded-[22px] p-2 sm:mb-4 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[5px_6px_0_var(--color-ink)] sm:p-2.5"
      style={{ background: fill }}
    >
      <div className="relative aspect-square overflow-hidden rounded-[15px] border-2 border-ink bg-white">
        {s.photo ? (
          <img
            src={s.photo}
            alt=""
            loading="lazy"
            width={600}
            height={600}
            className="size-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          />
        ) : (
          <span aria-hidden className="grid size-full place-items-center text-5xl font-bold" style={{ background: accent }}>
            {initials(s.name)}
          </span>
        )}
        {top && (
          <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded-xl border-[1.5px] border-ink bg-white px-2 py-0.5 font-mono text-[10px] leading-snug max-sm:truncate sm:bottom-2.5 sm:left-2.5 sm:line-clamp-2 sm:text-[11px]">
            {top}
          </span>
        )}
      </div>
      <div className="row-span-4 grid grid-rows-subgrid px-1.5 pb-1.5 sm:px-2.5 sm:pb-2.5">
        <div className="pt-3 sm:pt-4">
          <h3 className="text-[17px] leading-tight font-bold tracking-tight [overflow-wrap:anywhere] sm:text-xl">{s.name}</h3>
          <p className="mt-1 text-xs leading-snug text-ink/70 sm:text-sm">{company(s)}</p>
        </div>
        <div className="max-sm:hidden">
          {rest.length > 0 && (
            <ul aria-label="Also" className="flex flex-wrap gap-1 pt-2.5">
              {rest.map((b) => (
                <li key={b} className="rounded-full border-[1.5px] border-ink/20 bg-white/70 px-2 py-0.5 text-[11px] leading-tight text-ink/80">
                  {b}
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* Bio and talk share a row; the talk box stretches so a row of them matches in height. */}
        <div className="flex flex-col">
          {s.bio && <p className="mt-2.5 line-clamp-4 text-sm leading-relaxed text-ink/80">{s.bio}</p>}
          {s.talk && (
            <p className="mt-3 flex-1 rounded-xl border-[1.5px] border-dashed border-ink/30 bg-white/60 px-2.5 py-2 font-mono text-[11px] leading-snug text-ink/75 max-sm:hidden">
              <span className="text-ink-soft">talk: </span>
              {s.talk}
            </p>
          )}
        </div>
        <div className="flex items-end gap-1.5 pt-3 sm:gap-2 sm:pt-4">
          {s.linkedin && (
            <a
              href={s.linkedin}
              target="_blank"
              rel="noopener"
              aria-label={`${s.name} on LinkedIn`}
              className="ink-border inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-3 text-[11px] font-bold transition-colors hover:bg-ink hover:text-paper sm:h-10 sm:px-4 sm:text-sm"
            >
              <LinkedIn size={16} />
              LinkedIn
            </a>
          )}
        </div>
      </div>
    </motion.li>
  );
}

/** A speaker from an earlier edition: smaller and quieter than this year's cards. */
function PastCard({ s }: { s: Speaker }) {
  const tint = s.track ? trackColor[s.track].soft : "var(--color-pastel-yellow)";
  return (
    <li className="ink-border flex min-w-0 flex-col rounded-[22px] bg-white p-4 sm:p-5">
      {s.photo ? (
        <img src={s.photo} alt="" loading="lazy" className="ink-border size-16 rounded-full object-cover object-top sm:size-20" style={{ background: tint }} />
      ) : (
        <span aria-hidden className="ink-border grid size-16 place-items-center rounded-full text-xl font-bold sm:size-20 sm:text-2xl" style={{ background: tint }}>
          {initials(s.name)}
        </span>
      )}
      <span className="mt-4 text-lg leading-tight font-bold">{s.name}</span>
      <span className="mt-1 text-sm text-ink/70">{company(s)}</span>
      {s.talk && <span className="mt-2 text-sm leading-snug italic">{s.talk}</span>}
    </li>
  );
}

// Spans that make the closing card fill whatever is left of the last row (a full row when it's already complete)
// at 2 columns, and 4 on large screens. Static strings so Tailwind picks them up.
const span4 = ["lg:col-span-4", "lg:col-span-3", "lg:col-span-2", "lg:col-span-1"];

const shimmer = { opacity: [0.35, 0.7, 0.35] };
const shimmerTiming = { duration: 2.4, repeat: Infinity, ease: "easeInOut" as const };

// Closing card on this year's grid: hints that more speakers are on the way, in the same style as the
// "lineup drops soon" teasers. It fills whatever is left of the last row (1 / 2 / 4 cols).
function TeaserCard({ cells }: { cells: number }) {
  const spans = `${cells % 2 === 0 ? "col-span-2" : "col-span-1"} ${span4[cells % 4]}`;
  return (
    <li
      className={`ink-border relative row-span-5 mb-3 flex flex-col justify-center rounded-[22px] border-dashed sm:mb-4 bg-(--color-pastel-blue) p-5 sm:p-6 ${spans}`}
    >
      <Globe size={40} aria-hidden className="absolute top-5 right-5 sm:top-6 sm:right-6" />
      <span aria-hidden className="flex -space-x-3">
        {["#ffe7a5", "#ccf6c5", "#f8d8d8", "#ffffff"].map((c, i) => (
          <motion.span
            key={c}
            whileHover={{ y: -6, rotate: -6 }}
            className="ink-border grid size-14 place-items-center rounded-full text-xl font-bold"
            style={{ background: c, zIndex: 4 - i }}
          >
            ?
          </motion.span>
        ))}
      </span>
      <span className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-xl leading-tight font-bold sm:text-2xl">More speakers loading</span>
        <span className="rounded-full border-[1.5px] border-ink bg-white px-2 py-px font-mono text-[11px]">TBA</span>
      </span>
      <span aria-hidden className="mt-3 flex flex-col gap-2">
        <motion.span animate={shimmer} transition={shimmerTiming} className="block h-2.5 w-2/3 max-w-60 rounded-full bg-ink/25" />
        <motion.span animate={shimmer} transition={{ ...shimmerTiming, delay: 0.3 }} className="block h-2.5 w-1/2 max-w-44 rounded-full bg-ink/25" />
      </span>
      <span className="mt-4 text-[15px] leading-snug">A few more names are locked in and sworn to secrecy. The reveal drops soon, so keep an eye on this space.</span>
    </li>
  );
}

// How many of this year's speakers the home page shows before "See all speakers".
const previewCount = 8;

/** `preview`: this year's first few speakers and a link to /speakers (home page). `heading`: h1 on the speakers page. */
export default function Speakers({ preview = false, heading: Heading = "h2" }: { preview?: boolean; heading?: "h1" | "h2" }) {
  const [year, setYear] = useState(() => (editions.find((e) => e.year === currentYear && e.list.length) ?? editions.find((e) => e.list.length) ?? editions[0])?.year);
  const edition = editions.find((e) => e.year === year);
  if (!edition) return null;
  const featured = edition.year === currentYear;
  const list = preview ? edition.list.slice(0, previewCount) : edition.list;
  const pitch = (
    <a className="font-bold underline decoration-2 underline-offset-4" href={`mailto:${event.email}?subject=Speaking at ${event.name}`}>
      Pitch us a talk
    </a>
  );

  return (
    <section id="speakers" aria-labelledby="speakers-title" className="mx-auto max-w-6xl px-5 pb-20 sm:pb-32">
      <SectionHead as={Heading} id="speakers-title" label="Speakers" title={edition.title} lead={speakers.intro} art="kathakali" tilt={8}>
        {edition.list.length > 0 && <Chip tone="track">{edition.list.length} speakers</Chip>}
        {!preview && editions.length > 1 && <Chip>{editions.length} editions</Chip>}
      </SectionHead>

      {!preview && editions.length > 1 && (
        <div role="group" aria-label="Edition" className="mt-8 flex flex-wrap gap-2 sm:mt-10">
          {editions.map((e) => {
            const on = e.year === year;
            return (
              <button
                key={e.year}
                type="button"
                aria-pressed={on}
                onClick={() => setYear(e.year)}
                className={`ink-border relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono text-[15px] font-medium transition-colors ${on ? "text-paper" : "bg-white hover:bg-ink/5"}`}
              >
                {on && <motion.span layoutId="edition-pill" className="absolute inset-0 -z-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative">{e.year}</span>
                {e.comingSoon && <span className="relative rounded-full bg-(--track) px-2 py-px font-sans text-xs font-bold text-ink transition-colors duration-500">Coming soon</span>}
              </button>
            );
          })}
        </div>
      )}

      {edition.list.length === 0 ? (
        <motion.div key={edition.year} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={`flex aspect-[4/5] flex-col justify-end rounded-[22px] border-2 border-dashed border-ink/30 p-5 ${i > 1 ? "max-sm:hidden" : ""}`}>
              <span className="mb-auto grid size-16 place-items-center rounded-full border-2 border-dashed border-ink/30 text-2xl text-ink/30 sm:size-20">?</span>
              <span className="h-3 w-3/4 rounded-full bg-ink/10" />
              <span className="mt-2 h-3 w-1/2 rounded-full bg-ink/10" />
            </div>
          ))}
          <p className="col-span-full mt-3 text-lg">
            The {edition.year} lineup drops soon. Have a talk in you? {pitch}.
          </p>
        </motion.div>
      ) : (
        <ul
          key={edition.year}
          // This year's cards space themselves with a bottom margin: a row gap would also open up inside their subgrid.
          className={`${preview || !editions.length ? "mt-8 sm:mt-10" : "mt-6"} grid grid-cols-2 gap-x-3 sm:gap-x-4 lg:grid-cols-4 ${featured ? "-mb-3 sm:-mb-4" : "gap-y-3 sm:gap-y-4"}`}
        >
          {list.map((s, i) =>
            featured ? (
              <SpeakerCard key={s.name} s={s} index={i} />
            ) : (
              <PastCard key={s.name} s={s} />
            ),
          )}
          {featured && !preview && <TeaserCard cells={list.length} />}
        </ul>
      )}

      {preview && (
        <Link
          href="/speakers"
          className="ink-border mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 font-bold text-paper transition-transform hover:-rotate-1 active:scale-95"
        >
          {edition.list.length > list.length ? `See all ${edition.list.length} speakers` : "All speakers and past years"}
          <span aria-hidden>→</span>
        </Link>
      )}

    </section>
  );
}
