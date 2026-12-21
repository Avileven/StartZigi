// ============================================================
// FILE DESTINATION: app/api/gemini/route.js  (NEW file)
// Created: 2026-12-21
//
// Every Gemini call of the site goes through here. The key (GEMINI_API_KEY) lives only on the server
// and never reaches the browser. Before calling Google the server checks:
//   - the model: only the two models the site uses (chosen here from creditType, never from the browser)
//   - the length of the prompt (MAX_PROMPT characters)
//   - the monthly limit: all guests together GUEST_MONTH calls, each registered person USER_MONTH calls
//     (counted in Supabase by ai_call_ticket, see ai_limits SQL). The owner's emails have no limit.
//   - guests: the cheap model only, no Google Search.
// Credits (credits_used) are still taken in InvokeLLM exactly as before.
// ============================================================
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_PROMPT = 20000;
const GUEST_MONTH = 1500;
const USER_MONTH = 1000;
const EXEMPT = ["avi668411@gmail.com", "avi@leventhal.co.il"];
const FLASH = "gemini-3.5-flash";
const PRO = "gemini-3.1-pro-preview";
const GOOGLE = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";

const fail = (status, error) => NextResponse.json({ error }, { status });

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

// One call counted against the monthly limit. Returns "OK" or "LIMIT"; anything else means the check failed.
async function takeTicket(who, limit) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return "ERROR";
  try {
    const res = await fetch(`${url}/rest/v1/rpc/ai_call_ticket`, {
      method: "POST",
      headers: { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_who: who, p_limit: limit }),
      cache: "no-store",
    });
    if (!res.ok) return "ERROR";
    return String(await res.json());
  } catch {
    return "ERROR";
  }
}

export async function POST(req) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail(500, "The AI is not set up on the server.");

  let body = {};
  try { body = await req.json(); } catch {}
  const prompt = typeof body.prompt === "string" ? body.prompt : "";
  if (!prompt.trim()) return fail(400, "Empty request.");
  if (prompt.length > MAX_PROMPT) return fail(413, "The request is too long.");

  const user = await whoIs(req);
  const studio = body.creditType === "studio_basic" || body.creditType === "studio_boost";
  const model = user && studio ? PRO : FLASH;
  const search = !!(user && body.enableSearch);

  if (!(user && EXEMPT.includes(user.email))) {
    const t = await takeTicket(user ? `user:${user.id}` : "guests", user ? USER_MONTH : GUEST_MONTH);
    if (t === "LIMIT") return fail(429, "AI_LIMIT");
    if (t !== "OK") return fail(503, "The AI is not available right now. Try again later.");
  }

  const requestBody = { contents: [{ parts: [{ text: prompt }] }] };
  if (search) requestBody.tools = [{ google_search: {} }];

  try {
    const res = await fetch(`${GOOGLE}/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return fail(502, `Gemini API error: ${(data.error && data.error.message) || res.statusText}`);
    return NextResponse.json({ data, model });
  } catch {
    return fail(502, "The AI did not answer.");
  }
}
