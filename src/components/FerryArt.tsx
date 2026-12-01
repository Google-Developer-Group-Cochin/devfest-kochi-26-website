/* The 404 page's ferry: the Fort Kochi ferry of the site's art (public/kochi/ferry.svg), redrawn with a smooth hull
   and no water of its own, since this one rides the page's water and flies out of it. */
import AmmuSprite from "./AmmuSprite";

const INK = "#1e1e1e";

export default function FerryArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="8 2 808 426" overflow="visible" aria-hidden className={className} stroke={INK} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
      {/* mast, flag and wheelhouse */}
      <rect x="272" y="10" width="14" height="104" rx="7" fill="#f8d8d8" />
      <path d="M286 24 350 45 286 67Z" fill="#34a853" />
      <rect x="222" y="82" width="38" height="34" rx="8" fill="#f9ab00" />
      <rect x="230" y="108" width="80" height="52" rx="9" fill="#4285f4" />
      {/* striped float on the roof */}
      <rect x="478" y="76" width="174" height="84" rx="42" fill="#f8d8d8" />
      <path d="M531 76h-11c-23 0-42 19-42 42h53ZM531 118h68v42h-68ZM599 76h11c23 0 42 19 42 42h-53Z" fill="#ea4335" />
      {/* Ammu, stuck on the roof of the glitching ferry and calling for help: clicking the ferry rescues her (starts the game). */}
      <g className="ferry-ammu">
        <AmmuSprite transform="translate(362 30) scale(4.643)" />
      </g>
      <g className="ferry-sos">
        <path d="M478 6h108q12 0 12 12v28q0 12-12 12h-62l-22 18 4-18h-28q-12 0-12-12v-28q0-12 12-12Z" fill="#fff" strokeWidth="6" />
        <text x="532" y="44" textAnchor="middle" fill={INK} stroke="none" fontSize="34" fontWeight="800" fontFamily="var(--font-mono, monospace)">
          SOS!
        </text>
      </g>
      {/* roof, cabin and windows */}
      <path d="M190 190H694L714 308H170Z" fill="#c3ecf6" />
      <rect x="172" y="156" width="542" height="36" rx="11" fill="#ffd427" />
      {[218, 298, 378, 458, 538, 618].map((x) => (
        <g key={x}>
          <rect x={x} y="218" width="52" height="60" rx="10" fill="#57caff" />
          <path d={`M${x + 12} 244v-12l12-3`} fill="none" stroke="#fff" strokeWidth="6" />
        </g>
      ))}
      <rect x="708" y="250" width="64" height="62" rx="9" fill="#f8d8d8" />
      {/* hull: blue sides over a round red keel */}
      <path d="M22 262h116c24 0 34 46 66 46h590q16 0 13 17l-9 41H68Q30 318 22 262Z" fill="#4285f4" />
      <path d="M68 366h730c-15 36-46 56-100 56H178c-50 0-84-20-110-56Z" fill="#ea4335" />
      {[262, 362, 462, 562].map((x) => (
        <circle key={x} cx={x} cy="335" r="13" fill="#c3ecf6" strokeWidth="6" />
      ))}
      {/* life ring */}
      <circle cx="706" cy="335" r="22" fill="none" strokeWidth="24" />
      <circle cx="706" cy="335" r="22" fill="none" stroke="#fff" strokeWidth="13" />
      <circle cx="706" cy="335" r="22" fill="none" stroke="#ea4335" strokeWidth="13" strokeDasharray="17.3 17.3" strokeLinecap="butt" />
    </svg>
  );
}
