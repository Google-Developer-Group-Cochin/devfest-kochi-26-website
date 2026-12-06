"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_STAGE, type Entrant, type Picked, type Stage } from "@/lib/stage";
import StageTimer from "./PitchTimer";
import PitchWheel, { wakeSound, winSound, type WheelHandle } from "./PitchWheel";
import { GdgLogo } from "./shapes";

type Draw = { open: boolean; pool: Entrant[]; picked: Picked[]; stage: Stage; now: number };

/** The photo behind the talk: drop one of these into public/pitch/. Without one the talk gets a drawn backdrop. */
const BACKDROPS = ["/pitch/stage-bg.jpg", "/pitch/stage-bg.png", "/pitch/stage-bg.webp"];

/** The first backdrop photo that loads, or null while looking and when there is none. */
function useBackdrop() {
  const [found, setFound] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const tryAt = (i: number) => {
      if (i >= BACKDROPS.length) return;
      const img = new Image();
      img.onload = () => alive && setFound(BACKDROPS[i]);
      img.onerror = () => alive && tryAt(i + 1);
      img.src = BACKDROPS[i];
    };
    tryAt(0);
    return () => {
      alive = false;
    };
  }, []);
  return found;
}

const small = "ink-border rounded-full bg-white px-3 py-1 text-sm font-bold transition-transform active:scale-95 disabled:opacity-50";
const POLL_MS = 2000;

/**
 * The big screen for the talk draw: the QR code to enter, how many are in, the wheel, and then the one person it
 * picks, full screen over the backdrop photo with their pitch timer. It has no controls of its own: it follows what an organiser does on /pitch/admin, so nobody has
 * to type a key in front of the hall.
 */
