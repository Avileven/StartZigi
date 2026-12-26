// @ts-check
// StartZig Language - Feature recipes v0.1
// Created: 2026-12-24
// Changed: 2026-12-26: the existing parts only when they really fit; otherwise the AI answers a screen to build (founder).
// Target path in the project: src/engine/compose/recipe.js
//
// "Request a feature" (approved 24.12): the person writes what is missing, the AI answers with a RECIPE in our
// language (never code), and the engine builds a working tab from the parts every demo is already made of.
// A recipe can be kept, edited in the demo like any other tab, and, once the founder approves it, offered
// to other demos that fit.
//
// A recipe (after checking):
//   { id: 'c.xxxx', name, blurb, entity: { id, name, plural, fields }, view, summary, samples: [{ fieldId: value }], fits: [words], source }
//   view    list | grid | table | board | calendar | map | feed
//   summary none | totals | by_person   (numbers above the list)
// The AI may also answer { use: 'f.xxx' } when a ready feature of the library already does what was asked.
//
// Rules (the log uses the Blueprint log format { rule, act, path, message })
//   R001 only our field types and views; anything else is changed and logged
//   R002 a board needs a choice field, a calendar a date field, a map a place field (added when missing)
//   R003 the first field is the name of an item (text)
//   R004 sample values fit their field (numbers are numbers, choices are options, dates are dates)
//   R005 always returns a recipe that can be built

import { toFieldType } from '../library/fields.js';
import { humanize } from './blueprint.js';
import { screenPage } from './screen.js';

export const RECIPE_VIEWS = ['list', 'grid', 'table', 'board', 'calendar', 'map', 'feed'];
export const RECIPE_SUMMARIES = ['none', 'totals', 'by_person'];
const TYPES = 'text, longtext, number, money, date, time, choice, person, place, bool, rating, link, image';
const PEOPLE = ['Dana', 'Avi', 'Noa', 'Yossi'];
const LIMITS = { fields: 7, samples: 5, options: 6, name: 24, blurb: 90, fits: 8 };

const str = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const arr = (v) => (Array.isArray(v) ? v : []);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'x';
const title = (s) => s.replace(/\b\w/g, (m) => m.toUpperCase());
const rid = () => Math.random().toString(36).slice(2, 8);
const today = () => new Date().toISOString().slice(0, 10);

/* ===================================================================== */
/* The prompt                                                             */
/* ===================================================================== */

/**
 * What the AI gets: the app, what is already in it, the ready features it could use, and the request.
 * @param {{ text: string, app: string, idea: string, base: string, entities: string[], tabs: string[], ready: {id:string,name:string,blurb:string}[] }} x
 */
export function buildRecipePrompt(x) {
  const ready = x.ready.length ? x.ready.map((f) => `- ${f.id}: ${f.name}. ${f.blurb}`).join('\n') : '- none';
  return `You add one feature to an existing app demo. Answer with JSON only.

App: ${x.app}. Idea: ${x.idea || 'not given'}. Template: ${x.base}.
Its data: ${x.entities.join('; ') || 'none'}.
Its tabs: ${x.tabs.join(', ') || 'none'}.

The person asked for: "${x.text}"

Use the app's existing parts ONLY if they really fit: the person would look and say "yes, that is exactly what I asked".

1. If one of these ready features does exactly what was asked, answer {"use": "<id>"}:
${ready}

2. If a simple tab of records (a list, grid, table, board, calendar, map or feed of items with fields) is truly what was asked, answer:
{
  "name": "tab name, 1-3 words",
  "blurb": "one short line: what the person can do there",
  "item": "one thing in the tab (singular)",
  "items": "plural",
  "fields": [ { "name": "plain English", "type": "one of: ${TYPES}", "options": ["2-6 values, only for choice"] } ],
  "view": "list | grid | table | board | calendar | map | feed",
  "summary": "none | totals | by_person",
  "samples": [ { "<field name>": "value" } ],
  "fits": ["3-6 lowercase words: what kind of apps need this feature"]
}
3. In every other case (something to draw, play, time, score, watch, drag, animate, simulate or see in a special way,
   or anything a list of records would only pretend to be) answer a new screen that will be built for it:
{"screen": {"name": "tab name, 1-3 words", "blurb": "one short line", "what": "2-4 sentences: what the screen shows, what the person can do on it, and what sample data it shows for THIS app"}}

Rules for 2:
- 3 to 6 fields. The first field is the item's name (type text).
- board needs a choice field, calendar a date field, map a place field.
- summary "totals" shows sums of money and number fields; "by_person" shows a total per person (needs a person field and a money or number field).
- 3 or 4 samples that fit THIS app, keyed by the field names. People are named ${PEOPLE.join(', ')}. Dates are YYYY-MM-DD near ${today()}.
- No web addresses, no code, nothing outside this JSON.`;
}

