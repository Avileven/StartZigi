// @ts-check
// StartZig Language - Blueprint validator v0.3
// Created: 2026-12-22
// Target path in the project: src/engine/compose/blueprint.js
//
// The AI writes a Blueprint (spec v0.3) using only library ids. This file checks it and ALWAYS returns
// a Blueprint that can be built (rule B007). It never guesses silently: every drop, change and completion
// is written to the log, so the founder can judge whether it makes sense (approved 22.12).
//
// Rules
//   B001 ids exist in the library (base, design, features, section types)
//   B002 field types are known
//   B003 sections bind to existing entities
//   B004 sections have what they need (board needs a choice field, calendar a date field, map a place field)
//   B005 feature dependencies and levels are met
//   B006 at least one collection
//   B007 drop what is invalid, log it, always build a demo
//
// Log entry: { rule, act: 'dropped'|'changed'|'added', path, message }

import { BASES, getBase, baseForStructure } from '../library/bases.js';
import { designId } from '../library/designs.js';
import { toFieldType } from '../library/fields.js';
import { getSection } from '../library/sections.js';
import { getPart, levelOf, needsOf, startSet } from '../library/library.js';

export const BLUEPRINT_VERSION = '0.3';

/** Records that a feature keeps (not written by the AI). A section may show them: entity "@booking". */
const FEATURE_ENTITY = { booking: { id: '@booking', name: 'Booking', plural: 'Bookings', fields: [], feature: true } };

const LIMITS = { entities: 6, fields: 12, pages: 8, sections: 6, samples: 8, examples: 3, options: 8, gaps: 10, text: 400 };

/** @param {unknown} v */
const str = (v) => (typeof v === 'string' ? v.trim().slice(0, LIMITS.text) : typeof v === 'number' ? String(v) : '');
/** @param {unknown} v */
const arr = (v) => (Array.isArray(v) ? v : []);
/** @param {unknown} v */
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? /** @type {Record<string, any>} */ (v) : {});
/** @param {string} s */
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'x';
// 24.12: field names written like code ("duration_minutes", "VideoUrl") are shown as words ("Duration minutes", "Video URL")
const WORDS = { url: 'URL', id: 'ID', ai: 'AI', faq: 'FAQ', pdf: 'PDF' };
export const humanize = (s) => {
  if (!/[_-]|[a-z][A-Z]/.test(s) && !/^[a-z]+$/.test(s)) return s;
  const w = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().toLowerCase().split(/\s+/).map((x) => WORDS[x] || x).join(' ');
  return w.charAt(0).toUpperCase() + w.slice(1);
};
// 24.12: things the demo already keeps by itself. Only the main entity may have such a name (e.g. a community of reviews).
const BUILT_IN = /^(bookings?|reservations?|orders?|reviews?|ratings?|messages?|chats?|payments?|transactions?|users?|profiles?|accounts?|comments?|notifications?)$/i;

/**
 * @param {unknown} input  the Blueprint as the AI returned it (any shape)
 * @param {{ structure?: string }} [hint]  dictionary words, used only if the base is missing
 * @returns {{ blueprint: any, log: {rule:string, act:string, path:string, message:string}[], ok: boolean }}
 */
