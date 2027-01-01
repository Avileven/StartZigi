// ============================================================
// FILE DESTINATION: app/api/gemini-stream/route.js  (NEW file)
// Changed: 2026-12-27: the owner may send longer prompts (up to 200K characters) for the comparison page.
// Created: 2026-12-24. Changed 2026-12-25: each build also records which template fit (column "fit").
// Changed 2027-01-01: a quiet daily limit on builds (BUILD_LIMIT), the numbers in app/api/_ai/zigs.js.
// Changed 2026-12-28: builds run on 3.1 Flash Lite; fallback: true runs the old model (3.8 Flash) once when Lite's answer cannot be read.
//
// The lab's Gemini call, sent back in pieces while Gemini writes, so the build screen can show real progress
// ("Matching a template… Marketplace"). Same checks as app/api/gemini: the key stays on the server, prompt length,
// the monthly limit (owners have none). Every call is written to ai_call_log with its seconds and cost.
//
// What the browser receives: one JSON object per line.
//   {"text":"..."}                                   a piece of Gemini's answer, in order
//   {"done":true,"model":"...","ms":1234,"usage":{...},"cost":0.01}   the end
//   {"error":"..."}                                  something went wrong
//
// Only the owner may ask for another model or another way of working, from the test page (/lab/bench):
//   model    one of TRY_MODELS
//   thinking "low" or "high" (Gemini 3 thinking level); left out = Google's default
//   json     true = ask Gemini to answer in JSON only
//   variant  a short name for the test, written to the log
// ============================================================
import { validateBlueprint } from "@/engine/compose/blueprint.js";
import { parseJson } from "@/engine/compose/recipe.js";
import { OWNERS, MAX_PROMPT, GUEST_MONTH, USER_MONTH, GOOGLE, TRY_MODELS, whoIs, takeTicket, logCall, costOf, kindOf } from "../_ai/common.js";
import { takeBuild } from "../_ai/zigs.js";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 27.12: the owner's "same app" comparison lets the AI write a whole working app

// 24.12, from the test page (/lab/bench, 3 ideas): 3.8 Flash with thinking "low" and JSON-only answers gave the same
// quality as 3.6 Flash with thinking, 30% faster, 40% cheaper, and the first text after 1.4 s instead of 9.4 s.
// 28.12 (founder approved): builds run on 3.1 Flash Lite. On the owner's tests (20 ideas with stories written beforehand)
// it passed the same stories as 3.8 Flash (11 of 16, steps 87% vs 89%), for about 0.4 cents instead of 1.35 and 4 s instead of 19.
// If its answer cannot be read, the browser asks once more with fallback: true, and that call runs on 3.8 Flash as before.
const LAB_MODEL = "gemini-3.1-flash-lite";
const LAB_THINKING = null; // Lite was tested with Google's default
const LAB_JSON = false;    // Lite was tested without JSON-only answers; the engine reads the JSON out of the text
const FALLBACK_MODEL = "gemini-3.8-flash";
const FALLBACK_THINKING = "low";
const FALLBACK_JSON = true;
const KEEP_TEXT = true;

const line = (o) => JSON.stringify(o) + "\n";
const fail = (status, error) => new Response(line({ error }), { status, headers: { "Content-Type": "application/x-ndjson" } });

// 25.12: which template the engine chose for this answer and how well it fit (the same check the browser runs),
// so the owner sees the ideas no template covers (/lab/usage, "No matching template").
function fitOf(answer) {
  try {
    const raw = parseJson(answer);
    if (!raw || !(raw.base || raw.actions)) return {};
    const { blueprint } = validateBlueprint(raw);
    const f = blueprint.fit || {};
    return { fit: { asked: String(raw.base || ""), base: blueprint.base, actions: f.actions || [], decision: f.decision || "unknown", missing: f.missing || [], app: blueprint.names.app } };
  } catch { return {}; }
}

