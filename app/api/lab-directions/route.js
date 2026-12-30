// ============================================================
// FILE DESTINATION: app/api/lab-directions/route.js  (NEW file)
// Created: 2026-12-30 (approved 30.12)
//
// "More directions for this demo" (founder 30.12): the AI built the demo one way; the same idea could be built
// as another kind of product. One small call on 3.1 Flash Lite (about 0.1 cent) returns 3 other directions;
// the Studio shows them under the demo, and building one makes a new VERSION of the same venture.
//   POST { idea, app, base, story }  ->  { directions: [{ title, line, base }] }
// The main build prompt is not touched (its accuracy was measured). If the AI fails, 3 directions are made from
// the other templates, so the person always sees something.
// ============================================================
import { NextResponse } from "next/server";
import { OWNERS, GOOGLE, USER_MONTH, GUEST_MONTH, whoIs, takeTicket, logCall, costOf, kindOf, answerText } from "../_ai/common.js";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MODEL = "gemini-3.1-flash-lite";
const BASES = {
  marketplace: "a marketplace: people offer things or services and others find, book or buy them",
  community: "a community: members post, react, vote and talk",
  personal: "a personal tool: one person keeps, tracks and organises their own things",
  team: "a team tool: a group works together on shared work",
  ai: "an AI tool: the person gives input and the AI produces a result",
  program: "a program: a path of steps or lessons people follow over time",
  publication: "a publication: articles or posts that readers read and follow",
  data: "a data dashboard: numbers, charts and reports",
  automation: "an automation: rules that run things by themselves",
};
const s = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const fail = (status, error) => NextResponse.json({ error }, { status });

function prompt(x) {
  return `You suggest other directions for an app demo.
The founder's idea: "${x.idea}"
It was built as ${BASES[x.base] || x.base}${x.story ? `, where ${x.story}` : ""}. The app is called "${x.app}".
Task: give exactly 3 OTHER directions for building the same idea. Each one must be a different kind of product than the one built and than each other: a different main user, a different main action, or a different template. Keep the founder's core idea in every direction.
For each direction: "title" (2 to 5 words, names the direction, not the app), "line" (one sentence, max 20 words: who uses it and what they mainly do), "base" (one of: ${Object.keys(BASES).filter((b) => b !== x.base).join(", ")}).
Plain English, no hype, no numbers or market claims.
OUTPUT: one JSON object only: {"directions":[{"title":"","line":"","base":""}]}`;
}

function parse(text, built) {
  try {
    const a = String(text).indexOf("{"), b = String(text).lastIndexOf("}");
    const j = JSON.parse(String(text).slice(a, b + 1));
    const list = (Array.isArray(j.directions) ? j.directions : [])
      .map((d) => ({ title: s(d && d.title, 50), line: s(d && d.line, 160), base: s(d && d.base, 20) }))
      .filter((d) => d.title && d.line && BASES[d.base] && d.base !== built);
    const seen = new Set();
    const out = list.filter((d) => { const k = d.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
    return out.length >= 2 ? out : null;
  } catch { return null; }
}

// no AI answer: three other templates, in words anyone understands
function local(x) {
  const order = ["marketplace", "community", "personal", "program", "ai", "team"].filter((b) => b !== x.base);
  const words = {
    marketplace: ["As a marketplace", "People offer it and others find and book it."],
    community: ["As a community", "Members share, vote and talk about it together."],
    personal: ["As a personal tool", "One person keeps and tracks their own, privately."],
    program: ["As a step-by-step program", "People follow a guided path over a few weeks."],
    ai: ["As an AI helper", "The person describes what they need and the AI does it."],
    team: ["As a team tool", "A group works on it together and shares the work."],
  };
  return order.slice(0, 3).map((b) => ({ title: words[b][0], line: words[b][1], base: b, local: true }));
}

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch {}
  const x = { idea: s(body.idea, 600), app: s(body.app, 60) || "the app", base: s(body.base, 20).replace(/^base\./, ""), story: s(body.story, 200) };
  if (!x.idea) return fail(400, "Empty idea.");
  const user = await whoIs(req);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json({ directions: local(x) });
  if (!(user && OWNERS.includes(user.email))) {
    const t = await takeTicket(user ? `user:${user.id}` : "guests", user ? USER_MONTH : GUEST_MONTH);
    if (t === "LIMIT") return NextResponse.json({ directions: local(x) });
  }
  const p = prompt(x);
  const started = Date.now();
  const base = { user_id: user ? user.id : null, email: user ? user.email : null, kind: kindOf(p), model: MODEL, search: false, variant: "directions" };
  try {
    const res = await fetch(`${GOOGLE}/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: p }] }], generationConfig: { responseMimeType: "application/json" } }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
    const data = await res.json().catch(() => ({}));
    const used = data.modelVersion || MODEL;
    const c = costOf(used, data.usageMetadata || {}, false);
    const answer = res.ok ? answerText(data) : "";
    await logCall({ ...base, prompt: p, answer: answer || JSON.stringify(data.error || data).slice(0, 2000), model: used, duration_ms: Date.now() - started,
      tokens_in: c.tin, tokens_out: c.tout, tokens_thinking: c.think, cost_usd: c.usd, ok: res.ok });
    const list = res.ok ? parse(answer, x.base) : null;
    return NextResponse.json({ directions: list || local(x), cost: c.usd || 0 });
  } catch {
    await logCall({ ...base, prompt: p, duration_ms: Date.now() - started, ok: false });
    return NextResponse.json({ directions: local(x) });
  }
}
