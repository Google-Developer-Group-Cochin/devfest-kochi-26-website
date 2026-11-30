"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { compareRun } from "@/game/check.mjs";

type Player = {
  rank: number;
  name: string;
  email: string;
  account: string;
  id: string;
  score: number;
  time: number;
  deaths: number;
  gems: number;
  chips: number;
  stomps: number;
  elapsed: number;
  at: string;
  seed?: number | null;
  recording?: "stored" | "none" | "bad";
};

/** A top-10 entry with the recording of its run, from /api/organiser. */
type Replay = Pick<Player, "rank" | "id" | "name" | "score" | "time" | "deaths" | "gems" | "chips" | "stomps"> & {
  seed: number | null;
  recording: "stored" | "none" | "bad";
  rec: unknown;
};

/** What the game's replay player hands back (GIK in src/game/engine.js). */
type Result = { error?: string | null; finished?: boolean; steps?: number; end?: number; time?: number; deaths?: number; chips?: number; gems?: number; stomps?: number };
type Watcher = { speed: number; paused: boolean; done: boolean; end: number; readonly step: number; result(): Result };
type Game = { check(rec: unknown, seed: number): Promise<Result>; watch(rec: unknown, seed: number, speed: number): Watcher };

type Counts = Record<"visit" | "casual" | "start" | "finish" | "post", number>;
type Stats = { totals: Counts; unique: Counts; days: { day: string; counts: Counts }[] };
const COLUMNS: [keyof Counts, string][] = [
  ["visit", "Opened"],
  ["casual", "Casual runs"],
  ["start", "Ranked runs"],
  ["finish", "Finished"],
  ["post", "Posted"],
];

/** How many opened the game and how far they got. Unique is an estimate by internet address, so a venue on one
    Wi-Fi counts as one. */