export async function POST(req) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail(500, "The AI is not set up on the server.");

  let body = {};
  try { body = await req.json(); } catch {}
  const prompt = typeof body.prompt === "string" ? body.prompt : "";
  if (!prompt.trim()) return fail(400, "Empty request.");
  const user = await whoIs(req);
  const owner = !!(user && OWNERS.includes(user.email));
  // 27.12: the owner's comparison page sends a whole app back to the AI to change it (longer than a Blueprint prompt)
  if (prompt.length > (owner ? 200000 : MAX_PROMPT)) return fail(413, "The request is too long.");
  // 1.1.2027: building is free, with a quiet limit against abuse (app/api/_ai/zigs.js, about 20 demos a day)
  if (!owner && !(await takeBuild(req, user))) return fail(429, "BUILD_LIMIT");
  if (!owner) {
    const t = await takeTicket(user ? `user:${user.id}` : "guests", user ? USER_MONTH : GUEST_MONTH);
    if (t === "LIMIT") return fail(429, "AI_LIMIT");
    if (t !== "OK") return fail(503, "The AI is not available right now. Try again later.");
  }

  const fallback = body.fallback === true;
  const model = owner && TRY_MODELS.includes(body.model) ? body.model : fallback ? FALLBACK_MODEL : LAB_MODEL;
  const requestBody = { contents: [{ parts: [{ text: prompt }] }] };
  const gen = {};
  // the owner's test page may ask for other settings; everyone else gets the lab's settings
  const tryOther = owner && typeof body.model === "string";
  const thinking = tryOther ? body.thinking : fallback ? FALLBACK_THINKING : LAB_THINKING;
  if (thinking === "low" || thinking === "high") gen.thinkingConfig = { thinkingLevel: thinking };
  if (tryOther ? body.json : fallback ? FALLBACK_JSON : LAB_JSON) gen.responseMimeType = "application/json";
  if (Object.keys(gen).length) requestBody.generationConfig = gen;
  const variant = owner && typeof body.variant === "string" ? body.variant.slice(0, 60) : fallback ? "fallback" : null;
  const base = { user_id: user ? user.id : null, email: user ? user.email : null, kind: kindOf(prompt, "lab"), model, search: false, variant };
  const started = Date.now();

  let upstream;
  try {
    upstream = await fetch(`${GOOGLE}/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });
  } catch {
    await logCall({ ...base, ...(KEEP_TEXT ? { prompt } : {}), duration_ms: Date.now() - started, ok: false });
    return fail(502, "The AI did not answer.");
  }
  if (!upstream.ok || !upstream.body) {
    const err = await upstream.json().catch(() => ({}));
    const msg = (err.error && err.error.message) || upstream.statusText;
    await logCall({ ...base, ...(KEEP_TEXT ? { prompt, answer: JSON.stringify(err.error || err).slice(0, 2000) } : {}), duration_ms: Date.now() - started, ok: false });
    return fail(502, `Gemini API error: ${msg}`);
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body.getReader();
      const dec = new TextDecoder();
      let buf = "", all = "", usage = {}, used = model, firstMs = null;
      const take = (chunk) => {
        if (chunk.usageMetadata) usage = chunk.usageMetadata;
        if (chunk.modelVersion) used = chunk.modelVersion;
        const parts = (chunk.candidates && chunk.candidates[0] && chunk.candidates[0].content && chunk.candidates[0].content.parts) || [];
        // thought parts (if Google sends any) are not part of the answer
        const text = parts.filter((p) => !p.thought).map((p) => p.text || "").join("");
        if (text) {
          if (firstMs === null) firstMs = Date.now() - started;
          all += text;
          controller.enqueue(enc.encode(line({ text })));
        }
      };
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf("\n")) >= 0) {
            const row = buf.slice(0, i).trim();
            buf = buf.slice(i + 1);
            if (!row.startsWith("data:")) continue;
            try { take(JSON.parse(row.slice(5).trim())); } catch {}
          }
        }
        if (buf.trim().startsWith("data:")) { try { take(JSON.parse(buf.trim().slice(5).trim())); } catch {} }
        const ms = Date.now() - started;
        const c = costOf(used, usage, false);
        await logCall({ ...base, ...(KEEP_TEXT ? { prompt, answer: all } : {}), model: used, duration_ms: ms, first_ms: firstMs, tokens_in: c.tin, tokens_out: c.tout, tokens_thinking: c.think, cost_usd: c.usd, ok: true, ...fitOf(all) });
        controller.enqueue(enc.encode(line({ done: true, model: used, ms, firstMs, usage: { in: c.tin, out: c.tout, thinking: c.think }, cost: c.usd })));
      } catch {
        await logCall({ ...base, ...(KEEP_TEXT ? { prompt, answer: all } : {}), model: used, duration_ms: Date.now() - started, ok: false });
        controller.enqueue(enc.encode(line({ error: "The AI stopped in the middle. Try again." })));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
