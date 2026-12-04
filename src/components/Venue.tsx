"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { agenda, event } from "@/content/site";
import { Breadcrumb } from "./SectionHead";
import { GdgLogo } from "./shapes";
import { useNow } from "./use-now";

/* The venue as a maps-app place card floating on an illustrated, not-to-scale Kochi. */

const start = Date.parse(event.start);
const end = Date.parse(event.end);
const ist = (ms: number, o: Intl.DateTimeFormatOptions) => new Date(ms).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", ...o });
const clock = (ms: number) => ist(ms, { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?([ap])m/i, (_, p: string) => ` ${p.toUpperCase()}M`);
const weekday = ist(start, { weekday: "long" });
const dayMonth = ist(start, { day: "numeric", month: "short" });
const hours = `${clock(start)} – ${clock(end)}`;
const area = event.venueArea.split(",")[1]?.trim() || "Kochi";
const address = `${event.venue}, ${event.venueArea}`;
// Gates open with registration, the first thing on the agenda.
const gates = agenda[0] ? clock(Date.parse(`${event.start.slice(0, 10)}T${agenda[0].start}:00+05:30`)) : clock(start);

const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const details = `Tickets: ${event.ticketsUrl}\nDirections: ${event.mapsUrl}\nQuestions: ${event.email}`;
const gcal = `https://calendar.google.com/calendar/render?${new URLSearchParams({
  action: "TEMPLATE",
  text: event.name,
  dates: `${stamp(start)}/${stamp(end)}`,
  location: address,
  details,
})}`;

function downloadIcs() {
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GDG Cochin//DevFest Kochi//EN",
    "BEGIN:VEVENT",
    `UID:devfest-kochi-${event.start.slice(0, 4)}@gdgcochin.org`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(event.name)}`,
    `LOCATION:${esc(address)}`,
    `DESCRIPTION:${esc(details)}`,
    `URL:${event.ticketsUrl}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "devfest-kochi.ics";
  a.click();
  URL.revokeObjectURL(a.href);
}