export function validateBlueprint(input, hint = {}) {
  /** @type {{rule:string, act:string, path:string, message:string}[]} */
  const log = [];
  const note = (rule, act, path, message) => log.push({ rule, act, path, message });
  const raw = obj(input);

  // ---------- base (B001) ----------
  let base = str(raw.base);
  if (base && !base.startsWith('base.')) base = `base.${base.toLowerCase()}`;
  if (!getBase(base)) {
    const pick = baseForStructure(str(hint.structure));
    note('B001', 'changed', 'base', `Base "${str(raw.base) || 'none'}" is not in the library, used ${pick}`);
    base = pick;
  }
  const B = /** @type {any} */ (getBase(base));

  // ---------- AI form ----------
  const aiRaw = obj(raw.ai);
  let form = str(raw.form || aiRaw.form);
  if (base === 'base.ai' && !B.forms.includes(form)) {
    note('B001', 'changed', 'ai.form', `Form "${form || 'none'}" is not known, used "one"`);
    form = 'one';
  }

  // ---------- design (B001) ----------
  let design = str(raw.design);
  if (design && !design.startsWith('design.')) design = `design.${design.toLowerCase()}`;
  if (!designId(design)) {
    if (raw.design) note('B001', 'changed', 'design', `Design "${str(raw.design)}" is not in the library, used ${B.design}`);
    design = B.design;
  } else design = designId(design);

  // ---------- brand words for the design (eyebrow, two-part headline, one line, button, highlights) ----------
  const br = obj(raw.brand);
  const cut = (v, n) => str(v).slice(0, n);
  let brand = null;
  if (cut(br.headline, 60)) {
    brand = { eyebrow: cut(br.eyebrow, 40), headline: cut(br.headline, 60), accent: cut(br.accent, 40), subline: cut(br.subline, 160), cta: cut(br.cta, 24),
      highlights: arr(br.highlights).map((x) => cut(x, 28)).filter(Boolean).slice(0, 4) };
  } else note('B007', 'added', 'brand', 'No headline for the design, made one from the names');

  // ---------- names and roles ----------
  const names = obj(raw.names);
  const app = str(names.app) || 'My app';
  if (!str(names.app)) note('B007', 'added', 'names.app', 'No app name, used "My app"');
  let roles = arr(names.roles).map(str).filter(Boolean).slice(0, 2);
  if (!roles.length) roles = [...B.roles];
  if (base === 'base.marketplace' && roles.length < 2) {
    note('B007', 'added', 'names.roles', `A marketplace needs two roles, added "${B.roles[1]}"`);
    roles = [roles[0], roles[0] === B.roles[1] ? B.roles[0] : B.roles[1]];
  }

  // ---------- entities and fields (B002) ----------
  /** @type {{id:string,name:string,plural:string,fields:{id:string,name:string,type:string,options?:string[]}[]}[]} */
  const entities = [];
  const rawEntities = arr(raw.entities);
  if (rawEntities.length > LIMITS.entities) note('B007', 'dropped', 'entities', `More than ${LIMITS.entities} entities, kept the first ${LIMITS.entities}`);
  rawEntities.slice(0, LIMITS.entities).forEach((e, i) => {
    const E = obj(e);
    const name = str(E.name);
    if (!name) { note('B007', 'dropped', `entities[${i}]`, 'Entity without a name'); return; }
    if (entities.length && BUILT_IN.test(name)) { note('B007', 'dropped', `entities[${i}]`, `"${name}" is built into the demo already, dropped the AI's copy`); return; }
    let id = slug(str(E.id) || name);
    if (entities.some((x) => x.id === id)) { note('B007', 'dropped', `entities[${i}]`, `Entity "${name}" appears twice`); return; }
    const fields = [];
    arr(E.fields).slice(0, LIMITS.fields).forEach((f, j) => {
      const F = obj(f);
      const fname = str(F.name);
      if (!fname) { note('B002', 'dropped', `${id}.fields[${j}]`, 'Field without a name'); return; }
      const t = toFieldType(F.type);
      if (t.how === 'alias') note('B002', 'changed', `${id}.${fname}`, `Type "${str(F.type)}" read as ${t.type}`);
      if (t.how === 'default') note('B002', 'changed', `${id}.${fname}`, `Type "${str(F.type) || 'none'}" is not known, used text`);
      const field = { id: slug(fname), name: humanize(fname), type: t.type };
      if (fields.some((x) => x.id === field.id)) return;
      if (t.type === 'choice') {
        let options = arr(F.options).map(str).filter(Boolean).slice(0, LIMITS.options);
        if (options.length < 2) {
          options = ['Option 1', 'Option 2', 'Option 3'];
          note('B004', 'added', `${id}.${fname}`, 'A choice field had no options, added three placeholders');
        }
        field.options = options;
      }
      fields.push(field);
    });
    if (!fields.some((f) => f.type === 'text')) {
      fields.unshift({ id: 'title', name: 'Title', type: 'text' });
      note('B004', 'added', `${id}.title`, `Entity "${name}" had no text field to show as its name, added "Title"`);
    }
    entities.push({ id, name, plural: str(E.plural) || `${name}s`, fields });
  });

  // Team: records belong to people, so the main entity needs a person field (for "Assign to people")
  if (base === 'base.team' && entities[0] && !entities[0].fields.some((f) => f.type === 'person')) {
    entities[0].fields.push({ id: 'owner', name: 'Owner', type: 'person' });
    note('B004', 'added', `${entities[0].id}.owner`, `A team works on shared ${entities[0].plural.toLowerCase()}, added "Owner" so they can be given to people`);
  }

  // AI base: the Run entity for the history
  if (base === 'base.ai' && !entities.some((e) => e.id === 'run')) {
    const R = B.runEntity;
    entities.push({ id: 'run', name: R.name, plural: R.plural, fields: R.fields.map((f) => ({ id: slug(f.name), name: f.name, type: f.type })) });
    note('B006', 'added', 'entities.run', 'The AI tool keeps a history, added the entity "Run"');
  }
  if (!entities.length) {
    entities.push({ id: 'item', name: 'Item', plural: 'Items', fields: [{ id: 'title', name: 'Title', type: 'text' }, { id: 'notes', name: 'Notes', type: 'longtext' }] });
    note('B006', 'added', 'entities.item', 'No entities, added "Item" with Title and Notes');
  }
  const mainId = (entities.find((e) => e.id !== 'run') || entities[0]).id;

  /** @param {string} ref */
  const findEntity = (ref) => {
    const r = slug(ref);
    if (r === '_main' || ref === '$main' || r === 'main') return entities.find((e) => e.id === mainId);
    if (ref === '$run') return entities.find((e) => e.id === 'run');
    if (ref === '@booking' && ['core', 'advanced'].includes(levelOf('f.booking', base))) return FEATURE_ENTITY.booking;
    return entities.find((e) => e.id === r || slug(e.name) === r || slug(e.plural) === r);
  };

  // ---------- pages and sections (B001, B003, B004) ----------
  let rawPages = raw.pages;
  if (rawPages === 'base' || !Array.isArray(rawPages) || !rawPages.length) {
    if (rawPages !== 'base') note('B007', 'added', 'pages', 'No pages, used the pages of the base');
    rawPages = B.pages;
  }
  if (rawPages.length > LIMITS.pages) note('B007', 'dropped', 'pages', `More than ${LIMITS.pages} pages, kept the first ${LIMITS.pages}`);
  const pages = [];
  rawPages.slice(0, LIMITS.pages).forEach((p, i) => {
    const P = obj(p);
    const mainEnt = entities.find((e) => e.id === mainId);
    const pname = (str(P.name) || `Page ${i + 1}`).replace('$items', mainEnt ? mainEnt.plural.toLowerCase() : 'items');
    const pageRoles = arr(P.roles).map(str).filter(Boolean).map((r) => (r === '$customer' ? roles[0] : r === '$provider' ? roles[1] || roles[0] : r));
    const okRoles = pageRoles.filter((r) => roles.includes(r));
    if (okRoles.length < pageRoles.length) note('B003', 'dropped', `pages.${pname}.roles`, `Unknown roles ${pageRoles.filter((r) => !roles.includes(r)).join(', ')}, removed`);
    const sections = [];
    arr(P.sections).forEach((s, j) => {
      const S = obj(s);
      const type = str(S.type).toLowerCase();
      const spec = /** @type {any} */ (getSection(type));
      const at = `pages.${pname}.sections[${j}]`;
      if (!spec) { note('B001', 'dropped', at, `Section "${type || 'none'}" is not in the library`); return; }
      if (!spec.built) { note('B001', 'dropped', at, `Section "${type}" has no screens yet (planned for a later step)`); return; }
      if (sections.length >= LIMITS.sections) { note('B007', 'dropped', at, `More than ${LIMITS.sections} sections on a page`); return; }
      const out = { type };
      if (spec.needs.entity) {
        let ent = S.entity ? findEntity(str(S.entity)) : null;
        if (!ent) {
          ent = entities.find((e) => e.id === mainId);
          note('B003', 'changed', at, `Section ${type} pointed to "${str(S.entity) || 'nothing'}", bound to ${ent ? ent.name : '?'}`);
        }
        if (!ent) return;
        out.entity = ent.id;
        if (spec.needs.field && !ent.feature && !ent.fields.some((f) => f.type === spec.needs.field)) {
          const add = spec.needs.field === 'choice'
            ? { id: 'status', name: 'Status', type: 'choice', options: ['To do', 'In progress', 'Done'] }
            : spec.needs.field === 'date' ? { id: 'date', name: 'Date', type: 'date' }
            : { id: 'place', name: 'Place', type: 'place' };
          if (ent.fields.some((f) => f.id === add.id)) add.id = `${add.id}_2`;
          ent.fields.push(add);
          note('B004', 'added', `${ent.id}.${add.id}`, `A ${type} needs a ${spec.needs.field} field, added "${add.name}" to ${ent.name}`);
        }
      }
      if (!spec.needs.entity && S.entity) {
        const ent = findEntity(str(S.entity));
        if (ent) out.entity = ent.id;
        else note('B003', 'dropped', at, `Section ${type} pointed to unknown "${str(S.entity)}", shown without records`);
      }
      for (const [k, allowed] of Object.entries(spec.options || {})) {
        const v = str(S[k]);
        if (allowed.includes(v)) out[k] = v;
        else {
          out[k] = allowed[0];
          if (S[k] !== undefined) note('B001', 'changed', at, `${type}.${k} "${v}" is not allowed, used "${allowed[0]}"`);
        }
      }
      if (type === 'generate' && base === 'base.ai') out.form = form;
      if (str(S.title)) out.title = str(S.title);
      sections.push(out);
    });
    if (!sections.length) { note('B007', 'dropped', `pages.${pname}`, 'Page with no valid sections'); return; }
    pages.push({ id: slug(pname), name: pname, roles: okRoles, sections });
  });

  // B006: at least one collection
  if (!pages.some((p) => p.sections.some((s) => s.type === 'collection'))) {
    pages.push({ id: 'all', name: 'All', roles: [], sections: [{ type: 'collection', entity: mainId, view: 'list', scope: 'all' }] });
    note('B006', 'added', 'pages.All', 'No list of records, added a page "All"');
  }
  // the user's Dashboard (approved 22.12)
  if (!pages.some((p) => p.id === 'dashboard')) {
    const dash = B.pages.find((p) => p.name === 'Dashboard');
    if (dash) {
      pages.splice(base === 'base.personal' || base === 'base.team' ? 0 : Math.min(1, pages.length), 0, {
        id: 'dashboard', name: 'Dashboard', roles: dash.roles.map((r) => (r === '$customer' ? roles[0] : r === '$provider' ? roles[1] || roles[0] : r)),
        sections: dash.sections.map((s) => ({ ...s, entity: s.entity === '@booking' ? '@booking' : s.entity ? (base === 'base.ai' ? 'run' : mainId) : undefined })) });
      note('B007', 'added', 'pages.Dashboard', 'Every app has the user\'s Dashboard, added it');
    }
  }
  // the AI base must have its tool
  if (base === 'base.ai' && !pages.some((p) => p.sections.some((s) => s.type === 'generate'))) {
    pages.unshift({ id: 'tool', name: 'Tool', roles: [], sections: [{ type: 'generate', form }] });
    note('B006', 'added', 'pages.Tool', 'An AI tool needs its input and result screen, added "Tool"');
  }
  // fix entity refs left as $main in base pages
  for (const p of pages) for (const s of p.sections) if (s.entity === undefined) delete s.entity;

  // ---------- features (B001, B005) ----------
  const start = startSet(base, hint);
  const features = new Set(start.on);
  for (const id of arr(raw.features).map(str)) {
    const part = getPart(id);
    if (!part) { note('B001', 'dropped', `features.${id}`, `Feature "${id}" is not in the library`); continue; }
    const lv = levelOf(id, base);
    if (lv === 'none' || lv === 'later') { note('B005', 'dropped', `features.${id}`, `${part.name} is not offered in ${B.name}`); continue; }
    features.add(id);
  }
  // sections that bring features
  const used = new Set(pages.flatMap((p) => p.sections.map((s) => s.type)));
  const bySection = { generate: 'f.generate', feed: 'f.posts', conversation: 'f.messages', notifications: 'f.notifications', calendar: 'f.calendar' };
  for (const [sec, fid] of Object.entries(bySection)) {
    if (!used.has(sec) || features.has(fid)) continue;
    const lv = levelOf(fid, base);
    if (lv === 'core' || lv === 'advanced') { features.add(fid); note('B005', 'added', `features.${fid}`, `The ${sec} section needs ${getPart(fid)?.name}, added it`); }
  }
  for (const id of [...features]) for (const n of needsOf(id)) {
    if (features.has(n)) continue;
    const lv = levelOf(n, base);
    if (lv === 'none' || lv === 'later') { features.delete(id); note('B005', 'dropped', `features.${id}`, `${getPart(id)?.name} needs ${getPart(n)?.name}, which ${B.name} does not offer`); break; }
    features.add(n);
    note('B005', 'added', `features.${n}`, `${getPart(id)?.name} needs ${getPart(n)?.name}, added it`);
  }

  // ---------- content ----------
  const rawContent = obj(raw.content);
  const content = {};
  for (const [key, rows] of Object.entries(rawContent)) {
    const ent = findEntity(key);
    if (!ent) { note('B003', 'dropped', `content.${key}`, `Sample content for unknown entity "${key}"`); continue; }
    const fieldIds = new Map(ent.fields.flatMap((f) => [[f.id, f], [slug(f.name), f]]));
    let extra = 0, guessed = 0;
    const clean = arr(rows).slice(0, LIMITS.samples).map((r) => {
      const R = obj(r);
      const row = {};
      for (const [k, v] of Object.entries(R)) {
        const f = fieldIds.get(slug(k));
        if (!f) { extra++; continue; }
        if (f.type === 'choice' && f.options && !f.options.includes(str(v))) { row[f.id] = f.options[0]; continue; }
        // pictures, videos and files: the AI can only guess web addresses, so the demo uses its own
        if ((f.type === 'image' || f.type === 'media' || f.type === 'file') && typeof v === 'string' && /^https?:/i.test(v)) { guessed++; continue; }
        // made-up addresses in link fields (example.com and the like) are dropped too
        if (f.type === 'link' && typeof v === 'string' && /example\.|placeholder|your-?site|lorem/i.test(v)) { guessed++; continue; }
        row[f.id] = Array.isArray(v) ? v.map(str).filter(Boolean) : typeof v === 'number' || typeof v === 'boolean' ? v : str(v);
      }
      return row;
    }).filter((r) => Object.keys(r).length);
    if (extra) note('B003', 'dropped', `content.${ent.id}`, `${extra} sample values had no matching field`);
    if (guessed) note('B003', 'dropped', `content.${ent.id}`, `${guessed} made-up web addresses were dropped`);
    content[ent.id] = clean;
  }
  for (const e of entities) if (!content[e.id] || !content[e.id].length) {
    if (e.id !== 'run') note('B007', 'added', `content.${e.id}`, `No sample records for ${e.name}; the demo starts empty for it`);
    content[e.id] = content[e.id] || [];
  }

  // ---------- AI: input, output and examples ----------
  let ai = null;
  if (features.has('f.generate')) {
    const input = arr(aiRaw.input).map(str).filter((x) => ['text', 'file', 'image', 'link', 'media'].includes(x));
    const output = ['text', 'list', 'image', 'score', 'report', 'media'].includes(str(aiRaw.output)) ? str(aiRaw.output) : 'text';
    if (!input.length) note('B004', 'added', 'ai.input', 'No input kind for the AI tool, used text');
    if (aiRaw.output !== undefined && output !== str(aiRaw.output)) note('B004', 'changed', 'ai.output', `Output "${str(aiRaw.output)}" is not known, used text`);
    const examples = arr(aiRaw.examples).map((x) => obj(x)).map((x) => ({ input: str(x.input), label: str(x.label).slice(0, 90), result: typeof x.result === 'string' ? x.result.trim().slice(0, 2000) : str(x.result) }))
      .filter((x) => x.input && x.result).slice(0, LIMITS.examples);
    if (examples.length < LIMITS.examples) note('B004', 'added', 'ai.examples', `Only ${examples.length} ready examples; the person's own input is answered live by the AI`);
    ai = { form: form || 'one', input: input.length ? input : ['text'], output, task: str(aiRaw.task) || str(aiRaw.instruction), resultName: str(aiRaw.resultName).slice(0, 40), examples };
    if (!ai.task) note('B004', 'added', 'ai.task', 'No instruction for the AI tool, it will use the idea text');
  }

  const gaps = arr(raw.gaps).map(str).filter(Boolean).slice(0, LIMITS.gaps);

  // ---------- offer: the features that fit THIS idea (23.12); the panel offers only these ----------
  let offer = null;
  if (Array.isArray(raw.offer)) {
    offer = [...new Set(arr(raw.offer).map(str))].filter((id) => getPart(id) && levelOf(id, base) === 'advanced');
    const bad = arr(raw.offer).map(str).filter((id) => !offer.includes(id));
    if (bad.length) note('B001', 'dropped', 'offer', `Not offered in ${B.name}: ${bad.join(', ')}`);
  } else note('B007', 'added', 'offer', 'No list of fitting features, chose them by rules');

  // ---------- pricing (23.12): the plans of the pricing page ----------
  let pricing = null;
  const pr = obj(raw.pricing);
  const plans = arr(pr.plans).map(obj).filter((p) => str(p.name)).slice(0, 4).map((p) => ({
    name: str(p.name).slice(0, 24), price: Math.max(0, Math.min(100000, Number(p.price) || 0)), blurb: str(p.blurb).slice(0, 90),
    features: arr(p.features).map((f) => str(f).slice(0, 60)).filter(Boolean).slice(0, 6), cta: str(p.cta).slice(0, 24), highlight: p.highlight === true,
  }));
  if (plans.length >= 2) pricing = { plans, unit: str(pr.unit).slice(0, 20) || 'month' };

  // ---------- site (23.12): the FAQ and Contact pages every app has ----------
  const st = obj(raw.site);
  const faq = arr(st.faq).map(obj).filter((x) => str(x.q) && str(x.a)).slice(0, 8).map((x) => ({ q: str(x.q).slice(0, 120), a: str(x.a).slice(0, 400) }));
  const ct = obj(st.contact);
  const site = { faq, contact: { email: str(ct.email).slice(0, 60), phone: str(ct.phone).slice(0, 30), hours: str(ct.hours).slice(0, 60) } };
  if (faq.length < 3) note('B007', 'added', 'site.faq', 'No questions for the FAQ page, the demo writes them from the names');

  // ---------- community (24.12): a few posts for the Community feature ----------
  const community = arr(raw.community).map(obj).filter((x) => str(x.text)).slice(0, 6).map((x) => ({ about: str(x.about).slice(0, 120), text: str(x.text).slice(0, 400) }));

  const extraNames = {};
  if (str(names.action)) extraNames.action = str(names.action);
  const blueprint = { version: BLUEPRINT_VERSION, base, design, brand, names: { app, roles, ...extraNames }, entities, pages, features: [...features], offer, pricing, site, community, content, ai, gaps };
  if (base === 'base.ai') blueprint.form = form;
  return { blueprint, log, ok: !log.some((l) => l.act === 'dropped') };
}

/** For the prompt: the five bases in short. */
export const baseList = () => BASES.map((b) => `${b.id}: ${b.name}. ${b.blurb}`);
