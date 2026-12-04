"use client";

import { motion } from "motion/react";
import { Fragment, useState, type CSSProperties } from "react";
import { agenda, allDayRooms, at, event, gcalUrl, rooms, speakers, type Session, type Speaker } from "@/content/site";
import { CalendarAdd } from "./icons";
import SectionHead, { Chip } from "./SectionHead";
import { useNow } from "./use-now";

const to12h = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}`;
};
const ampm = (hhmm: string) => (Number(hhmm.slice(0, 2)) < 12 ? "AM" : "PM");
const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
// The time grid's row height unit; every time in the agenda is a multiple of it.
const slot = 5;

const kindLabel: Record<Session["kind"], string> = {
  keynote: "Keynote",
  talk: "Talk",
  lightning: "Lightning talk",
  workshop: "Workshop",
  panel: "Panel",
  sponsor: "Sponsor talk",
  break: "Break",
  community: "Everyone",
};

// One Google pastel per hall, in rooms.json order; green is kept for the all-day Experience Zone.
const tints = ["var(--color-pastel-yellow)", "var(--color-pastel-blue)", "var(--color-pastel-red)"];
const names = rooms.map((r) => r.name);
const tint = (room: string) => tints[Math.max(0, names.indexOf(room)) % tints.length];
const where = (room: string) => rooms.find((r) => r.name === room)?.where;

const lineup = new Map((speakers.editions.find((e) => e.year === event.start.slice(0, 4))?.list ?? []).map((s) => [s.name, s]));
const tba = (s: Session) => /to be announced/i.test(s.title);

/** The day in order: sessions everyone attends stand alone, runs of parallel sessions become one split block. */
type Segment = { split: false; sessions: Session[] } | { split: true; start: string; end: string; sessions: Session[] };
const segments = agenda.reduce<Segment[]>((out, s) => {
  const last = out.at(-1);
  const split = Boolean(s.room);
  if (last && last.split === split) {
    last.sessions.push(s);
    if (last.split && s.end > last.end) last.end = s.end;
  } else out.push(split ? { split, start: s.start, end: s.end, sessions: [s] } : { split, sessions: [s] });
  return out;
}, []);

const talkCount = agenda.filter((s) => s.kind !== "break" && s.kind !== "community").length;

export default function Agenda({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  const [room, setRoom] = useState<string | null>(null);
  const now = useNow();
  const live = (s: Session) => now !== null && now >= Date.parse(at(s.start)) && now < Date.parse(at(s.end));

  return (
    <section id="agenda" aria-labelledby="agenda-title" className="mx-auto max-w-[100rem] px-5 pb-20 sm:px-8 sm:pb-32">
      <SectionHead
        as={Heading}
        id="agenda-title"
        label="Agenda"
        title="How the day runs"
        lead={`Keynotes together in the morning, then the day splits across ${rooms.length} rooms. Registration opens at ${to12h(agenda[0].start)} ${ampm(agenda[0].start)}.`}
        art="houseboat"
        tilt={-4}
      >
        <Chip tone="track">{talkCount} sessions</Chip>
        <Chip>{rooms.length} rooms</Chip>
        <Chip>subject to change</Chip>
      </SectionHead>

      <div role="group" aria-label="Show room" className="mt-8 flex flex-wrap gap-2 sm:mt-12">
        {[null, ...names].map((r) => {
          const on = room === r;
          return (
            <button
              key={r ?? "all"}
              type="button"
              aria-pressed={on}
              onClick={() => setRoom(r)}
              className={`ink-border relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-medium transition-colors ${on ? "text-paper" : "bg-white hover:bg-ink/5"}`}
            >
              {on && <motion.span layoutId="room-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              {r && <span aria-hidden className="relative size-3 rounded-full border-[1.5px] border-ink" style={{ background: tint(r) }} />}
              <span className="relative">{r ?? "All rooms"}</span>
            </button>
          );
        })}
      </div>

      {allDayRooms.map((r) => (
        <p key={r.name} className="ink-border mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[22px] bg-pastel-green px-5 py-4 sm:px-6">
          <span className="rounded-full border-[1.5px] border-ink bg-white px-2.5 py-0.5 font-mono text-[13px]">all day</span>
          <strong className="text-lg">{r.name}</strong>
          {r.where && <span className="font-mono text-sm text-ink-soft">{r.where}</span>}
          {r.about && <span className="text-ink/75">{r.about}</span>}
        </p>
      ))}

      <ol className="mt-4 space-y-4 sm:space-y-5">
        {segments.map((seg) => {
          if (!seg.split)
            return (
              <li key={seg.sessions[0].start} className="ink-border divide-y-[1.5px] divide-ink/10 rounded-[22px] bg-white px-4 sm:px-6">
                {seg.sessions.map((s) => (
                  <Row key={s.start + s.title} s={s} live={live(s)} />
                ))}
              </li>
            );

          const cols = names.filter((r) => (!room || r === room) && seg.sessions.some((s) => s.room === r));
          if (!cols.length) return null;
          return (
            <li key={seg.start}>
              <p className="mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 font-mono text-sm text-ink-soft">
                <span className="rounded-full border-[1.5px] border-ink bg-(--track) px-2.5 py-0.5 text-ink tabular-nums transition-colors duration-500">
                  {to12h(seg.start)}–{to12h(seg.end)}
                </span>
                {cols.length > 1 ? `${cols.length} rooms running side by side` : cols[0]}
              </p>
              {/* Phones and tablets, or one hall picked: each hall's sessions stacked in its own card. */}
              <div className={`grid items-start gap-3 sm:gap-4 ${cols.length > 1 ? "md:grid-cols-2 lg:hidden" : ""}`}>
                {cols.map((r) => (
                  <section key={r} aria-label={r} className="ink-border rounded-[22px] p-2 sm:p-2.5" style={{ background: tint(r) }}>
                    <RoomName r={r} className="px-2.5 pt-1.5 pb-2.5 sm:px-3" />
                    <ul className="flex flex-col gap-2">
                      {seg.sessions
                        .filter((s) => s.room === r)
                        .map((s) => (
                          <Card key={s.start + s.title} s={s} live={live(s)} />
                        ))}
                    </ul>
                  </section>
                ))}
              </div>
              {cols.length > 1 && <TimeGrid start={seg.start} end={seg.end} sessions={seg.sessions} cols={cols} live={live} />}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** A room's heading: its name, and the venue hall it's in. */
function RoomName({ r, hidden, className, style }: { r: string; hidden?: boolean; className: string; style?: CSSProperties }) {
  return (
    <h3 aria-hidden={hidden} className={`flex flex-wrap items-baseline gap-x-2 ${className}`} style={style}>
      <span className="text-lg font-bold tracking-tight">{r}</span>
      {where(r) && <span className="font-mono text-xs text-ink-soft">{where(r)}</span>}
    </h3>
  );
}

function Time({ s, live }: { s: Session; live: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className={`w-fit rounded-full px-2.5 py-0.5 font-mono text-[13px] tabular-nums ${s.kind === "break" ? "bg-ink/6" : "bg-pastel-yellow"}`}>
        {to12h(s.start)}–{to12h(s.end)}
      </span>
      {live && <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[11px] font-bold text-paper">on now</span>}
    </span>
  );
}

function Meta({ s }: { s: Session }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 font-mono text-xs text-ink-soft">
      {s.room && <span className="sr-only">{s.room},</span>}
      <span>{kindLabel[s.kind]}</span>
      {s.code && <span>{s.code}</span>}
    </p>
  );
}

function People({ s }: { s: Session }) {
  const people = (s.speakers ?? []).map((n) => lineup.get(n) ?? ({ name: n, role: "", org: "", talk: "" } as Speaker));
  if (!people.length && !s.host) return null;
  return (
    <ul className="mt-2.5 flex flex-col gap-2">
      {people.map((p) => (
        <li key={p.name} className="flex min-w-0 items-center gap-2.5">
          {p.photo ? (
            <img src={p.photo} alt="" loading="lazy" width={36} height={36} className="size-9 shrink-0 rounded-full border-[1.5px] border-ink bg-white object-cover object-top" />
          ) : (
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-white text-xs font-bold">
              {p.name[0]}
            </span>
          )}
          <span className="min-w-0 text-sm leading-tight">
            <span className="block font-bold">{p.name}</span>
            {(p.role || p.org) && (
              <span className="block truncate text-xs text-ink/70">
                {p.role}
                {p.role && p.org && ", "}
                {p.org}
              </span>
            )}
          </span>
        </li>
      ))}
      {s.host && <li className="text-sm text-ink/75">{s.host}</li>}
    </ul>
  );
}

/** "Add to calendar", spelled out: a bare + read as nothing in particular. */
function CalendarLink({ s, className = "" }: { s: Session; className?: string }) {
  const who = [...(s.speakers ?? []), ...(s.host ? [s.host] : [])].join(", ");
  const details = [`${event.name}`, s.room, who].filter(Boolean).join(" · ");
  return (
    <a
      href={gcalUrl(s.title, at(s.start), at(s.end), details)}
      target="_blank"
      rel="noopener"
      aria-label={`Add ${s.title} to Google Calendar`}
      className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-white px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors hover:bg-ink hover:text-paper ${className}`}
    >
      <CalendarAdd size={14} />
      Add to calendar
    </a>
  );
}

