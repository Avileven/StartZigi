// ============================================================
// FILE DESTINATION: app/d/[code]/page.jsx  (NEW file)
// Created: 2026-12-25
// startzig.com/d/<code>: a shared demo. Anyone can look; sending feedback needs a StartZig account.
// The title and text of the card that LinkedIn, Facebook and WhatsApp show come from here;
// the picture of the card comes from opengraph-image.jsx next to this file.
// ============================================================
import Viewer from "./Viewer";
import { shareByCode } from "../../api/_ai/share.js";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const share = await shareByCode(String(params.code || "").toLowerCase());
  if (!share || !share.is_on) return { title: "StartZig demo", robots: { index: false } };
  const title = share.app || "A new app";
  const description = share.tagline || share.subtitle || "A clickable demo. Try it and tell the founder what you think.";
  return {
    title: `${title} · try the demo`,
    description,
    robots: { index: false },
    openGraph: { title, description, type: "website", siteName: "StartZig" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function SharedDemoPage({ params }) {
  return <Viewer code={String(params.code || "").toLowerCase()} />;
}