/* ===================================================================== */
/* Checking the AI answer                                                 */
/* ===================================================================== */

/**
 * @param {any} input the AI answer (object or text)
 * @param {{ ready?: string[], id?: string, source?: string }} [opts] ready = the feature ids the AI was allowed to "use"
 * @returns {{ use: string|null, recipe: any, log: {rule:string,act:string,path:string,message:string}[] }}
 */
export function validateRecipe(input, opts = {}) {
  const log = [];
  const note = (rule, act, path, message) => log.push({ rule, act, path, message });
  const raw = obj(typeof input === 'string' ? parseJson(input) : input);
  const use = str(raw.use);
  if (use && (opts.ready || []).includes(use)) return { use, recipe: null, screen: null, log };
  // 26.12: nothing in the app really fits -> a screen the AI builds for this request (compose/screen.js)
  const sc = obj(raw.screen);
  if (str(sc.name) && str(sc.what)) return { use: null, recipe: null, log, screen: { name: str(sc.name).slice(0, LIMITS.name), blurb: str(sc.blurb).slice(0, 140), what: str(sc.what).slice(0, 700) } };
  if (use) note('R001', 'dropped', 'use', `"${use}" is not a ready feature here, built a new tab instead`);

  const name = (str(raw.name) || 'New feature').slice(0, LIMITS.name);
  if (!str(raw.name)) note('R005', 'added', 'name', 'No tab name, used "New feature"');
  const item = (str(raw.item) || name.replace(/s$/i, '') || 'Item').slice(0, LIMITS.name);
  const items = (str(raw.items) || `${item}s`).slice(0, LIMITS.name + 2);

  // fields (R001, R003)
  const fields = [];
  arr(raw.fields).slice(0, LIMITS.fields).forEach((f, i) => {
    const F = obj(f);
    const fname = str(F.name);
    if (!fname) { note('R001', 'dropped', `fields[${i}]`, 'Field without a name'); return; }
    const t = toFieldType(F.type);
    if (t.how === 'default' && str(F.type)) note('R001', 'changed', `fields.${fname}`, `Type "${str(F.type)}" is not known, used text`);
    if (['media', 'file'].includes(t.type)) { note('R001', 'changed', `fields.${fname}`, `Type ${t.type} read as link`); t.type = 'link'; }
    const field = { id: slug(fname), name: humanize(fname), type: t.type };
    if (fields.some((x) => x.id === field.id)) return;
    if (t.type === 'choice') {
      let options = [...new Set(arr(F.options).map(str).filter(Boolean))].slice(0, LIMITS.options);
      if (options.length < 2) { options = ['To do', 'In progress', 'Done']; note('R002', 'added', `fields.${fname}`, 'A choice field had no options, added To do / In progress / Done'); }
      field.options = options;
    }
    fields.push(field);
  });
  const ti = fields.findIndex((f) => f.type === 'text');
  if (ti < 0) { fields.unshift({ id: 'name', name: 'Name', type: 'text' }); note('R003', 'added', 'fields.name', 'No text field for the name of an item, added "Name"'); }
  else if (ti > 0) fields.unshift(fields.splice(ti, 1)[0]);
  if (fields.length < 2) { fields.push({ id: 'notes', name: 'Notes', type: 'longtext' }); note('R005', 'added', 'fields.notes', 'Only one field, added "Notes"'); }

  // view (R001, R002)
  let view = str(raw.view).toLowerCase();
  if (!RECIPE_VIEWS.includes(view)) { if (raw.view) note('R001', 'changed', 'view', `View "${str(raw.view)}" is not known, used list`); view = 'list'; }
  const need = { board: ['choice', { id: 'status', name: 'Status', type: 'choice', options: ['To do', 'In progress', 'Done'] }],
    calendar: ['date', { id: 'date', name: 'Date', type: 'date' }], map: ['place', { id: 'place', name: 'Place', type: 'place' }] }[view];
  if (need && !fields.some((f) => f.type === need[0])) {
    const add = { ...need[1] }; if (fields.some((f) => f.id === add.id)) add.id += '_2';
    fields.push(add); note('R002', 'added', `fields.${add.id}`, `A ${view} needs a ${need[0]} field, added "${add.name}"`);
  }

  // summary
  let summary = str(raw.summary).toLowerCase();
  if (!RECIPE_SUMMARIES.includes(summary)) summary = fields.some((f) => f.type === 'money') ? 'totals' : 'none';
  const nums = fields.some((f) => f.type === 'money' || f.type === 'number');
  if (summary === 'by_person' && !(nums && fields.some((f) => f.type === 'person'))) { summary = nums ? 'totals' : 'none'; note('R001', 'changed', 'summary', 'A total per person needs a person and a number field'); }
  if (summary === 'totals' && !nums && !fields.some((f) => f.type === 'choice')) summary = 'none';

  // samples (R004)
  const byName = new Map(fields.flatMap((f) => [[f.name.toLowerCase(), f], [f.id, f], [slug(f.name), f]]));
  let samples = arr(raw.samples).slice(0, LIMITS.samples).map((s, n) => {
    const S = obj(s); const v = {};
    for (const [k, val] of Object.entries(S)) { const f = byName.get(String(k).toLowerCase()) || byName.get(slug(k)); if (f) v[f.id] = cleanValue(f, val, n); }
    for (const f of fields) if (v[f.id] === undefined || v[f.id] === '') v[f.id] = sampleValue(f, n, item);
    return v;
  });
  if (samples.length < 3) {
    if (samples.length < arr(raw.samples).length || !arr(raw.samples).length) note('R004', 'added', 'samples', 'Fewer than 3 samples, completed them');
    while (samples.length < 3) samples.push(Object.fromEntries(fields.map((f) => [f.id, sampleValue(f, samples.length, item)])));
  }

  const fits = [...new Set(arr(raw.fits).map((w) => str(w).toLowerCase()).filter((w) => /^[a-z][a-z -]{2,24}$/.test(w)))].slice(0, LIMITS.fits);
  const blurb = (str(raw.blurb) || `Keep track of ${items.toLowerCase()}`).slice(0, LIMITS.blurb);
  const recipe = { id: opts.id || `c.${slug(name).slice(0, 16)}_${rid()}`, name, blurb, entity: { id: '', name: item, plural: items, fields }, view, summary, samples, fits, source: opts.source || 'ai' };
  return { use: null, recipe, log };
}

