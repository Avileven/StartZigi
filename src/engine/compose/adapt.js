// @ts-check
// StartZig Language - fit the template to the idea v1
// Created: 2026-12-26. Changed 2026-12-26 (after the real Gemini test): word rules read only the person's words; the AI's list always shows; at most 10 tabs a side.
// Changed: 2026-12-27: adds the second things of the idea (lexicon THINGS).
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
export function adaptBlueprint(raw0, opts = {}) {
  const words = opts.words || {};
  let raw = clone(raw0);
  let first = validateBlueprint(clone(raw), words);
  let bp = first.blueprint;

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
  // 27.12: a word rule can name a phrase of its own (the person wrote "white label": that is the phrase, even if the AI missed it)
  for (const w of said) if (w.phrase && PHRASES[w.phrase] && !phrases.some((x) => x.id === w.phrase)) phrases.push({ id: w.phrase, words: w.word });

  // ---------- the second things of the idea (27.12) ----------
  // The answer often gives one thing only (BrandForge: the maker's products, never "my branded products"). The phrases and
  // the person's words know the second thing of this kind of product: it is added, with its own tab, on the side that keeps it.
  const thingsAdded = [];
  let linked = false;
  {
    const wantThings = [];
    for (const p of phrases) for (const t of PHRASES[p.id].things || []) wantThings.push({ t, why: p.words ? `you wrote "${p.words}"` : PHRASES[p.id].label });
    for (const w of said) for (const t of w.things || []) wantThings.push({ t, why: `you wrote "${w.word}"` });
    const names = () => (raw.entities || []).map((e) => `${e && e.name} ${e && e.plural}`).join(' | ');
    const roles0 = bp.names.roles;
    for (const { t, why: because } of wantThings) {
      if (thingsAdded.length >= 2 || thingsAdded.some((x) => x.t.name === t.name)) continue;
      if (t.match.test(names())) {
        // already there (the answer made it): make sure it says which of the main things it is based on, so that buying it
        // reaches the one who makes it (27.12, BrandRelay: "Branded Line" had no link to the maker's product)
        const link = t.fields.find((f) => f.from === 'main');
        const have = (raw.entities || []).slice(1).find((e) => e && t.match.test(`${e.name} ${e.plural}`));
        if (link && have && !(have.fields || []).some((f) => f && /based on|from|maker|source|base/i.test(String(f.name)))) {
          have.fields = [...(have.fields || []).slice(0, 6), { name: link.name, type: 'text' }];
          const mr = (raw.content && raw.content[raw.entities[0].name]) || [];
          const tk = ((raw.entities[0].fields || []).find((f) => f && f.type === 'text') || {}).name;
          const rows = (raw.content && raw.content[have.name]) || [];
          if (tk && mr.length) raw.content = { ...raw.content, [have.name]: rows.map((r, i) => ({ ...r, [link.name]: mr[i % mr.length][tk] })) };
          linked = true;
        }
        continue;
      }
      const mainRec = (raw.content && raw.content[(raw.entities || [])[0] && raw.entities[0].name]) || [];
      const titleKey = ((raw.entities || [])[0] && (raw.entities[0].fields || []).find((f) => f && f.type === 'text') || {}).name;
      const ent = { name: t.name, plural: t.plural, fields: t.fields.map((f) => ({ name: f.name, type: f.type, ...(f.options ? { options: f.options } : {}) })) };
      if (t.side && roles0.length > 1) ent.for = t.side === 'provider' ? roles0[1] : roles0[0];
      raw.entities = [...(raw.entities || []), ent];
      // samples: the maker's product it is based on, a name made of the brand and that product, mostly live
      const fromMain = (i) => (mainRec[i % Math.max(1, mainRec.length)] && titleKey ? String(mainRec[i % mainRec.length][titleKey] || '') : '');
      const hasFrom = t.fields.some((f) => f.from === 'main');
      raw.content = { ...(raw.content || {}), [t.name]: [0, 1, 2].map((i) => Object.fromEntries(t.fields.map((f, k) => {
        if (f.from === 'main') return [f.name, fromMain(i) || thingSample(f, i, t)];
        if (k === 0 && hasFrom && fromMain(i)) return [f.name, `${BRANDS[0].split(' ')[0]} ${fromMain(i).split(' ').slice(-2).join(' ')}`];
        if (f.type === 'choice' && (f.options || []).some((o) => /live|active|publish/i.test(o)) && i < 2) return [f.name, f.options.find((o) => /live|active|publish/i.test(o))];
        return [f.name, thingSample(f, i, t)];
      }))) };
      if (Array.isArray(raw.pages)) raw.pages = [...raw.pages, { name: t.plural, roles: ent.for ? [ent.for] : [], sections: [{ type: 'collection', entity: t.name, view: 'list', scope: 'all' }] }];
      thingsAdded.push({ t, why: because });
    }
    if (thingsAdded.length || linked) { first = validateBlueprint(clone(raw), words); bp = first.blueprint; }
  }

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
    // the store shows what this side sells under its own name (the second thing), when there is one
    if (type === 'storefront') { const own = bp.entities.find((e) => e.side === 'customer' && e.id !== mainEnt.id) || bp.entities.find((e) => thingsAdded.some((x) => x.t.name === e.name)); if (own) { sec.entity = own.id; return { name: SCREEN_NAMES[type], roles: own.side === 'customer' && roles.length > 1 ? [roles[0]] : [], sections: [sec] }; } }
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
  for (const x of thingsAdded) added.unshift({ part: `thing:${x.t.plural}`, why: x.why });
  // 27.12: a shop that sells (orders) and has nothing to book at a time does not show the customer an empty "My bookings"
  const noTime = !phrases.some((p) => ['book', 'events', 'schedule'].includes(p.id)) && !said.some((w) => w.word && /meeting|schedul|calendar|booking|appointment/.test(w.word));
  const dropBookings = (b) => {
    if (b.base !== 'base.marketplace' || !noTime || !(b.features.includes('f.order') || b.features.includes('f.cart'))) return false;
    const before = b.pages.length;
    b.pages = b.pages.filter((p) => !(p.sections.length === 1 && p.sections[0].type === 'collection' && p.sections[0].entity === '@booking'));
    return b.pages.length < before;
  };
  if (!added.length) { dropBookings(bp); bp.adapt = { phrases, added: [] }; return { blueprint: bp, log: first.log }; }
  const out = cur.blueprint;
  out.fit = bp.fit; // the template decision is the first one
  dropBookings(out);
  const types2 = new Set(out.pages.flatMap((p) => p.sections.map((x) => x.type)));
  out.adapt = { phrases, added: added.filter((a) => (a.part.startsWith('thing:') ? true : a.part.startsWith('f.') ? out.features.includes(a.part) : types2.has(a.part))) };
  return { blueprint: out, log: [...first.log, ...cur.log.filter((l) => l.rule === 'B015' || l.act === 'dropped')] };
}

