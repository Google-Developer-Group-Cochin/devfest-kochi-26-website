import type { Metadata } from "next";
import PitchAdmin from "@/components/PitchAdmin";

export const metadata: Metadata = {
  title: "Talk draw admin · DevFest Kochi 2026",
  description: "Organisers only: the talk pitches.",
  robots: { index: false, follow: false },
};

export default function PitchAdminPage() {
  return <PitchAdmin />;
}
