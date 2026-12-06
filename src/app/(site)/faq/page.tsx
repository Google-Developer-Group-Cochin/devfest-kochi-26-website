import Explore from "@/components/Explore";
import Faq from "@/components/Faq";
import { event, faqs, pageTitle, year } from "@/content/site";
import { pageMeta } from "../../page-meta";

export const metadata = pageMeta({
  title: pageTitle("FAQ"),
  description: `What's included, the code of conduct and how to reach the team: answers about DevFest Kochi ${year}, ${event.dateLabel} at ${event.place}.`,
  path: "/faq",
});

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export default function FaqPage() {
  return (
    <div className="pt-28 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Faq heading="h1" />
      <Explore current="/faq" />
    </div>
  );
}