/** @param {string} text */
export function parseJson(text) {
  const t = String(text || '').replace(/```json|```/gi, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
}

function cleanValue(f, v, n) {
  const s = str(v);
  switch (f.type) {
    case 'money': case 'number': { const x = Number(String(v).replace(/[^0-9.\-]/g, '')); return Number.isFinite(x) && s ? x : sampleValue(f, n, ''); }
    case 'rating': { const x = Math.round(Number(v)); return x >= 1 && x <= 5 ? x : 4; }
    case 'bool': return v === true || /^(yes|true|1|done)$/i.test(s);
    case 'date': return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : sampleValue(f, n, '');
    case 'choice': return f.options.find((o) => o.toLowerCase() === s.toLowerCase()) || f.options[n % f.options.length];
    case 'person': return PEOPLE.find((p) => p.toLowerCase() === s.toLowerCase()) || PEOPLE[n % PEOPLE.length];
    case 'link': case 'image': return '';
    default: return s.slice(0, 300);
  }
}

function sampleValue(f, n, item) {
  const d = new Date(Date.now() + (n * 2 + 1) * 86400e3).toISOString().slice(0, 10);
  switch (f.type) {
    case 'text': return `${item || f.name} ${n + 1}`;
    case 'longtext': return '';
    case 'money': return [24, 60, 15, 120, 45][n % 5];
    case 'number': return [3, 8, 5, 12, 2][n % 5];
    case 'date': return d;
    case 'time': return ['09:00', '13:30', '18:00', '11:00', '16:00'][n % 5];
    case 'choice': return f.options[n % f.options.length];
    case 'person': return PEOPLE[n % PEOPLE.length];
    case 'place': return ['Tel Aviv', 'Haifa', 'Jerusalem', 'Online', 'Eilat'][n % 5];
    case 'bool': return n % 2 === 0;
    case 'rating': return [5, 4, 4, 3, 5][n % 5];
    default: return '';
  }
}

/* ===================================================================== */
/* No AI (the server did not answer): still a working tab (R005)          */
/* Founder: "there is no 'doesn't exist' - every add request must get a working result" */
/* ===================================================================== */

/** @param {string} text */
export function recipeFromText(text) {
  const t = String(text || '').toLowerCase();
  const stop = new Set(['i', 'want', 'need', 'would', 'like', 'to', 'a', 'an', 'the', 'add', 'be', 'able', 'can', 'could', 'please', 'feature', 'that', 'so', 'for', 'and', 'of', 'my', 'me', 'with', 'users', 'people', 'should', 'let', 'have', 'option', 'page', 'tab', 'where', 'they', 'it', 'on', 'in', 'keep', 'track', 'show', 'make', 'allow', 'possible', 'about', 'list', 'get', 'see', 'give', 'each', 'all', 'our', 'your', 'their', 'from', 'into', 'when', 'what', 'who', 'how']);
  const words = t.replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !stop.has(w));
  // the tab is named after the first thing in the plural ("notes about suppliers" -> Notes), else the first two words
  const who = /^(friends|members|kids|customers|clients|teachers|students|players|volunteers|parents|doctors|patients|guests|employees|workers|neighbours|neighbors)$/;
  const plural = words.find((w) => /[^s]s$/.test(w) && w.length > 3 && !who.test(w));
  const name = title(plural || words.slice(0, 2).join(' ')) || 'Notes';
  const fields = [{ name: 'Title', type: 'text' }];
  const money = /cost|price|pay|expense|budget|money|spend|bill|split|fee|owe/.test(t);
  const date = /date|when|schedule|deadline|due|plan|event|day|time|calendar|book/.test(t);
  const person = /who|assign|member|person|owner|split|share|owe|team|friend/.test(t);
  const status = /track|status|progress|stage|done|pipeline|step|todo|to do/.test(t);
  const place = /where|place|location|map|address|nearby|venue/.test(t);
  if (money) fields.push({ name: 'Amount', type: 'money' });
  if (person) fields.push({ name: money ? 'Paid by' : 'Person', type: 'person' });
  if (date) fields.push({ name: 'Date', type: 'date' });
  if (status) fields.push({ name: 'Status', type: 'choice', options: ['To do', 'In progress', 'Done'] });
  if (place) fields.push({ name: 'Place', type: 'place' });
  fields.push({ name: 'Notes', type: 'longtext' });
  const view = place ? 'map' : status ? 'board' : date && !money ? 'calendar' : 'list';
  const summary = money && person ? 'by_person' : money ? 'totals' : 'none';
  const item = name.split(' ').slice(-1)[0].replace(/s$/, '') || 'Item';
  return validateRecipe({ name, blurb: String(text).slice(0, 90), item, items: `${item}s`, fields, view, summary, samples: [], fits: words.slice(0, 5) }, { source: 'local' }).recipe;
}

