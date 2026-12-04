import type { Metadata } from "next";
import { ogAlt, ogSize } from "./og-card";

/**
 * Title, description, canonical URL and share-card tags for one page.
 * Next replaces (not merges) openGraph and twitter between layout and page, so every page sets them in full.
 */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "DevFest Kochi",
      locale: "en_IN",
      type: "website",
      images: [{ url: "/og.png", ...ogSize, alt: ogAlt, type: "image/png" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: "/og.png", alt: ogAlt }] },
  };
}
