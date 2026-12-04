import { partners } from "@/content/site";
import SectionHead from "./SectionHead";

const community = (role: string) => role === "Community partner";

/** Partner logos on white cards: the communities get the wide top row, everyone else shares the next. */
export default function Partners() {
  if (!partners.length) return null;
  return (
    <section id="partners" aria-labelledby="partners-title" className="mx-auto max-w-6xl px-5 pb-20 sm:pb-32">
      <SectionHead id="partners-title" label="Partners" title="Who we're doing it with" art="jewstreet" tilt={4} />
      <ul className="mt-8 grid grid-cols-1 gap-3 sm:mt-12 sm:grid-cols-6 sm:gap-4">
        {partners.map((p) => {
          const body = (
            <>
              <span className="rounded-full border-[1.5px] border-ink bg-(--track-soft) px-2.5 py-0.5 text-center font-mono text-xs">{p.role}</span>
              <span className="grid w-full flex-1 place-items-center">
                <img src={p.logo} alt={p.name} loading="lazy" className={`w-auto max-w-full object-contain ${community(p.role) ? "max-h-24" : "max-h-16"}`} />
              </span>
            </>
          );
          const card = "ink-border flex h-full flex-col items-center gap-5 rounded-[22px] bg-white p-5 sm:p-6";
          return (
            <li key={p.name} className={community(p.role) ? "min-h-48 sm:col-span-3" : "min-h-40 sm:col-span-2"}>
              {p.url ? (
                <a href={p.url} target="_blank" rel="noopener" className={`${card} transition-[translate,box-shadow] hover:-translate-y-1 hover:shadow-[4px_5px_0_var(--color-ink)] active:translate-y-0 active:shadow-none`}>
                  {body}
                </a>
              ) : (
                <div className={card}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
