// ============================================================
// FILE DESTINATION: app/api/gemini/route.js  (replaces the file of 2026-12-21)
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
//
// 2026-12-24: every call is written to the Supabase table ai_call_log (see sql/ai_call_log.sql): when, who, what kind,
// which model, the tokens Google counted, and what it cost. The founder sees it on /lab/usage.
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

// Price per 1M tokens in USD, from Google's list price (checked 24.12.2026: gemini-3.5-flash $1.50 / $9,
// gemini-3.1-pro-preview $2 / $12, for prompts up to 200K tokens). Output includes the model's "thinking".
// Google Search: $14 per 1,000 requests after the free 5,000 a month; counted here at full price.
// When Google changes a price, change it here only.
const PRICES = {
  "gemini-3.5-flash": { in: 1.5, out: 9 },
  "gemini-3.1-pro-preview": { in: 2, out: 12 },
};
const SEARCH_PRICE = 0.014;

// What the call was for, so the usage page can show the cost of each kind.
function kindOf(prompt, creditType) {
  if (prompt.startsWith("You turn an app idea into a Blueprint")) return "lab: build demo";
  if (prompt.startsWith("You are the AI inside the app")) return "lab: AI tool run";
  return creditType ? `app: ${creditType}` : "app: other";
}

// One row in ai_call_log. A failure to write never stops the answer.
async function logCall(row) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return;
  try {
    await fetch(`${url}/rest/v1/ai_call_log`, {
      method: "POST",
      headers: { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
  } catch {}
}

function costOf(model, usage, search) {
  const p = PRICES[model] || PRICES["gemini-3.5-flash"];
  const tin = usage.promptTokenCount || 0;
  const tout = usage.candidatesTokenCount || 0;
  const think = usage.thoughtsTokenCount || 0;
  const usd = (tin * p.in + (tout + think) * p.out) / 1e6 + (search ? SEARCH_PRICE : 0);
  return { tin, tout, think, usd: Math.round(usd * 1e6) / 1e6 };
}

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
  const base = { user_id: user ? user.id : null, email: user ? user.email : null, kind: kindOf(prompt, body.creditType), model, search };

  try {
    const res = await fetch(`${GOOGLE}/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    const c = costOf(model, data.usageMetadata || {}, search && res.ok);
    await logCall({ ...base, model: data.modelVersion || model, tokens_in: c.tin, tokens_out: c.tout, tokens_thinking: c.think, cost_usd: c.usd, ok: res.ok });
    if (!res.ok) return fail(502, `Gemini API error: ${(data.error && data.error.message) || res.statusText}`);
    return NextResponse.json({ data, model });
  } catch {
    await logCall({ ...base, ok: false });
    return fail(502, "The AI did not answer.");
  }
}
