import type { Metadata } from "next";
import PitchAdmin from "@/components/PitchAdmin";

export const metadata: Metadata = {
  title: "Talk draw admin · DevFest Kochi 2026",
  description: "Organisers only: runs the talk draw's big screen.",
  robots: { index: false, follow: false },
};

export default function PitchAdminPage() {
  return <PitchAdmin />;
}
