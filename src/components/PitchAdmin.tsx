"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EMPTY_STAGE, PITCH_MAX, PITCH_MIN, SPIN_MS, type Entrant, type Picked, type Stage, type TimerAction } from "@/lib/stage";
import { clock, timerState, useServerNow } from "./PitchTimer";
import { GdgLogo } from "./shapes";

type Draw = { open: boolean; pool: Entrant[]; picked: Picked[]; stage: Stage; now: number; pitches: Record<string, string> };

const KEY_STORE = "devfest-kochi-pitch-admin-key";
const LENGTH_STORE = "devfest-kochi-pitch-length";
const CHOICES = [60, 120, 180]; // the quick picks for how long a pitch is, in seconds
const POLL_MS = 2000;

const card = "ink-border rounded-3xl bg-white p-5";
const big = "ink-border w-full rounded-full px-6 py-4 text-xl font-bold transition-transform active:scale-95 disabled:opacity-50";
const pill = "ink-border rounded-full bg-white px-4 py-2 font-bold transition-transform active:scale-95 disabled:opacity-50";
const link = "shrink-0 text-sm underline underline-offset-4 disabled:opacity-50";

const store = {
  get(name: string) {
    try {
      return localStorage.getItem(name) ?? "";
    } catch {
      return "";
    }
  },
  set(name: string, value: string) {
    try {
      if (value) localStorage.setItem(name, value);
      else localStorage.removeItem(name);
    } catch {
      // not remembered: fine
    }
  },
};

