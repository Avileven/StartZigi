// @ts-check
// StartZig Language - Build progress v0.4
// Created: 2026-12-24
// Target path in the project: src/engine/interpret/progress.js
//
// While Gemini writes the Blueprint, its answer arrives in pieces. The answer is written in a fixed order
// (base, brand, names, entities, features, pricing, FAQ, content), so the part written so far tells which
// step is done and what was chosen. No AI and no guessing: only what is already in the text.
// Changed: 2026-12-26: also returns `live` – what the live builder draws (template, design, name, things, features, sample titles).
// Changed: 2026-12-30: a picked domain shows "Ready plans and FAQ" on the plans step.

import { FEATURES } from '../library/library.js';

const BASE_NAMES = {
  'base.personal': 'Personal app',
  'base.team': 'Team workspace',
  'base.marketplace': 'Marketplace',
  'base.community': 'Community',
  'base.ai': 'AI tool',
  'base.data': 'Data dashboard',
  'base.devtool': 'Developer console',
  'base.program': 'Guided program',
  'base.automation': 'Automation builder',
  'base.widget': 'Widget on a site',
  'base.publication': 'Publication',
};

/** The steps shown on the screen, in order. */
export const STEPS = [
  { id: 'template', label: 'Matching a template' },
  { id: 'name', label: 'Naming your app' },
  { id: 'data', label: 'Shaping the data' },
  { id: 'features', label: 'Fitting the features' },
  { id: 'pricing', label: 'Writing plans and FAQ' },
  { id: 'content', label: 'Writing sample content' },
  { id: 'build', label: 'Building your demo' },
];

const str = (text, key) => {
  const m = text.match(new RegExp('"' + key + '"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"'));
  return m ? m[1] : '';
};
const listAfter = (text, key) => {
  const i = text.indexOf('"' + key + '"');
  if (i < 0) return null;
  const a = text.indexOf('[', i);
  if (a < 0) return [];
  const b = text.indexOf(']', a);
  const inside = text.slice(a + 1, b < 0 ? undefined : b);
  return { done: b >= 0, items: [...inside.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]) };
};

/**
 * Reads the answer written so far.
 * @param {string} text
 * @returns {{ at: number, details: Record<string, string>, live: any }} at = index of the step now running
 */
export function readProgress(text) {
  const t = String(text || '');
  const details = {};
  let at = 0;
  // what the live builder draws; only values that are written in full
  const live = { base: '', design: '', app: '', headline: '', entities: [], features: [], items: [] };

  const base = str(t, 'base');
  if (base) { details.template = BASE_NAMES[base] || base.replace('base.', ''); at = 1; live.base = base; }
  live.design = str(t, 'design');
  const brandAt = t.indexOf('"brand"');
  if (brandAt >= 0) live.headline = str(t.slice(brandAt), 'headline');

  const namesAt = t.indexOf('"names"');
  const app = namesAt >= 0 ? str(t.slice(namesAt), 'app') : '';
  if (app) { details.name = app; at = 2; live.app = app; }

  const entAt = t.indexOf('"entities"');
  if (entAt >= 0) {
    const part = t.slice(entAt, t.indexOf('"pages"') > entAt ? t.indexOf('"pages"') : undefined);
    const things = [...part.matchAll(/"plural"\s*:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
    if (things.length) details.data = things.join(', ');
    live.entities = [...part.matchAll(/"name"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"plural"\s*:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => ({ name: m[1], plural: m[2] }));
    if (t.indexOf('"features"', entAt) >= 0) at = 3;
  }

  const feats = listAfter(t, 'features');
  const offer = listAfter(t, 'offer');
  const ids = [...((feats && feats.items) || []), ...((offer && offer.items) || [])];
  live.features = ((feats && feats.items) || []).filter((id) => FEATURES.some((f) => f.id === id));
  if (ids.length) {
    const names = [...new Set(ids.map((id) => (FEATURES.find((f) => f.id === id) || {}).name).filter(Boolean))];
    if (names.length) details.features = names.slice(0, 6).join(', ') + (names.length > 6 ? ` +${names.length - 6}` : '');
  }
  if (t.indexOf('"pricing"') >= 0) at = 4;

  const plans = [...t.slice(Math.max(0, t.indexOf('"pricing"'))).matchAll(/"price"\s*:\s*(\d+)/g)].map((m) => Number(m[1]));
  if (t.indexOf('"pricing"') >= 0 && plans.length) details.pricing = `${plans.length} plan${plans.length > 1 ? 's' : ''}, from $${Math.min(...plans)}`;

  // 30.12: a picked domain brings ready plans and FAQ, so this step has nothing to write
  const dom = str(t, 'domain');
  if (dom && dom !== 'none' && !details.pricing) details.pricing = 'Ready plans and FAQ';
  const contentAt = t.indexOf('"content"');
  if (contentAt >= 0) {
    at = 5;
    const faq = (t.slice(t.indexOf('"site"') >= 0 ? t.indexOf('"site"') : contentAt, contentAt).match(/"q"\s*:/g) || []).length;
    if (faq) details.pricing = (details.pricing ? details.pricing + ', ' : '') + `${faq} questions`;
    // the first text value of each sample record, as it is written
    const part = t.slice(contentAt);
    const shown = [...part.matchAll(/\{\s*"[^"]+"\s*:\s*"((?:[^"\\]|\\.){2,60})"/g)].map((m) => m[1]);
    if (shown.length) details.content = shown.slice(-3).join(' · ');
    live.items = shown.slice(0, 6);
  }
  return { at, details, live };
}