function StatsTable({ stats }: { stats: Stats }) {
  const cell = "border-b-2 border-ink/15 px-3 py-1.5 text-right tabular-nums";
  const head = "border-b-2 border-ink px-3 py-1.5 text-left";
  return (
    <details className="ink-border mt-6 rounded-2xl bg-white p-4" open>
      <summary className="cursor-pointer text-lg font-bold">
        Players: {stats.totals.visit} opened the game · {stats.totals.start + stats.totals.casual} runs started · {stats.totals.finish} finished ·{" "}
        {stats.totals.post} posted
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <thead>
            <tr>
              <th className={head}>Day (IST)</th>
              {COLUMNS.map(([k, label]) => (
                <th key={k} className={`${head} text-right`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="font-bold">
              <td className={`${cell} text-left`}>All time</td>
              {COLUMNS.map(([k]) => (
                <td key={k} className={cell}>
                  {stats.totals[k]}
                </td>
              ))}
            </tr>
            <tr className="text-ink-soft">
              <td className={`${cell} text-left`}>Unique (about)</td>
              {COLUMNS.map(([k]) => (
                <td key={k} className={cell}>
                  {stats.unique[k]}
                </td>
              ))}
            </tr>
            {stats.days.map(({ day, counts }) => (
              <tr key={day}>
                <td className={`${cell} text-left font-mono`}>{day}</td>
                {COLUMNS.map(([k]) => (
                  <td key={k} className={cell}>
                    {counts[k]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        Counted since this was added, so earlier play isn&apos;t included. Ranked runs need the leaderboard; casual is the other mode. Unique is
        estimated by internet address, so people sharing one Wi-Fi count once.
      </p>
    </details>
  );
}

type Check = { status: "running" } | { status: "match" } | { status: "mismatch"; why: string[] } | { status: "unchecked"; why: string };

// Times are shown and entered in Kochi time, whatever the organiser's device is set to.
const IST = 5.5 * 60 * 60 * 1000;
const toInput = (iso: string) => new Date(Date.parse(iso) + IST).toISOString().slice(0, 16);
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Reasons to look twice. None of them proves anything on its own. */
function flags(p: Player) {
  const out: string[] = [];
  if (p.time < 180) out.push("very fast");
  if (p.gems === 16 && p.chips === 125 && p.deaths === 0) out.push("perfect run");
  if (p.recording !== "stored") out.push(p.recording === "bad" ? "damaged recording" : "no recording");
  return out;
}

/** Why a replay can't be run at all, or null if it can. */
function unreplayable(r: Replay) {
  if (r.recording === "none") return "No recording was posted: an older copy of the game, or a run started before recordings were added.";
  if (r.recording === "bad" || !r.rec) return "The recording that came with this score is damaged.";
  if (r.seed === null) return "This run was registered before seeds were added, so it can't be replayed.";
  return null;
}

const verdict = (r: Replay, result: Result): Check => {
  const why = compareRun(r, result);
  return why.length ? { status: "mismatch", why } : { status: "match" };
};

/**
 * Loads the game's replay player in a frame. Same origin, so its GIK object can be called directly. The game starts
 * after its page hydrates, which can be after the frame's load event, so it says when it's ready.
 */
function loadGame(frame: HTMLIFrameElement) {
  const gik = () => (frame.contentWindow as unknown as { GIK?: Game } | null)?.GIK;
  return new Promise<Game>((ok, no) => {
    if (gik()?.check) return ok(gik()!);
    const done = () => {
      removeEventListener("message", onReady);
      clearTimeout(timer);
    };
    const onReady = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.contentWindow || e.data?.type !== "gik:ready" || !gik()?.check) return;
      done();
      ok(gik()!);
    };
    const fail = () => {
      done();
      no(new Error("The game didn't load."));
    };
    const timer = setTimeout(fail, 30_000);
    addEventListener("message", onReady);
    frame.addEventListener("error", fail, { once: true });
  });
}

const field = "ink-border rounded-full bg-white px-4 py-2";
const button = "ink-border rounded-full bg-ink px-5 py-2 font-bold text-paper disabled:opacity-50";
const small = "ink-border rounded-full bg-white px-3 py-1 text-sm font-bold disabled:opacity-50";

function CheckBadge({ check }: { check?: Check }) {
  if (!check) return null;
  if (check.status === "running") return <span className="rounded-full border-2 border-ink px-3 text-sm font-bold">checking…</span>;
  if (check.status === "match") return <span className="rounded-full border-2 border-ink bg-pastel-green px-3 text-sm font-bold">✓ replay matches</span>;
  return (
    <span className="w-full rounded-xl border-2 border-ink bg-pastel-red px-3 py-1 text-sm">
      <strong>{check.status === "mismatch" ? "✗ replay doesn't match" : "✗ can't check"}</strong>{" "}
      {check.status === "mismatch" ? check.why.join(" ") : check.why}
    </span>
  );
}

/** Plays a recording in the game, as it happened, at 1x, 4x or 8x. */
function WatchReplay({ replay, onClose }: { replay: Replay; onClose: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const watcher = useRef<Watcher | null>(null);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState({ step: 0, end: 0 });
  const [check, setCheck] = useState<Check | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let timer = 0;
    loadGame(frame.current!)
      .then((game) => {
        const w = game.watch(replay.rec, replay.seed!, 1);
        watcher.current = w;
        timer = window.setInterval(() => {
          setProgress({ step: w.step, end: w.end });
          if (w.done) {
            window.clearInterval(timer);
            setCheck(verdict(replay, w.result()));
          }
        }, 250);
      })
      .catch((e: Error) => setError(e.message));
    return () => window.clearInterval(timer);
  }, [replay, attempt]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onClose]);

  const pick = (n: number) => {
    setSpeed(n);
    if (watcher.current) watcher.current.speed = n;
  };
  const toggle = () => {
    setPaused(!paused);
    if (watcher.current) watcher.current.paused = !paused;
  };
  const restart = () => {
    setCheck(null);
    setPaused(false);
    setSpeed(1);
    setAttempt(attempt + 1);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={`Replay of ${replay.name}'s run`} className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-3">
      <div className="ink-border w-full max-w-4xl rounded-2xl bg-paper p-4">
        <p className="flex flex-wrap items-baseline gap-x-4">
          <strong className="text-lg">
            Replay · #{replay.rank} {replay.name}
          </strong>
          <span className="font-mono text-sm text-ink-soft">
            posted {replay.score} points · {clock(replay.time)} · deaths {replay.deaths}
          </span>
          <button type="button" onClick={onClose} className="ml-auto underline underline-offset-4">
            Close
          </button>
        </p>
        <iframe
          key={attempt}
          ref={frame}
          src="/game?replay"
          title="Replay"
          tabIndex={-1}
          className="mt-3 aspect-video w-full rounded-xl bg-black"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {[1, 4, 8].map((n) => (
            <button key={n} type="button" onClick={() => pick(n)} aria-pressed={speed === n} className={`${small} ${speed === n ? "bg-ink! text-paper" : ""}`}>
              {n}x
            </button>
          ))}
          <button type="button" onClick={toggle} disabled={!!check} className={small}>
            {paused ? "Play" : "Pause"}
          </button>
          <button type="button" onClick={restart} className={small}>
            Restart
          </button>
          <span className="font-mono text-sm text-ink-soft">
            {progress.end ? `${clock(progress.step / 120)} of ${clock(progress.end / 120)}` : ""}
          </span>
        </div>
        {error && <p className="mt-2 font-bold">{error}</p>}
        <div className="mt-2 flex">{check && <CheckBadge check={check} />}</div>
      </div>
    </div>
  );
}

export default function OrganiserBoard() {
  const [key, setKey] = useState("");
  const [data, setData] = useState<{ closesAt: string; open: boolean; players: Player[]; stats?: Stats } | null>(null);
  const [closes, setCloses] = useState("");
  const [find, setFind] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [checks, setChecks] = useState<Record<string, Check>>({});
  const [checking, setChecking] = useState(false);
  const [watching, setWatching] = useState<Replay | null>(null);
  // Recordings are fetched only when needed, and kept until the list is refreshed.
  const replays = useRef<Promise<Record<string, Replay>> | null>(null);
  const checker = useRef<{ frame: HTMLIFrameElement; game: Promise<Game> } | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => () => checker.current?.frame.remove(), []);

  async function send(extra: Record<string, unknown> = {}, done = "") {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/organiser", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, ...extra }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData({ ...json, open: Date.now() <= Date.parse(json.closesAt) });
      setCloses(toInput(json.closesAt));
      setMessage(done);
      replays.current = null;
      setChecks({});
    } catch (error) {
      setMessage((error as Error).message || "Couldn't reach the server.");
    }
    setBusy(false);
  }

  const submit = (e: FormEvent, extra?: Record<string, unknown>, done?: string) => {
    e.preventDefault();
    send(extra, done);
  };

  function loadReplays() {
    replays.current ??= fetch("/api/organiser", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, replays: true }) })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Couldn't reach the server.");
        return Object.fromEntries((json.replays as Replay[]).map((r) => [r.id, r]));
      })
      .catch((error: Error) => {
        replays.current = null;
        throw error;
      });
    return replays.current;
  }

  // One hidden copy of the game does every check, one at a time.
  function game() {
    if (!checker.current) {
      const frame = document.createElement("iframe");
      frame.title = "Replay checker";
      frame.tabIndex = -1;
      frame.setAttribute("aria-hidden", "true");
      Object.assign(frame.style, { position: "fixed", left: "-10000px", top: "0", width: "480px", height: "270px", border: "0" });
      const loaded = loadGame(frame);
      frame.src = "/game?replay";
      document.body.appendChild(frame);
      checker.current = { frame, game: loaded };
      loaded.catch(() => {
        frame.remove();
        checker.current = null;
      });
    }
    return checker.current.game;
  }

  function check(ids: string[]) {
    setChecks((c) => ({ ...c, ...Object.fromEntries(ids.map((id) => [id, { status: "running" } as Check])) }));
    const run = async () => {
      let all: Record<string, Replay>;
      try {
        all = await loadReplays();
      } catch (error) {
        const why = (error as Error).message;
        setChecks((c) => ({ ...c, ...Object.fromEntries(ids.map((id) => [id, { status: "unchecked", why } as Check])) }));
        return;
      }
      for (const id of ids) {
        const r = all[id];
        let result: Check;
        if (!r) result = { status: "unchecked", why: "Not in the top 10 any more. Refresh the list." };
        else if (unreplayable(r)) result = { status: "unchecked", why: unreplayable(r)! };
        else {
          try {
            result = verdict(r, await (await game()).check(r.rec, r.seed!));
          } catch (error) {
            result = { status: "unchecked", why: (error as Error).message };
          }
        }
        setChecks((c) => ({ ...c, [id]: result }));
      }
    };
    queue.current = queue.current.then(run);
    return queue.current;
  }

  async function checkTop() {
    setChecking(true);
    await check(data!.players.filter((p) => p.rank <= 10).map((p) => p.id));
    setChecking(false);
  }

  async function watch(id: string) {
    try {
      const r = (await loadReplays())[id];
      if (!r) return setMessage("Not in the top 10 any more. Refresh the list.");
      const why = unreplayable(r);
      if (why) return setChecks((c) => ({ ...c, [id]: { status: "unchecked", why } }));
      setWatching(r);
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  const wanted = find.trim().toLowerCase();
  const shown = data?.players.filter((p) => !wanted || [p.name, p.account, p.email].some((v) => v.toLowerCase().includes(wanted)));
  const top = data?.players.filter((p) => p.rank <= 10) ?? [];
  const tally = (s: Check["status"]) => top.filter((p) => checks[p.id]?.status === s).length;

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Glitch in Kochi · organisers</h1>
      <form onSubmit={(e) => submit(e)} className="mt-5 flex flex-wrap gap-2">
        <input type="password" required value={key} onChange={(e) => setKey(e.target.value)} placeholder="Organiser key" aria-label="Organiser key" className={field} />
        <button disabled={busy} className={button}>
          {data ? "Refresh" : "Open"}
        </button>
      </form>
      <p role="status" className="mt-2 min-h-6 text-ink-soft">
        {message}
      </p>

      {data && (
        <>
          <form onSubmit={(e) => submit(e, { closesAt: `${closes}:59+05:30` }, "Closing time saved.")} className="mt-3 flex flex-wrap items-center gap-2">
            <label className="font-bold" htmlFor="closes">
              Board closes (IST)
            </label>
            <input id="closes" type="datetime-local" required value={closes} onChange={(e) => setCloses(e.target.value)} className={field} />
            <button disabled={busy} className={button}>
              Save
            </button>
            <button type="button" disabled={busy} onClick={() => send({ closesAt: null }, "Back to the default closing time.")} className="underline underline-offset-4">
              Use default
            </button>
          </form>
          <p className="mt-1 text-sm text-ink-soft">
            {data.open ? "Open until" : "Closed"} {when(data.closesAt)}.
          </p>

          {data.stats && <StatsTable stats={data.stats} />}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" disabled={checking || !top.length} onClick={checkTop} className={button}>
              {checking ? "Checking…" : "Check top 10"}
            </button>
            {top.some((p) => checks[p.id]) && (
              <span className="text-ink-soft" role="status">
                {tally("match")} match · {tally("mismatch")} don&apos;t match · {tally("unchecked")} can&apos;t be checked
                {tally("running") ? ` · ${tally("running")} to go` : ""}
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            Each check replays the run&apos;s recorded button presses in this browser and compares the result with the posted score. A match means the score
            came from real play of the game; it can&apos;t tell a person from a bot or a slowed-down, tool-assisted run. Watch the run to judge that.
          </p>

          <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Name or email" aria-label="Find by name or email" className={`${field} mt-6 w-full max-w-sm`} />

          <ol className="mt-4 space-y-3">
            {shown?.map((p) => (
              <li key={p.id} className={`ink-border rounded-2xl p-4 ${p.rank <= 10 ? "bg-pastel-yellow" : "bg-white"}`}>
                <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <strong className="text-xl">#{p.rank}</strong>
                  <strong className="text-lg">{p.name}</strong>
                  <strong>{p.score} points</strong>
                </p>
                <p className="mt-1 break-words">
                  {p.account} · {p.email}
                </p>
                <p className="mt-1 font-mono text-sm text-ink-soft">
                  time {clock(p.time)} (posted {clock(p.elapsed)} after starting) · deaths {p.deaths} · gems {p.gems} · chips {p.chips} · stomps {p.stomps} · {when(p.at)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {flags(p).map((f) => (
                    <span key={f} className="rounded-full border-2 border-ink px-3 text-sm font-bold">
                      {f}
                    </span>
                  ))}
                  {p.rank <= 10 && (
                    <>
                      <button type="button" disabled={checks[p.id]?.status === "running"} onClick={() => check([p.id])} className={small}>
                        Check
                      </button>
                      <button type="button" onClick={() => watch(p.id)} className={small}>
                        Watch
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => confirm(`Remove ${p.name} (${p.email})? This can't be undone and blocks the account.`) && send({ remove: p.id }, "Removed.")}
                    className="ml-auto text-sm underline underline-offset-4"
                  >
                    Remove
                  </button>
                  <CheckBadge check={checks[p.id]} />
                </div>
              </li>
            ))}
          </ol>
          {!shown?.length && <p className="mt-4">No matching entries.</p>}
        </>
      )}
      {watching && <WatchReplay replay={watching} onClose={() => setWatching(null)} />}
    </>
  );
}
