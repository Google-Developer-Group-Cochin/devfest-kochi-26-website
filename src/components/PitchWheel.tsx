"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { landing, sliceAt } from "@/lib/wheel";

export type Entrant = { id: string; name: string; title: string };
export type WheelHandle = { spin: (index: number, count: number, done: () => void) => void };

const INK = "#1e1e1e";
const SOFT = "#5f6368";
/** The site's pastels and halftones, so the wheel looks like the rest of DevFest Kochi. */
const COLORS = ["#c3ecf6", "#ffd427", "#ccf6c5", "#ff7daf", "#57caff", "#ffe7a5", "#5cdb6d", "#f8d8d8"];
const CONFETTI = ["#4285f4", "#f9ab00", "#34a853", "#ea4335", "#57caff", "#ffd427", "#5cdb6d", "#ff7daf"];
const SIZE = 600; // viewBox units; everything scales with the wheel
const MID = SIZE / 2;
const RADIUS = 284;
const HUB = 96;
/** Up to this many slices there is room for names on the wheel; with more, the hub shows them as it turns. */
const LABELLED = 20;
const SPIN_SECONDS = 7.5;
const NONE: Entrant[] = [];

const point = (degrees: number) => {
  const a = ((degrees - 90) * Math.PI) / 180; // clockwise from the top
  return `${(MID + RADIUS * Math.cos(a)).toFixed(2)} ${(MID + RADIUS * Math.sin(a)).toFixed(2)}`;
};
const wedge = (from: number, to: number) => `M${MID} ${MID}L${point(from)}A${RADIUS} ${RADIUS} 0 0 1 ${point(to)}Z`;
const FULL = `M${MID - RADIUS} ${MID}a${RADIUS} ${RADIUS} 0 1 0 ${RADIUS * 2} 0a${RADIUS} ${RADIUS} 0 1 0 ${-RADIUS * 2} 0Z`;

/** The longest form of a name that fits along a slice. */
function fitName(name: string, size: number, room: number) {
  const fits = (text: string) => text.length * size * 0.58 <= room;
  if (fits(name)) return name;
  const parts = name.split(" ");
  const first = parts[0];
  const initial = parts.length > 1 ? `${first} ${parts[parts.length - 1][0]}.` : first;
  if (fits(initial)) return initial;
  return `${first.slice(0, Math.max(1, Math.floor(room / (size * 0.58)) - 1))}…`;
}

/** A name in at most two lines, sized to sit inside the hub. */
function hubName(name: string) {
  const words = name.split(" ");
  let lines = [name];
  if (words.length > 1 && name.length > 9) {
    // Break where the two halves are closest in length.
    let best = 1;
    for (let i = 1; i < words.length; i++) {
      if (Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length) < Math.abs(words.slice(0, best).join(" ").length - words.slice(best).join(" ").length)) best = i;
    }
    lines = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
  }
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.max(13, Math.min(34, HUB * 1.75 / (longest * 0.58)));
  return { lines: lines.map((l) => (l.length * size * 0.58 > HUB * 2.1 ? `${l.slice(0, Math.floor(HUB * 2.1 / (size * 0.58)) - 1)}…` : l)), size };
}

/* Sound, made in the browser: a click as each slice passes the pointer and a little run of notes for the winner.
   Browsers only allow it after a tap or click on the page (see wakeSound). */
let audio: AudioContext | null = null;
export function note(frequency: number, delay: number, length: number, volume: number) {
  try {
    audio ??= new AudioContext();
    const at = audio.currentTime + delay;
    const wave = audio.createOscillator();
    const gain = audio.createGain();
    wave.type = "triangle";
    wave.frequency.setValueAtTime(frequency, at);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    wave.connect(gain).connect(audio.destination);
    wave.start(at);
    wave.stop(at + length + 0.02);
  } catch {
    // no sound on this device
  }
}
/** Browsers start sound switched off until the page is tapped or clicked; the stage screen calls this on the first one. */
export function wakeSound() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  } catch {
    // no sound on this device
  }
}
export const winSound = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(f, i * 0.09, 0.4, 0.16));

