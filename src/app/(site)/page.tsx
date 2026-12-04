import ComingSoon from "@/components/ComingSoon";
import Explore from "@/components/Explore";
import Hero from "@/components/Hero";
import Intro from "@/components/Intro";
import LegacyHash from "@/components/LegacyHash";
import Organizers from "@/components/Organizers";
import Partners from "@/components/Partners";
import Speakers from "@/components/Speakers";
import Venue from "@/components/Venue";
import { event, seoDescription, seoTitle, showTba, siteUrl, speakers } from "@/content/site";
import { pageMeta } from "../page-meta";

export const metadata = pageMeta({ title: seoTitle, description: seoDescription, path: "/" });

const lineup = speakers.editions.find((e) => e.year === event.start.slice(0, 4))?.list ?? [];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: `DevFest Kochi ${event.start.slice(0, 4)}`,
  description: seoDescription,
  startDate: event.start,
  endDate: event.end,
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  image: [`${siteUrl}/og.png`],
  url: `${siteUrl}/`,
  location: {
    "@type": "Place",
    name: `${event.place.split(",")[0]} (${event.venue})`,
    address: {
      "@type": "PostalAddress",
      streetAddress: event.venueArea.replace(/,?\s*Kochi\s*\d{6}$/, ""),
      addressLocality: "Kochi",
      addressRegion: "Kerala",
      postalCode: event.venueArea.match(/\d{6}/)?.[0],
      addressCountry: "IN",
    },
  },
  organizer: { "@type": "Organization", name: event.host, url: event.communityUrl, email: event.email },
  offers: { "@type": "Offer", url: event.ticketsUrl, availability: "https://schema.org/InStock" },
  ...(lineup.length && { performer: lineup.map((s) => ({ "@type": "Person", name: s.name })) }),
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <LegacyHash />
      <Hero />
      <Intro />
      {showTba.lineup && <ComingSoon />}
      <Speakers preview />
      <Venue />
      <Partners />
      <Organizers preview />
      <Explore />
    </>
  );
}
