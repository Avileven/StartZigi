// @ts-check
// StartZig Language - Interpreter call v0.3
// Created: 2026-12-21
// Changed: 2026-12-26: readBlueprint fits the template to the idea (compose/adapt.js).
// Changed: 2026-12-30: when the AI picks a domain, the FAQ, price plans and Messages chat come from /api/lab-bank (fillFromBank).
// Changed: 2026-12-28: a forgiving reader (a broken extra part is left out), and an unreadable build is asked once more on the old model.
// Target path in the project: src/engine/interpret/interpret.js
//
// The ONLY place the language uses AI: one call per idea. The caller passes the AI function
// (on the site: InvokeLLM from src/api/integrations.js, which goes through the server).
// The answer is cleaned: unknown words are dropped, never guessed.

import { buildInterpreterPromptText } from './prompt.js';
import { validateInterpretation } from '../validate/validate.js';
import { normalizeContent } from '../library/content.js';

/** Pull the first JSON object out of the AI text (it may come wrapped in ``` fences). @param {string} text */
export function parseJsonAnswer(text) {
  const t = String(text || '').replace(/```json|```/gi, '');
  const a = t.indexOf('{');
  const b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  const body = t.slice(a, b + 1);
  try { return JSON.parse(body); } catch { return mendAnswer(body); }
}

// 28.12: a cheaper model sometimes breaks one small part of the answer (Upvoty: one FAQ line written wrong), and the whole
// demo came out empty. The parts below are extras the engine can do without: the broken one is left out, the rest is kept.
const EXTRAS = ['site', 'community', 'pricing', 'gaps', 'offer', 'brand', 'program', 'data', 'automation', 'ai', 'api', 'widget', 'publication', 'words'];
/** The top-level keys of an object text and where each one's value starts and ends. @param {string} s */
function topKeys(s) {
  const out = []; let depth = 0, inStr = false, esc = false, key = null, keyStart = -1, strStart = -1, lastStr = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') { inStr = false; lastStr = s.slice(strStart + 1, i); } continue; }
    if (c === '"') { inStr = true; strStart = i; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (depth === 0 && key) { out.push({ key, from: keyStart, to: i }); key = null; } }
    else if (c === ':' && depth === 1 && !key) { key = lastStr; keyStart = s.lastIndexOf('"', s.lastIndexOf('"', i) - 1); }
    else if (c === ',' && depth === 1 && key) { out.push({ key, from: keyStart, to: i - 1 }); key = null; }
  }
  return out;
}
/** @param {string} body */
function mendAnswer(body) {
  let s = body;
  for (let round = 0; round < 4; round++) {
    let err = '';
    try { return JSON.parse(s); } catch (e) { err = String(e && e.message); }
    const at = Number((err.match(/position (\d+)/) || [])[1]);
    const keys = topKeys(s);
    const hit = Number.isFinite(at) ? keys.find((k) => at >= k.from && at <= k.to + 1) : null;
    const drop = hit && EXTRAS.includes(hit.key) ? hit : keys.find((k) => EXTRAS.includes(k.key) && (() => { try { JSON.parse(`{${s.slice(k.from, k.to + 1)}}`); return false; } catch { return true; } })());
    if (!drop) return null;
    s = (s.slice(0, drop.from) + s.slice(drop.to + 1)).replace(/,\s*,/g, ',').replace(/{\s*,/g, '{').replace(/,\s*}/g, '}');
  }
  try { return JSON.parse(s); } catch { return null; }
}

/** Turns an AI answer object into { words, content, issues }. */
export function readAnswer(raw) {
  const { output, issues } = validateInterpretation(raw);
  const words = { structure: output.structure, jobs: output.jobs, objects: output.objects, traits: output.traits,
    modifiers: output.modifiers, missing: output.missing, evidence: output.evidence };
  return { words, content: normalizeContent(raw), issues };
}

/** @param {(a: {prompt: string, creditType: string}) => Promise<{response: string}>} invoke @param {string} idea */
export async function interpretIdea(invoke, idea) {
  const res = await invoke({ prompt: buildInterpreterPromptText(idea), creditType: 'sys' });
  const raw = parseJsonAnswer(res && res.response);
  if (!raw) throw new Error('The AI answer could not be read. Try again.');
  return readAnswer(raw);
}

/* ------------------------------------------------------------------ */
/* v0.3 (22.12): idea -> Blueprint -> checked Blueprint + log          */
/* ------------------------------------------------------------------ */
import { buildBlueprintPromptText } from './prompt.js';
import { validateBlueprint } from '../compose/blueprint.js';
import { adaptBlueprint } from '../compose/adapt.js';
import { isKnownId } from '../dictionary/dictionary.js';

