// The site's own pages. Nav, the "Keep exploring" cards and the sitemap read from this list.
export const sitePages = [
  { href: "/speakers", label: "Speakers", blurb: "Who's on stage this year, and the lineups from past editions.", art: "kathakali", tint: "var(--color-pastel-yellow)" },
  { href: "/agenda", label: "Agenda", blurb: "Every keynote, talk, workshop and panel, room by room.", art: "houseboat", tint: "var(--color-pastel-blue)" },
  { href: "/team", label: "Team", blurb: "The GDG Cochin volunteers who put DevFest Kochi together.", art: "mattancherry", tint: "var(--color-pastel-green)" },
  { href: "/venue", label: "Venue", blurb: "Where it is, when gates open, and how to get there.", art: "edappally", tint: "var(--color-pastel-yellow)" },
  { href: "/badge", label: "Badge", blurb: "Make your attendee card and post it with #DevFestKochi.", art: "ferry", tint: "var(--color-pastel-blue)" },
  { href: "/faq", label: "FAQ", blurb: "What's included, the code of conduct and how to reach us.", art: "malayattoor", tint: "var(--color-pastel-red)" },
] as const;