/** Paper bits thrown from the middle when someone wins. */
function Confetti({ burst }: { burst: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!burst || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = el.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    el.width = box.width * ratio;
    el.height = box.height * ratio;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    const bits = Array.from({ length: 150 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 10;
      return {
        x: box.width / 2,
        y: box.height / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 6,
        turn: Math.random() * 6,
        spin: (Math.random() - 0.5) * 0.5,
        w: 6 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
      };
    });
    const LIFE = 3600;
    const started = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const age = now - started;
      ctx.clearRect(0, 0, box.width, box.height);
      for (const b of bits) {
        b.vy += 0.24;
        b.vx *= 0.985;
        b.x += b.vx;
        b.y += b.vy;
        b.turn += b.spin;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - age / LIFE);
        ctx.translate(b.x, b.y);
        ctx.rotate(b.turn);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      }
      if (age < LIFE) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, box.width, box.height);
    };
  }, [burst]);
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute -inset-[15%] h-[130%] w-[130%]" />;
}

/**
 * The spinner. It shows who is in the draw, one slice each, and turns to bring a chosen slice under the pointer.
 * The choice is the server's: `spin` is told which slice to stop at.
 */
export default function PitchWheel({
  ref,
  entries = NONE,
  landed = null,
  sound,
  burst,
}: {
  ref?: Ref<WheelHandle>;
  entries?: Entrant[];
  /** Who the wheel has just stopped on, while the stage is showing them. */
  landed?: Entrant | null;
  sound: boolean;
  burst: number;
}) {
  const rotation = useMotionValue(0);
  const [turning, setTurning] = useState(false);
  const [under, setUnder] = useState(-1); // the slice under the pointer while it turns
  const [ticks, setTicks] = useState(0);
  const count = entries.length;

  useImperativeHandle(
    ref,
    () => ({
      spin(index, total, done) {
        const to = landing(index, total, rotation.get(), 6 + Math.floor(Math.random() * 3), (Math.random() - 0.5) * 0.6);
        setTurning(true);
        setUnder(index);
        animate(rotation, to, {
          duration: SPIN_SECONDS,
          ease: [0.12, 0.8, 0.18, 1],
          onComplete: () => {
            setTurning(false);
            done();
          },
        });
      },
    }),
    [rotation],
  );

  // The hub shows whoever is under the pointer, and the pointer kicks as each slice goes by.
  const heard = useRef(0);
  useEffect(() => {
    const seen = { at: sliceAt(rotation.get(), count) };
    return rotation.on("change", (degrees) => {
      const i = sliceAt(degrees, count);
      if (i === seen.at) return;
      seen.at = i;
      setUnder(i);
      setTicks((t) => t + 1);
      const now = performance.now();
      if (sound && now - heard.current > 45) {
        heard.current = now;
        note(880, 0, 0.045, 0.1);
      }
    });
  }, [rotation, count, sound]);

  const slices = useMemo(() => {
    // One slice is a full circle with its name across the top; otherwise names run along the slices.
    const size = count === 1 ? 22 : Math.max(9, Math.min(20, ((HUB + 12) * ((2 * Math.PI) / count)) * 0.5));
    const room = count === 1 ? 2 * Math.sqrt(RADIUS ** 2 - (HUB + 34) ** 2) - 40 : RADIUS - HUB - 26;
    return entries.map((entry, i) => {
      const from = (i * 360) / count;
      const middle = from + 180 / count;
      return {
        key: entry.id,
        fill: COLORS[i % COLORS.length],
        d: count === 1 ? FULL : wedge(from, from + (360 / count)),
        middle,
        size,
        label: count <= LABELLED ? fitName(entry.name, size, room) : "",
      };
    });
  }, [entries, count]);

  // While it turns, the hub shows whoever is under the pointer; once it has stopped, whoever the stage is showing.
  const shown = turning ? (entries[under] ?? null) : landed;
  const won = !turning && landed ? entries.findIndex((e) => e.id === landed.id) : -1;
  const name = shown ? hubName(shown.name) : null;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(100%,78vh)]">
      {/* A sticker's shadow: offset, and it doesn't turn. */}
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <circle cx={MID + 14} cy={MID + 16} r={RADIUS + 6} fill={INK} />
      </svg>
      <motion.div style={{ rotate: rotation }} className="relative h-full w-full">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="block h-full w-full" role="img" aria-label={count ? `The draw: ${count} ${count === 1 ? "pitch" : "pitches"}` : "The draw is empty"}>
          {count === 0 && <circle cx={MID} cy={MID} r={RADIUS} fill="#ffffff" stroke={INK} strokeWidth={3} strokeDasharray="10 12" />}
          <g stroke={INK} strokeWidth={count > 60 ? 1 : 4} strokeLinejoin="round">
            {slices.map((s, i) => (
              <path key={s.key} d={s.d} fill={s.fill} opacity={won >= 0 && i !== won ? 0.3 : 1} />
            ))}
          </g>
          {slices.map((s) =>
            count === 1 ? (
              <text key={s.key} x={MID} y={MID - HUB - 34} textAnchor="middle" dominantBaseline="middle" fontSize={s.size} fontWeight={700} fill={INK}>
                {s.label}
              </text>
            ) : (
              s.label && (
                <text
                  key={s.key}
                  transform={`rotate(${s.middle > 180 ? s.middle + 90 : s.middle - 90} ${MID} ${MID})`}
                  x={s.middle > 180 ? MID - HUB - 12 : MID + HUB + 12}
                  y={MID}
                  dominantBaseline="middle"
                  textAnchor={s.middle > 180 ? "end" : "start"}
                  fontSize={s.size}
                  fontWeight={700}
                  fill={INK}
                >
                  {s.label}
                </text>
              )
            ),
          )}
          {count > 0 && <circle cx={MID} cy={MID} r={RADIUS} fill="none" stroke={INK} strokeWidth={8} />}
          {count > 1 &&
            count <= 40 &&
            slices.map((s, i) => {
              const a = (((i * 360) / count - 90) * Math.PI) / 180;
              return <circle key={`peg-${s.key}`} cx={MID + (RADIUS - 1) * Math.cos(a)} cy={MID + (RADIUS - 1) * Math.sin(a)} r={9} fill="#ffffff" stroke={INK} strokeWidth={4} />;
            })}
        </svg>
      </motion.div>

      {/* The hub and the pointer stay put while the wheel turns under them. */}
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <circle cx={MID} cy={MID} r={HUB} fill="#ffffff" stroke={INK} strokeWidth={6} />
        {name ? (
          <text textAnchor="middle" fill={INK} fontWeight={700} fontSize={name.size}>
            {name.lines.map((line, i) => (
              <tspan key={i} x={MID} y={MID + (i - (name.lines.length - 1) / 2) * name.size * 1.1 + name.size * 0.34}>
                {line}
              </tspan>
            ))}
          </text>
        ) : count ? (
          <g stroke={INK} strokeWidth={4}>
            {(
              [
                ["#4285f4", -1, -1],
                ["#ea4335", 1, -1],
                ["#f9ab00", -1, 1],
                ["#34a853", 1, 1],
              ] as const
            ).map(([fill, x, y]) => (
              <circle key={fill} cx={MID + x * 26} cy={MID + y * 26} r={18} fill={fill} />
            ))}
          </g>
        ) : (
          <text textAnchor="middle" fill={SOFT} fontSize={22} fontWeight={500}>
            <tspan x={MID} y={MID - 4}>
              No pitches
            </tspan>
            <tspan x={MID} y={MID + 24}>
              yet
            </tspan>
          </text>
        )}
        <path key={ticks} className={turning ? "pointer-kick" : undefined} d={`M${MID - 32} -46Q${MID} -64 ${MID + 32} -46L${MID + 6} 26Q${MID} 34 ${MID - 6} 26Z`} fill="#ffd427" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <circle cx={MID} cy={-30} r={7} fill={INK} />
      </svg>

      <Confetti burst={burst} />
    </div>
  );
}