/** Keeps only dictionary words that exist. @param {any} w */
export function cleanWords(w) {
  const o = w && typeof w === 'object' ? w : {};
  const list = (v, kind) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && isKnownId(x, kind)) : []);
  return {
    structure: typeof o.structure === 'string' && isKnownId(o.structure, 'structure') ? o.structure : '',
    jobs: list(o.jobs, 'job'),
    traits: list(o.traits, 'trait'),
  };
}

/**
 * Reads an AI answer into { blueprint, log, words }. 26.12: the template is then fitted to the idea
 * (compose/adapt.js: phrases + the person's own words add screens and features from existing parts).
 * @param {unknown} raw @param {string} [idea]
 */
export function readBlueprint(raw, idea = '') {
  const words = cleanWords(raw && /** @type {any} */ (raw).words);
  const { blueprint, log } = adaptBlueprint(raw, { idea, words });
  return { blueprint, log, words };
}

/* 30.12: when the AI picks a domain it does not write the FAQ and the price plans. They come from the
   server (/api/lab-bank), with the domain's chat for Messages. If that fails, the demo makes its own from the names. */
import { isDomain } from './domains.js';
export async function fillFromBank(raw, get) {
  if (!raw || typeof raw !== 'object') return raw;
  const id = typeof raw.domain === 'string' ? raw.domain.trim() : '';
  if (!isDomain(id)) { delete raw.domain; return raw; }
  let d = null;
  try {
    const load = get || (async (x) => { const r = await fetch('/api/lab-bank?d=' + encodeURIComponent(x)); return r.ok ? r.json() : null; });
    d = await load(id);
  } catch { d = null; }
  if (!d) return raw;
  const site = raw.site && typeof raw.site === 'object' ? raw.site : {};
  const hasFaq = Array.isArray(site.faq) && site.faq.filter((x) => x && x.q && x.a).length >= 3;
  if (!hasFaq && Array.isArray(d.faq)) raw.site = { ...site, faq: d.faq };
  const hasPlans = raw.pricing && Array.isArray(raw.pricing.plans) && raw.pricing.plans.length >= 2;
  if (!hasPlans && Array.isArray(d.pricing)) raw.pricing = { plans: d.pricing };
  if (Array.isArray(d.thread) && d.thread.length === 4) raw.thread = d.thread;
  return raw;
}

/** @param {(a: {prompt: string, creditType: string}) => Promise<{response: string}>} invoke @param {string} idea */
export async function composeIdea(invoke, idea) {
  const res = await invoke({ prompt: buildBlueprintPromptText(idea), creditType: 'sys' });
  const raw = await fillFromBank(parseJsonAnswer(res && res.response));
  if (!raw) throw new Error('The AI answer could not be read. Try again.');
  return readBlueprint(raw, idea);
}

/* ------------------------------------------------------------------ */
/* v0.4 (24.12): the same call, with the answer arriving in pieces      */
/* ------------------------------------------------------------------ */
import { readProgress } from './progress.js';
import { setPromptContext } from './prompt.js';

/** Set before a build: the names of the person's other demos, so the AI does not use one again. */
export function setIdeaContext(ctx) { setPromptContext(ctx); }

/**
 * Like composeIdea, but the answer arrives while Gemini writes it, and onProgress gets the steps done so far.
 * stream(args, onText) sends the request and calls onText for every piece; it resolves with what the server
 * says at the end ({ model, ms, usage, cost }) and throws on any error.
 * @param {(a: {prompt: string, creditType: string}, onText: (t: string) => void) => Promise<any>} stream
 * @param {string} idea
 * @param {(p: {at: number, details: Record<string, string>}) => void} [onProgress]
 */
export async function composeIdeaStream(stream, idea, onProgress) {
  const once = async (extra) => {
    let text = '';
    const meta = await stream({ prompt: buildBlueprintPromptText(idea), creditType: 'sys' }, (piece) => {
      text += piece;
      if (onProgress) onProgress(readProgress(text));
    }, extra);
    const raw = await fillFromBank(parseJsonAnswer(text));
    if (!raw) return null;
    try { return { ...readBlueprint(raw, idea), meta, text }; } catch { return null; }
  };
  // 28.12: builds run on a cheaper model (Lite). If its answer cannot be read, ask once more on the old model.
  const got = (await once(undefined)) || (await once({ fallback: true }));
  if (!got) throw new Error('The AI answer could not be read. Try again.');
  return got;
}
