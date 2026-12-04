import Agenda from "@/components/Agenda";
import Explore from "@/components/Explore";
import { agenda, at, event, pageTitle, rooms, siteUrl, year } from "@/content/site";
import { pageMeta } from "../../page-meta";

export const metadata = pageMeta({
  title: pageTitle("Agenda"),
  description: `The DevFest Kochi ${year} schedule, ${event.dateLabel} at ${event.place}: keynotes, talks, lightning talks, workshops and panels across ${rooms.length} rooms, plus an Experience Zone open all day.`,
  path: "/agenda",
});

// Each named session as a sub-event, so search engines can show the schedule.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: `DevFest Kochi ${year}`,
  startDate: event.start,
  endDate: event.end,
  url: `${siteUrl}/agenda`,
  location: { "@type": "Place", name: event.venue, address: event.venueArea },
  subEvent: agenda
    .filter((s) => s.kind !== "break" && !/to be announced/i.test(s.title))
    .map((s) => ({
      "@type": "Event",
      name: s.title,
      startDate: at(s.start),
      endDate: at(s.end),
      location: { "@type": "Place", name: [s.room, rooms.find((r) => r.name === s.room)?.where, event.venue].filter(Boolean).join(", "), address: event.venueArea },
      ...(s.speakers?.length && { performer: s.speakers.map((name) => ({ "@type": "Person", name })) }),
    })),
};

export default function AgendaPage() {
  return (
    <div className="pt-28 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Agenda heading="h1" />
      <Explore current="/agenda" />
    </div>
  );
}
