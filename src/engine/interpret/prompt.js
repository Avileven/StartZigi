// @ts-check
// StartZig Language - Interpreter prompt and response schema v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/interpret/prompt.js
//
// Built from the dictionary every time, so new words reach the AI with no code change.
// The response schema lists the dictionary ids as the ONLY allowed values (enums),
// so the AI cannot answer outside the language.

import { STRUCTURES, JOBS, OBJECTS, TRAITS, MODIFIERS, SURFACES, EXPRESSIONS, idsOf } from '../dictionary/dictionary.js';

/** @param {import('../model/types').DictEntry[]} list @param {number} n */
const lines = (list, n) => list.map((e) => `- ${e.id}: ${e.name}. Words: ${e.aliases.slice(0, n).join(', ')}`).join('\n');

/** @param {string} idea */
export function buildInterpreterPrompt(idea) {
  return `You translate an app idea into the StartZig language. You do not design or build anything.
You only choose words from the lists below. Each list is closed: use only the ids shown.

STRUCTURE (who is inside the app), choose one:
${lines(STRUCTURES, 6)}

JOBS (what the product does), choose all that apply:
${lines(JOBS, 8)}

OBJECTS (what is worked on), choose all that apply:
${lines(OBJECTS, 6)}

TRAITS (facts stated about the idea), choose all that are stated:
${lines(TRAITS, 6)}

MODIFIERS:
${lines(MODIFIERS, 4)}

SURFACES:
${lines(SURFACES, 4)}

FIXED EXPRESSIONS (a known product comparison fills several words):
${EXPRESSIONS.filter((x) => x.sets && Object.keys(x.sets).length).map((x) => `- "${x.match[0]}" sets ${JSON.stringify(x.sets)}`).join('\n')}

RULES
1. Choose a word only if the idea states it in words, or through a fixed expression. Never guess.
2. If the idea does not say who pays, do not add trait.paid or trait.free. Add "trait.paid" to "missing".
3. If the structure is unclear, use "unknown" and add "structure" to "missing".
4. In "evidence", quote the exact words from the idea for structure, jobs, objects and traits.
5. "roles": short English nouns for the provider and the customer (e.g. Host, Guest).
6. "names": app = a short brand-like name; item = the main thing offered (e.g. Dinner); items = plural; action = the booking button verb (e.g. Book a seat).
7. "categories": 3 to 5 short category names for the items.
   "samples": exactly 6 realistic example items in English, spread over the categories. Each: title, description (one sentence),
   price (number), unit (e.g. "per person", "per day"), place (city), category (one of "categories"), provider (a first name; use 3 different providers),
   spots (whole number), dates (2 short dates like "Thu 19:30"), bring (0 to 3 short things a customer brings).
8. Answer only with JSON that matches the schema.

IDEA
"""${idea}"""`;
}

/** @param {string[]} values */
const strEnum = (values) => ({ type: 'STRING', enum: values });

/** JSON schema for Gemini's responseSchema (OpenAPI subset). */
export function responseSchema() {
  const str = { type: 'STRING' };
  return {
    type: 'OBJECT',
    properties: {
      structure: strEnum([...idsOf('structure'), 'unknown']),
      jobs: { type: 'ARRAY', items: strEnum(idsOf('job')) },
      objects: { type: 'ARRAY', items: strEnum(idsOf('object')) },
      traits: { type: 'ARRAY', items: strEnum(idsOf('trait')) },
      modifiers: { type: 'ARRAY', items: strEnum(idsOf('modifier')) },
      surface: strEnum([...idsOf('surface'), 'unknown']),
      roles: { type: 'OBJECT', properties: { provider: str, consumer: str } },
      names: { type: 'OBJECT', properties: { app: str, item: str, items: str, action: str } },
      categories: { type: 'ARRAY', items: str },
      missing: { type: 'ARRAY', items: str },
      evidence: { type: 'OBJECT', properties: { structure: str, jobs: str, objects: str, traits: str, surface: str } },
      samples: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            title: str, description: str, price: { type: 'NUMBER' }, unit: str, place: str, category: str, provider: str,
            spots: { type: 'INTEGER' }, dates: { type: 'ARRAY', items: str }, bring: { type: 'ARRAY', items: str },
          },
        },
      },
    },
    required: ['structure', 'jobs', 'objects', 'traits', 'missing', 'names', 'roles', 'categories', 'samples'],
  };
}

/**
 * The same prompt for a plain text call (no response schema, as with InvokeLLM):
 * the exact JSON shape is written into the prompt.
 * @param {string} idea
 */
export function buildInterpreterPromptText(idea) {
  return buildInterpreterPrompt(idea) + `

ANSWER FORMAT
Answer with one JSON object only. No text before or after it, no code fences. Use exactly these keys:
{
  "structure": "<one structure id or unknown>",
  "jobs": ["<job ids>"],
  "objects": ["<object ids>"],
  "traits": ["<trait ids>"],
  "modifiers": ["<modifier ids>"],
  "surface": "<surface id or unknown>",
  "roles": { "provider": "<noun>", "consumer": "<noun>" },
  "names": { "app": "<name>", "item": "<noun>", "items": "<plural>", "action": "<button verb>" },
  "missing": ["<ids not stated>"],
  "evidence": { "structure": "<quote>", "jobs": "<quote>", "objects": "<quote>", "traits": "<quote>" },
  "categories": ["<category>"],
  "samples": [ { "title": "", "description": "", "price": 0, "unit": "", "place": "", "category": "", "provider": "", "spots": 8, "dates": ["Thu 19:30"], "bring": [] } ]
}`;
}

export const SUPPORTED_COUNTS = { structures: STRUCTURES.length, jobs: JOBS.length, objects: OBJECTS.length, traits: TRAITS.length };
