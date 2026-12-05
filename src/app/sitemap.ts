import type { MetadataRoute } from "next";
import { sitePages } from "@/components/site-pages";
import { siteUrl } from "@/content/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${siteUrl}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    ...sitePages.map((p) => ({ url: `${siteUrl}${p.href}`, lastModified, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${siteUrl}/glitch`, lastModified, changeFrequency: "daily" as const, priority: 0.6 },
    { url: `${siteUrl}/privacy`, lastModified, changeFrequency: "yearly", priority: 0.2 },
  ];
}
