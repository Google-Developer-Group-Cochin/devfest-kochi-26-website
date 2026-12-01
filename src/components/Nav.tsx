"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLenis } from "lenis/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { event, showTba } from "@/content/site";
import DateText from "./DateText";
import { sitePages } from "./site-pages";
import { GdgLogo } from "./shapes";

// Venue (and the lineup teaser, when it's on) stay sections of the home page; the rest are pages.
const links = [
  ...(showTba.lineup ? [{ href: "/#lineup", label: "Lineup" }] : []),
  ...sitePages.slice(0, 3),
  { href: "/#venue", label: "Venue" },
  ...sitePages.slice(3),
];

/** A page link, or on the home page a plain #anchor so Lenis scrolls to the section smoothly. */
function NavLink({ href, home, ...rest }: ComponentProps<"a"> & { href: string; home: boolean }) {
  if (home && href.startsWith("/#")) return <a href={href.slice(1)} {...rest} />;
  return <Link href={href} {...rest} />;
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const lenis = useLenis();
  const toggle = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  const home = path === "/";

  useEffect(() => {
    if (!open) return;
    const button = toggle.current;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      window.removeEventListener("keydown", onKey);
      button?.focus();
    };
  }, [open, lenis]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
        <nav
          aria-label="Main"
          className="ink-border mx-auto flex max-w-6xl items-center gap-1.5 rounded-full bg-paper/90 py-1.5 pr-1.5 pl-3 whitespace-nowrap backdrop-blur-md sm:gap-2 sm:pl-4"
        >
          <NavLink
            href="/#top"
            home={home}
            aria-label="DevFest Kochi, home"
            className="flex min-w-0 items-center gap-2 rounded-full py-1 pr-1 sm:gap-2.5 sm:pr-2"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
          >
            <GdgLogo className="h-5 w-auto shrink-0 sm:h-6" squash={hover} />
            <span className="truncate text-sm font-bold tracking-tight sm:text-[15px]">DevFest Kochi</span>
          </NavLink>
          <ul className="ml-auto hidden items-center lg:flex">
            {links.map((l) => (
              <li key={l.href}>
                <NavLink
                  href={l.href}
                  home={home}
                  aria-current={path === l.href ? "page" : undefined}
                  className="rounded-full px-3 py-2 text-[15px] transition-colors hover:bg-ink/6 aria-[current=page]:bg-ink/8 aria-[current=page]:font-bold"
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <a
            href={event.ticketsUrl}
            target="_blank"
            rel="noopener"
            className="ink-border ml-auto shrink-0 rounded-full bg-(--track) px-4 py-2 text-[15px] font-bold transition-transform active:scale-95 max-md:hidden lg:ml-2"
          >
            Get tickets
          </a>
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
            className="ink-border grid size-9 shrink-0 place-items-center rounded-full bg-white max-md:ml-auto sm:size-10 lg:hidden"
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <motion.path animate={{ d: open ? "M3 3L15 15" : "M2 5H16" }} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <motion.path animate={{ d: open ? "M3 15L15 3" : "M2 13H16" }} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            data-lenis-prevent
            className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-paper px-5 pt-24 pb-8 lg:hidden"
            initial={{ clipPath: "circle(0% at calc(100% - 44px) 40px)" }}
            animate={{ clipPath: "circle(150% at calc(100% - 44px) 40px)" }}
            exit={{ clipPath: "circle(0% at calc(100% - 44px) 40px)" }}
            transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}
          >
            <ul className="grid gap-1 [@media(max-height:520px)]:grid-cols-2">
              {links.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + i * 0.04, type: "spring", stiffness: 400, damping: 30 }}
                >
                  <NavLink
                    href={l.href}
                    home={home}
                    aria-current={path === l.href ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className="block py-2 text-5xl font-bold tracking-tight aria-[current=page]:underline aria-[current=page]:decoration-(--track) aria-[current=page]:decoration-4 aria-[current=page]:underline-offset-8 [@media(max-height:520px)]:text-4xl"
                  >
                    {l.label}
                  </NavLink>
                </motion.li>
              ))}
            </ul>
            <p className="mt-10 font-mono text-sm text-ink-soft [@media(max-height:520px)]:mt-4">
              <DateText text={event.dateLabel} />
              <br />
              {event.place}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
