// @ts-check
// StartZig Language - fit the template to the idea v1
// Created: 2026-12-26. Changed 2026-12-26 (after the real Gemini test): word rules read only the person's words; the AI's list always shows; at most 10 tabs a side.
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
import { PHRASES, ACTION_PHRASES, MAX_SCREENS, MAX_TABS, SCREEN_NAMES, PROVIDER_SCREENS, SCREEN_FEATURE, wordsIn } from '../lexicon/lexicon.js';
import { getPart, RETIRED, levelOf } from '../library/library.js';
import { getSection } from '../library/sections.js';
import { IMPLEMENTED, newDemo, pagesFor, sidesOf } from '../app/runtime.js';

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
  // the word rules read only what the person wrote (names the AI made up are not "you wrote")
  const text = opts.idea ? String(opts.idea) : [bp.names.app, ...bp.entities.map((e) => `${e.name} ${e.plural}`)].join(' ');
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

  // the AI described a list of records for this idea: if no page shows it, it is wanted
  const mainE = bp.entities.find((e) => e.id !== 'run') || bp.entities[0];
  const listed = bp.pages.some((p) => p.sections.some((x) => x.entity === mainE.id && ['collection', 'board', 'feed', 'calendar'].includes(x.type)));
  if (!listed && raw && Array.isArray(raw.entities) && raw.entities.length) give('collection', 4, `the idea keeps a list of ${mainE.plural.toLowerCase()}`);

  // ---------- screens: keep the template's, add the best up to the cap ----------
  const types = new Set(bp.pages.flatMap((p) => p.sections.map((s) => s.type)).filter((t) => !NOT_A_SCREEN.has(t)));
  const minScore = 1;
  const wanted = [...score.entries()].filter(([x, n]) => n >= minScore && !x.startsWith('f.') && !NO_TAB.has(x) && !types.has(x) && getSection(x) && getSection(x).built)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const roles = bp.names.roles;
  const mainEnt = mainE;
  const pageFor = (type) => {
    const spec = getSection(type); const name = SCREEN_NAMES[type] || type;
    const role = roles.length > 1 && PROVIDER_SCREENS.has(type) ? roles[1] : roles.length > 1 ? roles[0] : null;
    const sec = { type }; if (spec.needs && spec.needs.entity) sec.entity = mainEnt.id;
    return { name: name === '$items' ? mainEnt.plural : name, roles: role ? [role] : [], sections: [sec] };
  };
  const have = new Set(bp.features);
  const okFeature = (x) => x.startsWith('f.') && !have.has(x) && getPart(x) && !RETIRED.has(x) && IMPLEMENTED.has(x) && !(STAY_HOME.has(x) && levelOf(x, bp.base) === 'none');
  // every candidate, best first: a screen (with the feature it needs) or a feature
  const candidates = [...score.entries()].filter(([x, n]) => n >= minScore && (x.startsWith('f.') ? okFeature(x) : (!NO_TAB.has(x) && !types.has(x) && getSection(x) && getSection(x).built)))
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([x]) => x);
  const build = (pagesAdd, feats) => validateBlueprint({
    ...clone(raw), base: bp.base,
    pages: [...bp.pages.map((p) => ({ name: p.name, roles: p.roles, sections: p.sections.map((x) => ({ ...x })) })), ...pagesAdd],
    features: [...bp.features, ...feats],
  }, { ...words, open: feats });
  const tabsOf = (b) => { const d = newDemo({ blueprint: b, log: [], idea: '' }); return Math.max(...sidesOf(b).map((sd) => pagesFor(d, sd).length)); };
  const limit = Math.max(MAX_TABS, tabsOf(bp)); // a template that already has more tabs keeps them, and gets nothing that adds a tab
  let addPages = []; let feats = []; let cur = first; const added = [];
  for (const x of candidates) {
    let tryPages = addPages, tryFeats = feats;
    if (x.startsWith('f.')) { if (feats.includes(x)) continue; tryFeats = [...feats, x]; }
    else {
      if (types.size >= MAX_SCREENS) continue;
      tryPages = [...addPages, pageFor(x)];
      const f = SCREEN_FEATURE[x]; if (f && !have.has(f) && !feats.includes(f)) tryFeats = [...feats, f];
    }
    const next = build(tryPages, tryFeats);
    if (tabsOf(next.blueprint) > limit) continue;
    if (!x.startsWith('f.')) types.add(x);
    for (const f of tryFeats.filter((f) => !feats.includes(f))) if (f !== x) added.push({ part: f, why: 'the screen needs it' });
    added.push({ part: x, why: why.get(x) });
    addPages = tryPages; feats = tryFeats; cur = next;
  }
  if (!added.length) { bp.adapt = { phrases, added: [] }; return { blueprint: bp, log: first.log }; }
  const out = cur.blueprint;
  out.fit = bp.fit; // the template decision is the first one
  const types2 = new Set(out.pages.flatMap((p) => p.sections.map((x) => x.type)));
  out.adapt = { phrases, added: added.filter((a) => (a.part.startsWith('f.') ? out.features.includes(a.part) : types2.has(a.part))) };
  return { blueprint: out, log: [...first.log, ...cur.log.filter((l) => l.rule === 'B015' || l.act === 'dropped')] };
}

/** @param {any} x */
function clone(x) { return x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x; }
