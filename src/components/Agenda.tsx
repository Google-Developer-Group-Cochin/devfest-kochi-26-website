"use client";

import { AnimatePresence, motion } from "motion/react";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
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
const tint = (room: string) => (allDayRooms.some((r) => r.name === room) ? "var(--color-pastel-green)" : tints[Math.max(0, names.indexOf(room)) % tints.length]);
// Every room the filter offers: the timed halls, then the all-day spaces.
const filters = [...names, ...allDayRooms.map((r) => r.name)];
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
  const schedule = useRef<HTMLDivElement>(null);
  // Nothing fades in on first load, only once a room has been picked.
  const [picked, setPicked] = useState(false);
  const pick = (r: string | null) => {
    setRoom(r);
    setPicked(true);
    // Picked from the stuck filter bar, far down the day: start the new list from its top.
    requestAnimationFrame(() => {
      const top = schedule.current;
      if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView();
    });
  };

  return (
    <section id="agenda" aria-labelledby="agenda-title" className="mx-auto max-w-[84rem] px-5 pb-20 sm:px-8 sm:pb-32">
      <SectionHead
        as={Heading}
        id="agenda-title"
        label="Agenda"
        title="How the day runs"
        lead={`Keynotes together in the morning, then the day splits across ${filters.length} rooms. Registration opens at ${to12h(agenda[0].start)} ${ampm(agenda[0].start)}.`}
        art="houseboat"
        tilt={-4}
      >
        <Chip tone="track">{talkCount} sessions</Chip>
        <Chip>{filters.length} rooms</Chip>
        <Chip>subject to change</Chip>
      </SectionHead>

      {/* Marks where the schedule starts, for pick() to scroll back to. */}
      <div ref={schedule} className="mt-8 scroll-mt-20 sm:mt-12" />
      {/* Below desktop the filter stays under the nav, as one row that swipes sideways. */}
      <motion.div
        layoutScroll
        role="group"
        aria-label="Show room"
        className="flex gap-2 max-lg:sticky max-lg:top-16 max-lg:z-30 max-lg:-mx-5 max-lg:overflow-x-auto max-lg:bg-paper max-lg:px-5 max-lg:py-2.5 max-lg:[scrollbar-width:none] sm:max-lg:top-[4.25rem] sm:max-lg:-mx-8 sm:max-lg:px-8 lg:flex-wrap"
      >
        {[null, ...filters].map((r) => {
          const on = room === r;
          return (
            <button
              key={r ?? "all"}
              type="button"
              aria-pressed={on}
              onClick={() => pick(r)}
              className={`ink-border relative inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors sm:px-4 sm:text-base ${on ? "text-paper" : "bg-white hover:bg-ink/5"}`}
            >
              {on && <motion.span layoutId="room-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              {r && <span aria-hidden className="relative size-3 rounded-full border-[1.5px] border-ink" style={{ background: tint(r) }} />}
              <span className="relative">{r ?? "All rooms"}</span>
            </button>
          );
        })}
      </motion.div>

      <AnimatePresence initial={false}>
        {room && (
          <Fold key="note" className="px-1 pt-2 lg:pt-4">
            <p className="text-sm text-ink-soft">Showing only {room}. Keynotes, breaks and other sessions for everyone are under All rooms.</p>
          </Fold>
        )}
        {allDayRooms
          .filter((r) => !room || r.name === room)
          .map((r) => (
            <Fold key={r.name} className="pt-3 lg:pt-6">
              <p className="ink-border flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[22px] bg-pastel-green px-4 py-3 sm:px-6 sm:py-4">
                <span className="rounded-full border-[1.5px] border-ink bg-white px-2.5 py-0.5 font-mono text-[13px]">all day</span>
                <strong className="text-lg">{r.name}</strong>
                {r.where && <span className="font-mono text-sm text-ink-soft">{r.where}</span>}
                {r.about && <span className="text-sm text-ink/75 sm:text-base">{r.about}</span>}
              </p>
            </Fold>
          ))}
      </AnimatePresence>

      <ol>
        <AnimatePresence initial={false}>
          {segments.map((seg) => {
            if (!seg.split)
              return room ? null : (
                <Fold key={seg.sessions[0].start} as={motion.li} className="pt-4 sm:pt-5">
                  <div className="ink-border divide-y-[1.5px] divide-ink/10 rounded-[22px] bg-white px-4 sm:px-6">
                    {seg.sessions.map((s) => (
                      <Row key={s.start + s.title} s={s} live={live(s)} />
                    ))}
                  </div>
                </Fold>
              );

            const cols = names.filter((r) => (!room || r === room) && seg.sessions.some((s) => s.room === r));
            if (!cols.length) return null;
            // With one room picked, the block's times are that room's, not the longest-running hall's.
            const shown = seg.sessions.filter((s) => cols.includes(s.room!));
            const from = shown[0].start;
            const to = shown.reduce((end, s) => (s.end > end ? s.end : end), shown[0].end);
            return (
              <Fold key={seg.start} as={motion.li} className="pt-4 sm:pt-5">
                <Reflow id={room ?? "all"} fade={picked}>
                  <p className="mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 font-mono text-sm text-ink-soft">
                    <span className="rounded-full border-[1.5px] border-ink bg-(--track) px-2.5 py-0.5 text-ink tabular-nums transition-colors duration-500">
                      {to12h(from)}–{to12h(to)}
                    </span>
                    {cols.length > 1 && `${cols.length} rooms at the same time`}
                  </p>
                  {/* Phones, every hall: one list in time order, each card naming its room. */}
                  {cols.length > 1 && (
                    <ul className="flex flex-col gap-2.5 md:hidden">
                      {[...shown]
                        .sort((a, b) => a.start.localeCompare(b.start) || names.indexOf(a.room!) - names.indexOf(b.room!))
                        .map((s) => (
                          <Card key={s.start + s.title} s={s} live={live(s)} tagged />
                        ))}
                    </ul>
                  )}
                  {/* Tablets, or one hall picked: each hall's sessions stacked in its own card. */}
                  <div className={`grid grid-cols-1 items-start gap-3 sm:gap-4 ${cols.length > 1 ? "max-md:hidden md:grid-cols-2 lg:hidden" : ""}`}>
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
                </Reflow>
              </Fold>
            );
          })}
        </AnimatePresence>
      </ol>
    </section>
  );
}

