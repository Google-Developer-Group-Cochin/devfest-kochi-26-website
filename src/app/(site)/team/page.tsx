import Explore from "@/components/Explore";
import Organizers from "@/components/Organizers";
import teamJson from "@/content/team.json";
import { event, pageTitle, year } from "@/content/site";
import { pageMeta } from "../../page-meta";

export const metadata = pageMeta({
  title: pageTitle("Team"),
  description: `DevFest Kochi is run by volunteers from ${event.host}, the Google Developer Group for Kochi. Meet the organizers and the ${teamJson.length} volunteers behind DevFest Kochi ${year}.`,
  path: "/team",
});

export default function TeamPage() {
  return (
    <div className="pt-28 sm:pt-36">
      <Organizers heading="h1" />
      <Explore current="/team" />
    </div>
  );
}
