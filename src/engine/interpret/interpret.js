// @ts-check
// StartZig Language - Interpreter call v0.3
// Created: 2026-12-21
// Changed: 2026-12-26: readBlueprint fits the template to the idea (compose/adapt.js).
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
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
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

/** @param {(a: {prompt: string, creditType: string}) => Promise<{response: string}>} invoke @param {string} idea */
export async function composeIdea(invoke, idea) {
  const res = await invoke({ prompt: buildBlueprintPromptText(idea), creditType: 'sys' });
  const raw = parseJsonAnswer(res && res.response);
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
  let text = '';
  const meta = await stream({ prompt: buildBlueprintPromptText(idea), creditType: 'sys' }, (piece) => {
    text += piece;
    if (onProgress) onProgress(readProgress(text));
  });
  const raw = parseJsonAnswer(text);
  if (!raw) throw new Error('The AI answer could not be read. Try again.');
  return { ...readBlueprint(raw, idea), meta, text };
}
