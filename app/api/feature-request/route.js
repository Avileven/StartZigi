// ============================================================
// FILE DESTINATION: app/api/feature-request/route.js  (NEW file)
// Created: 2026-12-24
// Changed 2026-12-28: runs on 3.1 Flash Lite, once more on 3.8 Flash if Lite's answer cannot be used.
// Changed 2026-12-28: the owner can try another model from the comparison page (body.model, Lite).
// Changed: 2026-12-27 evening: returns the call's cost too (the owner's comparison page).
// Changed: 2026-12-27: the answer has "parts" (up to 3, one per thing asked); the engine adds a screen for a piece left out. Returns { parts } too.
// Changed: 2026-12-26: the answer can be { screen } when nothing in the app really fits; the Studio then asks app/api/feature-screen to build it.
//
// "Request a feature" in the lab (approved 24.12).
//   POST  { text, summary, ready }  -> one Gemini call; the answer is checked by the engine (src/engine/compose/recipe.js)
//         and comes back as { id, use } or { id, recipe }. If the AI fails, the engine still builds a working
//         recipe from the words (founder: never "doesn't exist"). Every request is kept in feature_requests.
//   GET   ?list=approved            -> the recipes the founder approved (offered to demos that fit)
//   GET   ?list=all                 -> every request (owners only, for /lab/features)
//   PATCH { id, status, note }      -> approve or reject (owners only)
// The cost of each call is written to ai_call_log like every other call.
// 1.1.2027: this is Pro. It needs an account and a Zig (app/api/_ai/zigs.js); the Zig is taken only when the AI
// answered. The answer carries zigs (what is left) and pass (the screens it builds are part of the same Zig).
// No Zig left: 402 { error: "NO_ZIGS", zigs }. Not signed in: 401 SIGN_IN.
// ============================================================
import { NextResponse } from "next/server";
import { TRY_MODELS, OWNERS, GOOGLE, USER_MONTH, GUEST_MONTH, whoIs, ownerOf, takeTicket, logCall, costOf, kindOf, answerText, db } from "../_ai/common.js";
import { zigsOf, spendZig, passFor, isOwner } from "../_ai/zigs.js";
import { buildRecipePrompt, validateRecipe, recipeFromText } from "@/engine/compose/recipe.js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// the same model and settings as building a demo (app/api/gemini-stream, decided 24.12)
// 28.12 (founder approved): requests run on 3.1 Flash Lite (about 0.1 cent and 4 s on the owner's 5-idea test);
// if Lite's answer cannot be used, the same request is asked once more on 3.8 Flash.
const MODEL = "gemini-3.1-flash-lite";
const STRONG = "gemini-3.8-flash";
const KEEP_TEXT = true;

