"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { event, faqs } from "@/content/site";
import DateText from "./DateText";
import SectionHead from "./SectionHead";

// Turns emails and https links in an answer into real links.
const linkPattern = /([\w.+-]+@[\w-]+\.[\w.]+[a-z]|https:\/\/[^\s]+[^\s.,])/gi;

function linkify(text: string) {
  return text.split(linkPattern).map((part, i) => {
    if (i % 2 === 0) return part;
    const email = part.includes("@") && !part.startsWith("http");
    return (
      <a
        key={i}
        href={email ? `mailto:${part}` : part}
        {...(email ? {} : { target: "_blank", rel: "noopener" })}
        className="font-bold text-ink underline decoration-2 underline-offset-4"
      >
        {email ? part : part.replace(/^https:\/\//, "")}
      </a>
    );
  });
}

/** `heading`: h1 on the FAQ page. */
export default function Faq({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();

  return (
    <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-6xl px-5 pb-20 sm:pb-32">
      <SectionHead as={Heading} id="faq-title" label="FAQ" title="Good questions" lead="Tickets, seats and the ground rules. Anything else, just ask." art="malayattoor" tilt={-4} />

      <div className="mt-8 grid items-start gap-5 sm:mt-12 md:grid-cols-[1.6fr_1fr] md:gap-6">
        <ul className="ink-border divide-y-[1.5px] divide-ink/10 rounded-[22px] bg-white px-5 sm:px-7">
          {faqs.map((f, i) => {
            const on = open === i;
            const id = `${base}-${i}`;
            return (
              <li key={f.q}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={id}
                    onClick={() => setOpen(on ? null : i)}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left text-lg font-bold sm:text-xl"
                  >
                    {f.q}
                    <motion.span
                      aria-hidden
                      animate={{ rotate: on ? 45 : 0, backgroundColor: on ? "var(--track)" : "#ffffff" }}
                      className="ink-border grid size-9 shrink-0 place-items-center rounded-full text-xl leading-none font-normal"
                    >
                      +
                    </motion.span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div
                      id={id}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 34 }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-[60ch] pb-6 text-lg leading-relaxed text-ink/80">{linkify(f.a)}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>

        <aside aria-labelledby="glance-title" className="ink-border rounded-[22px] bg-(--track-soft) p-5 transition-colors duration-500 sm:p-7 md:sticky md:top-28">
          <h2 id="glance-title" className="text-xl font-bold">At a glance</h2>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 font-mono text-sm">
            <dt className="text-ink-soft">date</dt>
            <dd><DateText text={event.dateLabel} /></dd>
            <dt className="text-ink-soft">time</dt>
            <dd>{event.timeLabel}</dd>
            <dt className="text-ink-soft">venue</dt>
            <dd>
              {event.venue}, {event.place}
            </dd>
          </dl>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a href={event.ticketsUrl} target="_blank" rel="noopener" className="ink-border rounded-full bg-ink px-5 py-2.5 font-bold text-paper transition-transform active:scale-95">
              Get tickets
            </a>
            <a href={event.mapsUrl} target="_blank" rel="noopener" className="ink-border rounded-full bg-white px-5 py-2.5 font-bold transition-transform active:scale-95">
              Directions
            </a>
          </div>
          <p className="mt-6 border-t-[1.5px] border-ink/15 pt-4 text-[15px] leading-snug">
            Still stuck? Write to{" "}
            <a href={`mailto:${event.email}`} className="font-bold underline decoration-2 underline-offset-4">
              {event.email}
            </a>
            .
          </p>
        </aside>
      </div>
    </section>
  );
}
