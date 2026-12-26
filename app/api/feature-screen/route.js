// ============================================================
// FILE DESTINATION: app/api/feature-screen/route.js  (NEW file)
// Created: 2026-12-26
//
// Builds (or changes) a screen the AI writes for one request, when nothing in the app really fits (founder, 26.12:
// the first build uses only the engine; after that, if it doesn't see something that fits, it makes it itself).
//   POST { spec:{name,blurb,what}, summary, look, data, html?, instruction?, error? } -> { html }
// One Gemini call, same model as building a demo. The answer is checked by the engine (src/engine/compose/screen.js);
// the Studio then loads it in a closed box and checks it works before it goes into the demo.
// The cost of each call is written to ai_call_log (variant "screen") like every other call.
// ============================================================
import { NextResponse } from "next/server";
import { OWNERS, GOOGLE, USER_MONTH, GUEST_MONTH, whoIs, takeTicket, logCall, costOf, kindOf, answerText } from "../_ai/common.js";
import { buildScreenPrompt, validateScreen, SCREEN_LIMITS } from "@/engine/compose/screen.js";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MODEL = "gemini-3.8-flash";
const KEEP_TEXT = true;

const fail = (status, error) => NextResponse.json({ error }, { status });
const s = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const list = (v, n, m) => (Array.isArray(v) ? v.slice(0, n).map((x) => s(x, m)).filter(Boolean) : []);

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch {}
  const sp = body.spec && typeof body.spec === "object" ? body.spec : {};
  const spec = { name: s(sp.name, SCREEN_LIMITS.name) || "New screen", blurb: s(sp.blurb, SCREEN_LIMITS.blurb), what: s(sp.what, SCREEN_LIMITS.what) };
  if (!spec.what) return fail(400, "Missing what the screen should do.");
  const sum = body.summary && typeof body.summary === "object" ? body.summary : {};
  const summary = { app: s(sum.app, 60), idea: s(sum.idea, 400), entities: list(sum.entities, 8, 200), tabs: list(sum.tabs, 12, 40) };
  const look = body.look && typeof body.look === "object" ? { primary: s(body.look.primary, 30), hero: s(body.look.hero, 30) } : {};
  const html = s(body.html, SCREEN_LIMITS.html);
  const instruction = s(body.instruction, SCREEN_LIMITS.instruction);
  const error = s(body.error, 300);

  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail(503, "AI is not set up.");
  const user = await whoIs(req);
  if (!(user && OWNERS.includes(user.email))) {
    const t = await takeTicket(user ? `user:${user.id}` : "guests", user ? USER_MONTH : GUEST_MONTH);
    if (t === "LIMIT") return fail(429, "AI_LIMIT");
  }

  const prompt = buildScreenPrompt({ spec, summary, look, html, instruction, error });
  const started = Date.now();
  const base = { user_id: user ? user.id : null, email: user ? user.email : null, kind: kindOf(prompt), model: MODEL, search: false, variant: html ? "screen-change" : "screen" };
  try {
    const res = await fetch(`${GOOGLE}/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { thinkingConfig: { thinkingLevel: "low" } } }),
      cache: "no-store",
      signal: AbortSignal.timeout(110000),
    });
    const data = await res.json().catch(() => ({}));
    const used = data.modelVersion || MODEL;
    const c = costOf(used, data.usageMetadata || {}, false);
    const answer = res.ok ? answerText(data) : "";
    await logCall({ ...base, ...(KEEP_TEXT ? { prompt: prompt.slice(0, 20000), answer: (answer || JSON.stringify(data.error || data)).slice(0, 100000) } : {}), model: used, duration_ms: Date.now() - started,
      tokens_in: c.tin, tokens_out: c.tout, tokens_thinking: c.think, cost_usd: c.usd, ok: res.ok });
    if (!res.ok || !answer) return fail(502, "The AI did not answer.");
    const v = validateScreen(answer);
    if (!v.html) return NextResponse.json({ html: null, error: v.error, cost: c.usd });
    return NextResponse.json({ html: v.html, cost: c.usd });
  } catch {
    await logCall({ ...base, ...(KEEP_TEXT ? { prompt: prompt.slice(0, 20000) } : {}), duration_ms: Date.now() - started, ok: false });
    return fail(504, "The AI took too long.");
  }
}
