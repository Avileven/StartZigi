// ============================================================
// FILE DESTINATION: app/api/_ai/common.js  (NEW file)
// Changed: 2026-12-30: the kind "lab: directions" (app/api/lab-directions).
// Changed: 2026-12-27: labels for the new request prompt and for AI screens on the usage page.
// Created: 2026-12-24. Changed 2026-12-24 evening: the kind "lab: feature request" and the owner check ownerOf.
//
// What the two Gemini routes share (app/api/gemini and app/api/gemini-stream):
// who is calling, the monthly limit, the price list, and writing one row to ai_call_log.
// The folder name starts with "_" so Next.js does not turn it into a web address.
// ============================================================

const OWNER_LIST = ["avi668411@gmail.com", "avi@leventhal.co.il"];
// OWNER_EMAILS (optional, on Vercel): a comma-separated list that replaces the list above.
export const OWNERS = process.env.OWNER_EMAILS ? process.env.OWNER_EMAILS.split(",").map((x) => x.trim().toLowerCase()) : OWNER_LIST;
export const MAX_PROMPT = 40000; // 25.12: the Blueprint prompt grew to about 23K characters with the six new templates
export const GUEST_MONTH = 1500;
export const USER_MONTH = 1000;
export const GOOGLE = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";

// Price per 1M tokens in USD, paid tier, prompts up to 200K tokens.
// Source: Google's price page (ai.google.dev/gemini-api/docs/pricing, read 24.12.2026).
// Output includes the model's "thinking". From 1 January 2027 Google raises 3.6 Flash and 3.8 Flash to $1.50 / $7.50.
// gemini-3.5-flash is retired: Google sends its calls to gemini-3.6-flash (deprecations page, 24.12.2026). The site now calls 3.6 by name.
// When Google changes a price, change it here only.
const NEW_FLASH_PRICE_FROM = Date.parse("2027-01-01T00:00:00Z");
export function priceOf(model) {
  const later = Date.now() >= NEW_FLASH_PRICE_FROM;
  const flash = later ? { in: 1.5, out: 7.5 } : { in: 0.75, out: 3.75 };
  const list = [
    ["gemini-3.8-flash", flash],
    ["gemini-3.6-flash", flash],
    ["gemini-3.5-flash-lite", { in: 0.3, out: 2.5 }],
    ["gemini-3.5-flash", flash],
    ["gemini-3.1-flash-lite", { in: 0.25, out: 1.5 }],
    ["gemini-3.1-pro-preview", { in: 2, out: 12 }],
    ["gemini-3-flash-preview", { in: 0.5, out: 3 }],
    ["gemini-2.5-flash-lite", { in: 0.1, out: 0.4 }],
  ];
  const m = String(model || "");
  const hit = list.find(([id]) => m.startsWith(id));
  return hit ? hit[1] : flash;
}
// Google Search: $14 per 1,000 requests after the free 5,000 a month; counted here at full price.
export const SEARCH_PRICE = 0.014;

// The models the owner may try on the test page (/lab/bench). Everyone else always gets the site's model.
export const TRY_MODELS = ["gemini-3.6-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];

export function costOf(model, usage, search) {
  const p = priceOf(model);
  const tin = usage.promptTokenCount || 0;
  const tout = usage.candidatesTokenCount || 0;
  const think = usage.thoughtsTokenCount || 0;
  const usd = (tin * p.in + (tout + think) * p.out) / 1e6 + (search ? SEARCH_PRICE : 0);
  return { tin, tout, think, usd: Math.round(usd * 1e6) / 1e6 };
}

// What the call was for, so the usage page can show the cost of each kind.
export function kindOf(prompt, creditType) {
  if (prompt.startsWith("You turn an app idea into a Blueprint")) return "lab: build demo";
  if (prompt.startsWith("You are the AI inside the app")) return "lab: AI tool run";
  if (prompt.startsWith("You add one feature to an existing app demo") || prompt.startsWith("You add what the person asked for")) return "lab: feature request";
  if (prompt.startsWith("You build one screen") || prompt.startsWith("You plan one screen")) return "lab: new screen";
  if (prompt.startsWith("You suggest other directions")) return "lab: directions";
  return creditType ? `app: ${creditType}` : "app: other";
}

export async function whoIs(req) {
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
export async function takeTicket(who, limit) {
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

// One row in ai_call_log. A failure to write never stops the answer.
export async function logCall(row) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return;
  const send = (r) => fetch(`${url}/rest/v1/ai_call_log`, {
    method: "POST",
    headers: { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(r),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  try {
    const res = await send(row);
    // 25.12: before the "fit" column exists (sql/ai_call_log_fit.sql), keep logging without it
    if (!res.ok && row.fit !== undefined) { const { fit, ...rest } = row; await send(rest); }
  } catch {}
}

export const answerText = (data) => {
  try { return (data.candidates || []).map((c) => ((c.content && c.content.parts) || []).map((p) => p.text || "").join("")).join("\n"); } catch { return ""; }
};

// Is the caller one of the owners? Returns the user or null.
export async function ownerOf(req) {
  const u = await whoIs(req);
  return u && OWNERS.includes(u.email) ? u : null;
}

// A small Supabase REST call with the server key. Returns { ok, data }.
export async function db(path, init = {}) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return { ok: false, data: null };
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      ...init,
      headers: { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json", ...(init.headers || {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: null };
  }
}
