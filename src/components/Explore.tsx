import Link from "next/link";
import { Sticker } from "./Kochi";
import { sitePages } from "./site-pages";

/** Cards linking to the site's other pages; `current` leaves out the page you're on. */
export default function Explore({ current }: { current?: string }) {
  const pages = sitePages.filter((p) => p.href !== current);
  return (
    <nav aria-labelledby="explore-title" className="mx-auto max-w-6xl px-5 pb-20 sm:pb-28">
      <h2 id="explore-title" className="text-[clamp(1.6rem,3.5vw,2.4rem)] font-bold tracking-tight">
        {current ? "Keep exploring" : "More DevFest Kochi"}
      </h2>
      <ul className={`mt-6 grid gap-3 sm:grid-cols-2 ${pages.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {pages.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              className="group ink-border relative flex h-full min-h-40 flex-col overflow-hidden rounded-[22px] p-5 transition-transform hover:-rotate-1 active:scale-[0.98] sm:p-6"
              style={{ background: p.tint }}
            >
              <span className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                {p.label}
                <span aria-hidden className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </span>
              <span className="mt-2 max-w-[24ch] text-[15px] leading-snug text-ink/80">{p.blurb}</span>
              <Sticker id={p.art} className="pointer-events-none absolute -right-3 -bottom-4 h-20 w-auto opacity-90" tilt={-8} />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
