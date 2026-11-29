import type { Metadata, Viewport } from "next";
import { Noto_Sans_Malayalam, Pixelify_Sans } from "next/font/google";
import localFont from "next/font/local";
import GameScreen from "@/game/GameScreen";

// The game's font (credit and licence: ../fonts/pokemon-fire-red.LICENSE.txt). It has letters and digits but few symbols
// (no · — ← ★), which come from Pixelify Sans.
const symbols = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "700"], variable: "--gik-symbols" });
// Menus and dialogue. Its capitals are half the font size, so it is scaled up to read like other fonts at the same size.
const gikFont = localFont({
  src: "../fonts/pokemon-fire-red.ttf",
  weight: "400 700", // one weight for both: a browser-made bold smears pixel letters
  fallback: ["Pixelify Sans"],
  adjustFontFallback: false,
  declarations: [{ prop: "size-adjust", value: "130%" }],
  variable: "--gik-pixel",
});
// Canvas text: unscaled, so 16px puts one font pixel on one game pixel.
const gikCanvasFont = localFont({ src: "../fonts/pokemon-fire-red.ttf", fallback: ["Pixelify Sans"], adjustFontFallback: false });
const malayalam = Noto_Sans_Malayalam({ subsets: ["malayalam"], weight: ["600", "700"], variable: "--gik-malayalam", preload: false });

export const metadata: Metadata = {
  title: "Glitch in Kochi · DevFest Kochi 2026",
  description: "A pixel platformer for DevFest Kochi 2026. Chase a rogue AI agent from Fort Kochi to Infopark and save the keynote.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, userScalable: false, viewportFit: "cover", themeColor: "#0b0812" };

/** The game, full page. The site opens it in a frame from the 404 page (GameEgg) and /organisers (replays). */
export default function Game() {
  return (
    <GameScreen
      className={`${gikFont.variable} ${symbols.variable} ${malayalam.variable}`}
      fonts={{ mono: gikCanvasFont.style.fontFamily, pixel: gikCanvasFont.style.fontFamily, malayalam: malayalam.style.fontFamily }}
    />
  );
}
