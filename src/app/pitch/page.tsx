import type { Metadata } from "next";
import PitchStage from "@/components/PitchStage";

export const metadata: Metadata = {
  title: "Pitch a talk · DevFest Kochi 2026",
  description: "The big screen for the DevFest Kochi talk draw: one spin picks who gets the stage.",
  robots: { index: false, follow: false },
};

export default function Pitch() {
  return <PitchStage />;
}
