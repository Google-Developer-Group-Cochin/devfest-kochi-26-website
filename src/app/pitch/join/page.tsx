import type { Metadata } from "next";
import PitchForm from "@/components/PitchForm";

export const metadata: Metadata = {
  title: "Pitch your talk · DevFest Kochi 2026",
  description: "Pitch a talk for the open lightning slot at DevFest Kochi: tell us what you'd talk about.",
  robots: { index: false, follow: false },
};

export default function PitchJoin() {
  return <PitchForm />;
}
