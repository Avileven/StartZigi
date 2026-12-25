// ============================================================
// FILE DESTINATION: app/api/ai-usage/route.js  (NEW file)
// Created: 2026-12-24
//
// The numbers for the founder's usage page (/lab/usage): how many Gemini calls, and what they cost.
// Changed 2026-12-25: also the numbers of shared demos (sharing).
// Only the owner's emails can read it. Reads the table ai_call_log with the server key.
// ============================================================
import { NextResponse } from "next/server";
import { OWNERS } from "../_ai/common.js";

export const dynamic = "force-dynamic";


async function whoIs(req) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    const u = await res.json();
    return u && u.id ? { id: u.id, email: String(u.email || "").toLowerCase() } : null;
  } catch {
    return null;
  }
}

export async function GET(req) {
  const user = await whoIs(req);
  if (!user || !OWNERS.includes(user.email)) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return NextResponse.json({ error: "Not set up on the server." }, { status: 500 });

  // one call, with the text sent and the answer (for reading it on the usage page)
  const one = new URL(req.url).searchParams.get("id");
  if (one) {
    const r = await fetch(`${url}/rest/v1/ai_call_log?select=id,created_at,email,kind,model,prompt,answer&id=eq.${encodeURIComponent(one)}`, { headers: { apikey: service, Authorization: `Bearer ${service}` }, cache: "no-store" });
    const list = r.ok ? await r.json() : [];
    return NextResponse.json(list[0] || { error: "Not found." }, { status: list[0] ? 200 : 404 });
  }

  const since = new Date(Date.now() - 30 * 86400e3).toISOString();
  const cols = "id,created_at,email,kind,model,variant,search,tokens_in,tokens_out,tokens_thinking,cost_usd,duration_ms,ok";
  const get = (c) => fetch(`${url}/rest/v1/ai_call_log?select=${c}&created_at=gte.${since}&order=created_at.desc&limit=5000`, { headers: { apikey: service, Authorization: `Bearer ${service}` }, cache: "no-store" });
  // 25.12: read the template decision too; before sql/ai_call_log_fit.sql is run, read without it
  let res = await get(`${cols},fit`);
  if (!res.ok) res = await get(cols);
  if (!res.ok) return NextResponse.json({ error: "Could not read ai_call_log. Was sql/ai_call_log.sql run?" }, { status: 500 });
  const rows = await res.json();

  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const sum = (list) => ({ calls: list.length, usd: list.reduce((a, r) => a + Number(r.cost_usd || 0), 0) });
  const after = (t) => rows.filter((r) => new Date(r.created_at).getTime() >= t);

  const kinds = {};
  for (const r of rows) {
    const k = r.kind || "other";
    kinds[k] = kinds[k] || { kind: k, calls: 0, usd: 0, tokens_in: 0, tokens_out: 0, tokens_thinking: 0, ms: 0, timed: 0 };
    const x = kinds[k];
    x.calls += 1; x.usd += Number(r.cost_usd || 0);
    if (r.duration_ms) { x.ms += r.duration_ms; x.timed += 1; }
    x.tokens_in += r.tokens_in || 0; x.tokens_out += r.tokens_out || 0; x.tokens_thinking += r.tokens_thinking || 0;
  }

  // sharing demos (25.12): links, views, answers and people who joined through a link. Empty until sql/lab_sharing.sql is run.
  const H = { headers: { apikey: service, Authorization: `Bearer ${service}` }, cache: "no-store" };
  let sharing = null;
  try {
    const [sh, fb] = await Promise.all([
      fetch(`${url}/rest/v1/lab_shares?select=is_on,views&limit=10000`, H),
      fetch(`${url}/rest/v1/lab_feedback?select=joined_via_link,created_at&limit=20000`, H),
    ]);
    if (sh.ok && fb.ok) {
      const S = await sh.json(), F = await fb.json();
      sharing = { links: S.length, on: S.filter((x) => x.is_on).length, views: S.reduce((a, x) => a + (x.views || 0), 0), answers: F.length, answers30: F.filter((x) => x.created_at >= since).length, joined: F.filter((x) => x.joined_via_link).length };
    }
  } catch {}

  return NextResponse.json({
    sharing,
    today: sum(after(dayStart)),
    week: sum(after(now.getTime() - 7 * 86400e3)),
    month: sum(rows),
    kinds: Object.values(kinds).sort((a, b) => b.usd - a.usd),
    recent: rows.slice(0, 50),
    // builds where no template does the main action, newest first (25.12)
    nofit: rows.filter((r) => r.fit && r.fit.decision === "nearest").slice(0, 100),
    fits: rows.reduce((a, r) => { if (r.fit && r.fit.decision) a[r.fit.decision] = (a[r.fit.decision] || 0) + 1; return a; }, {}),
  });
}
