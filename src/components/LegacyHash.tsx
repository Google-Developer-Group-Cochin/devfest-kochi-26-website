"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Sections that used to live on the home page. Old shared links like /#faq land on their own page now.
// The part after # never reaches the server, so this can't be a redirect in next.config.
const moved: Record<string, string> = { "#agenda": "/agenda", "#team": "/team", "#badge": "/badge", "#faq": "/faq" };

export default function LegacyHash() {
  const router = useRouter();
  useEffect(() => {
    const to = moved[window.location.hash];
    if (to) router.replace(to);
  }, [router]);
  return null;
}