// Phones frame the venue end of the map; wider screens show the whole city.
const phoneQuery = "(max-width: 900px)";
const usePhone = () =>
  useSyncExternalStore(
    (cb) => {
      const m = matchMedia(phoneQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(phoneQuery).matches,
    () => false,
  );

function countdown(now: number) {
  if (now >= end) return "That's a wrap for this year";
  if (now >= start) return <span className="font-semibold text-green">Happening now</span>;
  let s = Math.floor((start - now) / 1000);
  const d = Math.floor(s / 86400);
  s %= 86400;
  const p = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  s %= 3600;
  return (
    <>
      Starts in{" "}
      <span className="font-semibold tabular-nums">
        {d}d {p(h)}h {p(Math.floor(s / 60))}m {p(s % 60)}s
      </span>
    </>
  );
}

const mapsBlue = "#1a73e8";

function Action({ icon, label, main, ...rest }: { icon: ReactNode; label: string; main?: boolean } & ({ href: string } | { onClick: () => void })) {
  const inner = (
    <>
      <span
        className={`grid size-12 place-items-center rounded-full transition-transform group-hover:scale-105 [&>svg]:size-[22px] ${main ? "bg-[#1a73e8] text-white shadow-[0_6px_14px_-4px_rgba(26,115,232,.6)]" : "bg-[#e8f0fe]"}`}
      >
        {icon}
      </span>
      {label}
    </>
  );
  const cls = "group flex w-full flex-col items-center gap-2 rounded-xl py-1 text-[13px] font-semibold text-[#1a73e8]";
  return "href" in rest ? (
    <a href={rest.href} target="_blank" rel="noopener" className={cls}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={rest.onClick} className={cls}>
      {inner}
    </button>
  );
}

export default function Venue({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  const now = useNow();
  const phone = usePhone();
  const [toast, setToast] = useState<string | null>(null);
  const [calOpen, setCalOpen] = useState(false);
  const calRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!calOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !calRef.current?.contains(e.target as Node)) setCalOpen(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [calOpen]);

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast(done);
    } catch {
      setToast(text);
    }
  };
  const share = async () => {
    const text = `${event.name} · ${event.dateLabel}, ${event.timeLabel} · ${address}`;
    if (navigator.share) await navigator.share({ title: event.name, text, url: event.mapsUrl }).catch(() => {});
    else copy(`${text}\n${event.mapsUrl}`, "Venue details copied");
  };

  return (
    <section id="venue" aria-labelledby="venue-title" className="mx-auto max-w-[76rem] px-5 pb-20 sm:pb-32">
      <div className="mb-5 flex flex-col gap-4 min-[901px]:mb-7 min-[901px]:flex-row min-[901px]:items-end min-[901px]:justify-between min-[901px]:gap-8">
        <div>
          {Heading === "h1" ? (
            <Breadcrumb label="Venue" />
          ) : (
            <p className="mb-3 flex items-center gap-2 text-sm font-medium tracking-wide text-[#1a73e8]">
              <PinIcon size={16} />
              Venue
            </p>
          )}
          <Heading id="venue-title" className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.02] font-bold tracking-[-0.03em]">
            Find us in <span className="font-normal text-ink-soft">{area}</span>.
          </Heading>
        </div>
        <div className="flex flex-wrap gap-2.5 min-[901px]:justify-end">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e6e1d6] bg-white px-4 py-2.5 text-[15px] font-medium whitespace-nowrap max-[420px]:px-3 max-[420px]:py-2 max-[420px]:text-sm">
            <i className="size-2 rounded-full bg-green shadow-[0_0_0_4px_rgba(52,168,83,.18)]" />
            {ist(start, { weekday: "short" })}, {ist(start, { day: "numeric", month: "short", year: "numeric" })}
          </span>
          <span className="inline-flex items-center rounded-full border border-[#e6e1d6] bg-white px-4 py-2.5 text-[15px] font-medium whitespace-nowrap max-[420px]:px-3 max-[420px]:py-2 max-[420px]:text-sm">
            {hours}
          </span>
        </div>
      </div>

      <div className="relative min-[901px]:h-[720px] min-[901px]:overflow-hidden min-[901px]:rounded-[32px] min-[901px]:bg-[#bfe5f2] min-[901px]:shadow-[0_1px_0_rgba(0,0,0,.04),0_30px_60px_-30px_rgba(60,50,20,.35)]">
        <div className="relative h-[400px] overflow-hidden rounded-[28px] bg-[#bfe5f2] min-[901px]:absolute min-[901px]:inset-0 min-[901px]:h-auto min-[901px]:rounded-none">
          <KochiMap phone={phone} />
          <div aria-hidden className="absolute top-3 right-3 grid size-[46px] place-items-center rounded-full bg-white shadow-[0_4px_14px_rgba(0,0,0,.12)] min-[901px]:top-5 min-[901px]:right-5 min-[901px]:size-14">
            <svg width="30" height="30" viewBox="0 0 30 30">
              <path d="M15 2l5 13H10z" fill="#ea4335" />
              <path d="M15 28l-5-13h10z" fill="#bdc1c6" />
            </svg>
          </div>
          <p className="absolute bottom-[68px] left-3 flex items-center gap-2 rounded-xl bg-white/90 px-2.5 py-1.5 text-xs text-ink-soft backdrop-blur-sm min-[901px]:right-5 min-[901px]:bottom-[18px] min-[901px]:left-auto min-[901px]:px-3 min-[901px]:py-2 min-[901px]:text-[12.5px]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16.5v.5" strokeLinecap="round" />
            </svg>
            <span>
              Illustrated, not to scale.<span className="max-[900px]:hidden"> Use Directions for the real route.</span>
            </span>
          </p>
        </div>

        <article
          aria-label="Venue details"
          className="relative z-[3] -mt-14 flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_2px_6px_rgba(0,0,0,.08),0_24px_48px_-16px_rgba(0,0,0,.25)] min-[901px]:absolute min-[901px]:top-6 min-[901px]:bottom-6 min-[901px]:left-6 min-[901px]:mt-0 min-[901px]:w-[408px]"
        >
          <span aria-hidden className="absolute top-2 left-1/2 z-[2] h-1 w-9 -translate-x-1/2 rounded bg-white/85 min-[901px]:hidden" />
          <div className="relative h-[150px] flex-none bg-[#ccc] min-[901px]:h-[168px]">
            <img src="/memories/2025-group.jpg" alt="Group photo from DevFest Kochi 2025 at this venue" className="size-full object-cover object-[center_42%]" />
            <span aria-hidden className="absolute inset-0 bg-linear-to-t from-black/55 to-transparent to-55%" />
            <span className="absolute top-3.5 left-3.5 flex items-center gap-1.5 rounded-full bg-white py-1.5 pr-2.5 pl-1.5 text-[12.5px] font-semibold">
              <GdgLogo className="h-3.5 w-auto px-0.5" />
              DevFest Kochi &apos;{String(Number(event.start.slice(2, 4)) - 1).padStart(2, "0")} was here
            </span>
            <p className="absolute right-4 bottom-3 left-4 text-[13px] text-white">
              <b className="font-semibold">Same campus as last year.</b> See you again.
            </p>
          </div>

          <div className="flex min-h-0 flex-1 flex-col px-[18px] pt-[18px] sm:px-[22px] sm:pt-5">
            <h3 className="text-2xl leading-tight font-bold tracking-[-0.02em] sm:text-[26px]">{event.venue}</h3>
            <p className="mt-1.5 text-[15px] text-ink-soft">{event.venueArea}</p>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-[14.5px]">
              <span className="font-semibold text-green">Gates open {gates}</span>
              <span aria-hidden className="size-[3px] rounded-full bg-[#9aa0a6]" />
              <span>
                {weekday}, {dayMonth}
              </span>
            </p>

            <div className="-mx-1 mt-4 grid grid-cols-4 gap-1.5 border-b border-[#ececec] pb-[18px] sm:-mx-1.5 sm:mt-[18px]">
              <Action main href={event.mapsUrl} label="Directions" icon={<DirectionsIcon />} />
              <Action href={event.ticketsUrl} label="Tickets" icon={<TicketIcon />} />
              <div ref={calRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={calOpen}
                  onClick={() => setCalOpen((o) => !o)}
                  className="group flex w-full flex-col items-center gap-2 rounded-xl py-1 text-[13px] font-semibold text-[#1a73e8]"
                >
                  <span className="grid size-12 place-items-center rounded-full bg-[#e8f0fe] transition-transform group-hover:scale-105 [&>svg]:size-[22px]">
                    <CalendarIcon />
                  </span>
                  Calendar
                </button>
                {calOpen && (
                  <div role="menu" className="absolute top-[calc(100%+6px)] left-1/2 z-10 min-w-[210px] -translate-x-1/2 rounded-[14px] bg-white p-1.5 text-left shadow-[0_8px_28px_rgba(0,0,0,.2)]">
                    <a role="menuitem" href={gcal} target="_blank" rel="noopener" onClick={() => setCalOpen(false)} className="block rounded-lg px-3 py-2.5 text-[14.5px] font-medium hover:bg-[#f1f3f4]">
                      Google Calendar
                    </a>
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        downloadIcs();
                        setCalOpen(false);
                      }}
                      className="block w-full rounded-lg px-3 py-2.5 text-left text-[14.5px] font-medium hover:bg-[#f1f3f4]"
                    >
                      Apple / Outlook (.ics)
                    </button>
                  </div>
                )}
              </div>
              <Action onClick={share} label="Share" icon={<ShareIcon />} />
            </div>

            <ul className="flex-1 py-1.5">
              <Row icon={<PinIcon size={22} />}>
                <span className="min-w-0 flex-1">{address}</span>
                <button
                  type="button"
                  onClick={() => copy(address, "Address copied")}
                  className="flex-none rounded-full border border-[#dadce0] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#1a73e8]"
                >
                  Copy
                </button>
              </Row>
              <Row icon={<ClockIcon />}>
                <span className="min-w-0 flex-1">
                  {weekday}, {dayMonth} · {hours}
                  {now !== null && <small className="mt-0.5 block text-[13px] text-ink-soft">{countdown(now)}</small>}
                </span>
              </Row>
              <Row icon={<MailIcon />}>
                <span className="min-w-0 flex-1">
                  <a href={`mailto:${event.email}`} className="font-medium text-[#1a73e8]">
                    {event.email}
                  </a>
                  <small className="mt-0.5 block text-[13px] text-ink-soft">Questions about getting there</small>
                </span>
              </Row>
            </ul>

            <div className="-mx-[18px] flex gap-2.5 border-t border-[#ececec] px-[18px] pt-3.5 pb-[18px] max-[900px]:flex-col sm:-mx-[22px] sm:px-[22px]">
              <a
                href={event.mapsUrl}
                target="_blank"
                rel="noopener"
                className="inline-flex flex-1 items-center justify-center gap-2.5 rounded-full bg-[#1a73e8] px-[18px] py-3.5 text-[15.5px] font-semibold whitespace-nowrap text-white shadow-[0_8px_18px_-8px_rgba(26,115,232,.8)]"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 11l18-8-8 18-2-8-8-2z" />
                </svg>
                Open in Google Maps
              </a>
              <a
                href={event.ticketsUrl}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center justify-center rounded-full border border-[#dadce0] bg-white px-[18px] py-3.5 text-[15.5px] font-semibold whitespace-nowrap text-[#1a73e8] max-[900px]:flex-1"
              >
                Get ticket
              </a>
            </div>
          </div>
        </article>
      </div>

      <div
        role="status"
        className={`fixed bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-lg bg-[#323232] px-[18px] py-3 text-[14.5px] text-white transition-all duration-200 ${toast ? "visible translate-y-0 opacity-100" : "invisible translate-y-5 opacity-0"}`}
      >
        {toast}
      </div>
    </section>
  );
}