const BRANDS = ['Luma Skin', 'Owl & Bean', 'Northwild', 'Velvet Co'];
const PEOPLE = ['Dana Levi', 'Omar Haddad', 'Mia Chen', 'Leo Park'];
const COMPANIES = ['Brightline', 'Acme Studio', 'Cobalt Labs', 'Harbor & Co'];
/** A sample value for a field of a second thing. */
function thingSample(f, i, t) {
  const n = f.name.toLowerCase();
  if (f.type === 'choice') return (f.options || ['A'])[i % (f.options || ['A']).length];
  if (f.type === 'money') return [38, 24, 56][i];
  if (f.type === 'number') return [12, 40, 7][i];
  if (f.type === 'date') return ['2027-01-05', '2027-01-12', '2027-01-20'][i];
  if (f.type === 'place') return ['Tel Aviv', 'London', 'Berlin'][i];
  if (f.type === 'longtext') return ['Clear and quick, loved it.', 'Could be faster on mobile.', 'Exactly what we needed.'][i];
  if (/brand/.test(n)) return BRANDS[0]; // one business, one brand
  if (/email/.test(n)) return `${PEOPLE[i].split(' ')[0].toLowerCase()}@${COMPANIES[i].split(' ')[0].toLowerCase()}.com`;
  if (/company|client/.test(n) && f !== t.fields[0]) return COMPANIES[i];
  if (/^name$|person|from|contact/.test(n)) return PEOPLE[i];
  if (/client/.test(n)) return COMPANIES[i];
  return `${t.name} ${i + 1}`;
}

/** @param {any} x */
function clone(x) { return x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x; }
