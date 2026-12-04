"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { event, film, road } from "@/content/site";
import { KochiArt } from "./KochiArt";

const frames = [
  ["Build", "bg-pastel-blue", "kathakali"],
  ["Secure", "bg-pastel-red", "ferry"],
  ["Scale", "bg-pastel-green", "cheenavala"],
  ["Agentic era", "bg-pastel-yellow", "houseboat"],
  ["Kochi", "bg-white", "synagogue"],
] as const;

function FilmRoll() {
  const reel = (copy: number) => frames.flatMap(([word, bg, id], i) => {
    const shot = film[i % Math.max(film.length, 1)];
    return [
      <li key={`${copy}-${word}`} className="min-w-[clamp(15rem,30vw,23rem)] shrink-0 px-1.5">
        <div className={`flex h-[clamp(8.5rem,17vw,13rem)] items-center justify-center gap-3 overflow-hidden rounded-[10px] px-6 ${bg}`}>
          <span className="text-[clamp(2rem,4.6vw,3.6rem)] leading-none font-bold tracking-[-0.04em] whitespace-nowrap">{word}</span>
          <KochiArt id={id} instant className="h-[62%] w-auto shrink-0 -rotate-6" />
        </div>
      </li>,
      shot && (
        <li key={`${copy}-${word}-shot`} className="shrink-0 px-1.5">
          <div className="relative h-[clamp(8.5rem,17vw,13rem)] overflow-hidden rounded-[10px]">
            <img src={shot.photo} alt="" loading="lazy" draggable={false} className="aspect-[8/5] h-full w-auto object-cover [filter:sepia(.25)_saturate(.85)]" />
            {shot.caption && (
              <span className="absolute bottom-2 left-2 rounded-full bg-ink/75 px-2.5 py-0.5 font-mono text-xs text-paper">{shot.caption}</span>
            )}
          </div>
        </li>
      ),
    ];
  });

  return (
    <div aria-hidden className="-mx-[4%] -rotate-2 overflow-hidden border-y-2 border-ink bg-ink">
      <ul className="marquee film-holes flex w-max py-7 hover:[animation-play-state:paused]">
        {reel(0)}
        {reel(1)}
      </ul>
    </div>
  );
}

/* A washed-out snapshot under its timeline entry, on phones. From md up the same photos sit in the fan beside the text (Snapshots). */
function Memory({ src, alt, caption, tilt }: { src: string; alt: string; caption: string; tilt: number }) {
  return (
    <motion.figure
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      className="pointer-events-none mt-4 w-[min(17rem,85%)] md:hidden"
    >
      <span
        style={{ "--tilt": `${tilt}deg` } as CSSProperties}
        className="relative block rotate-(--tilt) rounded-md bg-white p-2 pb-2.5 shadow-[3px_4px_0_var(--color-ink)] ink-border"
      >
        <span className="relative block overflow-hidden rounded-[3px]">
          <img src={src} alt={alt} loading="lazy" width={960} height={600} className="aspect-[8/5] w-full object-cover [filter:sepia(.4)_saturate(.75)_contrast(.95)]" />
          <span aria-hidden className="absolute inset-0 shadow-[inset_0_0_18px_rgba(240,236,226,.55)]" />
        </span>
        <span className="mt-2 block text-center font-mono text-[13px] leading-snug text-balance text-ink/75">{caption}</span>
        <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[-4deg] bg-pastel-yellow/80" />
      </span>
    </motion.figure>
  );
}

/* Desktop: the past editions' photos fanned out under the intro. The one for the active year (scrolled to the middle
   of the screen, or hovered in the timeline) pops to the front; hovering a photo picks its year. 2026 has no photo,
   so while it's active the fan just rests. */
