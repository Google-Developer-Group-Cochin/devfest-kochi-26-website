"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import PitchWheel, { winSound, type Entrant, type WheelHandle } from "./PitchWheel";
import { GdgLogo } from "./shapes";

type Picked = Entrant & { at: string };
type Draw = { open: boolean; pool: Entrant[]; picked: Picked[]; pitches?: Record<string, string> };

const KEY_STORE = "devfest-kochi-organiser-key";
const NOBODY = "Nobody is in the draw yet.";

const field = "ink-border rounded-full bg-white px-4 py-2";
const button = "ink-border rounded-full bg-ink px-5 py-2 font-bold text-paper transition-transform active:scale-95 disabled:opacity-50";
const small = "ink-border rounded-full bg-white px-3 py-1 text-sm font-bold transition-transform active:scale-95 disabled:opacity-50";

class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function ask(input: string, init?: RequestInit) {
  const res = await fetch(input, { cache: "no-store", ...init });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(json.error || "Couldn't reach the server.", res.status);
  return json;
}

const post = (body: unknown) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** What the organisers' own view of the draw looks like; the public one is the same without `pitches`. */
const load = (key: string): Promise<Draw> => (key ? ask("/api/pitch/organiser", post({ key })) : ask("/api/pitch"));

const when = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

/* The organiser key, kept for this tab only, so a reload on stage doesn't ask for it again. Read through
   useSyncExternalStore, so the page is the same whether or not a key is stored when it first renders. */
const keyListeners = new Set<() => void>();
const keyStore = {
  subscribe(fn: () => void) {
    keyListeners.add(fn);
    return () => void keyListeners.delete(fn);
  },
  get() {
    try {
      return sessionStorage.getItem(KEY_STORE) ?? "";
    } catch {
      return "";
    }
  },
  set(value: string) {
    try {
      if (value) sessionStorage.setItem(KEY_STORE, value);
      else sessionStorage.removeItem(KEY_STORE);
    } catch {
      // no storage: the key lasts until the page is closed
    }
    keyListeners.forEach((fn) => fn());
  },
};
const noKey = () => "";

/**
 * The big screen for the talk draw: the QR code to enter, how many are in, the wheel, and who has been picked.
 * Everyone sees it; the organiser key adds the controls.
 */
