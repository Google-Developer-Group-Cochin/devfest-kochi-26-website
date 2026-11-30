"use client";

import { useId, useState, type ReactNode } from "react";

// Reveals `children` below an always-visible preview. The panel animates its height (grid rows 0fr -> 1fr)
// and is inert while closed, so hidden links never take keyboard focus.
export default function Expandable({ total, noun, children }: { total: number; noun: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <>
      <div id={panelId} inert={!open} className={`grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="-mx-1 min-h-0 overflow-hidden px-1">{children}</div>
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="ink-border mt-6 flex min-h-11 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-base font-bold transition-transform active:scale-95"
      >
        {open ? `Show fewer ${noun}` : `Show all ${total} ${noun}`}
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </>
  );
}
