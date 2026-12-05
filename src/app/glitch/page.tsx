import type { Metadata, Viewport } from "next";
import { Noto_Sans_Malayalam, Pixelify_Sans } from "next/font/google";
import localFont from "next/font/local";
import GameScreen from "@/game/GameScreen";

// The public Glitch in Kochi page, also served at glitch.devfestkochi.in (see src/proxy.ts). It uses the same game as
// /game, but Google sign-in is required and only Monsoon is offered. The comments on the fonts are in app/game/page.tsx.
const symbols = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "700"], variable: "--gik-symbols" });
const gikFont = localFont({
  src: "../fonts/pokemon-fire-red.ttf",
  weight: "400 700",
  fallback: ["Pixelify Sans"],
  adjustFontFallback: false,
  declarations: [{ prop: "size-adjust", value: "130%" }],
  variable: "--gik-pixel",
});
const gikCanvasFont = localFont({ src: "../fonts/pokemon-fire-red.ttf", fallback: ["Pixelify Sans"], adjustFontFallback: false });
const malayalam = Noto_Sans_Malayalam({ subsets: ["malayalam"], weight: ["600", "700"], variable: "--gik-malayalam", preload: false });

export const metadata: Metadata = {
  title: "Glitch in Kochi · Play Monsoon Mode · DevFest Kochi 2026",
  description: "Play Glitch in Kochi, the DevFest Kochi 2026 pixel platformer. Sign in with Google, run Monsoon mode and land a score on the leaderboard.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, userScalable: false, viewportFit: "cover", themeColor: "#0b0812" };

/** The public game: Google sign-in required, Monsoon only. */
export default function Glitch() {
  return (
    <GameScreen
      className={`${gikFont.variable} ${symbols.variable} ${malayalam.variable}`}
      fonts={{ mono: gikCanvasFont.style.fontFamily }}
      standalone
    />
  );
}
