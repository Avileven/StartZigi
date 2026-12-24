// ============================================================
// FILE DESTINATION: app/api/gemini/route.js  (replaces the file of 2026-12-21)
// Created: 2026-12-21. Changed 2026-12-24: every call is written to ai_call_log (time, who, model, tokens,
// seconds, cost, and for the testing period the text sent and the answer). The shared parts are in app/api/_ai/common.js.
//
// Every Gemini call of the old app goes through here. The key (GEMINI_API_KEY) lives only on the server
// and never reaches the browser. Before calling Google the server checks:
//   - the model: only the two models the site uses (chosen here from creditType, never from the browser)
//   - the length of the prompt (MAX_PROMPT characters)
//   - the monthly limit: all guests together GUEST_MONTH calls, each registered person USER_MONTH calls
//     (counted in Supabase by ai_call_ticket, see ai_limits SQL). The owner's emails have no limit.
//   - guests: the cheap model only, no Google Search.
// Credits (credits_used) are still taken in InvokeLLM exactly as before.
// ============================================================
import { NextResponse } from "next/server";
import { OWNERS, MAX_PROMPT, GUEST_MONTH, USER_MONTH, GOOGLE, whoIs, takeTicket, logCall, costOf, kindOf, answerText } from "../_ai/common.js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FLASH = "gemini-3.6-flash";
const PRO = "gemini-3.1-pro-preview";
// For the testing period: also keep the text sent and the answer. Set to false to stop (counts and costs stay).
const KEEP_TEXT = true;

const fail = (status, error) => NextResponse.json({ error }, { status });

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

  if (!(user && OWNERS.includes(user.email))) {
    const t = await takeTicket(user ? `user:${user.id}` : "guests", user ? USER_MONTH : GUEST_MONTH);
    if (t === "LIMIT") return fail(429, "AI_LIMIT");
    if (t !== "OK") return fail(503, "The AI is not available right now. Try again later.");
  }

  const requestBody = { contents: [{ parts: [{ text: prompt }] }] };
  if (search) requestBody.tools = [{ google_search: {} }];
  const base = { user_id: user ? user.id : null, email: user ? user.email : null, kind: kindOf(prompt, body.creditType), model, search };
  const started = Date.now();

  try {
    const res = await fetch(`${GOOGLE}/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    const used = data.modelVersion || model;
    const c = costOf(used, data.usageMetadata || {}, search && res.ok);
    const texts = KEEP_TEXT ? { prompt, answer: res.ok ? answerText(data) : JSON.stringify(data.error || data).slice(0, 2000) } : {};
    await logCall({ ...base, ...texts, model: used, duration_ms: Date.now() - started, tokens_in: c.tin, tokens_out: c.tout, tokens_thinking: c.think, cost_usd: c.usd, ok: res.ok });
    if (!res.ok) return fail(502, `Gemini API error: ${(data.error && data.error.message) || res.statusText}`);
    return NextResponse.json({ data, model });
  } catch {
    await logCall({ ...base, ...(KEEP_TEXT ? { prompt } : {}), duration_ms: Date.now() - started, ok: false });
    return fail(502, "The AI did not answer.");
  }
}
