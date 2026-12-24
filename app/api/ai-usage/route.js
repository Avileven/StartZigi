// ============================================================
// FILE DESTINATION: app/api/ai-usage/route.js  (NEW file)
// Created: 2026-12-24
//
// The numbers for the founder's usage page (/lab/usage): how many Gemini calls, and what they cost.
// Only the owner's emails can read it. Reads the table ai_call_log with the server key.
// ============================================================
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const OWNERS = ["avi668411@gmail.com", "avi@leventhal.co.il"];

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

  const since = new Date(Date.now() - 30 * 86400e3).toISOString();
  const res = await fetch(`${url}/rest/v1/ai_call_log?select=created_at,email,kind,model,search,tokens_in,tokens_out,tokens_thinking,cost_usd,ok&created_at=gte.${since}&order=created_at.desc&limit=5000`, {
    headers: { apikey: service, Authorization: `Bearer ${service}` },
    cache: "no-store",
  });
  if (!res.ok) return NextResponse.json({ error: "Could not read ai_call_log. Was sql/ai_call_log.sql run?" }, { status: 500 });
  const rows = await res.json();

  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const sum = (list) => ({ calls: list.length, usd: list.reduce((a, r) => a + Number(r.cost_usd || 0), 0) });
  const after = (t) => rows.filter((r) => new Date(r.created_at).getTime() >= t);

  const kinds = {};
  for (const r of rows) {
    const k = r.kind || "other";
    kinds[k] = kinds[k] || { kind: k, calls: 0, usd: 0, tokens_in: 0, tokens_out: 0, tokens_thinking: 0 };
    const x = kinds[k];
    x.calls += 1; x.usd += Number(r.cost_usd || 0);
    x.tokens_in += r.tokens_in || 0; x.tokens_out += r.tokens_out || 0; x.tokens_thinking += r.tokens_thinking || 0;
  }

  return NextResponse.json({
    today: sum(after(dayStart)),
    week: sum(after(now.getTime() - 7 * 86400e3)),
    month: sum(rows),
    kinds: Object.values(kinds).sort((a, b) => b.usd - a.usd),
    recent: rows.slice(0, 50),
  });
}
