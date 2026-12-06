"use client";

import { AnimatePresence } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_STAGE, type Entrant, type Picked, type Stage } from "@/lib/stage";
import PitchTalk from "./PitchTalk";
import PitchWheel, { wakeSound, winSound, type WheelHandle } from "./PitchWheel";
import { Asterisk, Brace, GdgLogo, Hash } from "./shapes";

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

const POLL_MS = 2000;

/**
 * The big screen for the talk draw: the QR code to enter, how many are in, the wheel, and then the one person it
 * picks, full screen over the backdrop photo with their pitch timer. It has no controls of its own: it follows what an organiser does on /pitch/admin, so nobody has
 * to type a key in front of the hall.
 */
export default function PitchStage() {
  const wheel = useRef<WheelHandle>(null);
  const latest = useRef<Draw | null>(null);
  const played = useRef<number | null>(null); // the last spin this screen has turned the wheel for
  const turning = useRef(false);
  const [draw, setDraw] = useState<Draw | null>(null);
  const [shownSeq, setShownSeq] = useState<number | null>(null); // the spin whose winner the screen may show
  const [spinning, setSpinning] = useState(false);
  const [frozen, setFrozen] = useState<Entrant[]>([]); // the wheel while it turns, whatever arrives meanwhile
  const [burst, setBurst] = useState(0);
  const [offset, setOffset] = useState(0); // server clock minus this one
  const [problem, setProblem] = useState("");
  const sound = true;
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
      winSound();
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
    // Sound only starts after the page is clicked; the first click anywhere (Full screen, say) switches it on.
    addEventListener("pointerdown", wakeSound, { once: true });
    addEventListener("keydown", wakeSound, { once: true });
    return () => {
      removeEventListener("pointerdown", wakeSound);
      removeEventListener("keydown", wakeSound);
    };
  }, []);

  const stage = draw?.stage ?? EMPTY_STAGE;
  // The winner card is up once the wheel has stopped on them, until the organiser presses Done.
  const winner = !spinning && stage.winner && shownSeq === stage.seq ? stage.winner : null;
  // While it turns, and while the winner is up, the wheel keeps everyone who was in that spin.
  const wheelEntries = spinning ? frozen : winner ? stage.pool : (draw?.pool ?? []);
  // While it turns and while the winner is up, the count stays as it was for that spin, so it can't give the winner away.
  const count = spinning || winner ? stage.pool.length : (draw?.pool.length ?? 0);
  const open = draw?.open ?? true;
  const speaker = draw?.picked[0] ?? null; // only one person speaks

  const status = !draw ? "Connecting…" : spinning ? "Spinning…" : winner ? winner.name : speaker ? `${speaker.name} got the stage` : open ? "Ready" : "Entries closed";

  return (
    <main
      id="main"
      className="font-any-script relative grid min-h-svh items-center overflow-hidden bg-paper px-[5vw] py-[5vh] [background-image:radial-gradient(rgb(30_30_30/0.13)_1.5px,transparent_1.5px)] [background-size:28px_28px]"
    >
      {/* Stickers, as on the rest of the site. */}
      <div aria-hidden className="ink-border absolute top-[8vh] left-[44vw] grid h-[9vh] w-[9vh] -rotate-12 place-items-center rounded-full bg-halftone-red max-lg:hidden">
        <Asterisk size={40} className="h-1/2 w-1/2 text-ink" />
      </div>
      <div aria-hidden className="ink-border absolute bottom-[10vh] left-[40vw] grid h-[8vh] w-[8vh] rotate-12 place-items-center rounded-[28%] bg-halftone-green max-lg:hidden">
        <Hash size={40} className="h-1/2 w-1/2 text-ink" />
      </div>

      <div className="relative grid items-center gap-[4vh] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-[4vw]">
        <section>
          <p className="ink-border inline-flex items-center gap-2.5 rounded-full bg-white py-1.5 pr-5 pl-3 text-[clamp(1rem,1.4vw,1.4rem)] font-bold tracking-tight">
            <GdgLogo className="h-[1.2em] w-auto" />
            DevFest Kochi
          </p>
          <h1 className="mt-[4vh] text-[clamp(3rem,6.2vw,7rem)] leading-[0.95] font-bold tracking-[-0.045em] text-balance">
            <Brace side="left" className="inline h-[0.9em] w-auto align-[-0.08em] text-yellow" /> Who gets the stage? <Brace side="right" className="inline h-[0.9em] w-auto align-[-0.08em] text-yellow" />
          </h1>
          <p className="mt-[3vh] max-w-[30ch] text-[clamp(1.1rem,1.9vw,2rem)] text-ink-soft">One spin, totally random. The winner pitches their talk at 4:10.</p>
          <p className="ink-border mt-[4vh] inline-flex overflow-hidden rounded-full bg-white text-[clamp(1rem,1.6vw,1.6rem)] font-bold" aria-live="polite">
            <span className="px-5 py-1.5 tabular-nums">
              {count} {count === 1 ? "pitch" : "pitches"}
            </span>
            <span className="max-w-[24ch] truncate border-l-2 border-ink bg-halftone-yellow px-5 py-1.5">{status}</span>
          </p>
          {problem && (
            <p role="alert" className="ink-border mt-5 block w-fit rounded-2xl bg-pastel-red px-4 py-2 font-bold">
              {problem}
            </p>
          )}
        </section>

        <section>
          <PitchWheel ref={wheel} entries={wheelEntries} landed={winner} sound={sound} burst={burst} />
        </section>
      </div>

      <AnimatePresence>
        {winner && <PitchTalk key={`winner-${stage.seq}`} winner={winner} timer={stage.timer} offset={offset} sound={sound} backdrop={backdrop} />}
      </AnimatePresence>
    </main>
  );
}