function Snapshots({ active, onPick }: { active: number; onPick: (i: number) => void }) {
  const tilts = [-6, 3, -3];
  const shots = road.map((r, i) => ({ r, i })).filter(({ r }) => r.photo);
  return (
    <ul aria-label="Past editions" className="relative mt-12 hidden h-64 md:block">
      {shots.map(({ r, i }, n) => {
        const on = i === active;
        return (
          <motion.li
            key={r.title}
            onMouseEnter={() => onPick(i)}
            initial={false}
            animate={{ rotate: on ? 0 : tilts[n % tilts.length], y: on ? -14 : 0, scale: on ? 1.08 : 1, opacity: on || active >= shots.length ? 1 : 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className={`absolute w-[min(15.5rem,44%)] cursor-pointer rounded-md bg-white p-2 pb-2.5 ink-border transition-shadow ${on ? "shadow-[6px_8px_0_var(--color-ink)]" : "shadow-[3px_4px_0_var(--color-ink)]"}`}
            style={{ left: `${n * 28}%`, top: n % 2 ? "1.75rem" : 0, zIndex: on ? 10 : n }}
          >
            <span className="relative block overflow-hidden rounded-[3px]">
              <img
                src={r.photo}
                alt={`${r.title}, group photo`}
                loading="lazy"
                width={960}
                height={600}
                className={`aspect-[8/5] w-full object-cover transition-[filter] duration-500 ${on ? "[filter:none]" : "[filter:sepia(.4)_saturate(.75)]"}`}
              />
            </span>
            <span className="mt-2 block text-center font-mono text-[12px] leading-snug text-ink/75">{r.caption || r.title}</span>
            <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-16 -translate-x-1/2 rotate-[-4deg] bg-pastel-yellow/80" />
          </motion.li>
        );
      })}
    </ul>
  );
}

/** Which timeline entry sits on the line across the middle of the screen. */
function useActive(count: number) {
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(items.current.indexOf(e.target as HTMLLIElement));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.current.slice(0, count).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [count]);
  return { items, active, setActive };
}

export default function Intro() {
  const { items, active, setActive } = useActive(road.length);
  return (
    <section aria-labelledby="intro-title" className="overflow-x-clip pt-12 pb-28">
      <FilmRoll />

      <div className="mx-auto mt-24 grid max-w-6xl gap-16 px-5 md:grid-cols-[1.1fr_1fr] md:gap-20">
        <div>
          <h2 id="intro-title" className="text-[clamp(2.2rem,3.6vw,3rem)] leading-[1.02] font-bold tracking-[-0.035em] text-pretty">
            {event.aboutTitle.replaceAll("-", "‑")}
          </h2>
          <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-ink/80">{event.about}</p>
          <Snapshots active={active} onPick={setActive} />
        </div>

        <div>
          <h3 className="text-xl font-bold">DevFest Kochi over the years</h3>
          <ol className="mt-6">
            {road.map((r, i) => {
              const last = i === road.length - 1;
              const done = i < active;
              const on = i === active;
              return (
                <li
                  key={r.title}
                  ref={(el) => {
                    items.current[i] = el;
                  }}
                  onMouseEnter={() => setActive(i)}
                  className="relative grid grid-cols-[2.5rem_1fr] gap-4 pb-8 last:pb-0"
                >
                  {/* The line to the next year fills in once you've scrolled past this one. */}
                  {!last && (
                    <span aria-hidden className="absolute top-10 bottom-0 left-[1.2rem] w-0.5 overflow-hidden bg-ink/15">
                      <span className={`block h-full w-full origin-top bg-ink transition-transform duration-500 ease-out ${done ? "scale-y-100" : "scale-y-0"}`} />
                    </span>
                  )}
                  <span
                    aria-hidden
                    className={`ink-border relative size-10 rounded-full transition-[background-color,scale] duration-500 ${on ? "scale-115 bg-(--track)" : done ? "bg-pastel-green" : "bg-white"}`}
                  />
                  <div className={`pt-1.5 transition-opacity duration-500 ${on || done ? "opacity-100" : "opacity-55"}`}>
                    <p className="font-mono text-sm text-ink-soft">{r.date}</p>
                    <p className="mt-0.5 text-lg font-bold">{r.title}</p>
                    <p className="text-ink/75">{r.detail}</p>
                    {r.photo && <Memory src={r.photo} alt={`${r.title}, group photo`} caption={r.caption || r.title} tilt={i % 2 ? 3 : -4} />}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
