"use client";

import type { Insights, Stats } from "@/lib/leaderboard";

// The game's six stops, in order (LEVELS in src/game/engine.js).
const STOP_NAMES = ["Fort Kochi Shore", "Vembanad Backwaters", "Munnar Tea Hills", "Mattancherry Spice Lanes", "Metro to Infopark", "Main Stage, Infopark"];

const n = (v: number) => Math.round(v).toLocaleString("en-IN");
const one = (v: number) => (Number.isInteger(v) ? n(v) : v.toLocaleString("en-IN", { maximumFractionDigits: 1 }));
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");
const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function Card({ title, note, children, className = "" }: { title: string; note?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`ink-border min-w-0 rounded-2xl bg-white p-4 sm:p-5 ${className}`}>
      <h3 className="font-bold">{title}</h3>
      {note && <p className="mt-0.5 text-sm text-ink-soft">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Tile({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone: string }) {
  return (
    <div className={`ink-border rounded-2xl p-4 ${tone}`}>
      <p className="text-sm font-bold text-ink-soft">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight">{value}</p>
      {sub && <p className="mt-1 text-sm text-ink-soft">{sub}</p>}
    </div>
  );
}

/** Vertical bars, one series. Hover or focus a bar for its exact value; the tallest is labelled. */
function Bars({ data, unit, every = 1, empty = "Nothing yet." }: { data: { label: string; value: number; tip?: string }[]; unit: string; every?: number; empty?: string }) {
  const max = Math.max(0, ...data.map((d) => d.value));
  if (!max) return <p className="py-8 text-center text-ink-soft">{empty}</p>;
  const peak = data.findIndex((d) => d.value === max);
  return (
    <div>
      <div className="relative mt-6 flex h-40 items-end justify-center gap-0.5 border-b-2 border-ink" role="list">
        {data.map((d, i) => (
          <div
            key={d.label + i}
            role="listitem"
            tabIndex={0}
            aria-label={`${d.tip ?? d.label}: ${n(d.value)} ${unit}`}
            className="group relative flex h-full max-w-16 flex-1 items-end outline-none"
          >
            <div className="w-full rounded-t bg-blue transition-colors group-hover:bg-ink group-focus:bg-ink" style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 2 : 0 }} />
            {i === peak && (
              <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-xs font-bold tabular-nums" style={{ bottom: `calc(${(d.value / max) * 100}% + 2px)` }}>
                {n(d.value)}
              </span>
            )}
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs text-paper group-hover:block group-focus:block">
              {d.tip ?? d.label}: <strong>{n(d.value)}</strong> {unit}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-center gap-0.5 text-[11px] text-ink-soft">
        {data.map((d, i) => (
          <span key={d.label + i} className="max-w-16 flex-1 overflow-visible text-center whitespace-nowrap">
            {i % every === 0 ? d.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Horizontal bars with the label and count beside each. */
function Rows({ data, of }: { data: { label: string; value: number; sub?: string }[]; of?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-bold">{d.label}</span>
            <span className="shrink-0 tabular-nums">
              {n(d.value)}
              {of !== undefined && <span className="text-ink-soft"> · {pct(d.value, of)}</span>}
              {d.sub && <span className="text-ink-soft"> · {d.sub}</span>}
            </span>
          </div>
          <div className="mt-1 h-2.5 rounded-full bg-paper">
            <div className="h-full rounded-full bg-blue" style={{ width: `${(d.value / max) * 100}%`, minWidth: d.value ? 4 : 0 }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function OrganiserDashboard({ insights: x, stats, open, closesAt }: { insights: Insights; stats?: Stats; open: boolean; closesAt: string }) {
  const t = stats?.totals;
  const u = stats?.unique;
  const started = t ? t.start + t.casual + (t.unranked ?? 0) : 0;
  const since = x.firstStart ? new Date(x.firstStart).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : null;
  const closes = new Date(closesAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  // Days from the first ranked run to today, so quiet days show as gaps instead of disappearing.
  const byDay = new Map(x.days.map((d) => [d.day, d]));
  const opened = new Map(stats?.days.map((d) => [d.day, d.counts.visit]) ?? []);
  const allDays: string[] = [];
  const first = [x.days[0]?.day, stats?.days.at(-1)?.day].filter(Boolean).sort()[0];
  if (first) {
    for (let d = first; d <= x.today; d = new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)) allDays.push(d);
  }
  const every = allDays.length > 14 ? Math.ceil(allDays.length / 7) : 1;

  const runRows: [string, keyof Insights["runs"], (v: number) => string][] = [
    ["Score", "score", n],
    ["Time", "time", clock],
    ["Deaths", "deaths", one],
    ["Gems", "gems", one],
    ["Chips", "chips", one],
    ["Stomps", "stomps", one],
  ];
  const topDomains = x.domains.slice(0, 8);
  const otherDomains = x.domains.slice(8).reduce((a, d) => a + d.count, 0);
  const [first1, third, tenth] = x.podium;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile tone="bg-pastel-blue" label="Players on the board" value={n(x.players)} sub={x.removed ? `${n(x.removed)} removed` : "accounts with a posted score"} />
        <Tile tone="bg-pastel-green" label="Ranked runs started" value={n(x.rankedStarts)} sub={since ? `at least, since ${since}` : "none yet"} />
        <Tile tone="bg-pastel-yellow" label="Top score" value={first1?.score != null ? n(first1.score) : "–"} sub={`median ${n(x.runs.score.median)}`} />
        <Tile tone="bg-pastel-red" label="Game opened" value={t ? n(t.visit) : "–"} sub={u ? `about ${n(u.visit)} people · since 30 Nov` : "counting from 30 Nov"} />
      </div>

      <p className="text-sm text-ink-soft">
        <span className={`mr-2 inline-block rounded-full border-2 border-ink px-2.5 font-bold ${open ? "bg-pastel-green" : "bg-pastel-red"}`}>{open ? "Open" : "Closed"}</span>
        {open ? `Posting closes ${closes} IST.` : `Closed ${closes} IST.`} {n(x.unposted)} ranked runs were started and never posted.
      </p>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="How far people get" note="Counted since 30 Nov. Unique is estimated by internet address, so a shared Wi-Fi counts once.">
          {t && u ? (
            <Rows
              of={t.visit}
              data={[
                { label: "Opened the game", value: t.visit, sub: `${n(u.visit)} unique` },
                { label: "Started a run", value: started, sub: `${n(t.start)} ranked · ${n(t.unranked ?? 0)} unranked · ${n(t.casual)} casual` },
                { label: "Signed in with Google", value: t.signin ?? 0, sub: `${n(u.signin ?? 0)} unique` },
                { label: "Finished a run", value: t.finish, sub: `${n(u.finish)} unique` },
                { label: "Left a run unfinished", value: t.quit ?? 0, sub: `${n(u.quit ?? 0)} unique` },
                { label: "Posted a score", value: t.post, sub: `${n(u.post)} unique` },
              ]}
            />
          ) : (
            <p className="text-ink-soft">No counts yet.</p>
          )}
        </Card>

        <Card title="The race" note="The score held at each spot right now.">
          <div className="grid grid-cols-3 gap-3 text-center">
            {[first1, third, tenth].map((p) => (
              <div key={p.rank} className="rounded-xl bg-paper p-3">
                <p className="text-sm font-bold text-ink-soft">#{p.rank}</p>
                <p className="text-2xl font-bold tabular-nums">{p.score != null ? n(p.score) : "–"}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            {tenth?.score != null && first1?.score != null ? `${n(first1.score - tenth.score)} points separate #1 and #10.` : "Fewer than 10 players so far."}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {[
              ["All gems", x.perfect.gems],
              ["All chips", x.perfect.chips],
              ["All stomps", x.perfect.stomps],
              ["No deaths", x.perfect.deathless],
            ].map(([label, v]) => (
              <p key={label} className="flex justify-between rounded-lg bg-paper px-3 py-2">
                <span>{label}</span>
                <strong className="tabular-nums">
                  {n(v as number)} <span className="font-normal text-ink-soft">{pct(v as number, x.players)}</span>
                </strong>
              </p>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Ranked runs started per day" note="Runs never posted plus each player's best run. Earlier runs by players who posted aren't stored, so this is a floor.">
          <Bars unit="runs" every={every} data={allDays.map((d) => ({ label: shortDay(d), value: byDay.get(d)?.starts ?? 0, tip: shortDay(d) }))} />
        </Card>
        <Card title="Game opened per day" note="Counted since 30 Nov.">
          <Bars unit="opens" every={every} empty="No opens counted yet." data={allDays.map((d) => ({ label: shortDay(d), value: opened.get(d) ?? 0, tip: shortDay(d) }))} />
        </Card>
        <Card title="When people play" note="Ranked runs started, by hour (IST).">
          <Bars unit="runs" every={3} data={x.hours.map((v, h) => ({ label: `${h}h`, value: v, tip: `${h}:00–${h}:59` }))} />
        </Card>
        <Card title="Score spread" note="Each player's best score.">
          <Bars
            unit="players"
            every={Math.ceil(x.scoreBins.length / 5)}
            data={x.scoreBins.map((b) => ({ label: b.from >= 1000 ? `${Math.round(b.from / 100) / 10}k` : String(b.from), value: b.count, tip: `${n(b.from)}–${n(b.to)}` }))}
          />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Best runs" note="Across every player's best run." className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[26rem] text-sm">
              <thead>
                <tr className="text-left text-ink-soft">
                  <th className="pb-2 font-bold">&nbsp;</th>
                  {["Lowest", "Median", "Average", "Highest"].map((h) => (
                    <th key={h} className="pb-2 text-right font-bold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {runRows.map(([label, k, f]) => (
                  <tr key={k} className="border-t-2 border-paper">
                    <td className="py-2 font-bold">{label}</td>
                    {(["min", "median", "mean", "max"] as const).map((s) => (
                      <td key={s} className="py-2 text-right tabular-nums">
                        {x.players ? f(x.runs[k][s]) : "–"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Recordings" note="Needed to check a run.">
          <Rows
            of={x.players}
            data={[
              { label: "Stored", value: x.recordings.stored },
              { label: "Missing", value: x.recordings.none },
              { label: "Malformed", value: x.recordings.bad },
            ]}
          />
        </Card>
      </div>

      {stats?.quits && (
        <Card title="Where people quit" note="Runs left before the finish (quit to title, back to site or closed tab), by the furthest stop reached. Counted since 30 Nov; nothing here is ranked.">
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            {(
              [
                ["monsoon", "Monsoon (ranked)"],
                ["chaya", "Chaya (casual)"],
              ] as const
            ).map(([mode, label]) => {
              const q = stats.quits[mode];
              const total = q.stops.reduce((a, b) => a + b, 0);
              return (
                <div key={mode}>
                  <p className="mb-3 flex justify-between text-sm">
                    <strong>{label}</strong>
                    <span className="text-ink-soft">
                      {n(total)} left{mode === "monsoon" && total ? ` · average score ${n(q.score / total)}` : ""}
                    </span>
                  </p>
                  {total ? (
                    <Rows of={total} data={q.stops.map((v, i) => ({ label: `${i + 1}. ${STOP_NAMES[i]}`, value: v }))} />
                  ) : (
                    <p className="text-ink-soft">None yet.</p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card title="Where players come from" note="Email domain of each player's Google account.">
        {topDomains.length ? (
          <Rows of={x.players} data={[...topDomains, ...(otherDomains ? [{ domain: `${x.domains.length - 8} other domains`, count: otherDomains }] : [])].map((d) => ({ label: d.domain, value: d.count }))} />
        ) : (
          <p className="text-ink-soft">No players yet.</p>
        )}
      </Card>
    </div>
  );
}
