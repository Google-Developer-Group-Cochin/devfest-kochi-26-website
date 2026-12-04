import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  // The game used to be a static page; links and open tabs from before still find it. The query (?replay) carries over.
  redirects: async () => [
    { source: "/game/index.html", destination: "/game", permanent: false },
    // One address for search engines and Google sign-in: the second domain forwards to devfestkochi.in, path and query kept.
    { source: "/:path*", has: [{ type: "host", value: "devfest.gdgcochin.org" }], destination: "https://devfestkochi.in/:path*", permanent: true },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
