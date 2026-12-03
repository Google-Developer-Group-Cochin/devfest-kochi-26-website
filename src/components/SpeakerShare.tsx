"use client";

import { useLenis } from "lenis/react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { event, kochi, type Speaker } from "@/content/site";
import { braceD, gdgPieces as pieces } from "./shape-data";
import { tabPath } from "./shapes";

const W = 1080;
const H = 1350;
const INK = "#1e1e1e";

/* Same Google pastel kit the badge maker / tracks use — stable random pick per speaker name. */
const kit = [
  { fill: "#c3ecf6", accent: "#57caff" },
  { fill: "#f8d8d8", accent: "#ff7daf" },
  { fill: "#ccf6c5", accent: "#5cdb6d" },
  { fill: "#ffe7a5", accent: "#ffd427" },
  { fill: "#c3ecf6", accent: "#4285f4" },
  { fill: "#f8d8d8", accent: "#ea4335" },
];

const hash = (seed: string) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h;
};

export function googleTint(seed: string) {
  return kit[hash(seed) % kit.length];
}

/** A Kochi landmark for the card's corner, picked per speaker so neighbours differ. */
const landmark = (seed: string) => kochi[(hash(seed) >>> 3) % kochi.length].id;

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && ctx.measureText(next).width <= max) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}

/*
 * Layout (1080×1350): GDG mark top left with a Kochi landmark leaning in at top right; then one folder that fills the
 * rest of the card. In it: the { DevFest } lockup and Kochi | 2026 pill, then the speaker side by side (big framed
 * photo left, name / title / company right), then a date strip along the bottom. Every band is sized to the
 * width, so no part of the folder is left empty.
 */