/* ===================================================================== */
/* In the demo                                                            */
/* ===================================================================== */

/** The entity id a recipe gets in this demo (never the same as one already there). @param {any} bp @param {any} recipe */
function entityIdFor(bp, recipe) {
  let id = `c_${slug(recipe.entity.plural || recipe.name)}`.slice(0, 32);
  while (bp.entities.some((e) => e.id === id && e.custom !== recipe.id)) id += '_2';
  return id;
}

/**
 * Puts a recipe into a demo: its entity, its starting records, and the part id. Changes the demo it is given
 * (call it inside the Studio's mutate). A recipe already in the demo is only switched back on.
 * @param {any} demo @param {any} recipe
 */
export function applyRecipe(demo, recipe) {
  demo.custom = demo.custom || [];
  const bp = demo.blueprint;
  let kept = demo.custom.find((c) => c.id === recipe.id);
  if (!kept) {
    const eid = entityIdFor(bp, recipe);
    kept = JSON.parse(JSON.stringify(recipe));
    kept.entity.id = eid;
    demo.custom.push(kept);
    bp.entities.push({ id: eid, name: kept.entity.name, plural: kept.entity.plural, fields: kept.entity.fields, custom: kept.id });
    const users = demo.data.users;
    const me = demo.data.me.customer;
    const solo = bp.base === 'base.personal' || bp.base === 'base.ai';
    const pf = kept.entity.fields.find((f) => f.type === 'person');
    const userNames = users.map((u) => u.name);
    demo.data.records[eid] = kept.samples.map((v0, n) => {
      const v = { ...v0 };
      if (pf && !userNames.includes(v[pf.id])) v[pf.id] = users[n % users.length].name;
      const owner = pf ? users.find((u) => u.name === v[pf.id]) : null;
      return { id: `r${rid()}${n}`, ownerId: solo ? me : owner ? owner.id : users[n % users.length].id, n: n + 1, createdAt: Date.now() - (kept.samples.length - n) * 3600e3,
        v, spots: 0, unit: '', dates: [], bring: [] };
    });
  }
  if (!demo.parts.includes(kept.id)) demo.parts.push(kept.id);
  return kept;
}

