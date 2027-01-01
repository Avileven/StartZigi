// ============================================================
// FILE DESTINATION: app/api/feature-screen/route.js  (NEW file)
// Created: 2026-12-26
// Changed 2026-12-28: plans run on 3.1 Flash Lite, once more on 3.8 Flash if Lite's plan cannot be used.
// Changed 2026-12-28: the owner can try another model from the comparison page (body.model, Lite).
//
// Builds (or changes) a screen the AI writes for one request, when nothing in the app really fits (founder, 26.12:
// the first build uses only the engine; after that, if it doesn't see something that fits, it makes it itself).
//   POST { spec:{name,blurb,what}, summary, look, data, html?, instruction?, error?, pass? } -> { html, zigs?, pass? }
// One Gemini call, same model as building a demo. The answer is checked by the engine (src/engine/compose/screen.js);
// the Studio then loads it in a closed box and checks it works before it goes into the demo.
// The cost of each call is written to ai_call_log (variant "screen") like every other call.
// Changed 2026-12-28 (founder: the AI should tell the builder, not build): the AI answers with a short plan of our blocks
// (src/engine/compose/plan.js) and the engine draws the page. The answer is a few hundred tokens instead of a whole page.
// A screen made before 28.12 (a whole page the AI wrote) is still changed the old way.
// ============================================================
import { NextResponse } from "next/server";
import { zigsOf, spendZig, passFor, passOk, isOwner } from "../_ai/zigs.js";
import { TRY_MODELS, OWNERS, GOOGLE, USER_MONTH, GUEST_MONTH, whoIs, takeTicket, logCall, costOf, kindOf, answerText } from "../_ai/common.js";
import { buildScreenPrompt, validateScreen, SCREEN_LIMITS } from "@/engine/compose/screen.js";
import { buildPlanPrompt, validatePlan, renderPlan, planOf } from "@/engine/compose/plan.js";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// 28.12 (founder approved): screen plans run on 3.1 Flash Lite; if Lite's plan cannot be used, once more on 3.8 Flash.
// A screen made before 28.12 (a whole page) is still changed on 3.8 Flash.
const MODEL = "gemini-3.1-flash-lite";
const STRONG = "gemini-3.8-flash";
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
  // 28.12: the owner's test page can try another model (Lite); everyone else gets MODEL
  const model = user && OWNERS.includes(user.email) && TRY_MODELS.includes(body.model) ? body.model : MODEL;
  const genOf = (m) => (m === STRONG ? { thinkingConfig: { thinkingLevel: "low" } } : {});
  // 1.1.2027: Pro. A screen built for a feature request comes with its pass (already paid). Changing a screen
  // pays one Zig, only when it worked; the answer carries a pass, so its second try does not pay again.
  let paid = isOwner(user) || passOk(body.pass, user), zigs = null;
  if (!paid) {
    if (!user) return fail(401, "SIGN_IN");
    const z = await zigsOf(user);
    if (!z.ok) return fail(503, "ZIGS_UNAVAILABLE");
    if (z.state.left <= 0) return NextResponse.json({ error: "NO_ZIGS", zigs: z.state }, { status: 402 });
  }
  const done = async (out) => {
    if (!paid) { const z = await spendZig(user); if (z.state) zigs = z.state; paid = true; }
    return NextResponse.json({ ...out, ...(zigs ? { zigs } : {}), ...(user ? { pass: isOwner(user) ? undefined : passOk(body.pass, user) ? body.pass : passFor(user) } : {}) });
  };
  if (!(user && OWNERS.includes(user.email))) {
    const t = await takeTicket(user ? `user:${user.id}` : "guests", user ? USER_MONTH : GUEST_MONTH);
    if (t === "LIMIT") return fail(429, "AI_LIMIT");
  }

  const recData = body.data && typeof body.data === "object" ? { records: body.data.records && typeof body.data.records === "object" ? body.data.records : {} } : { records: {} };
  const oldPlan = html ? planOf(html) : null;
  const byPlan = !html || !!oldPlan; // new screens and screens made from blocks: plan; older whole pages: the old way
  const prompt = byPlan ? buildPlanPrompt({ spec, summary, data: recData, plan: oldPlan, instruction, error }) : buildScreenPrompt({ spec, summary, look, html, instruction, error });
  const tries = !byPlan ? [STRONG] : model === MODEL ? [MODEL, STRONG] : [model];
  let spent = 0, last = null;
  for (const m of tries) {
    const started = Date.now();
    const base = { user_id: user ? user.id : null, email: user ? user.email : null, kind: kindOf(prompt), model: m, search: false, variant: (html ? "screen-change" : "screen") + (byPlan ? "-plan" : "") + (m === STRONG && tries.length > 1 ? "-fallback" : "") };
    try {
      const res = await fetch(`${GOOGLE}/v1beta/models/${m}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: genOf(m) }),
        cache: "no-store",
        signal: AbortSignal.timeout(110000),
      });
      const data = await res.json().catch(() => ({}));
      const used = data.modelVersion || m;
      const c = costOf(used, data.usageMetadata || {}, false); spent += c.usd || 0;
      const answer = res.ok ? answerText(data) : "";
      await logCall({ ...base, ...(KEEP_TEXT ? { prompt: prompt.slice(0, 20000), answer: (answer || JSON.stringify(data.error || data)).slice(0, 100000) } : {}), model: used, duration_ms: Date.now() - started,
        tokens_in: c.tin, tokens_out: c.tout, tokens_thinking: c.think, cost_usd: c.usd, ok: res.ok });
      if (!res.ok || !answer) { last = { status: 502, error: "The AI did not answer." }; continue; }
      if (byPlan) {
        const pv = validatePlan(answer);
        if (pv.plan) return done({ html: renderPlan(pv.plan), plan: pv.plan, cost: spent });
        last = { error: pv.error };
        continue;
      }
      const v = validateScreen(answer);
      if (v.html) return done({ html: v.html, cost: spent });
      last = { error: v.error };
    } catch {
      await logCall({ ...base, ...(KEEP_TEXT ? { prompt: prompt.slice(0, 20000) } : {}), duration_ms: Date.now() - started, ok: false });
      last = { status: 504, error: "The AI took too long." };
    }
  }
  if (last && last.status) return fail(last.status, last.error);
  return NextResponse.json({ html: null, error: (last && last.error) || "No answer", cost: spent });
}
