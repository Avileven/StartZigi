// @ts-check
// StartZig Language - fit the template to the idea v1
// Created: 2026-12-26
// Target path in the project: src/engine/compose/adapt.js
//
// The template is only the starting point (founder, 25.12: "otherwise we will just see 5 identical templates").
// adaptBlueprint reads what the idea means (phrases + the person's own words, lexicon.js) and adds the screens and
// features that show it, only from parts that already exist. Rules tested on 843 ideas and 63 real products (25.12):
//   1. no screen of the template is removed
//   2. screens are ranked: what the phrases ask for (3), what the person's words bring (2 per rule),
//      what products of this kind usually have (1); the best are added up to MAX_SCREENS section types
//   3. features are added when they have screens and can show something
// The answer keeps a "why" for every added part, in the person's words ("you wrote budget"), for the live builder.

import { validateBlueprint } from './blueprint.js';
import { PHRASES, ACTION_PHRASES, MAX_SCREENS, SCREEN_NAMES, PROVIDER_SCREENS, SCREEN_FEATURE, wordsIn } from '../lexicon/lexicon.js';
import { getPart, RETIRED, levelOf } from '../library/library.js';
import { getSection } from '../library/sections.js';
import { IMPLEMENTED } from '../app/runtime.js';

/** Features that only work inside their own templates (bookings need the marketplace's booking flow). */
const STAY_HOME = new Set(['f.booking', 'f.capacity']);
/** Screens that are opened from a list, never a tab of their own. */
const NO_TAB = new Set(['detail']);

/** The other templates' content blocks the AI may fill, and the screens they feed (most useful first). */
const BLOCK_SCREENS = { automation: ['connections', 'automations', 'templates', 'runs'], data: ['metrics', 'sources', 'alerts'], api: ['apidocs', 'playground', 'apikeys', 'apilogs'],
  program: ['path', 'progress', 'checkin', 'challenges'], widget: ['widgetpreview', 'install'], publication: ['pubposts', 'subscribers', 'archive'] };
const BLOCK_NAMES = { automation: 'connected apps', data: 'numbers', api: 'an API', program: 'a step-by-step program', widget: 'a widget on other sites', publication: 'posts for readers' };

/** Section types that do not count as a screen of their own. */
const NOT_A_SCREEN = new Set(['action', 'feature']);

/**
 * @param {any} raw  the AI answer (not checked yet)
 * @param {{ idea?: string, words?: any }} [opts]
 * @returns {{ blueprint: any, log: any[] }}
 */