export default function PitchStage({ url, qr }: { url: string; qr: string }) {
  const wheel = useRef<WheelHandle>(null);
  const latest = useRef<Draw | null>(null);
  const played = useRef<number | null>(null); // the last spin this screen has turned the wheel for
  const turning = useRef(false);
  const soundOn = useRef(true);
  const [draw, setDraw] = useState<Draw | null>(null);
  const [shownSeq, setShownSeq] = useState<number | null>(null); // the spin whose winner the screen may show
  const [spinning, setSpinning] = useState(false);
  const [frozen, setFrozen] = useState<Entrant[]>([]); // the wheel while it turns, whatever arrives meanwhile
  const [burst, setBurst] = useState(0);
  const [offset, setOffset] = useState(0); // server clock minus this one
  const [problem, setProblem] = useState("");
  const [sound, setSound] = useState(true);
  const [full, setFull] = useState(false);
  const backdrop = useBackdrop();

  /** Turns the wheel when the organiser has spun since this screen last looked. */
  const play = useCallback(function play(next: Draw) {
    if (turning.current) return; // finish this spin first; the next one is picked up when it ends
    const stage = next.stage;
    // The first look, or a spin with nobody left on stage: show things as they are, without turning.
    if (played.current === null || (stage.seq > played.current && !stage.winner)) {
      played.current = stage.seq;
      setShownSeq(stage.seq);
      return;
    }
    if (stage.seq <= played.current || !stage.winner) return;
    const seq = stage.seq;
    const winner = stage.winner;
    const index = stage.pool.findIndex((e) => e.id === winner.id);
    turning.current = true;
    setFrozen(stage.pool);
    setSpinning(true);
    const end = () => {
      turning.current = false;
      played.current = seq;
      setSpinning(false);
      setShownSeq(seq);
      setBurst((b) => b + 1);
      if (soundOn.current) winSound();
      // The organiser may have spun again while it turned.
      if (latest.current) play(latest.current);
    };
    if (index < 0 || !wheel.current) end();
    else wheel.current.spin(index, stage.pool.length, end);
  }, []);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const res = await fetch("/api/pitch", { cache: "no-store" });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Couldn't reach the server.");
        if (alive) {
          const next = { ...(json as Draw), stage: (json as Draw).stage ?? EMPTY_STAGE };
          latest.current = next;
          setProblem("");
          setOffset(next.now - Date.now());
          setDraw(next);
          play(next);
        }
      } catch (error) {
        if (alive) setProblem((error as Error).message);
      }
      if (alive) timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [play]);

  useEffect(() => {
    const onChange = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    // Sound only starts after the page is clicked; the first click anywhere (Full screen, say) switches it on.
    addEventListener("pointerdown", wakeSound, { once: true });
    addEventListener("keydown", wakeSound, { once: true });
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      removeEventListener("pointerdown", wakeSound);
      removeEventListener("keydown", wakeSound);
    };
  }, []);

  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.()?.catch(() => {});
  }

  function toggleSound() {
    soundOn.current = !sound;
    setSound(!sound);
  }

  const stage = draw?.stage ?? EMPTY_STAGE;
  // The winner card is up once the wheel has stopped on them, until the organiser presses Done.
  const winner = !spinning && stage.winner && shownSeq === stage.seq ? stage.winner : null;
  // While it turns, and while the winner is up, the wheel keeps everyone who was in that spin.
  const wheelEntries = spinning ? frozen : winner ? stage.pool : (draw?.pool ?? []);
  const count = draw?.pool.length ?? 0;
  const open = draw?.open ?? true;
  const speaker = draw?.picked[0] ?? null; // only one person speaks

  return (
    <main id="main" className="font-any-script mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-10 lg:py-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 rounded-full py-1 pr-2 font-bold tracking-tight">
          <GdgLogo className="h-6 w-auto" />
          DevFest Kochi
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={toggleSound} aria-pressed={sound} className={small}>
            {sound ? "Sound on" : "Sound off"}
          </button>
          <button type="button" onClick={fullscreen} className={small}>
            {full ? "Exit full screen" : "Full screen"}
          </button>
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
                <span className={`ink-border inline-block rounded-full px-4 py-1 font-bold ${open && draw ? "bg-pastel-green" : "bg-pastel-red"}`}>
                  {!draw ? "Not connected" : open ? "Entries open" : "Entries closed"}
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
          <PitchWheel ref={wheel} entries={wheelEntries} landed={winner} sound={sound} burst={burst} />
          <p role="status" className="mt-4 min-h-7 text-center text-lg text-ink-soft">
            {spinning ? "Spinning…" : speaker && !winner ? `${speaker.name} got the stage. Thanks, everyone!` : count ? "One spin picks the speaker. Stay tuned." : "Scan the code to be the first in."}
          </p>
        </section>
      </div>

      <section className="ink-border mt-8 rounded-3xl bg-white p-5 sm:p-6 lg:mt-10">
        <h2 className="text-xl font-bold">
          In the draw <span className="text-ink-soft">· {count}</span>
        </h2>
        {count === 0 ? (
          <p className="mt-3 text-ink-soft">Nobody yet. Scan the code to be the first.</p>
        ) : (
          <ol className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
            {draw!.pool.map((e) => (
              <li key={e.id} className="border-t border-ink/15 pt-2">
                <p className="font-bold">{e.name}</p>
                <p className="text-sm text-ink-soft">{e.title}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <AnimatePresence>
        {winner && (
          <motion.div
            key={`winner-${stage.seq}`}
            role="dialog"
            aria-modal="true"
            aria-label={`On stage: ${winner.name}`}
            className="fixed inset-0 z-50 overflow-hidden bg-ink text-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 1, duration: 0.6 } }}
            exit={{ opacity: 0 }}
          >
            {backdrop ? (
              <motion.div
                aria-hidden
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${backdrop})` }}
                initial={{ scale: 1.12 }}
                animate={{ scale: 1 }}
                transition={{ duration: 14, ease: "easeOut" }}
              />
            ) : (
              <div aria-hidden className="absolute inset-0">
                <div className="absolute -top-[20vh] -left-[10vw] h-[70vh] w-[70vh] rounded-full bg-blue/40 blur-3xl" />
                <div className="absolute top-[30vh] -right-[15vw] h-[80vh] w-[80vh] rounded-full bg-red/30 blur-3xl" />
                <div className="absolute -bottom-[30vh] left-[30vw] h-[60vh] w-[60vh] rounded-full bg-yellow/30 blur-3xl" />
                <img src="/kochi/cheenavala.svg" alt="" className="absolute right-[3vw] bottom-0 w-[min(55vw,900px)] opacity-[0.12] invert" />
              </div>
            )}
            {/* Keeps the words readable over any photo. */}
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/75 to-ink/25" />

            <div className="relative flex h-full flex-col px-[6vw] py-[5vh]">
              <div className="flex items-center justify-between gap-4">
                <p className="flex items-center gap-3 text-xl font-bold tracking-tight">
                  <GdgLogo className="h-7 w-auto" />
                  DevFest Kochi
                </p>
                <p className="rounded-full border-2 border-white/70 px-4 py-1 font-mono text-sm uppercase tracking-widest">Pitch a talk</p>
              </div>

              <div className="mt-auto grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
                <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.2, type: "spring", stiffness: 160, damping: 20 }}>
                  <p className="inline-block rounded-full bg-yellow px-4 py-1 font-mono text-sm font-bold uppercase tracking-widest text-ink">{stage.timer ? "Now pitching" : "You got the stage"}</p>
                  <p className="mt-5 text-[clamp(3rem,9vw,9rem)] leading-[0.9] font-bold tracking-[-0.045em] text-balance">{winner.name}</p>
                  <p className="mt-5 max-w-[30ch] text-[clamp(1.5rem,3vw,2.75rem)] leading-tight font-medium text-balance text-white/85">{winner.title}</p>
                </motion.div>
                <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.4, type: "spring", stiffness: 160, damping: 20 }}>
                  <StageTimer timer={stage.timer} offset={offset} sound={sound} />
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