/** Switches a recipe off (its records stay, so adding it back brings them back). @param {any} demo @param {string} id */
export function removeRecipe(demo, id) {
  demo.parts = demo.parts.filter((p) => p !== id);
}

/** The page of one recipe. @param {any} recipe */
export function recipePage(recipe) {
  const e = recipe.entity.id;
  const sections = [];
  if (recipe.summary !== 'none') sections.push({ type: 'stats', entity: e, scope: 'all', ...(recipe.summary === 'by_person' ? { by: 'person' } : {}) });
  if (['list', 'grid', 'table'].includes(recipe.view)) sections.push({ type: 'collection', entity: e, scope: 'all', view: recipe.view });
  else if (recipe.view === 'map') sections.push({ type: 'map', entity: e }, { type: 'collection', entity: e, scope: 'all', view: 'list' });
  else sections.push({ type: recipe.view, entity: e });
  // own: the section belongs to the person's own tab, so it shows whatever features are on (runtime sectionOn)
  return { id: `custom_${recipe.id.slice(2)}`, name: recipe.name, roles: [], feature: recipe.id, custom: true, sections: sections.map((x) => ({ ...x, own: true })) };
}

/** The pages of the recipes that are on. @param {any} demo */
export const customPages = (demo) => (demo.custom || []).filter((c) => demo.parts.includes(c.id)).map((c) => (c.kind === 'screen' ? screenPage(c) : recipePage(c)));

/** Is this approved recipe a fit for this demo? Its words against the idea and the names in the demo. @param {any} demo @param {any} recipe */
export function recipeFits(demo, recipe) {
  if ((demo.custom || []).some((c) => c.id === recipe.id)) return true;
  const bp = demo.blueprint;
  const hay = [demo.idea, bp.names && bp.names.app, ...bp.entities.map((e) => `${e.name} ${e.plural} ${e.fields.map((f) => f.name).join(' ')}`)].join(' ').toLowerCase();
  return (recipe.fits || []).some((w) => w.length >= 3 && new RegExp(`\\b${w.replace(/[^a-z ]/g, '').replace(/s$/, '')}`).test(hay));
}

/** The short description of a demo that goes into the prompt. @param {any} demo @param {any} pages */
export function demoSummary(demo, pages) {
  const bp = demo.blueprint;
  return {
    app: (demo.texts && demo.texts['app.name']) || bp.names.app, idea: String(demo.idea || '').slice(0, 400), base: bp.base.replace('base.', ''),
    entities: bp.entities.filter((e) => e.id !== 'run').slice(0, 8).map((e) => `${e.name} (${e.fields.map((f) => f.name).slice(0, 8).join(', ')})`),
    tabs: pages.map((p) => p.name).slice(0, 12),
  };
}