export function adaptBlueprint(raw, opts = {}) {
  const words = opts.words || {};
  const first = validateBlueprint(clone(raw), words);
  const bp = first.blueprint;

  // ---------- what the idea means ----------
  /** @type {{id: string, words: string}[]} */
  const phrases = [];
  const given = Array.isArray(raw && raw.phrases) ? raw.phrases : [];
  for (const p of given) {
    const id = String((p && p.phrase) || p || '').trim();
    if (PHRASES[id] && !phrases.some((x) => x.id === id)) phrases.push({ id, words: String((p && p.words) || '').slice(0, 80) });
  }
  if (!phrases.length) for (const a of (bp.fit && bp.fit.actions) || []) for (const id of ACTION_PHRASES[a] || []) if (!phrases.some((x) => x.id === id)) phrases.push({ id, words: '' });
  const text = [opts.idea || '', bp.names.app, ...bp.entities.map((e) => `${e.name} ${e.plural}`), ...phrases.map((p) => p.words)].join(' ');
  const said = wordsIn(text);

  // ---------- rank the parts ----------
  const score = new Map(); const why = new Map();
  const give = (part, n, because) => { score.set(part, (score.get(part) || 0) + n); if (!why.has(part) || n >= 2) why.set(part, because); };
  for (const p of phrases) {
    const P = PHRASES[p.id];
    const because = p.words ? `you wrote "${p.words}"` : P.label;
    for (const x of [...P.screens, ...P.features]) give(x, 3, because);
    for (const x of P.usual) give(x, 1, `${P.label} usually has it`);
  }
  // when the AI named the phrases itself, it decided the meaning: a word rule alone is a weaker hint
  const fromAI = given.length > 0 && phrases.length > 0;
  for (const w of said) for (const x of w.parts) give(x, fromAI ? 1 : 2, `you wrote "${w.word}"`);
  // the AI also wrote the content of another template's screens (stage 2): those screens are wanted, and they come with real content
  for (const [key, list] of Object.entries(BLOCK_SCREENS)) {
    const b = raw && raw[key];
    if (b && typeof b === 'object' && Object.keys(b).length) list.forEach((x, i) => give(x, i < 2 ? 3 : 1, `the idea needs ${BLOCK_NAMES[key]}`));
  }

  // ---------- screens: keep the template's, add the best up to the cap ----------
  const types = new Set(bp.pages.flatMap((p) => p.sections.map((s) => s.type)).filter((t) => !NOT_A_SCREEN.has(t)));
  const minScore = 1;
  const wanted = [...score.entries()].filter(([x, n]) => n >= minScore && !x.startsWith('f.') && !NO_TAB.has(x) && !types.has(x) && getSection(x) && getSection(x).built)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const roles = bp.names.roles;
  const mainEnt = bp.entities.find((e) => e.id !== 'run') || bp.entities[0];
  const addPages = []; const added = [];
  for (const [type] of wanted) {
    if (types.size >= MAX_SCREENS) break;
    types.add(type);
    const spec = getSection(type);
    const name = SCREEN_NAMES[type] || type;
    const role = roles.length > 1 && PROVIDER_SCREENS.has(type) ? roles[1] : roles.length > 1 ? roles[0] : null;
    const sec = { type }; if (spec.needs && spec.needs.entity) sec.entity = mainEnt.id;
    addPages.push({ name: name === '$items' ? mainEnt.plural : name, roles: role ? [role] : [], sections: [sec] });
    added.push({ part: type, why: why.get(type) });
  }

  // ---------- features ----------
  const have = new Set(bp.features);
  const feats = [...score.entries()].filter(([x, n]) => n >= minScore).map(([x]) => x).filter((x) => x.startsWith('f.') && !have.has(x) && getPart(x) && !RETIRED.has(x) && IMPLEMENTED.has(x) && !(STAY_HOME.has(x) && levelOf(x, bp.base) === 'none'));
  for (const p of addPages) for (const s of p.sections) { const f = SCREEN_FEATURE[s.type]; if (f && !have.has(f) && !feats.includes(f)) feats.push(f); }
  for (const f of feats) added.push({ part: f, why: why.get(f) || 'the screen needs it' });

  if (!addPages.length && !feats.length) { bp.adapt = { phrases, added: [] }; return { blueprint: bp, log: first.log }; }

  // ---------- check it all again, with the template's own pages kept as they are ----------
  const raw2 = {
    ...clone(raw), base: bp.base,
    pages: [...bp.pages.map((p) => ({ name: p.name, roles: p.roles, sections: p.sections.map((s) => ({ ...s })) })), ...addPages],
    features: [...bp.features, ...feats],
  };
  const second = validateBlueprint(raw2, { ...words, open: feats });
  const out = second.blueprint;
  out.fit = bp.fit; // the template decision is the first one
  // keep only what really arrived
  const types2 = new Set(out.pages.flatMap((p) => p.sections.map((s) => s.type)));
  out.adapt = { phrases, added: added.filter((a) => (a.part.startsWith('f.') ? out.features.includes(a.part) : types2.has(a.part))) };
  return { blueprint: out, log: [...first.log, ...second.log.filter((l) => l.rule === 'B015' || l.act === 'dropped')] };
}

/** @param {any} x */
function clone(x) { return x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x; }