export default function PitchStage({ url, qr }: { url: string; qr: string }) {
  const wheel = useRef<WheelHandle>(null);
  const latest = useRef<Draw | null>(null); // the newest state from the server
  const hold = useRef(false); // true while the wheel must stay as it is: it is turning, or the winner is on screen
  const epoch = useRef(0); // goes up with each spin; answers to requests sent before it are then out of date
  const pendingSpin = useRef(false);
  const key = useSyncExternalStore(keyStore.subscribe, keyStore.get, noKey);
  const [view, setView] = useState<Draw | null>(null);
  const [typed, setTyped] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Picked | null>(null);
  const [burst, setBurst] = useState(0);
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const [sound, setSound] = useState(true);
  const [full, setFull] = useState(false);
  const [pitches, setPitches] = useState(false);

  const receive = useCallback((next: Draw) => {
    latest.current = next;
    if (!hold.current) setView(next);
    // "Nobody is in the draw yet" stops being true the moment somebody enters.
    setMessage((m) => (next.pool.length && m === NOBODY ? "" : m));
  }, []);

  const forgetKey = useCallback(() => keyStore.set(""), []);

  // Keep up with the draw: every few seconds, and sooner for an organiser, whose view has the pitch texts too.
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const started = epoch.current;
      try {
        const next = await load(key);
        if (alive && started === epoch.current) {
          setProblem("");
          receive(next);
        }
      } catch (error) {
        if (!alive) return;
        if (error instanceof HttpError && error.status === 401) forgetKey();
        else setProblem((error as Error).message);
      }
      if (alive) timer = setTimeout(poll, key ? 5000 : 4000);
    };
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, receive, forgetKey]);

  useEffect(() => {
    const onChange = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const dismiss = useCallback(() => {
    hold.current = false;
    setWinner(null);
    if (latest.current) setView(latest.current);
  }, []);

  useEffect(() => {
    if (!winner) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dismiss();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [winner, dismiss]);

  const send = <T = Draw,>(extra: Record<string, unknown>, withKey = key) => ask("/api/pitch/organiser", post({ key: withKey, ...extra })) as Promise<T>;

  async function act(extra: Record<string, unknown>, done: string) {
    setBusy(true);
    setMessage("");
    try {
      receive(await send(extra));
      setMessage(done);
      return true;
    } catch (error) {
      setMessage((error as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  /** The server picks; the wheel is only told where to stop. */
  async function spin(withKey = key) {
    if (busy || spinning) return;
    setBusy(true);
    setMessage("");
    epoch.current++;
    try {
      if (!latest.current?.pool.length) throw new Error(NOBODY);
      const { winner: picked, draw } = await send<{ winner: Picked; draw: Draw }>({ spin: true }, withKey);
      hold.current = true;
      setView(draw);
      latest.current = { ...draw, pool: draw.pool.filter((e) => e.id !== picked.id), picked: [...draw.picked, picked] };
      setWinner(null);
      setSpinning(true);
      const show = () => {
        setSpinning(false);
        setBusy(false);
        setWinner(picked);
        setBurst((b) => b + 1);
        if (sound) winSound();
      };
      if (wheel.current) wheel.current.spin(draw.pool.findIndex((e) => e.id === picked.id), draw.pool.length, show);
      else show();
    } catch (error) {
      setBusy(false);
      setMessage((error as Error).message);
      dismiss(); // nothing is turning: let the wheel show the draw as it is now
    }
  }

  function pressSpin() {
    if (key) spin();
    else {
      pendingSpin.current = true;
      setAsking(true);
    }
  }

  function closeAsk() {
    pendingSpin.current = false;
    setAsking(false);
    setMessage("");
  }

  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.()?.catch(() => {});
  }

  async function unlock(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const next = (await ask("/api/pitch/organiser", post({ key: typed }))) as Draw;
      keyStore.set(typed);
      setTyped("");
      receive(next);
      setAsking(false);
      setBusy(false);
      if (pendingSpin.current) {
        pendingSpin.current = false;
        // The key was only just stored, so it is passed along rather than read back from the page.
        spin(typed);
      }
    } catch (error) {
      setBusy(false);
      setMessage((error as Error).message);
    }
  }

  const count = view?.pool.length ?? 0;
  const open = view?.open ?? true;
  const unlocked = Boolean(key);

  return (
    <main id="main" className="font-any-script mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-10 lg:py-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 rounded-full py-1 pr-2 font-bold tracking-tight">
          <GdgLogo className="h-6 w-auto" />
          DevFest Kochi
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setSound((s) => !s)} aria-pressed={sound} className={small}>
            {sound ? "Sound on" : "Sound off"}
          </button>
          <button type="button" onClick={fullscreen} className={small}>
            {full ? "Exit full screen" : "Full screen"}
          </button>
          {unlocked && (
            <button type="button" onClick={forgetKey} className={small}>
              Lock
            </button>
          )}
        </div>
      </header>

      <div className="mt-6 grid items-center gap-8 lg:mt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
        <section>
          <p className="font-mono text-sm uppercase tracking-widest text-ink-soft">Pitch a talk</p>
          <h1 className="mt-2 text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.95] font-bold tracking-[-0.04em] text-balance">Got a talk in you?</h1>
          <p className="mt-4 max-w-[38ch] text-lg text-ink-soft sm:text-xl">Scan the code and tell us what you&apos;d talk about. One spin decides who gets the stage.</p>

          <div className="mt-7 flex flex-wrap items-center gap-6 sm:gap-8">
            <div className="ink-border rounded-3xl bg-white p-3 sm:p-4">
              <img src={qr} alt="QR code to enter the draw" className="h-44 w-44 sm:h-56 sm:w-56 xl:h-64 xl:w-64" />
            </div>
            <div>
              <p className="text-6xl font-bold tracking-tight tabular-nums sm:text-7xl xl:text-8xl" aria-live="polite">
                {count}
              </p>
              <p className="text-lg text-ink-soft">{count === 1 ? "pitch in the draw" : "pitches in the draw"}</p>
              <p className="mt-3">
                <span className={`ink-border inline-block rounded-full px-4 py-1 font-bold ${open && view ? "bg-pastel-green" : "bg-pastel-red"}`}>
                  {!view ? "Not connected" : open ? "Entries open" : "Entries closed"}
                </span>
              </p>
              <p className="mt-3 font-mono text-sm break-all text-ink-soft">{url.replace(/^https?:\/\//, "")}</p>
            </div>
          </div>
          {problem && (
            <p role="alert" className="ink-border mt-5 inline-block rounded-2xl bg-pastel-red px-4 py-2 font-bold">
              {problem}
            </p>
          )}
        </section>

        <section>
          <PitchWheel ref={wheel} entries={view?.pool} landed={winner} sound={sound} burst={burst} />
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={pressSpin} disabled={busy || spinning} className={`${button} px-9 py-3 text-xl`}>
              {spinning ? "Spinning…" : "Spin"}
            </button>
            {unlocked && (
              <>
                <button type="button" disabled={busy || spinning} onClick={() => act({ open: !open }, open ? "Entries are closed." : "Entries are open.")} className={small}>
                  {open ? "Close entries" : "Open entries"}
                </button>
                <button type="button" disabled={busy || spinning} onClick={() => setPitches((p) => !p)} aria-pressed={pitches} className={small}>
                  {pitches ? "Hide pitches" : "Show pitches"}
                </button>
                <button
                  type="button"
                  disabled={busy || spinning}
                  onClick={() => confirm("Clear the whole draw? Every entry and every pick is deleted.") && act({ reset: true }, "The draw is cleared.")}
                  className="text-sm underline underline-offset-4 disabled:opacity-50"
                >
                  Clear the draw
                </button>
              </>
            )}
          </div>
          <p role="status" className="mt-2 min-h-6 text-center text-ink-soft">
            {message || (!unlocked && "The organisers run the spin.")}
          </p>
        </section>
      </div>

      <section className="mt-8 grid gap-6 lg:mt-10 lg:grid-cols-2">
        <div className="ink-border rounded-3xl bg-white p-5 sm:p-6">
          <h2 className="text-xl font-bold">
            In the draw <span className="text-ink-soft">· {count}</span>
          </h2>
          {count === 0 ? (
            <p className="mt-3 text-ink-soft">Nobody yet. Scan the code to be the first.</p>
          ) : (
            <ol className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
              {view!.pool.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 border-t border-ink/15 pt-2">
                  <div className="min-w-0">
                    <p className="font-bold">{e.name}</p>
                    <p className="text-sm text-ink-soft">{e.title}</p>
                    {pitches && view?.pitches?.[e.id] && <p className="mt-1 text-sm">{view.pitches[e.id]}</p>}
                  </div>
                  {unlocked && (
                    <button
                      type="button"
                      disabled={busy || spinning}
                      onClick={() => confirm(`Remove ${e.name} from the draw?`) && act({ remove: e.id }, `${e.name} was removed.`)}
                      className="shrink-0 text-sm underline underline-offset-4 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="ink-border rounded-3xl bg-white p-5 sm:p-6">
          <h2 className="text-xl font-bold">
            Picked <span className="text-ink-soft">· {view?.picked.length ?? 0}</span>
          </h2>
          {!view?.picked.length ? (
            <p className="mt-3 text-ink-soft">No one yet.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {view.picked.map((e, i) => (
                <li key={e.id} className="flex items-start justify-between gap-3 border-t border-ink/15 pt-2">
                  <div className="min-w-0">
                    <p className="font-bold">
                      {i + 1}. {e.name}
                    </p>
                    <p className="text-sm text-ink-soft">
                      {e.title} · {when(e.at)}
                    </p>
                    {pitches && view.pitches?.[e.id] && <p className="mt-1 text-sm">{view.pitches[e.id]}</p>}
                  </div>
                  {unlocked && (
                    <button type="button" disabled={busy || spinning} onClick={() => act({ restore: e.id }, `${e.name} is back in the draw.`)} className="shrink-0 text-sm underline underline-offset-4 disabled:opacity-50">
                      Put back
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <AnimatePresence>
        {winner && (
          <motion.div
            key="winner"
            role="dialog"
            aria-modal="true"
            aria-label="The winner"
            className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={dismiss}
          >
            <motion.div
              className="ink-border w-full max-w-3xl rounded-3xl bg-paper p-8 text-center sm:p-12"
              initial={{ scale: 0.6, rotate: -4, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <p className="font-mono text-sm uppercase tracking-widest text-ink-soft">You got the stage</p>
              <p className="mt-3 text-[clamp(2.5rem,8vw,5.5rem)] leading-[0.95] font-bold tracking-[-0.04em] text-balance">{winner.name}</p>
              <p className="mt-4 text-2xl font-medium text-balance sm:text-3xl">{winner.title}</p>
              {unlocked && (
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      // The wheel keeps its last look until the new spin has its winner, so it doesn't flicker between the two.
                      setWinner(null);
                      spin();
                    }}
                    className={button}
                  >
                    Spin again
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (await act({ restore: winner.id }, `${winner.name} is back in the draw.`)) dismiss();
                    }}
                    className={small}
                  >
                    Put back in the draw
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {asking && (
        <div role="dialog" aria-modal="true" aria-label="Organiser key" className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-4" onClick={closeAsk}>
          <form onSubmit={unlock} onClick={(e) => e.stopPropagation()} className="ink-border w-full max-w-sm rounded-3xl bg-paper p-6">
            <label htmlFor="organiser-key" className="block font-bold">
              Organiser key
            </label>
            <input
              id="organiser-key"
              type="password"
              autoFocus
              required
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className={`${field} mt-2 w-full`}
            />
            {message && <p className="mt-2 text-sm font-bold text-red">{message}</p>}
            <div className="mt-4 flex gap-2">
              <button disabled={busy} className={button}>
                {busy ? "Checking…" : "Unlock"}
              </button>
              <button type="button" onClick={closeAsk} className={small}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