/** A session everyone attends: one full-width line. */
function Row({ s, live }: { s: Session; live: boolean }) {
  const muted = s.kind === "break";
  return (
    <div className={`grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-2 py-4 sm:grid-cols-[9.5rem_1fr_auto] sm:gap-x-5 ${live ? "-mx-4 bg-(--track-soft) px-4 sm:-mx-6 sm:px-6" : ""}`}>
      <Time s={s} live={live} />
      <div className="min-w-0 max-sm:col-span-2 max-sm:row-start-2">
        <p className={`text-lg leading-snug ${muted ? "text-ink-soft" : "font-bold"} ${tba(s) ? "italic" : ""}`}>{s.title}</p>
        {!muted && <Meta s={s} />}
        <People s={s} />
      </div>
      {!muted && <CalendarLink s={s} className="col-span-2 row-start-3 sm:col-span-1 sm:col-start-3 sm:row-start-1" />}
    </div>
  );
}

/** A session in one hall's column. */
function Card({ s, live, as: Tag = "li", className = "" }: { s: Session; live: boolean; as?: "li" | "div"; className?: string }) {
  return (
    <Tag className={`flex flex-col rounded-[15px] border-[1.5px] bg-white p-3 sm:p-3.5 ${live ? "border-ink shadow-[3px_4px_0_var(--color-ink)]" : "border-ink/15"} ${className}`}>
      <Time s={s} live={live} />
      <p className={`mt-2 leading-snug font-bold ${tba(s) ? "text-ink-soft italic" : ""}`}>{s.title}</p>
      <div className="mt-1">
        <Meta s={s} />
      </div>
      <People s={s} />
      <CalendarLink s={s} className="mt-3" />
    </Tag>
  );
}