const fail = (status, error) => NextResponse.json({ error }, { status });
const s = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const list = (v, n, m) => (Array.isArray(v) ? v.slice(0, n).map((x) => s(x, m)).filter(Boolean) : []);

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch {}
  const text = s(body.text, 300);
  if (!text) return fail(400, "Empty request.");
  const sum = body.summary && typeof body.summary === "object" ? body.summary : {};
  const x = {
    text, app: s(sum.app, 60) || "My app", idea: s(sum.idea, 400), base: s(sum.base, 20) || "personal",
    entities: list(sum.entities, 8, 200), tabs: list(sum.tabs, 12, 40),
    ready: (Array.isArray(body.ready) ? body.ready : []).slice(0, 30).map((f) => ({ id: s(f && f.id, 30), name: s(f && f.name, 40), blurb: s(f && f.blurb, 140) })).filter((f) => /^f\.[a-z]+$/.test(f.id)),
  };
  const readyIds = x.ready.map((f) => f.id);
  const user = await whoIs(req);
  // 28.12: the owner's test page can try another model (Lite); everyone else gets MODEL
  const model = user && OWNERS.includes(user.email) && TRY_MODELS.includes(body.model) ? body.model : MODEL;
  const tries = model === MODEL ? [MODEL, STRONG] : [model];
  const genOf = (m) => (m === STRONG ? { thinkingConfig: { thinkingLevel: "low" } } : {});
  const key = process.env.GEMINI_API_KEY;

  let use = null, recipe = null, screen = null, parts = [], source = "ai", cost = 0, zigs = null;
  if (key && !isOwner(user)) {
    if (!user) return fail(401, "SIGN_IN");
    const z = await zigsOf(user);
    if (!z.ok) return fail(503, "ZIGS_UNAVAILABLE");
    if (z.state.left <= 0) return NextResponse.json({ error: "NO_ZIGS", zigs: z.state }, { status: 402 });
    zigs = z.state;
  }
  if (key && !(user && OWNERS.includes(user.email))) {
    const t = await takeTicket(user ? `user:${user.id}` : "guests", user ? USER_MONTH : GUEST_MONTH);
    if (t === "LIMIT") return fail(429, "AI_LIMIT");
  }
  if (key) {
    const prompt = buildRecipePrompt(x);
    for (const m of tries) {
    const started = Date.now();
    const base = { user_id: user ? user.id : null, email: user ? user.email : null, kind: kindOf(prompt), model: m, search: false, variant: m === STRONG && tries.length > 1 ? "feature-fallback" : "feature" };
    try {
      const res = await fetch(`${GOOGLE}/v1beta/models/${m}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { ...genOf(m), responseMimeType: "application/json" } }),
        cache: "no-store",
        signal: AbortSignal.timeout(45000),
      });
      const data = await res.json().catch(() => ({}));
      const used = data.modelVersion || m;
      const c = costOf(used, data.usageMetadata || {}, false); cost += c.usd || 0;
      const answer = res.ok ? answerText(data) : "";
      await logCall({ ...base, ...(KEEP_TEXT ? { prompt, answer: answer || JSON.stringify(data.error || data).slice(0, 2000) } : {}), model: used, duration_ms: Date.now() - started,
        tokens_in: c.tin, tokens_out: c.tout, tokens_thinking: c.think, cost_usd: c.usd, ok: res.ok });
      if (res.ok && answer) {
        const v = validateRecipe(answer, { ready: readyIds, text, app: x.app });
        use = v.use; recipe = v.recipe; screen = v.screen || null; parts = v.parts || [];
      }
    } catch {
      await logCall({ ...base, ...(KEEP_TEXT ? { prompt } : {}), duration_ms: Date.now() - started, ok: false });
    }
    if (use || recipe || screen) break;
    }
  }
  if (!use && !recipe && !screen) { recipe = recipeFromText(text); source = "local"; parts = [{ asked: text, kind: "recipe", recipe }]; }
  // the Zig: only when the AI built it (a local recipe from the words is free)
  if (key && user && source === "ai") { const z = await spendZig(user); if (z.state) zigs = z.state; }
  if (recipe) recipe.source = source;

  // a screen the AI will build is kept in the same column, marked kind "screen" (no table change)
  const row = { user_id: user ? user.id : null, email: user ? user.email : null, idea: x.idea, app: x.app, base: x.base, request: text,
    recipe: recipe ? { ...recipe, ...(screen ? { also: parts.filter((p) => p.kind === "screen").map((p) => p.screen.name) } : {}) } : screen ? { kind: "screen", ...screen } : null,
    use_feature: use, source, status: use && !recipe && !screen ? "ready" : "new" };
  const saved = await db("feature_requests", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(row) });
  const id = saved.ok && Array.isArray(saved.data) && saved.data[0] ? saved.data[0].id : null;
  return NextResponse.json({ id, use, recipe, screen, parts, cost, zigs, ...(user && !isOwner(user) && (screen || parts.some((p) => p.kind === "screen")) ? { pass: passFor(user) } : {}) });
}

export async function GET(req) {
  const which = new URL(req.url).searchParams.get("list");
  if (which === "approved") {
    const r = await db("feature_requests?status=eq.approved&select=id,recipe&order=decided_at.desc&limit=200");
    return NextResponse.json({ list: r.ok && Array.isArray(r.data) ? r.data.filter((x) => x.recipe && x.recipe.kind !== "screen") : [] });
  }
  if (!(await ownerOf(req))) return fail(403, "Not allowed.");
  const r = await db("feature_requests?select=*&order=created_at.desc&limit=500");
  if (!r.ok) return fail(502, "Could not read the requests. Was the table created?");
  return NextResponse.json({ list: r.data || [] });
}

export async function PATCH(req) {
  if (!(await ownerOf(req))) return fail(403, "Not allowed.");
  let body = {};
  try { body = await req.json(); } catch {}
  const id = s(body.id, 40);
  const status = ["approved", "rejected", "new"].includes(body.status) ? body.status : null;
  if (!id || !status) return fail(400, "Missing id or status.");
  const patch = { status, decided_at: status === "new" ? null : new Date().toISOString() };
  if (typeof body.note === "string") patch.note = body.note.slice(0, 500);
  const r = await db(`feature_requests?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(patch) });
  if (!r.ok) return fail(502, "Could not save.");
  return NextResponse.json({ ok: true });
}
