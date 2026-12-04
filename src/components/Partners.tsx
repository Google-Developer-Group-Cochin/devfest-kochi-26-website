import type { CSSProperties } from "react";
import { partners } from "@/content/site";
import SectionHead from "./SectionHead";
import SwingInView from "./SwingInView";

const community = (role: string) => role === "Community partner";

// Each role gets its own tape colour, in the order roles first appear in partners.json.
const tapes = ["var(--color-halftone-blue)", "var(--color-halftone-green)", "var(--color-halftone-yellow)", "var(--color-halftone-red)"];
// Fixed tilts so the board looks stuck up by hand but renders the same on server and client.
const tilts = [-3, 2.5, -1.5, 3, -2.5, 2];
const tapeTilts = [-4, 3, -2, 2, -3, 4];

/**
 * Partner logos as stickers on a dotted board. The role is a strip of tape pinning each sticker up; the sticker
 * hangs from it and swings straight on hover (or once as it scrolls into view on touch screens).
 */
export default function Partners() {
  if (!partners.length) return null;
  const roles = [...new Set(partners.map((p) => p.role))];
  return (
    <section id="partners" aria-labelledby="partners-title" className="mx-auto max-w-6xl px-5 pb-20 sm:pb-32">
      <SectionHead id="partners-title" label="Partners" title="Who we're doing it with" art="jewstreet" tilt={4} />
      <div className="partner-board mt-8 rounded-[28px] bg-(--track-soft) px-4 py-10 transition-colors duration-500 sm:mt-12 sm:px-10 sm:py-14">
        <SwingInView className="flex flex-wrap justify-center gap-x-8 gap-y-9">
          {partners.map((p, i) => {
            const style = {
              "--tilt": `${tilts[i % tilts.length]}deg`,
              "--tape-tilt": `${tapeTilts[i % tapeTilts.length]}deg`,
              "--tape": tapes[roles.indexOf(p.role) % tapes.length],
              "--delay": `${i * 90}ms`,
            } as CSSProperties;
            const body = (
              <>
                <span className="partner-tape absolute top-0 left-1/2 z-10 -translate-x-1/2 border-[1.5px] border-ink px-3 py-1 font-mono text-xs whitespace-nowrap">
                  {p.role}
                </span>
                <span className="partner-card ink-border flex h-full w-full items-center justify-center rounded-[20px] bg-white px-7 pt-8 pb-6">
                  <img src={p.logo} alt={p.name} loading="lazy" className={`w-auto max-w-full object-contain ${community(p.role) ? "max-h-24" : "max-h-20"}`} />
                </span>
              </>
            );
            const pin = "partner-pin relative flex h-full pt-3.5";
            return (
              <li key={p.name} style={style} className={`w-full ${community(p.role) ? "sm:w-90" : "sm:w-75"}`}>
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noopener" className={pin}>
                    {body}
                  </a>
                ) : (
                  <div className={pin}>{body}</div>
                )}
              </li>
            );
          })}
        </SwingInView>
      </div>
    </section>
  );
}
