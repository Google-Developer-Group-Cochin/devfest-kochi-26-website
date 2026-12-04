import Explore from "@/components/Explore";
import Venue from "@/components/Venue";
import { event, pageTitle, year } from "@/content/site";
import { pageMeta } from "../../page-meta";

export const metadata = pageMeta({
  title: pageTitle("Venue"),
  description: `DevFest Kochi ${year} is at ${event.venue}, ${event.venueArea}, on ${event.dateLabel}. Directions, gate time and calendar links.`,
  path: "/venue",
});

export default function VenuePage() {
  return (
    <div className="pt-28 sm:pt-36">
      <Venue heading="h1" />
      <Explore current="/venue" />
    </div>
  );
}
