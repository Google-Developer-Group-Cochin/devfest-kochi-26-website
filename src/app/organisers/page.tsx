import type { Metadata } from "next";
import OrganiserBoard from "@/components/OrganiserBoard";

export const metadata: Metadata = {
  title: "Organisers · Glitch in Kochi",
  robots: { index: false, follow: false },
};

export default function Organisers() {
  return (
    <main id="main" className="mx-auto max-w-5xl px-4 py-10">
      <OrganiserBoard />
    </main>
  );
}