function Row({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-4 py-[11px] text-[15px] leading-[1.35]">
      <span className="flex-none text-[#1a73e8] [&>svg]:size-[22px]">{icon}</span>
      {children}
    </li>
  );
}

/** Illustrated Kochi: sea, the Fort Kochi peninsula, the mainland, and a route that ends on a pin at the venue. */
function KochiMap({ phone }: { phone: boolean }) {
  const roads = [
    "M700 -40 C 720 120 700 260 720 400 C 736 520 720 600 730 720",
    "M660 300 C 760 290 820 250 900 260 C 980 270 1040 300 1220 290",
    "M720 120 C 800 140 880 180 960 230 C 1000 256 1010 300 1010 330",
    "M820 720 C 850 560 900 480 1010 330",
    "M1010 330 C 1080 360 1140 380 1220 380",
  ];
  const route = "M718 400 C 760 380 800 330 860 300 C 920 270 980 300 1010 330";
  const land = "M640 -40 C 630 60 668 120 650 190 C 634 250 676 300 662 360 C 650 420 690 470 676 540 C 668 590 690 630 684 720 L1240 720 L1240 -40 Z";
  const lm = (id: string, x: number, y: number, w: number, h: number) => <image href={`/kochi/${id}.svg`} x={x} y={y} width={w} height={h} />;
  return (
    <svg
      viewBox={phone ? "620 20 560 580" : "0 -30 1200 720"}
      preserveAspectRatio={phone ? "xMidYMid slice" : "xMaxYMid slice"}
      role="img"
      aria-label={`Illustrated map of Kochi with a pin on the venue at ${event.place.split(",")[0]}, ${area}`}
      className="absolute inset-0 block size-full"
    >
      <defs>
        <pattern id="venue-waves" width="46" height="22" patternUnits="userSpaceOnUse">
          <path d="M2 14c5-5 10-5 15 0s10 5 15 0" fill="none" stroke="#9fd3e7" strokeWidth="2" strokeLinecap="round" />
        </pattern>
        <pattern id="venue-dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill="#e2d6b5" />
        </pattern>
        <filter id="venue-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#6b5a2c" floodOpacity=".18" />
        </filter>
      </defs>

      <rect x="-20" y="-60" width="1260" height="800" fill="#bfe5f2" />
      <rect x="-20" y="-60" width="1260" height="800" fill="url(#venue-waves)" opacity=".7" />
      <text x="120" y="610" transform="rotate(-8 120 610)" fill="#5f9fb6" className="text-[18px] font-medium tracking-[.3em] italic">
        ARABIAN SEA
      </text>

      <path d={land} fill="#f3ecd9" stroke="#d9cba6" strokeWidth="3" />
      <path d={land} fill="url(#venue-dots)" />
      <path d="M470 720 C 470 600 452 560 470 500 C 486 450 470 400 506 360 C 530 334 570 340 586 370 C 604 404 590 450 600 500 C 610 560 590 620 600 720 Z" fill="#f3ecd9" stroke="#d9cba6" strokeWidth="3" />
      <path d="M560 230 C 590 214 618 230 612 262 C 606 290 572 296 556 276 C 544 260 546 238 560 230 Z" fill="#e7f3d6" stroke="#cfdcb6" strokeWidth="2.5" />
      <path d="M520 120 C 548 108 572 124 566 150 C 560 172 528 176 514 160 C 504 146 508 126 520 120 Z" fill="#e7f3d6" stroke="#cfdcb6" strokeWidth="2.5" />

      <path d="M930 420 C 980 396 1060 410 1090 450 C 1110 486 1070 530 1010 528 C 950 526 900 500 900 466 C 900 444 910 430 930 420Z" fill="#d7efc8" />
      <path d="M1080 120 C 1120 100 1180 110 1220 150 L1220 240 C 1160 250 1100 236 1080 200 C 1066 170 1066 132 1080 120Z" fill="#d7efc8" />
      <path d="M760 560 C 800 540 860 552 870 590 C 878 620 840 650 800 646 C 760 642 734 620 738 592 C 740 576 748 566 760 560Z" fill="#d7efc8" />

      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="#e3d7b6" strokeWidth="16">
          {roads.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <g stroke="#fffdf6" strokeWidth="11">
          {roads.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </g>

      <path d="M600 420 C 620 400 640 396 664 404" fill="none" stroke="#6fb6d1" strokeWidth="2.5" strokeDasharray="4 7" strokeLinecap="round" />

      <path d={route} fill="none" stroke={mapsBlue} strokeOpacity=".22" strokeWidth="16" strokeLinecap="round" />
      <path d={route} fill="none" stroke={mapsBlue} strokeWidth="7" strokeLinecap="round" className="venue-route" />
      <circle cx="718" cy="400" r="9" fill="#fff" stroke={mapsBlue} strokeWidth="4" />

      <g fill="#8a7f63" className="text-[12px] font-medium tracking-[.22em] uppercase">
        <text x="736" y="452">Ernakulam</text>
        <text x="1048" y="420">{area}</text>
      </g>

      <g filter="url(#venue-soft)">
        {lm("cheenavala", 440, 300, 128, 91)}
        {lm("mattancherry", 490, 470, 120, 53)}
        {lm("synagogue", 520, 540, 44, 84)}
        {lm("ferry", 604, 356, 78, 43)}
        {lm("houseboat", 560, 590, 110, 68)}
        {lm("edappally", 742, 40, 50, 108)}
      </g>
      <g fill="#3c4043" stroke="#fff8e6" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke" className="text-[13px] font-semibold tracking-[.01em]">
        <text x="454" y="408">Fort Kochi</text>
        <text x="498" y="538">Mattancherry</text>
        <text x="796" y="112">Edappally</text>
      </g>

      <g transform="translate(1010 330)">
        <rect x="26" y="-6" width="34" height="22" rx="4" fill="#fff" stroke="#c9bd9b" strokeWidth="2" />
        <rect x="30" y="20" width="26" height="16" rx="4" fill="#fff" stroke="#c9bd9b" strokeWidth="2" />
        <rect x="-62" y="6" width="30" height="26" rx="4" fill="#fff" stroke="#c9bd9b" strokeWidth="2" />
        <circle r="44" fill="#ea4335" className="venue-pulse" />
        <ellipse cx="0" cy="2" rx="12" ry="4" fill="#000" opacity=".18" />
        <g className="venue-pin">
          <path d="M0 0 C -6 -14 -26 -30 -26 -50 A 26 26 0 0 1 26 -50 C 26 -30 6 -14 0 0 Z" fill="#ea4335" stroke="#b3261e" strokeWidth="2" />
          <circle cx="0" cy="-50" r="10" fill="#7a1c14" opacity=".9" />
        </g>
      </g>
      <g transform={`translate(1010 330)${phone ? " scale(1.3)" : ""}`}>
        <rect x="-102" y="-128" width="204" height="52" rx="14" fill="#fff" filter="url(#venue-soft)" />
        <path d="M-8 -77 L0 -66 L8 -77 Z" fill="#fff" />
        <text x="0" y="-106" textAnchor="middle" fill="#1f1f1f" className="text-[15px] font-bold">
          {event.venue}
        </text>
        <text x="0" y="-87" textAnchor="middle" fill="#5e6368" className="text-[12.5px] font-medium">
          {event.name.replace(/\s*'\d+$/, "")} · {dayMonth}
        </text>
      </g>
    </svg>
  );
}

const PinIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
  </svg>
);
const DirectionsIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M21.7 11.3l-9-9a1 1 0 0 0-1.4 0l-9 9a1 1 0 0 0 0 1.4l9 9a1 1 0 0 0 1.4 0l9-9a1 1 0 0 0 0-1.4zM14 14.5V12h-4v3H8v-4a1 1 0 0 1 1-1h5V7.5l3.5 3.5-3.5 3.5z" />
  </svg>
);
const TicketIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
    <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
    <path d="M14 6v12" strokeDasharray="2 2.5" />
  </svg>
);
const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M3 10h18M8 3v4M16 3v4M12 13.5v4M10 15.5h4" />
  </svg>
);
const ShareIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="18" cy="5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="19" r="2.5" />
    <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
  </svg>
);
const ClockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
const MailIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M3 7l9 6 9-6" />
  </svg>
);