/** How the room filter's changes move. */
const fold = { duration: 0.4, ease: [0.32, 0.72, 0, 1] } as const;
const shut = { height: 0, opacity: 0, overflow: "hidden" };

/** Folds open and shut as the room filter adds or removes it. Space around it goes inside, so it folds too. */
function Fold({ as: Tag = motion.div, className, children }: { as?: typeof motion.div | typeof motion.li; className: string; children: ReactNode }) {
  const Box = Tag as typeof motion.div;
  return (
    <Box initial={shut} animate={{ height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } }} exit={shut} transition={fold}>
      <div className={className}>{children}</div>
    </Box>
  );
}

/** For a block that stays but changes what's in it: glides to the new height while the new sessions fade up. */
function Reflow({ id, fade, children }: { id: string; fade: boolean; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  useEffect(() => {
    const el = body.current!;
    const watch = new ResizeObserver(() => setHeight(el.offsetHeight));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <motion.div initial={false} animate={{ height, overflow: "hidden", transitionEnd: { overflow: "visible" } }} transition={fold}>
      <div ref={body} className="flow-root">
        <motion.div key={id} initial={fade ? { opacity: 0, y: 12 } : false} animate={{ opacity: 1, y: 0 }} transition={fold}>
          {children}
        </motion.div>
      </div>
    </motion.div>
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

function Meta({ s, tagged }: { s: Session; tagged?: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-ink-soft">
      {s.room &&
        (tagged ? (
          <span className="rounded-full border-[1.5px] border-ink px-2 text-ink" style={{ background: tint(s.room) }}>
            {s.room}
          </span>
        ) : (
          <span className="sr-only">{s.room},</span>
        ))}
      {!s.hideLabel && <span>{kindLabel[s.kind]}</span>}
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
              <span className="block text-xs text-ink/70 md:truncate">
                {p.role}
                {p.role && p.org && ", "}
                {p.org}
              </span>
            )}
          </span>
        </li>
      ))}
      {s.host &&
        (s.hostPhoto ? (
          <li className="flex min-w-0 items-center gap-2.5">
            <img src={s.hostPhoto} alt="" loading="lazy" width={36} height={36} className="size-9 shrink-0 rounded-full border-[1.5px] border-ink bg-white object-cover object-top" />
            <span className="min-w-0 text-sm leading-tight">
              <span className="block font-bold">{s.host.split(", ")[0]}</span>
              {s.host.includes(", ") && <span className="block text-xs text-ink/70 md:truncate">{s.host.split(", ").slice(1).join(", ")}</span>}
            </span>
          </li>
        ) : (
          <li className="text-sm text-ink/75">{s.host}</li>
        ))}
    </ul>
  );
}

