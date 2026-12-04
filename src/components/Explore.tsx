import Link from "next/link";
import { KochiArt } from "./KochiArt";
import { sitePages } from "./site-pages";

/** Cards linking to the site's other pages; `current` leaves out the page you're on. */
export default function Explore({ current }: { current?: string }) {
  const pages = sitePages.filter((p) => p.href !== current);
  return (
    <nav aria-labelledby="explore-title" className="mx-auto max-w-6xl px-5 pb-8 sm:pb-12">
      <div className="flex items-end justify-between gap-4 border-t-2 border-ink/10 pt-10 sm:pt-12">
        <h2 id="explore-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
          {current ? "Keep exploring" : "Plan your day"}
        </h2>
        <p className="font-mono text-sm text-ink-soft max-sm:hidden">DevFest Kochi &apos;26</p>
      </div>
      <ul className={`mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 ${pages.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-3"}`}>
        {pages.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              className="group ink-border flex h-full items-center gap-4 rounded-[22px] bg-white p-4 transition-[translate,box-shadow] hover:-translate-y-1 hover:shadow-[4px_5px_0_var(--color-ink)] active:translate-y-0 active:shadow-none sm:flex-col sm:items-start sm:p-5"
            >
              <span aria-hidden className="ink-border grid size-16 shrink-0 place-items-center rounded-2xl sm:size-20" style={{ background: p.tint }}>
                <KochiArt id={p.art} instant className="h-11 w-auto max-w-[80%] sm:h-14" />
              </span>
              <span className="min-w-0 flex-1 sm:w-full">
                <span className="flex items-center justify-between gap-3 text-xl font-bold tracking-tight">
                  {p.label}
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] border-ink text-base transition-colors group-hover:bg-(--track)">
                    →
                  </span>
                </span>
                <span className="mt-1 block text-[15px] leading-snug text-ink/70">{p.blurb}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
