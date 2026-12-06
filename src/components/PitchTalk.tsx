"use client";

import { motion } from "motion/react";
import type { Picked, Timer } from "@/lib/stage";
import StageTimer from "./PitchTimer";
import { Asterisk, Brace, Cloud, GdgLogo, Globe, Hash } from "./shapes";

const spring = { type: "spring", stiffness: 200, damping: 20 } as const;

/** The brand stickers that float around the edges when there is no photo: one per track, in the site's colours. */
const STICKERS = [
  { Icon: Asterisk, bg: "bg-halftone-red", shape: "rounded-full", at: "top-[14vh] left-[5vw]", size: "h-[15vh] w-[15vh]", rotate: -12 },
  { Icon: Cloud, bg: "bg-halftone-blue", shape: "rounded-[28%]", at: "top-[17vh] right-[6vw]", size: "h-[18vh] w-[18vh]", rotate: 10 },
  { Icon: Hash, bg: "bg-halftone-green", shape: "rounded-[28%]", at: "bottom-[30vh] right-[3vw]", size: "h-[13vh] w-[13vh]", rotate: -8 },
  { Icon: Globe, bg: "bg-halftone-yellow", shape: "rounded-full", at: "bottom-[34vh] left-[3vw]", size: "h-[12vh] w-[12vh]", rotate: 14 },
];

/**
 * The big screen while the picked person has the stage: their name between the site's braces, their talk title and the
 * pitch timer. Over the organisers' photo when there is one, otherwise on paper with the track stickers.
 */
export default function PitchTalk({ winner, timer, offset, sound, backdrop }: { winner: Picked; timer: Timer | null; offset: number; sound: boolean; backdrop: string | null }) {
  const photo = Boolean(backdrop);
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`On stage: ${winner.name}`}
      className={`fixed inset-0 z-50 overflow-hidden ${photo ? "bg-ink text-white" : "bg-paper text-ink"}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { delay: 1, duration: 0.5 } }}
      exit={{ opacity: 0 }}
    >
      {photo ? (
        <>
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${backdrop})` }}
            initial={{ scale: 1.12 }}
            animate={{ scale: 1 }}
            transition={{ duration: 14, ease: "easeOut" }}
          />
          {/* Keeps the name readable over any photo. */}
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(30_30_30/0.55),rgb(30_30_30/0.85))]" />
        </>
      ) : (
        <div aria-hidden className="absolute inset-0">
          <div className="absolute inset-0 [background-image:radial-gradient(rgb(30_30_30/0.13)_1.5px,transparent_1.5px)] [background-size:28px_28px]" />
          {STICKERS.map(({ Icon, bg, shape, at, size, rotate }, i) => (
            <motion.div
              key={i}
              className={`ink-border absolute grid place-items-center ${bg} ${shape} ${at} ${size}`}
              initial={{ scale: 0, rotate: rotate * 3 }}
              animate={{ scale: 1, rotate, y: [0, -14, 0] }}
              transition={{ scale: { ...spring, delay: 1.3 + i * 0.1 }, rotate: { ...spring, delay: 1.3 + i * 0.1 }, y: { duration: 5 + i, repeat: Infinity, ease: "easeInOut", delay: 2 } }}
            >
              <Icon size={64} className="h-1/2 w-1/2 text-ink" />
            </motion.div>
          ))}
        </div>
      )}

      <div className="relative flex h-full flex-col px-[5vw] py-[4.5vh]">
        <div className="flex items-center justify-between gap-4 text-[clamp(1rem,1.4vw,1.4rem)]">
          <p className="ink-border flex items-center gap-2.5 rounded-full bg-white py-1.5 pr-5 pl-3 font-bold tracking-tight text-ink">
            <GdgLogo className="h-[1.2em] w-auto" />
            DevFest Kochi
          </p>
          <p className="ink-border flex overflow-hidden rounded-full bg-white font-bold text-ink">
            <span className="px-5 py-1.5">Pitch a talk</span>
            <span className="border-l-2 border-ink bg-yellow px-5 py-1.5">Live</span>
          </p>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <motion.p
            className="ink-border rounded-full bg-ink px-5 py-1.5 font-mono text-[clamp(0.9rem,1.2vw,1.2rem)] font-bold uppercase tracking-widest text-paper"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ ...spring, delay: 1.1 }}
          >
            {timer ? "Now pitching" : "The wheel picked"}
          </motion.p>

          <h2 className="mt-[2.5vh] flex max-w-full items-center gap-[0.06em] text-[clamp(3rem,min(9vw,15vh),10rem)] leading-[0.95] font-bold tracking-[-0.045em]">
            <motion.span aria-hidden initial={{ x: -80, opacity: 0, rotate: -12 }} animate={{ x: 0, opacity: 1, rotate: 0 }} transition={{ ...spring, delay: 1.2 }}>
              <Brace side="left" className="h-[1.1em] w-auto text-yellow" />
            </motion.span>
            <motion.span className="min-w-0 px-[0.05em] pb-[0.06em] text-balance" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...spring, delay: 1.3 }}>
              {winner.name}
            </motion.span>
            <motion.span aria-hidden initial={{ x: 80, opacity: 0, rotate: 12 }} animate={{ x: 0, opacity: 1, rotate: 0 }} transition={{ ...spring, delay: 1.2 }}>
              <Brace side="right" className="h-[1.1em] w-auto text-yellow" />
            </motion.span>
          </h2>

          <motion.p
            className="ink-border mt-[2.5vh] max-w-[min(80vw,60rem)] rounded-[1.75rem] bg-white px-7 py-3 text-[clamp(1.25rem,2.4vw,2.5rem)] leading-tight font-bold text-balance text-ink"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ ...spring, delay: 1.45 }}
          >
            {winner.title}
          </motion.p>
        </div>

        <motion.div className="mx-auto w-full max-w-5xl" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...spring, delay: 1.6 }}>
          <StageTimer timer={timer} offset={offset} sound={sound} />
        </motion.div>
      </div>
    </motion.div>
  );
}
