// ============================================================
// FILE DESTINATION: app/arena/[slug]/page.jsx  (NEW file)
//
// The page of one venture in the Accelerator, e.g. https://www.startzig.com/arena/dealsense
// This part runs on the server so that a link pasted in a post (LinkedIn, Facebook, WhatsApp) shows the venture's
// name and a short description. The page itself is VentureClient.jsx.
// The title and description are read from Supabase with the two public settings NEXT_PUBLIC_SUPABASE_URL and
// NEXT_PUBLIC_SUPABASE_ANON_KEY. If they are not set, the link still works and shows a general title.
// ============================================================
import VentureClient from "./VentureClient";

async function loadVenture(slug) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return null;
    const res = await fetch(
      `${url}/rest/v1/opp_accelerator?slug=eq.${encodeURIComponent(slug)}&select=title,opportunity&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, next: { revalidate: 300 } }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return rows && rows[0] ? rows[0] : null;
  } catch (e) {
    return null;
  }
}

function shorten(text, max = 200) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const v = await loadVenture(slug);
  const title = v ? `${v.title} | StartZig` : "Opportunity | StartZig";
  const description = v ? shorten(v.opportunity) : "Business opportunities shaped by the entrepreneurial community.";
  return {
    title,
    description,
    openGraph: { title, description, type: "website", siteName: "StartZig" },
    twitter: { card: "summary", title, description },
  };
}

export default async function VenturePage({ params }) {
  const { slug } = await params;
  return <VentureClient slug={slug} />;
}
