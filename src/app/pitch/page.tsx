import type { Metadata } from "next";
import { headers } from "next/headers";
import QRCode from "qrcode";
import PitchStage from "@/components/PitchStage";
import { siteUrl } from "@/content/site";

export const metadata: Metadata = {
  title: "Pitch a talk · DevFest Kochi 2026",
  description: "The big screen for the DevFest Kochi talk draw: scan the code to enter, and one spin picks who gets the stage.",
  robots: { index: false, follow: false },
};

/** The address the QR code leads to: the entry form on this same site, whatever address the stage screen is opened at. */
async function joinUrl() {
  const sent = await headers();
  const host = (sent.get("x-forwarded-host") ?? sent.get("host") ?? "").split(",")[0].trim();
  const secure = (sent.get("x-forwarded-proto") ?? "").split(",")[0].trim() === "https" || !host.startsWith("localhost");
  // A host that isn't a plain name isn't something to put in a QR code.
  return /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? `${secure ? "https" : "http"}://${host}/pitch/join` : `${siteUrl}/pitch/join`;
}

export default async function Pitch() {
  const url = await joinUrl();
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1e1e1e", light: "#ffffff" } });
  // An image, so nothing from the generated markup is ever treated as markup.
  return <PitchStage url={url} qr={`data:image/svg+xml,${encodeURIComponent(svg)}`} />;
}