/**
 * Wide screens: the halls side by side on one clock, so sessions that overlap sit level with each other.
 * One grid row per 5 minutes; rows grow to fit, so a 10-minute lightning talk still has room for its title.
 */
function TimeGrid({ start, end, sessions, cols, live }: { start: string; end: string; sessions: Session[]; cols: string[]; live: (s: Session) => boolean }) {
  const line = (t: string) => 2 + (toMin(t) - toMin(start)) / slot;
  return (
    <div
      role="list"
      className="hidden gap-x-4 lg:grid"
      style={{
        gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))`,
        gridTemplateRows: `auto repeat(${(toMin(end) - toMin(start)) / slot}, minmax(0.3rem, auto)) 0.125rem`,
      }}
    >
      {cols.map((r, i) => (
        <Fragment key={r}>
          <div aria-hidden className="ink-border rounded-[22px]" style={{ gridColumn: i + 1, gridRow: "1 / -1", background: tint(r) }} />
          <RoomName r={r} hidden className="px-5 pt-4 pb-2.5" style={{ gridColumn: i + 1, gridRow: 1 }} />
        </Fragment>
      ))}
      {sessions
        .filter((s) => s.room && cols.includes(s.room))
        .map((s) => (
          <div key={s.start + s.title} role="listitem" className="px-2.5 pb-2" style={{ gridColumn: cols.indexOf(s.room!) + 1, gridRow: `${line(s.start)} / ${line(s.end)}` }}>
            <Card as="div" s={s} live={live(s)} className="h-full" />
          </div>
        ))}
    </div>
  );
}