/** "Add to calendar": spelled out where there is room, a calendar-plus button in the card's corner on phones. */
function CalendarLink({ s, className = "" }: { s: Session; className?: string }) {
  const who = [...(s.speakers ?? []), ...(s.host ? [s.host] : [])].join(", ");
  const details = [`${event.name}`, s.room, who].filter(Boolean).join(" · ");
  return (
    <a
      href={gcalUrl(s.title, at(s.start), at(s.end), details)}
      target="_blank"
      rel="noopener"
      aria-label={`Add ${s.title} to Google Calendar`}
      className={`inline-flex w-fit shrink-0 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-ink bg-white text-xs font-medium whitespace-nowrap transition-colors hover:bg-ink hover:text-paper max-sm:size-9 sm:px-3 sm:py-1 ${className}`}
    >
      <CalendarAdd size={15} />
      <span className="max-sm:hidden">Add to calendar</span>
    </a>
  );
}

/** A session everyone attends: one full-width line. */
function Row({ s, live }: { s: Session; live: boolean }) {
  const muted = s.kind === "break";
  return (
    <div className={`grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-2 py-3 sm:grid-cols-[9.5rem_1fr_auto] sm:gap-x-5 sm:py-4 ${live ? "-mx-4 bg-(--track-soft) px-4 sm:-mx-6 sm:px-6" : ""}`}>
      <Time s={s} live={live} />
      <div className="min-w-0 max-sm:col-span-2 max-sm:row-start-2">
        <p className={`text-lg leading-snug ${muted ? "text-ink-soft" : "font-bold"} ${tba(s) ? "italic" : ""}`}>{s.title}</p>
        {!muted && <Meta s={s} />}
        <People s={s} />
      </div>
      {!muted && <CalendarLink s={s} className="col-start-2 row-start-1 max-sm:-my-1.5 sm:col-start-3" />}
    </div>
  );
}

/** A session in one hall's column. */
function Card({ s, live, tagged, as: Tag = "li", className = "" }: { s: Session; live: boolean; tagged?: boolean; as?: "li" | "div"; className?: string }) {
  return (
    <Tag className={`relative flex min-w-0 flex-col rounded-[15px] border-[1.5px] bg-white p-3 sm:p-3.5 ${live ? "border-ink shadow-[3px_4px_0_var(--color-ink)]" : tagged ? "border-ink" : "border-ink/15"} ${className}`}>
      <Time s={s} live={live} />
      <p className={`mt-2 leading-snug font-bold ${tba(s) ? "text-ink-soft italic" : ""}`}>{s.title}</p>
      <div className="mt-1">
        <Meta s={s} tagged={tagged} />
      </div>
      <People s={s} />
      <CalendarLink s={s} className="max-sm:absolute max-sm:top-2 max-sm:right-2 sm:mt-3" />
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
