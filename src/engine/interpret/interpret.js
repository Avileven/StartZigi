// @ts-check
// StartZig Language - Interpreter call v0.2
// Created: 2026-12-21
// Target path in the project: src/engine/interpret/interpret.js
//
// The ONLY place the language uses AI: one call per idea, through the app's existing InvokeLLM
// (same Gemini connection as the rest of StartZig, creditType 'sys' = 0 credits).
// The answer is cleaned by validateInterpretation: unknown words are dropped, never guessed.

import { InvokeLLM } from '@/api/integrations';
import { buildInterpreterPromptText } from './prompt.js';
import { validateInterpretation } from '../validate/validate.js';

/** Pull the first JSON object out of the AI text (it may come wrapped in ``` fences). @param {string} text */
export function parseJsonAnswer(text) {
  const t = String(text || '').replace(/```json|```/gi, '');
  const a = t.indexOf('{');
  const b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
}

/** @param {string} idea */
export async function interpretIdea(idea) {
  const res = await InvokeLLM({ prompt: buildInterpreterPromptText(idea), creditType: 'sys' });
  const raw = parseJsonAnswer(res && res.response);
  if (!raw) throw new Error('The AI answer could not be read. Try again.');
  return validateInterpretation(raw);
}
