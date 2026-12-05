import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** The public game's own address. The domain must be added to the Vercel project and pointed at it in DNS first
    (see the "Glitch in Kochi subdomain" section in README.md). */
const GLITCH_HOSTS = new Set(["glitch.devfestkochi.in", "glitch.devfest.kochi.in"]);

/**
 * Serve the public game at the root of its own subdomain, while keeping the main site's /glitch route (which the 404
 * page frames) working. API routes and static files are not matched, so the game's leaderboard keeps working there.
 */
export function proxy(request: NextRequest) {
  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (!GLITCH_HOSTS.has(host)) return NextResponse.next();

  const url = request.nextUrl.clone();
  if (url.pathname === "/") {
    url.pathname = "/glitch";
    return NextResponse.rewrite(url);
  }
  if (url.pathname === "/game" || url.pathname.startsWith("/game/")) {
    url.pathname = "/glitch";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/game", "/game/:path*"],
};