class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function send(body: Record<string, unknown>): Promise<Draw> {
  const res = await fetch("/api/pitch/organiser", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(json.error || "Couldn't reach the server.", res.status);
  return json as Draw;
}

/** How long the next pitch gets: three quick picks or any time typed in. */
function LengthPicker({ value, onChange }: { value: number; onChange: (seconds: number) => void }) {
  const [custom, setCustom] = useState(() => !CHOICES.includes(value));
  const [typed, setTyped] = useState(() => ({ m: String(Math.floor(value / 60)), s: String(value % 60) }));
  const fromTyped = (t: { m: string; s: string }) => Math.round((Number(t.m) || 0) * 60 + (Number(t.s) || 0));
  const type = (t: { m: string; s: string }) => {
    setTyped(t);
    onChange(fromTyped(t));
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Pitch length">
        {CHOICES.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={!custom && value === c}
            onClick={() => {
              setCustom(false);
              onChange(c);
            }}
            className={`${pill} ${!custom && value === c ? "bg-ink! text-paper" : ""}`}
          >
            {c / 60} min
          </button>
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={custom}
          onClick={() => {
            setCustom(true);
            onChange(fromTyped(typed));
          }}
          className={`${pill} ${custom ? "bg-ink! text-paper" : ""}`}
        >
          Custom
        </button>
      </div>
      {custom && (
        <div className="mt-3 flex items-center gap-2">
          <input
            aria-label="Minutes"
            type="number"
            inputMode="numeric"
            min={0}
            max={30}
            value={typed.m}
            onChange={(e) => type({ ...typed, m: e.target.value })}
            className="ink-border w-20 rounded-full bg-white px-3 py-2 text-center text-lg font-bold tabular-nums"
          />
          <span className="font-bold">min</span>
          <input
            aria-label="Seconds"
            type="number"
            inputMode="numeric"
            min={0}
            max={59}
            step={5}
            value={typed.s}
            onChange={(e) => type({ ...typed, s: e.target.value })}
            className="ink-border w-20 rounded-full bg-white px-3 py-2 text-center text-lg font-bold tabular-nums"
          />
          <span className="font-bold">s</span>
        </div>
      )}
    </div>
  );
}

/**
 * The organisers' remote for the talk draw, on a phone: spin for the one speaker, run their pitch timer, open and close entries, read
 * the pitches, remove or put back entries. The big screen (/pitch) follows within a couple of seconds.
 */
export default function PitchAdmin() {
  const [key, setKey] = useState("");
  const [ready, setReady] = useState(false);
  const [typedKey, setTypedKey] = useState("");
  const [draw, setDraw] = useState<Draw | null>(null);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const [length, setLength] = useState(CHOICES[0]);
  const [pitches, setPitches] = useState(false);

  // Read what this phone remembers once it is in the browser.
  useEffect(() => {
    const saved = store.get(KEY_STORE);
    const n = Number(store.get(LENGTH_STORE));
    const timer = setTimeout(() => {
      setKey(saved);
      if (n >= PITCH_MIN && n <= PITCH_MAX) setLength(n);
      setReady(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const receive = useCallback((next: Draw) => {
    setDraw({ ...next, stage: next.stage ?? EMPTY_STAGE });
    setOffset(next.now - Date.now());
    setProblem("");
  }, []);

  const lock = useCallback(() => {
    store.set(KEY_STORE, "");
    setKey("");
    setDraw(null);
  }, []);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await send({ key });
        if (alive) receive(next);
      } catch (error) {
        if (!alive) return;
        if (error instanceof HttpError && error.status === 401) return lock();
        setProblem((error as Error).message);
      }
      if (alive) timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, receive, lock]);

  async function unlock(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      receive(await send({ key: typedKey }));
      store.set(KEY_STORE, typedKey);
      setKey(typedKey);
      setTypedKey("");
    } catch (error) {
      setMessage((error as Error).message);
    }
    setBusy(false);
  }

  async function act(extra: Record<string, unknown>, done = "") {
    setBusy(true);
    setMessage("");
    try {
      receive(await send({ key, ...extra }));
      setMessage(done);
    } catch (error) {
      setMessage((error as Error).message);
    }
    setBusy(false);
  }

  const timerAct = (timer: TimerAction, done = "") => act({ timer }, done);

  function start() {
    store.set(LENGTH_STORE, String(length));
    timerAct({ do: "start", length });
  }

  const stage = draw?.stage ?? EMPTY_STAGE;
  const ticking = Boolean(stage.timer && stage.timer.endsAt !== null) || Boolean(stage.winner);
  const now = useServerNow(offset, ticking);
  const t = timerState(stage.timer, now);
  // The screen turns the wheel for a few seconds after a spin (plus up to one poll to notice it).
  const turning = stage.winner ? now - Date.parse(stage.winner.at) < SPIN_MS + POLL_MS : false;
  const lengthOk = length >= PITCH_MIN && length <= PITCH_MAX;
  const count = draw?.pool.length ?? 0;
  // Only one person speaks: once someone is picked, the wheel waits until they are put back or removed.
  const speaker = draw?.picked[0] ?? null;

  if (!ready) return null;

  if (!key) {
    return (
      <main id="main" className="mx-auto max-w-md px-4 py-10">
        <Link href="/" className="flex w-fit items-center gap-2 rounded-full py-1 pr-2 font-bold tracking-tight">
          <GdgLogo className="h-6 w-auto" />
          DevFest Kochi
        </Link>
        <h1 className="mt-8 text-4xl font-bold tracking-[-0.03em]">Talk draw admin</h1>
        <p className="mt-2 text-ink-soft">Runs the big screen at /pitch from this phone.</p>
        <form onSubmit={unlock} className="mt-6">
          <label htmlFor="organiser-key" className="block font-bold">
            Organiser key
          </label>
          <input
            id="organiser-key"
            type="password"
            required
            autoComplete="current-password"
            value={typedKey}
            onChange={(e) => setTypedKey(e.target.value)}
            className="ink-border mt-2 w-full rounded-full bg-white px-4 py-3 text-lg"
          />
          {message && <p className="mt-2 font-bold text-red">{message}</p>}
          <button disabled={busy} className={`${big} mt-4 bg-ink text-paper`}>
            {busy ? "Checking…" : "Unlock"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main id="main" className="font-any-script mx-auto max-w-md space-y-4 px-4 py-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-soft">Talk draw admin</p>
          <p className="text-lg font-bold">
            {count} in the draw · {speaker ? "speaker picked" : "no speaker yet"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/pitch" target="_blank" className="ink-border rounded-full bg-white px-3 py-1 text-sm font-bold">
            Screen
          </Link>
          <button type="button" onClick={lock} className="ink-border rounded-full bg-white px-3 py-1 text-sm font-bold">
            Lock
          </button>
        </div>
      </header>

      {problem && <p className="ink-border rounded-2xl bg-pastel-red px-4 py-2 font-bold">{problem}</p>}

      <section className={`${card} ${stage.winner ? "bg-pastel-yellow!" : ""}`}>
        {!stage.winner && speaker ? (
          <>
            <p className="font-mono text-xs uppercase tracking-widest text-ink-soft">The speaker</p>
            <p className="mt-1 text-3xl leading-tight font-bold">{speaker.name}</p>
            <p className="mt-1 text-lg">{speaker.title}</p>
            <p className="mt-3 text-ink-soft">Their talk is over. Only one person speaks, so the wheel is done.</p>
            <button type="button" disabled={busy} onClick={() => confirm(`Put ${speaker.name} back and spin again?`) && act({ restore: speaker.id }, `${speaker.name} is back in the draw.`)} className={`${pill} mt-4`}>
              Put back in the draw
            </button>
          </>
        ) : !stage.winner ? (
          <>
            <h2 className="text-xl font-bold">Pick the speaker</h2>
            <p className="mt-1 text-ink-soft">{count ? "One spin picks one person at random, and the wheel turns on the big screen." : "Nobody is in the draw yet."}</p>
            <button type="button" disabled={busy || !count} onClick={() => confirm("Spin now? Only one person gets picked.") && act({ spin: true })} className={`${big} mt-4 bg-ink text-paper`}>
              Spin the wheel
            </button>
          </>
        ) : (
          <>
            <p className="font-mono text-xs uppercase tracking-widest text-ink-soft">{turning ? "Spinning on the screen…" : "On stage"}</p>
            <p className="mt-1 text-3xl leading-tight font-bold">{stage.winner.name}</p>
            <p className="mt-1 text-lg">{stage.winner.title}</p>
            {draw?.pitches[stage.winner.id] && <p className="mt-3 rounded-2xl bg-white/70 p-3 text-sm">{draw.pitches[stage.winner.id]}</p>}

            {t.phase === "waiting" ? (
              <div className="mt-5">
                <p className="mb-2 font-bold">How long do they get?</p>
                <LengthPicker value={length} onChange={setLength} />
                {!lengthOk && <p className="mt-2 text-sm font-bold text-red">Pick between 15 seconds and 30 minutes.</p>}
                <button type="button" disabled={busy || !lengthOk} onClick={start} className={`${big} mt-4 bg-green text-white`}>
                  Start the pitch · {clock(length)}
                </button>
              </div>
            ) : (
              <div className="mt-5 text-center">
                <p className={`text-7xl font-bold tracking-tight tabular-nums ${t.phase === "over" || t.left <= 15 ? "text-red" : ""}`}>{t.phase === "over" ? "Time!" : clock(t.left)}</p>
                <p className="mt-1 text-ink-soft">{t.phase === "over" ? "Time is up" : t.phase === "paused" ? "Paused" : "Pitching now"}</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {t.phase !== "over" && (
                    <button type="button" disabled={busy} onClick={() => timerAct({ do: t.phase === "running" ? "pause" : "resume" })} className={pill}>
                      {t.phase === "running" ? "Pause" : "Resume"}
                    </button>
                  )}
                  <button type="button" disabled={busy} onClick={() => timerAct({ do: "more", seconds: 30 })} className={`${pill} ${t.phase === "over" ? "col-span-2" : ""}`}>
                    +30 s
                  </button>
                </div>
              </div>
            )}

            <button type="button" disabled={busy} onClick={() => confirm("End the talk and take it off the big screen?") && timerAct({ do: "done" }, "The talk is over.")} className={`${big} mt-4 bg-ink text-paper`}>
              Done: end the talk
            </button>
            <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2">
              <button
                type="button"
                disabled={busy || !count}
                onClick={() => confirm(`${stage.winner!.name} isn't here? They leave the draw and the wheel picks someone else.`) && act({ skip: stage.winner!.id }, "Picking someone else…")}
                className={link}
              >
                Not here? Pick someone else
              </button>
              <button type="button" disabled={busy} onClick={() => act({ restore: stage.winner!.id }, `${stage.winner!.name} is back in the draw.`)} className={link}>
                Put back in the draw
              </button>
            </div>
          </>
        )}
      </section>

      <p role="status" className="min-h-6 text-center text-ink-soft">
        {message}
      </p>

      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Entries</h2>
            <p className={`mt-1 inline-block rounded-full px-3 text-sm font-bold ${draw?.open ? "bg-pastel-green" : "bg-pastel-red"}`}>{draw?.open ? "Open" : "Closed"}</p>
          </div>
          <button type="button" disabled={busy || !draw} onClick={() => act({ open: !draw?.open }, draw?.open ? "Entries are closed." : "Entries are open.")} className={pill}>
            {draw?.open ? "Close entries" : "Open entries"}
          </button>
        </div>
      </section>

      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            In the draw <span className="text-ink-soft">· {count}</span>
          </h2>
          <button type="button" onClick={() => setPitches((p) => !p)} aria-pressed={pitches} className={link}>
            {pitches ? "Hide pitches" : "Show pitches"}
          </button>
        </div>
        {count === 0 ? (
          <p className="mt-3 text-ink-soft">Nobody yet.</p>
        ) : (
          <ol className="mt-3 space-y-2">
            {draw!.pool.map((e) => (
              <li key={e.id} className="flex items-start justify-between gap-3 border-t border-ink/15 pt-2">
                <div className="min-w-0">
                  <p className="font-bold">{e.name}</p>
                  <p className="text-sm text-ink-soft">{e.title}</p>
                  {pitches && draw?.pitches[e.id] && <p className="mt-1 text-sm">{draw.pitches[e.id]}</p>}
                </div>
                <button type="button" disabled={busy} onClick={() => confirm(`Remove ${e.name} from the draw?`) && act({ remove: e.id }, `${e.name} was removed.`)} className={link}>
                  Remove
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="pb-6 text-center">
        <button
          type="button"
          disabled={busy}
          onClick={() => confirm("Clear the whole draw? Every entry and the pick are deleted.") && act({ reset: true }, "The draw is cleared.")}
          className="text-sm text-red underline underline-offset-4 disabled:opacity-50"
        >
          Clear the draw
        </button>
      </div>
    </main>
  );
}
