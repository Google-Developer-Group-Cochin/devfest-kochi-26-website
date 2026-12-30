import { event } from "@/content/site";

/** Last block on the home page: the way to the event photos, with the delivery partner's logo. */
export default function Photos() {
  if (!event.photosUrl) return null;
  return (
    <section id="photos" aria-labelledby="photos-title" className="mx-auto max-w-6xl px-5 pb-20 sm:pb-32">
      <div className="ink-border flex flex-col items-center rounded-[28px] bg-white px-5 py-10 text-center sm:py-14">
        <h2 id="photos-title" className="text-[clamp(2.4rem,5.5vw,4.25rem)] leading-[0.98] font-bold tracking-[-0.035em] text-balance">
          Get your DevFest photos
        </h2>
        <a
          href={event.photosUrl}
          target="_blank"
          rel="noopener"
          className="ink-border mt-8 inline-flex rounded-full bg-ink px-8 py-4 text-xl font-bold text-paper transition-transform hover:-rotate-2 active:scale-95"
        >
          Find your photos
        </a>
        <p className="mt-8 font-mono text-sm text-ink-soft">Photo delivery by</p>
        <img src="/partners/snapshare.png" alt="Snapshare" width={720} height={156} loading="lazy" className="mt-3 h-10 w-auto" />
      </div>
    </section>
  );
}