function draw(ctx: CanvasRenderingContext2D, speaker: Speaker, sans: string, mono: string, photo: HTMLImageElement | null, art: HTMLImageElement | null) {
  const { fill, accent } = googleTint(speaker.name);
  const M = 44; // outer margin
  const FX = M; // folder box
  const FW = W - 2 * M;
  const FY = M;
  const FH = H - FY - M;
  const P = 56; // padding inside the folder
  const IX = FX + P;
  const IW = FW - 2 * P;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#f0f0f0";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  // GDG mark — same pieces + label as the attendee card.
  const mark = 0.24;
  for (const p of pieces) {
    const [tx, ty] = p.t.split(",").map(Number);
    ctx.save();
    ctx.translate(FX + 6 + 8 * mark, FY + 20 + 8 * mark);
    ctx.scale(mark, mark);
    ctx.transform(1, 0, 0, -1, tx, ty);
    const path = new Path2D(p.d);
    ctx.fillStyle = p.fill;
    ctx.fill(path);
    ctx.lineWidth = 9.5;
    ctx.stroke(path);
    ctx.restore();
  }
  ctx.fillStyle = INK;
  ctx.font = `700 40px ${sans}`;
  const chapter = "GDG Cochin";
  const chapterEnd = FX + 6 + 136 + ctx.measureText(chapter).width;
  ctx.fillText(chapter, FX + 6 + 136, FY + 64);

  // Folder, mirrored: the chapter badge sits in the step on the left with the folder's edge running under it,
  // and the raised part carries "Speaking at" and a Kochi landmark across the rest of the top.
  const lw = chapterEnd - FX + 34;
  const TH = 96;
  ctx.save();
  ctx.translate(FX + FW, FY);
  ctx.scale(-1, 1);
  ctx.lineWidth = 4;
  const card = new Path2D(tabPath(FW, FH, FW - lw, TH, 36, 4));
  ctx.fillStyle = fill;
  ctx.fill(card);
  ctx.stroke(card);
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = `500 40px ${sans}`;
  ctx.fillText("Speaking at", FX + lw + 40, FY + 63);

  // { DevFest } lockup, as wide as the folder allows.
  ctx.font = `700 184px ${sans}`;
  ctx.letterSpacing = "-8px";
  const word = ctx.measureText("DevFest").width;
  const bh = 220;
  const bs = bh / 312;
  const bw = 128 * bs;
  let x = (W - (word + bw * 2 + 24)) / 2;
  const top = FY + TH + 30;
  for (const side of ["left", "right"] as const) {
    ctx.save();
    ctx.translate(side === "left" ? x : x + bw + word + 24, top);
    ctx.scale(bs, bs);
    ctx.transform(1, 0, 0, -1, side === "left" ? 8.05 : 119.85, side === "left" ? 190.82 : 120.83);
    const path = new Path2D(braceD[side]);
    ctx.fillStyle = accent;
    ctx.fill(path);
    ctx.lineWidth = 6;
    ctx.stroke(path);
    ctx.restore();
  }
  x += bw + 12;
  ctx.fillStyle = INK;
  ctx.fillText("DevFest", x, top + 174);
  ctx.letterSpacing = "0px";

  // Kochi | 2026 split pill.
  ctx.lineWidth = 4;
  ctx.font = `400 44px ${sans}`;
  const kochiW = ctx.measureText("Kochi").width + 64;
  const yearW = ctx.measureText("2026").width + 64;
  const ph = 78;
  const px = (W - kochiW - yearW) / 2;
  const py = top + bh + 22;
  pill(ctx, px, py, kochiW + yearW, ph, "#ffffff");
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, kochiW + yearW, ph, ph / 2);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(px + kochiW, py, yearW, ph);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(px, py, kochiW + yearW, ph, ph / 2);
  ctx.moveTo(px + kochiW, py);
  ctx.lineTo(px + kochiW, py + ph);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textBaseline = "middle";
  ctx.fillText("Kochi", px + 32, py + ph / 2 + 2);
  ctx.fillText("2026", px + kochiW + 32, py + ph / 2 + 2);
  ctx.textBaseline = "alphabetic";

  // Date strip along the bottom of the folder.
  const SH = 96;
  const SY = FY + FH - P + 8 - SH;
  ctx.beginPath();
  ctx.roundRect(IX, SY, IW, SH, SH / 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();
  const day = new Date(event.start).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  const when = `${day} · ${event.place}`;
  // Date left, hashtag right; shrink both together until they clear each other.
  let ds = 34;
  for (;;) {
    ctx.font = `400 ${ds}px ${mono}`;
    const a = ctx.measureText(when).width;
    ctx.font = `700 ${ds}px ${mono}`;
    const b = ctx.measureText("#DevFestKochi").width;
    if (a + b + 40 <= IW - 88 || ds <= 22) break;
    ds -= 1;
  }
  ctx.fillStyle = INK;
  ctx.textBaseline = "middle";
  ctx.font = `400 ${ds}px ${mono}`;
  ctx.fillText(when, IX + 44, SY + SH / 2);
  ctx.font = `700 ${ds}px ${mono}`;
  ctx.textAlign = "right";
  ctx.fillText("#DevFestKochi", IX + IW - 44, SY + SH / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Speaker row: framed photo left, words right, filling the band between the pill and the strip.
  const RY = py + ph + 48;
  const RH = SY - 44 - RY;
  const S = Math.min(RH, 500); // photo side
  const sy = RY + (RH - S) / 2;
  const off = 16;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(IX + off, sy + off, S - off, S - off, 34);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(IX, sy, S - off, S - off, 34);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(IX, sy, S - off, S - off, 34);
    ctx.clip();
    const side = Math.min(photo.naturalWidth, photo.naturalHeight);
    ctx.drawImage(photo, (photo.naturalWidth - side) / 2, (photo.naturalHeight - side) * 0.2, side, side, IX, sy, S - off, S - off);
    ctx.restore();
  } else {
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 140px ${sans}`;
    const initials = speaker.name.split(" ").filter((p) => p.length > 1).slice(0, 2).map((p) => p[0]).join("");
    ctx.fillText(initials, IX + (S - off) / 2, sy + (S - off) / 2);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
  ctx.beginPath();
  ctx.roundRect(IX, sy, S - off, S - off, 34);
  ctx.stroke();

  // Words: name as big as fits (up to three lines), then title and company.
  const TX = IX + S + 40;
  const TW = IX + IW - TX;
  let ns = 84;
  let nameLines: string[];
  for (;;) {
    ctx.font = `700 ${ns}px ${sans}`;
    nameLines = wrap(ctx, speaker.name, TW);
    if ((nameLines.length <= 3 && nameLines.every((l) => ctx.measureText(l).width <= TW)) || ns <= 44) break;
    ns -= 4;
  }
  const nlh = Math.round(ns * 1.02);
  let ms = 36;
  let meta: { text: string; weight: number }[];
  for (;;) {
    ctx.font = `500 ${ms}px ${sans}`;
    const role = wrap(ctx, speaker.role || "Speaker", TW).map((t) => ({ text: t, weight: 500 }));
    ctx.font = `700 ${ms}px ${sans}`;
    const org = speaker.org ? wrap(ctx, speaker.org, TW).map((t) => ({ text: t, weight: 700 })) : [];
    meta = [...role, ...org];
    if (meta.length <= 4 || ms <= 26) break;
    ms -= 2;
  }
  const mlh = Math.round(ms * 1.3);
  const blockH = nameLines.length * nlh + 26 + meta.length * mlh;
  let ty = sy + (S - off - blockH) / 2;
  ctx.fillStyle = INK;
  ctx.textBaseline = "top";
  ctx.font = `700 ${ns}px ${sans}`;
  ctx.letterSpacing = "-2px";
  for (const l of nameLines) {
    ctx.fillText(l, TX, ty);
    ty += nlh;
  }
  ctx.letterSpacing = "0px";
  ty += 26;
  for (const l of meta) {
    ctx.font = `${l.weight} ${ms}px ${sans}`;
    ctx.fillStyle = l.weight === 700 ? INK : "#4a4a4a";
    ctx.fillText(l.text, TX, ty);
    ty += mlh;
  }
  ctx.textBaseline = "alphabetic";

  // A Kochi landmark leaning over the folder's top-right corner, as on the attendee card.
  if (art) {
    const fit = Math.min(190 / art.naturalWidth, 118 / art.naturalHeight);
    const w = art.naturalWidth * fit;
    const h = art.naturalHeight * fit;
    ctx.save();
    ctx.translate(FX + FW - 40 - w / 2, FY + 52);
    ctx.rotate((-6 * Math.PI) / 180);
    ctx.drawImage(art, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

export default function SpeakerShare({ speaker, onClose }: { speaker: Speaker; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lenis = useLenis();
  const [paint, setPaint] = useState(0);
  const [loaded, setLoaded] = useState<{ src: string; img: HTMLImageElement } | null>(null);
  const photo = speaker.photo && loaded?.src === speaker.photo ? loaded.img : null;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis]);

  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const sans = css.getPropertyValue("--font-google-sans") || "sans-serif";
    // The draw effect already painted with fallback fonts; repaint once Google Sans is ready.
    Promise.all([document.fonts.load(`700 100px ${sans}`), document.fonts.load(`400 100px ${sans}`)])
      .then(() => setPaint((n) => n + 1))
      .catch(() => setPaint((n) => n + 1));
  }, []);

  useEffect(() => {
    if (!speaker.photo) return;
    const src = speaker.photo;
    const img = new Image();
    img.onload = () => setLoaded({ src, img });
    img.onerror = () => setLoaded(null);
    img.src = src;
  }, [speaker.photo]);

  const artId = landmark(speaker.name);
  const [artImg, setArtImg] = useState<{ id: string; img: HTMLImageElement } | null>(null);
  const art = artImg?.id === artId ? artImg.img : null;
  useEffect(() => {
    const img = new Image();
    img.onload = () => setArtImg({ id: artId, img });
    img.src = `/kochi/${artId}.svg`;
  }, [artId]);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const css = getComputedStyle(document.documentElement);
    draw(ctx, speaker, css.getPropertyValue("--font-google-sans") || "sans-serif", css.getPropertyValue("--font-google-sans-code") || "monospace", photo, art);
  }, [speaker, paint, photo, art]);

  async function download() {
    const blob = await new Promise<Blob | null>((r) => canvas.current?.toBlob(r, "image/png"));
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `devfest-kochi-26-${speaker.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <dialog
      ref={dialog}
      aria-label={`Share card for ${speaker.name}`}
      data-lenis-prevent
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto max-h-[calc(100dvh-0.75rem)] w-fit max-w-[calc(100vw-1.25rem)] overflow-visible bg-transparent p-0 text-ink backdrop:bg-ink/55 backdrop:backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.94, rotate: -1.5 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 26 }}
        className="flex w-[min(32rem,calc(100vw-1.75rem),calc((100dvh-5.5rem)*1080/1350))] flex-col gap-2.5 pr-1.5 pb-1.5 sm:gap-3"
      >
        {/* Fixed 1080×1350 preview — width is clamped by viewport; height always follows the ratio.
            pr/pb leave room for the ink hard-shadow so it never kisses the screen edge. */}
        <canvas
          ref={canvas}
          width={W}
          height={H}
          className="ink-border block aspect-[1080/1350] h-auto w-full rounded-[1.1rem] bg-paper shadow-[5px_6px_0_var(--color-ink)] sm:rounded-[1.25rem]"
          role="img"
          aria-label={`Share card for ${speaker.name} at DevFest Kochi 2026`}
        />
        <div className="flex w-full shrink-0 gap-2 pb-[max(0px,env(safe-area-inset-bottom))]">
          <button type="button" onClick={download} className="ink-border min-h-12 flex-1 rounded-full bg-ink px-4 py-3 text-[15px] font-bold text-paper transition-transform active:scale-95 sm:px-5 sm:text-base">
            Download PNG
          </button>
          <button type="button" onClick={() => dialog.current?.close()} className="ink-border min-h-12 rounded-full bg-paper px-4 py-3 text-[15px] transition-transform active:scale-95 sm:px-5 sm:text-base">
            Close
          </button>
        </div>
      </motion.div>
    </dialog>
  );
}
