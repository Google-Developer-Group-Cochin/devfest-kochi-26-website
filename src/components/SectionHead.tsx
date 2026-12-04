import Link from "next/link";
import type { ReactNode } from "react";
import { Sticker } from "./Kochi";

/** Small outlined pill for counts and facts under a heading ("18 speakers", "4 editions"). */
export function Chip({ children, tone = "white" }: { children: ReactNode; tone?: "white" | "track" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink px-3 py-1 font-mono text-xs leading-none transition-colors duration-500 ${tone === "track" ? "bg-(--track)" : "bg-white"}`}
    >
      {children}
    </span>
  );
}

/** An inner page's way back home. */
export function Breadcrumb({ label }: { label: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 font-mono text-sm text-ink-soft sm:mb-5">
      <ol className="flex flex-wrap items-center gap-x-2">
        <li>
          <Link href="/" className="underline-offset-4 transition-colors hover:text-ink hover:underline">
            DevFest Kochi
          </Link>
        </li>
        <li aria-hidden>/</li>
        <li aria-current="page" className="text-ink">
          {label}
        </li>
      </ol>
    </nav>
  );
}

/**
 * The one heading block every section and inner page uses, so they all start the same way.
 * As an h1 (an inner page) it carries a breadcrumb back home; as an h2 (a home-page section) a small label.
 * The sticker sits beside the title on every screen size; the lead and chips run full width under it on phones.
 */
export default function SectionHead({
  as: H = "h2",
  id,
  label,
  title,
  lead,
  art,
  tilt = 6,
  children,
}: {
  as?: "h1" | "h2";
  id: string;
  label: string;
  title: ReactNode;
  lead?: ReactNode;
  art?: string;
  tilt?: number;
  children?: ReactNode;
}) {
  const page = H === "h1";
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 sm:gap-x-8">
      <div className="min-w-0">
        {page ? (
          <Breadcrumb label={label} />
        ) : (
          <p className="mb-4 flex items-center gap-2 font-mono text-sm text-ink-soft sm:mb-5">
            <span aria-hidden className="size-2.5 rounded-full border-[1.5px] border-ink bg-(--track) transition-colors duration-500" />
            {label}
          </p>
        )}
        <H id={id} className="max-w-[15ch] text-[clamp(2.4rem,5.5vw,4.25rem)] leading-[0.98] font-bold tracking-[-0.035em] text-balance">
          {title}
        </H>
      </div>
      {art && <Sticker id={art} className="row-span-1 h-20 w-auto self-end sm:h-28 md:row-span-2 md:h-36" tilt={tilt} />}
      {(lead || children) && (
        <div className="col-span-2 mt-5 md:col-span-1 md:col-start-1">
          {lead && <p className="max-w-[52ch] text-lg leading-relaxed text-ink/75">{lead}</p>}
          {children && <div className="mt-5 flex flex-wrap items-center gap-2">{children}</div>}
        </div>
      )}
    </header>
  );
}
