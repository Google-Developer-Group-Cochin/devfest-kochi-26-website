import BadgeMaker from "@/components/BadgeMaker";
import Explore from "@/components/Explore";
import { pageTitle, year } from "@/content/site";
import { pageMeta } from "../../page-meta";

export const metadata = pageMeta({
  title: pageTitle("Badge maker"),
  description: `Going to DevFest Kochi ${year}? Make your attendee card, download it and post it with #DevFestKochi.`,
  path: "/badge",
});

export default function BadgePage() {
  return (
    <div className="pt-28 sm:pt-36">
      <BadgeMaker heading="h1" />
      <Explore current="/badge" />
    </div>
  );
}
