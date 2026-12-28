// @ts-check
// StartZig Language - Feature recipes v0.1
// Created: 2026-12-24
// Changed: 2026-12-28: when the person named a ready part ("ratings" -> reviews), that part wins over the AI's other pick.
// Changed: 2026-12-27: a request can have up to 3 parts ("parts"), a page others see is a screen, and the engine adds a screen for any piece of the request left without a part.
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
  return `You add what the person asked for to an existing app demo. Answer with JSON only.

App: ${x.app}. Idea: ${x.idea || 'not given'}. Template: ${x.base}.
Its data: ${x.entities.join('; ') || 'none'}.
Its tabs: ${x.tabs.join(', ') || 'none'}.

The person asked for: "${x.text}"

First split the request into the separate things it asks for (1 to 3). "Add my branded products and my own store page" is two things.
Leave nothing out: every thing the person named must get a part. Then answer:
{"parts": [ { "asked": "<the person's words for this thing>", <ONE of the three answers below> } ]}

Use the app's existing parts ONLY if they really fit: the person would look and say "yes, that is exactly what I asked".

A. One of these ready features does exactly what was asked: "use": "<id>"
${ready}

B. A simple tab of records (a list, grid, table, board, calendar, map or feed of items with fields) is truly what was asked:
"tab": {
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
C. Every other case (something to draw, play, time, score, watch, drag, animate, simulate or see in a special way, or anything a list
   of records would only pretend to be) is a new screen that will be built for it:
"screen": {"name": "tab name, 1-3 words", "blurb": "one short line", "what": "2-4 sentences: what the screen shows, what the person can do on it, and what sample data it shows for THIS app"}

A page that OTHER people see is always C, never a list: a store or shop page, a landing page, a public profile, a catalog or menu for
customers, a booking page. When the thing is kept as items AND shown to others ("my products and my store"), give two parts:
first B for keeping them, then C for the page that shows them (its "what" says it shows the items of that tab).

Rules for B:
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
/** Words that clearly name a ready part. Used only to correct the AI's pick between ready parts. */
const NAMED = [
  [/\b(rating|ratings|rate|review|reviews|stars?)\b/i, 'f.reviews'],
  [/\b(chat|message|messages|messaging|dm)\b/i, 'f.messages'],
  [/\b(favou?rites?|wishlist|bookmarks?|save for later)\b/i, 'f.favorites'],
  [/\b(notify|notifications?|alerts?)\b/i, 'f.notifications'],
  [/\b(calendar|schedule)\b/i, 'f.calendar'],
  [/\b(search|filter)\b/i, 'f.search'],
  [/\b(pay|payment|payments|checkout)\b/i, 'f.payment'],
  [/\b(remind|reminders?)\b/i, 'f.reminders'],
];

export function validateRecipe(input, opts = {}) {
  const raw0 = obj(typeof input === 'string' ? parseJson(input) : input);
  // 27.12: the answer has "parts" (one per thing the person asked for); an old single answer is one part
  const list = Array.isArray(raw0.parts) && raw0.parts.length ? raw0.parts.slice(0, 3) : [raw0];
  const log = [];
  const parts = [];
  list.forEach((p0, i) => {
    const P = obj(p0);
    const one = P.tab && typeof P.tab === 'object' ? { ...P.tab, use: P.use } : P;
    const v = validateOne(one, { ...opts, id: i === 0 ? opts.id : undefined });
    log.push(...v.log.map((l) => (list.length > 1 ? { ...l, path: `parts[${i}].${l.path}` } : l)));
    const asked = str(P.asked).slice(0, 120);
    // 28.12: a ready part whose name the person used wins over the AI's other pick ("seller ratings" -> reviews, not stats)
    const named = v.use && NAMED.find(([re, id]) => id !== v.use && re.test(asked) && (opts.ready || []).includes(id));
    if (named) { log.push({ path: `parts[${i}].use`, msg: `${v.use} -> ${named[1]} (the person's words)` }); v.use = named[1]; }
    if (v.use && !parts.some((x) => x.use === v.use)) parts.push({ asked, kind: 'use', use: v.use });
    else if (v.screen) parts.push({ asked, kind: 'screen', screen: v.screen });
    else if (v.recipe) parts.push({ asked, kind: 'recipe', recipe: v.recipe });
  });
  // the engine checks that every thing the person named got a part; what is left gets a screen of its own
  if (opts.text) for (const miss of uncovered(opts.text, parts)) {
    parts.push({ asked: miss, kind: 'screen', auto: true, screen: { name: titleOf3(miss), blurb: miss.slice(0, 140), what: `A screen for what the person asked: "${miss}". It shows this for ${opts.app || 'the app'} with realistic sample data from the app's records, and the person can use it.` } });
    log.push({ rule: 'R006', act: 'added', path: 'parts', message: `"${miss}" had no part in the answer, a screen is built for it` });
  }
  const first = (k) => (parts.find((x) => x.kind === k) || {})[k === 'use' ? 'use' : k] || null;
  return { use: first('use'), recipe: first('recipe'), screen: first('screen'), parts, log };
}

const STOP = new Set('add adds please want need also some more new feature features tab tabs page pages show shows let can could would like the a an and or with for to of in on at my our your their his her its own me we us i be is are that this these those it them so get have make give what which how when where who all each every they there'.split(' '));
const stem = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(ies)$/, 'y').replace(/s$/, '');
const words = (t) => String(t || '').split(/\s+/).map(stem).filter((w) => w.length >= 3 && !STOP.has(w));
const titleOf3 = (t) => words(t).slice(0, 3).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') || 'New screen';

/** The pieces of the request ("X and Y, also Z") that no part covers. @param {string} text @param {any[]} parts */
export function uncovered(text, parts) {
  const have = new Set(parts.flatMap((p) => words([p.asked, p.use, p.screen && p.screen.name, p.screen && p.screen.blurb, p.screen && p.screen.what,
    ...(p.recipe ? [p.recipe.name, p.recipe.blurb, (p.recipe.entity || {}).name, (p.recipe.entity || {}).plural, ...((p.recipe.entity || {}).fields || []).map((f) => `${f.name} ${(f.options || []).join(' ')}`)] : [])].join(' '))));
  // "with ..." describes the same thing (a tracker with streaks), so only "and", commas, "also", "plus" split the request
  const pieces = String(text).split(/,|;|\band\b|\balso\b|\bplus\b|\+/i).map((x) => x.trim()).filter((x) => words(x).length);
  if (pieces.length < 2 && parts.length) return [];
  // a page OTHER people see (store, landing page, public profile...) is covered only by a screen, never by a field of a list
  const screens = new Set(parts.filter((p) => p.kind === 'screen').flatMap((p) => words([p.asked, p.screen.name, p.screen.blurb, p.screen.what].join(' '))));
  const PAGE = /\b(store|shop|storefront|landing|public|website|site|menu)\b/i;
  return pieces.filter((x) => (PAGE.test(x) ? !words(x).some((w) => screens.has(w)) : !words(x).some((w) => have.has(w)))).slice(0, 2);
}

/** One part of the answer: { use } or { screen } or a tab recipe. */
function validateOne(raw, opts = {}) {
  const log = [];
  const note = (rule, act, path, message) => log.push({ rule, act, path, message });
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
