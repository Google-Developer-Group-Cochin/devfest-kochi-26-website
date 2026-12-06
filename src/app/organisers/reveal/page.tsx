import type { Metadata, Viewport } from "next";
import { Pixelify_Sans } from "next/font/google";
import localFont from "next/font/local";
import WinnersReveal from "@/components/WinnersReveal";

// The game's own lettering, as on its share poster. Symbols it lacks (· #) come from Pixelify Sans.
const symbols = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "700"], variable: "--rv-symbols" });
const pixel = localFont({
  src: "../../fonts/pokemon-fire-red.ttf",
  weight: "400 700",
  fallback: ["Pixelify Sans"],
  adjustFontFallback: false,
  variable: "--rv-pixel",
});

export const metadata: Metadata = {
  title: "Winners · DevFest Kochi 2026",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#101014" };

/** The closing-session reveal of both games' winners, for the projector. Behind the organiser key. */
export default function Reveal() {
  return <WinnersReveal className={`${pixel.variable} ${symbols.variable}`} />;
}
