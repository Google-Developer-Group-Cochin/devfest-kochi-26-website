import type { Metadata } from "next";
import PitchForm from "@/components/PitchForm";

export const metadata: Metadata = {
  title: "Pitch your talk · DevFest Kochi 2026",
  description: "Enter the DevFest Kochi talk draw: tell us what you'd talk about, and one spin picks who gets the stage.",
  robots: { index: false, follow: false },
};

export default function PitchJoin() {
  return <PitchForm />;
}
