import Explore from "@/components/Explore";
import Speakers from "@/components/Speakers";
import { event, pageTitle, speakers, year } from "@/content/site";
import { pageMeta } from "../../page-meta";

const thisYear = speakers.editions.find((e) => e.year === year)?.list ?? [];
const past = speakers.editions.filter((e) => e.year !== year && e.list.length).map((e) => e.year).sort();

export const metadata = pageMeta({
  title: pageTitle("Speakers"),
  description:
    `${thisYear.length ? `Meet the ${thisYear.length} speakers` : "Meet the speakers"} at DevFest Kochi ${year}, ${event.dateLabel} at ${event.place}: ` +
    `talks and workshops on AI, Android, Flutter, Cloud and Web.` +
    (past.length ? ` Plus the lineups from ${past.length > 1 ? `${past[0]} to ${past.at(-1)}` : past[0]}.` : ""),
  path: "/speakers",
});

export default function SpeakersPage() {
  return (
    <div className="pt-28 sm:pt-36">
      <Speakers heading="h1" />
      <Explore current="/speakers" />
    </div>
  );
}
