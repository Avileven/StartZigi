// ============================================================
// FILE DESTINATION: app/d/[code]/opengraph-image.jsx  (NEW file)
// Created: 2026-12-25
// The picture on the card when a shared demo link is pasted in a post or a chat:
// the app's name, its line and its colours. Drawn by Next.js on the server; no AI and no cost.
// ============================================================
import { ImageResponse } from "next/og";
import { shareByCode } from "../../api/_ai/share.js";

export const alt = "A clickable app demo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }) {
  const share = await shareByCode(String(params.code || "").toLowerCase());
  const on = !!(share && share.is_on);
  const l = (on && share.look) || {};
  const bg = l.hero || "#18181b";
  const ink = l.heroInk || "#ffffff";
  const accent = l.heroAccent || l.primary || "#f43f5e";
  const btn = l.primary || accent;
  const btnInk = l.primaryInk || "#ffffff";
  const app = on ? share.app || "A new app" : "StartZig demo";
  const line = on ? share.tagline || share.subtitle || "" : "";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: bg, color: ink, padding: "72px 80px", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 56, height: 56, borderRadius: 28, background: accent, display: "flex" }} />
          <div style={{ fontSize: 30, fontWeight: 700, opacity: 0.85 }}>Clickable demo</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: app.length > 18 ? 84 : 110, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2 }}>{app}</div>
          {line && <div style={{ fontSize: 40, marginTop: 24, opacity: 0.9, lineHeight: 1.25, maxWidth: 1000 }}>{line.length > 90 ? line.slice(0, 88) + "…" : line}</div>}
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", background: btn, color: btnInk, fontSize: 30, fontWeight: 700, padding: "16px 34px", borderRadius: 999 }}>Try it and share your feedback</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
