// @ts-check
// StartZig Language - Blueprint validator v0.3
// Created: 2026-12-22
// Changed: 2027-01-01: keeps "ideas" (4-5 features for THIS idea).
// Changed: 2026-12-30: keeps "domain" and its ready Messages chat ("thread", 4 lines).
// Changed: 2026-12-27: every thing of the idea is shown – extra entities get their own tab, on the side of the role in "for".
// Changed: 2026-12-26: lexicon features may pass the template list (B015); other templates' screens bring their data; up to 14 pages.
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
import { typicalFor } from '../app/series.js';
import { designId } from '../library/designs.js';
import { toFieldType } from '../library/fields.js';
import { getSection } from '../library/sections.js';
import { getPart, levelOf, needsOf, startSet } from '../library/library.js';

export const BLUEPRINT_VERSION = '0.3';

/** Records that a feature keeps (not written by the AI). A section may show them: entity "@booking". */
const FEATURE_ENTITY = { booking: { id: '@booking', name: 'Booking', plural: 'Bookings', fields: [], feature: true } };

const LIMITS = { entities: 6, fields: 12, pages: 14, sections: 6, samples: 8, examples: 3, options: 8, gaps: 10, text: 400 };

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
  // ---------- actions (25.12): the template follows what the person mainly does (B014) ----------
  const fit = decideFit(raw, base, note);
  if (fit.base !== base) base = fit.base;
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
  if (['base.marketplace', 'base.program', 'base.publication'].includes(base) && roles.length < 2) {
    note('B007', 'added', 'names.roles', `This base needs two roles, added "${B.roles[1]}"`);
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
    const ent = { id, name, plural: str(E.plural) || `${name}s`, fields };
    // 27.12: who keeps this thing, when there are two roles ("for": one of the roles)
    const who = str(E.for);
    if (who && roles.length > 1 && entities.length) {
      if (who === roles[1]) ent.side = 'provider';
      else if (who === roles[0]) ent.side = 'customer';
      else note('B003', 'dropped', `entities[${i}].for`, `"${who}" is not one of the roles, the ${name} tab is for everyone`);
    }
    entities.push(ent);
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
    const plural = mainEnt ? mainEnt.plural : 'Items';
    const raw0 = str(P.name) || `Page ${i + 1}`;
    // "$items" alone is a tab name of its own (Data dashboard: "Pages", "Customers"), inside a name it reads lower case ("My listings")
    const pname = raw0 === '$items' ? plural : raw0.replace('$items', plural.toLowerCase());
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
      if (spec.custom) { note('B001', 'dropped', at, `Section "${type}" is only added after the first build, on request`); return; }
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

  // 27.12: with the base's pages, every other thing of the idea gets its own tab (before: only the first was shown,
  // so the answers made one thing only and the story broke, e.g. a CRM without invoices). On the side of the role that keeps it.
  if (raw.pages === 'base' || !Array.isArray(raw.pages)) {
    const shownIds = new Set(pages.flatMap((p) => p.sections.map((x) => x.entity)));
    for (const e of entities) {
      if (e.id === mainId || e.id === 'run' || shownIds.has(e.id)) continue;
      const r = e.side === 'provider' ? [roles[1]] : e.side === 'customer' ? [roles[0]] : [];
      const id = pages.some((p) => p.id === slug(e.plural)) ? `${slug(e.plural)}_2` : slug(e.plural);
      const at = Math.max(1, pages.findIndex((p) => p.id === 'profile' || p.id === 'account'));
      pages.splice(at < 1 ? pages.length : at, 0, { id, name: e.plural, roles: r.filter(Boolean), sections: [{ type: 'collection', entity: e.id, view: 'list', scope: 'all' }] });
      note('B006', 'added', `pages.${e.plural}`, `"${e.name}" is a thing of the idea too, gave it its own tab${r[0] ? ` for ${r[0]}` : ''}`);
    }
  }

  // B006: at least one collection
  if (!B.noList && !pages.some((p) => p.sections.some((s) => s.type === 'collection'))) {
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
  const open = new Set(Array.isArray(hint.open) ? hint.open : []);
  const start = startSet(base, hint);
  const features = new Set(start.on);
  for (const id of arr(raw.features).map(str)) {
    const part = getPart(id);
    if (!part) { note('B001', 'dropped', `features.${id}`, `Feature "${id}" is not in the library`); continue; }
    const lv = levelOf(id, base);
    // 26.12: a feature the lexicon brought for THIS idea may go past the template's list (never one with no screens)
    if (lv === 'none' && open.has(id)) { features.add(id); note('B015', 'added', `features.${id}`, `${part.name} is not usual in ${B.name}, added because the idea asks for it`); continue; }
    if (lv === 'none' || lv === 'later') { note('B005', 'dropped', `features.${id}`, `${part.name} is not offered in ${B.name}`); continue; }
    features.add(id);
  }
  // sections that bring features
  const used = new Set(pages.flatMap((p) => p.sections.map((s) => s.type)));
  const bySection = { generate: 'f.generate', feed: 'f.posts', conversation: 'f.messages', notifications: 'f.notifications', calendar: 'f.calendar' };
  for (const [sec, fid] of Object.entries(bySection)) {
    if (!used.has(sec) || features.has(fid)) continue;
    const lv = levelOf(fid, base);
    if (lv === 'core' || lv === 'advanced' || (lv === 'none' && open.has(fid))) { features.add(fid); note('B005', 'added', `features.${fid}`, `The ${sec} section needs ${getPart(fid)?.name}, added it`); }
  }
  for (const id of [...features]) for (const n of needsOf(id)) {
    if (features.has(n)) continue;
    const lv = levelOf(n, base);
    if (lv === 'none' || lv === 'later') { features.delete(id); note('B005', 'dropped', `features.${id}`, `${getPart(id)?.name} needs ${getPart(n)?.name}, which ${B.name} does not offer`); break; }
    features.add(n);
    note('B005', 'added', `features.${n}`, `${getPart(id)?.name} needs ${getPart(n)?.name}, added it`);
  }
  // B014 template + additions: a side action the template does not do brings the feature that does it, where the base offers it
  const SIDE = { watch_numbers: 'f.stats', post_discuss: 'f.community', run_tool: 'f.generate', team_track: 'f.assign', buy: 'f.subscriptions', publish: 'f.community', personal_log: 'f.favorites', find_book: 'f.calendar' };
  for (const a of fit.missing || []) {
    const id = SIDE[a];
    if (id && !features.has(id) && levelOf(id, base) === 'advanced') { features.add(id); note('B014', 'added', `features.${id}`, `The idea also does ${a}: added ${getPart(id)?.name}`); }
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
  // ---------- data (25.12): what the Data dashboard shows (only base.data) ----------
  // 26.12: a page of another template's screen (the lexicon adds them) brings that template's data too, with working defaults
  const uses = (...t) => pages.some((p) => p.sections.some((x) => t.includes(x.type)));
  const api = base === 'base.devtool' || uses('playground', 'apilogs', 'apikeys', 'webhooks', 'apidocs') ? cleanApi(obj(raw.api), app, note) : null;
  const program = base === 'base.program' || uses('path', 'progress', 'checkin', 'challenges', 'builder', 'participants') ? cleanProgram(obj(raw.program), roles, note) : null;
  const automation = base === 'base.automation' || uses('automations', 'runs', 'templates', 'connections') ? cleanAutomation(obj(raw.automation), note) : null;
  const widget = base === 'base.widget' || uses('widgetpreview', 'install') ? cleanWidget(obj(raw.widget), app, note) : null;
  const publication = base === 'base.publication' || uses('pubhome', 'archive', 'pubabout', 'pubposts', 'subscribers') ? cleanPublication(obj(raw.publication), app, roles, note) : null;
  const data = base === 'base.data' ? cleanData(obj(raw.data), entities, content, note) : base === 'base.devtool' ? dataOfApi(api) : base === 'base.widget' ? dataOfWidget(widget)
    : uses('metrics', 'alerts', 'sources') ? cleanData(obj(raw.data), entities, content, note) : null;

  // 30.12: the domain the AI picked and its ready Messages chat (4 lines, {item} = a record title)
  const domain = str(raw.domain).slice(0, 40);
  const thread = arr(raw.thread).map((x) => str(x).slice(0, 200)).filter(Boolean);
  // 1.1.2027: 4-5 ideas for THIS product (Features panel, "For your idea"); part = a library feature id or none
  const ideas = arr(raw.ideas).map((x) => ({ name: str(x && x.name).slice(0, 40), line: str(x && x.line).slice(0, 140), part: /^f\.[a-z_]+$/.test(str(x && x.part)) ? str(x.part) : '' })).filter((x) => x.name).slice(0, 5);
  const blueprint = { version: BLUEPRINT_VERSION, base, design, brand, names: { app, roles, ...extraNames }, entities, pages, features: [...features], offer, pricing, site, community, content, ai, data, api, program, automation, widget, publication, fit, gaps, ...(domain ? { domain } : {}), ...(thread.length === 4 ? { thread } : {}), ...(ideas.length ? { ideas } : {}) };
  if (base === 'base.ai') blueprint.form = form;
  return { blueprint, log, ok: !log.some((l) => l.act === 'dropped') };
}

/** For the prompt: the five bases in short. */
export const baseList = () => BASES.map((b) => `${b.id}: ${b.name}. ${b.blurb}`);

/* ---------- Data dashboard (25.12) ----------
   B008 the data of a Data dashboard: 2-4 metrics with a unit and a normal day's value, 1-2 breakdowns of 3-6 items,
   2-6 live event lines, 1-4 sources. Anything missing is made from the entity and its samples (logged). */
const UNITS = ['number', 'money', 'percent', 'time', 'level'];
function cleanData(raw, entities, content, note) {
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : typeof v === 'number' ? String(v) : '');
  const A = (v) => (Array.isArray(v) ? v : []);
  const main = entities[0];
  let metrics = A(raw.metrics).map((m) => (m && typeof m === 'object' ? m : {})).filter((m) => s(m.name, 30)).slice(0, 4).map((m) => {
    const unit = UNITS.includes(s(m.unit, 10).toLowerCase()) ? s(m.unit, 10).toLowerCase() : 'number';
    let typical = Number(String(m.typical ?? '').replace(/[^0-9.]/g, ''));
    if (!(typical > 0)) typical = typicalFor(unit);
    if (unit === 'percent') typical = Math.min(99.9, typical);
    return { name: s(m.name, 30), unit, good: s(m.good, 5).toLowerCase() === 'down' ? 'down' : 'up', typical };
  });
  if (metrics.length < 2) {
    const nums = main ? main.fields.filter((f) => f.type === 'number' || f.type === 'money') : [];
    const add = [{ name: main ? main.plural : 'Visitors', unit: 'number', good: 'up', typical: 400 }, ...nums.map((f) => ({ name: f.name, unit: f.type === 'money' ? 'money' : 'number', good: 'up', typical: typicalFor(f.type === 'money' ? 'money' : 'number') })),
      { name: 'Conversion rate', unit: 'percent', good: 'up', typical: 4 }, { name: 'Revenue', unit: 'money', good: 'up', typical: 1200 }];
    for (const m of add) if (metrics.length < 4 && !metrics.some((x) => x.name.toLowerCase() === m.name.toLowerCase())) metrics.push(m);
    note('B008', 'added', 'data.metrics', 'Fewer than 2 metrics, made them from the data');
  }
  let breakdowns = A(raw.breakdowns).map((b) => (b && typeof b === 'object' ? b : {})).filter((b) => s(b.name, 30))
    .map((b) => ({ name: s(b.name, 30), items: [...new Set(A(b.items).map((x) => s(x, 40)).filter(Boolean))].slice(0, 6) }))
    .filter((b) => b.items.length >= 3).slice(0, 2);
  if (!breakdowns.length) {
    const tf = main && main.fields.find((f) => f.type === 'text');
    const titles = main && tf ? A(content[main.id]).map((r) => s(r[tf.id], 40)).filter(Boolean).slice(0, 6) : [];
    breakdowns = [{ name: main ? `Top ${main.plural.toLowerCase()}` : 'Top items', items: titles.length >= 3 ? titles : ['Direct', 'Search', 'Social', 'Email', 'Referral'] }];
    note('B008', 'added', 'data.breakdowns', 'No breakdowns, made one from the sample records');
  }
  let events = A(raw.events).map((e) => s(e, 80)).filter(Boolean).slice(0, 6);
  if (events.length < 2) events = [`New activity from {item}`, `${metrics[0].name} up on {item}`, `A spike from {item}`];
  const sources = [...new Set(A(raw.sources).map((x) => s(x, 30)).filter(Boolean))].slice(0, 4);
  return { live: s(raw.live, 40), metrics, breakdowns, events, sources: sources.length ? sources : ['Your app'] };
}

/* ---------- Developer console (25.12) ----------
   B009 the API of a Developer console: 2-6 endpoints { method, path, name, about, params, response }, 2-6 event names.
   The base address is made from the app name (the AI writes no web addresses). */
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
function cleanApi(raw, app, note) {
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : typeof v === 'number' ? String(v) : '');
  const A = (v) => (Array.isArray(v) ? v : []);
  const host = app.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'myapp';
  let endpoints = A(raw.endpoints).map((e) => (e && typeof e === 'object' ? e : {})).filter((e) => s(e.path, 80)).slice(0, 6).map((e) => {
    let path = s(e.path, 80).replace(/https?:\/\/[^/]+/i, '');
    if (!path.startsWith('/')) path = `/${path}`;
    const method = METHODS.includes(s(e.method, 8).toUpperCase()) ? s(e.method, 8).toUpperCase() : 'GET';
    const params = A(e.params).map((p) => (p && typeof p === 'object' ? p : {})).filter((p) => s(p.name, 30)).slice(0, 6).map((p) => ({ name: s(p.name, 30).replace(/[^A-Za-z0-9_]/g, '_'), example: s(p.example, 120) }));
    let response = e.response;
    if (typeof response === 'string') { try { response = JSON.parse(response); } catch { response = { result: response.slice(0, 300) }; } }
    if (!response || typeof response !== 'object') response = { id: `${path.split('/').filter(Boolean).pop() || 'obj'}_8f2k1`, status: 'ok' };
    let text = JSON.stringify(response); if (text.length > 1500) response = JSON.parse(JSON.stringify(response, (k, v) => (Array.isArray(v) ? v.slice(0, 3) : v)));
    return { method, path, name: s(e.name, 40) || `${method} ${path}`, about: s(e.about, 160), params, response };
  });
  if (!endpoints.length) {
    endpoints = [{ method: 'POST', path: '/v1/run', name: 'Run', about: 'Send an input, get a result', params: [{ name: 'input', example: 'Hello' }], response: { id: 'run_8f2k1', status: 'done', result: 'ok' } },
      { method: 'GET', path: '/v1/runs/{id}', name: 'Get a run', about: 'Read one result', params: [{ name: 'id', example: 'run_8f2k1' }], response: { id: 'run_8f2k1', status: 'done' } }];
    note('B009', 'added', 'api.endpoints', 'No endpoints, used two generic ones');
  }
  const events = [...new Set(A(raw.events).map((x) => s(x, 40).replace(/[^a-z0-9._]/gi, '')).filter(Boolean))].slice(0, 6);
  return { baseUrl: `https://api.${host}.dev`, endpoints, events: events.length ? events : ['request.succeeded', 'request.failed'], keyPrefix: s(raw.keyPrefix, 6).replace(/[^a-z]/gi, '').toLowerCase() || 'sk' };
}
/** The Overview of a Developer console is a Data dashboard made from its API. */
function dataOfApi(api) {
  return { live: 'requests per second', metrics: [{ name: 'Requests', unit: 'number', good: 'up', typical: 18000 }, { name: 'Errors', unit: 'number', good: 'down', typical: 140 },
    { name: 'Latency (ms)', unit: 'level', good: 'down', typical: 180 }, { name: 'Success rate', unit: 'percent', good: 'up', typical: 99.2 }],
  breakdowns: [{ name: 'Top endpoints', items: api.endpoints.map((e) => `${e.method} ${e.path}`).slice(0, 6) }, { name: 'Status codes', items: ['200 OK', '201 Created', '400 Bad request', '401 Unauthorized', '429 Too many requests', '500 Server error'] }],
  events: api.endpoints.slice(0, 4).map((e, i) => `${e.method} ${e.path} · ${[200, 200, 201, 429][i % 4]} · ${[184, 92, 240, 12][i % 4]} ms`), sources: ['Production', 'Sandbox'] };
}

/* ---------- Guided program (25.12) ----------
   B010 a program: 2-5 units of 2-5 steps { title, minutes, content, task }, 3 check-in questions, 4 badges, optional challenges to join. */
function cleanProgram(raw, roles, note) {
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : typeof v === 'number' ? String(v) : '');
  const A = (v) => (Array.isArray(v) ? v : []);
  let n = 0;
  let units = A(raw.units).map((u) => (u && typeof u === 'object' ? u : {})).filter((u) => s(u.name, 50)).slice(0, 5).map((u, ui) => ({
    id: `u${ui + 1}`, name: s(u.name, 50),
    steps: A(u.steps).map((x) => (x && typeof x === 'object' ? x : {})).filter((x) => s(x.title, 60)).slice(0, 5).map((x) => ({
      id: `s${++n}`, title: s(x.title, 60), minutes: Math.max(1, Math.min(120, Math.round(Number(x.minutes) || 10))), content: s(x.content, 600), task: s(x.task, 160),
    })),
  })).filter((u) => u.steps.length);
  if (!units.length) {
    units = ['Getting started', 'Building the habit', 'Going further'].map((name, ui) => ({ id: `u${ui + 1}`, name,
      steps: [1, 2, 3].map((k) => ({ id: `s${ui * 3 + k}`, title: `${name}: part ${k}`, minutes: 10, content: 'What this step is about and why it matters.', task: 'Do the exercise of this step.' })) }));
    note('B010', 'added', 'program.units', 'No units, used three generic units');
  }
  const TYPES = ['scale', 'number', 'text'];
  let checkin = A(raw.checkin).map((q) => (q && typeof q === 'object' ? q : { q })).filter((q) => s(q.q, 100)).slice(0, 4).map((q) => ({ q: s(q.q, 100), type: TYPES.includes(s(q.type, 8)) ? s(q.type, 8) : 'text' }));
  if (!checkin.length) checkin = [{ q: 'How did this week go?', type: 'scale' }, { q: 'How many steps did you finish?', type: 'number' }, { q: 'What was hard?', type: 'text' }];
  let badges = A(raw.badges).map((b) => s(b, 30)).filter(Boolean).slice(0, 6);
  if (badges.length < 3) badges = ['First step', 'Three in a row', 'Unit done', 'Halfway', 'Finished'];
  const challenges = A(raw.challenges).map((c) => (c && typeof c === 'object' ? c : {})).filter((c) => s(c.name, 50)).slice(0, 6)
    .map((c, i) => ({ id: `c${i + 1}`, name: s(c.name, 50), days: Math.max(1, Math.min(365, Math.round(Number(c.days) || 7))), about: s(c.about, 200) }));
  return { coach: s(raw.coach, 30) || `${roles[1] || 'Coach'} Maya`, units, checkin, badges, challenges };
}

/* ---------- Automation builder (25.12) ----------
   B011 automations: 3-8 apps, each with triggers and actions; 1-4 example automations and 2-6 templates, each
   { name, trigger: { app, event }, steps: [{ app, action }] } that use only those apps. Anything else is fixed or dropped (logged). */
function cleanAutomation(raw, note) {
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : typeof v === 'number' ? String(v) : '');
  const A = (v) => (Array.isArray(v) ? v : []);
  let apps = A(raw.apps).map((x) => (x && typeof x === 'object' ? x : {})).filter((x) => s(x.name, 30)).slice(0, 8).map((x) => ({
    name: s(x.name, 30), triggers: [...new Set(A(x.triggers).map((t) => s(t, 50)).filter(Boolean))].slice(0, 5), actions: [...new Set(A(x.actions).map((t) => s(t, 50)).filter(Boolean))].slice(0, 5),
  })).filter((x) => x.triggers.length || x.actions.length);
  if (apps.length < 2) {
    apps = [{ name: 'Forms', triggers: ['New form answer'], actions: [] }, { name: 'Email', triggers: ['New email'], actions: ['Send an email'] },
      { name: 'Sheets', triggers: ['New row'], actions: ['Add a row'] }, { name: 'Chat', triggers: [], actions: ['Post a message'] }];
    note('B011', 'added', 'automation.apps', 'Fewer than 2 apps, used generic ones');
  }
  const byName = new Map(apps.map((a) => [a.name.toLowerCase(), a]));
  const flow = (f, i, kind) => {
    const F = f && typeof f === 'object' ? f : {};
    const T = F.trigger && typeof F.trigger === 'object' ? F.trigger : {};
    let ta = byName.get(s(T.app, 30).toLowerCase()) || apps.find((a) => a.triggers.length) || apps[0];
    const event = ta.triggers.includes(s(T.event, 50)) ? s(T.event, 50) : ta.triggers[0] || 'Something happens';
    let steps = A(F.steps).map((x) => (x && typeof x === 'object' ? x : {})).map((x) => {
      const a = byName.get(s(x.app, 30).toLowerCase());
      if (!a || !a.actions.length) return null;
      return { app: a.name, action: a.actions.includes(s(x.action, 50)) ? s(x.action, 50) : a.actions[0] };
    }).filter(Boolean).slice(0, 5);
    if (!steps.length) { const a = apps.find((x) => x.actions.length && x.name !== ta.name) || apps.find((x) => x.actions.length); if (a) steps = [{ app: a.name, action: a.actions[0] }]; }
    return { id: `${kind}${i + 1}`, name: s(F.name, 60) || `${event} → ${steps.map((x) => x.action).join(', ')}`, about: s(F.about, 160), trigger: { app: ta.name, event }, steps };
  };
  let examples = A(raw.examples).slice(0, 4).map((f, i) => flow(f, i, 'a'));
  if (!examples.length) examples = [flow({}, 0, 'a')];
  let templates = A(raw.templates).slice(0, 6).map((f, i) => flow(f, i, 't'));
  if (templates.length < 2) templates = [...templates, ...examples.slice(0, 2).map((f, i) => ({ ...f, id: `t${templates.length + i + 1}` }))];
  return { apps, examples, templates };
}

/* ---------- Widget on a host site (25.12) ----------
   B012 a widget: its kind (popup, bubble, bar, sidebar, inline, extension), the kind of site it runs on, 3-6 things it shows,
   and 1-5 settings the person can change; anything missing gets a working default (logged). */
const WKINDS = ['popup', 'bubble', 'bar', 'sidebar', 'inline', 'extension'];
const HOSTS = ['store', 'blog', 'saas', 'news'];
function cleanWidget(raw, app, note) {
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : typeof v === 'number' ? String(v) : '');
  const A = (v) => (Array.isArray(v) ? v : []);
  const kind = WKINDS.includes(s(raw.kind, 12).toLowerCase()) ? s(raw.kind, 12).toLowerCase() : 'popup';
  const host = HOSTS.includes(s(raw.host, 10).toLowerCase()) ? s(raw.host, 10).toLowerCase() : 'store';
  let items = A(raw.items).map((x) => (x && typeof x === 'object' ? x : { text: x })).filter((x) => s(x.text, 160) || s(x.title, 60)).slice(0, 6).map((x) => ({ title: s(x.title, 60), text: s(x.text, 160) }));
  if (!items.length) { items = [{ title: app, text: 'Hi! Something useful from this widget appears here.' }, { title: app, text: 'Another message the visitor sees.' }]; note('B012', 'added', 'widget.items', 'Nothing for the widget to show, used two placeholders'); }
  const TYPES = ['text', 'color', 'toggle', 'choice'];
  let settings = A(raw.settings).map((x) => (x && typeof x === 'object' ? x : {})).filter((x) => s(x.name, 30)).slice(0, 5).map((x, i) => {
    const type = TYPES.includes(s(x.type, 8)) ? s(x.type, 8) : 'text';
    const options = type === 'choice' ? [...new Set(A(x.options).map((o) => s(o, 30)).filter(Boolean))].slice(0, 6) : undefined;
    let value = x.value;
    if (type === 'toggle') value = value === true || value === 'true' || value === 'on';
    else if (type === 'color') value = /^#[0-9a-f]{6}$/i.test(s(value, 7)) ? s(value, 7) : '#4f46e5';
    else if (type === 'choice') value = options && options.includes(s(value, 30)) ? s(value, 30) : (options || [''])[0];
    else value = s(value, 80);
    return { id: `w${i + 1}`, name: s(x.name, 30), type: type === 'choice' && (!options || options.length < 2) ? 'text' : type, options, value };
  });
  if (!settings.some((x) => x.type === 'color')) settings = [...settings, { id: 'wcolor', name: 'Color', type: 'color', value: '#4f46e5' }].slice(-5);
  return { kind, host, items, settings, cta: s(raw.cta, 30) };
}
/** The Analytics of a widget is a Data dashboard. */
function dataOfWidget(w) {
  return { live: 'visitors seeing it now', metrics: [{ name: 'Views', unit: 'number', good: 'up', typical: 3200 }, { name: 'Clicks', unit: 'number', good: 'up', typical: 190 },
    { name: 'Click rate', unit: 'percent', good: 'up', typical: 5.9 }, { name: 'Sales after a click', unit: 'number', good: 'up', typical: 14 }],
  breakdowns: [{ name: 'Top messages', items: w.items.map((x) => (x.title ? `${x.title}: ${x.text}` : x.text).slice(0, 40)).slice(0, 5) }, { name: 'Top pages', items: ['/', '/products', '/checkout', '/blog', '/pricing'] }],
  events: ['A visitor clicked "{item}"', 'Widget shown on /products', 'A sale after a click on {item}'], sources: ['Your site'] };
}

/* ---------- Publication (25.12) ----------
   B013 a publication: a tagline, the writer, an about text, 3-8 posts { title, subtitle, tag, paid, body (paragraphs) }, tags. */
function cleanPublication(raw, app, roles, note) {
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : typeof v === 'number' ? String(v) : '');
  const A = (v) => (Array.isArray(v) ? v : []);
  let posts = A(raw.posts).map((x) => (x && typeof x === 'object' ? x : {})).filter((x) => s(x.title, 100)).slice(0, 8).map((x, i) => {
    const body = (Array.isArray(x.body) ? x.body : s(x.body, 4000).split(/\n+/)).map((t) => s(t, 1200)).filter(Boolean).slice(0, 6);
    return { id: `p${i + 1}`, title: s(x.title, 100), subtitle: s(x.subtitle, 180), tag: s(x.tag, 30), paid: x.paid === true || x.paid === 'true', body: body.length ? body : ['The full post goes here.'] };
  });
  if (!posts.length) {
    posts = [1, 2, 3].map((k) => ({ id: `p${k}`, title: `${app}: issue ${k}`, subtitle: 'What this issue is about.', tag: 'Updates', paid: k === 3, body: ['The first paragraph of the post.', 'The second paragraph.'] }));
    note('B013', 'added', 'publication.posts', 'No posts, used three placeholders');
  }
  if (!posts.some((p) => p.paid) && posts.length > 2) posts[posts.length - 1].paid = true;
  const tags = [...new Set([...A(raw.tags).map((t) => s(t, 30)).filter(Boolean), ...posts.map((p) => p.tag).filter(Boolean)])].slice(0, 8);
  return { tagline: s(raw.tagline, 140) || `New posts from ${app}`, author: s(raw.author, 40) || 'Dana Levi', about: s(raw.about, 800) || `${app} is a publication about what its writer knows best.`, posts, tags };
}

/* ---------- B014 template by actions (25.12) ----------
   Gemini names 1-3 actions (the main one first). The engine, not the AI, checks them against what each template does:
   the main action decides the template when a template does it AND the answer has that template's own key filled
   (otherwise the AI's base stays, logged). fit = { actions, decision: template | template+additions | nearest, missing }. */
export const ACTIONS = ['find_book', 'buy', 'post_discuss', 'team_track', 'personal_log', 'run_tool', 'watch_numbers', 'use_api', 'follow_program',
  'automate', 'widget', 'publish', 'play', 'compare_calc', 'device', 'edit_media', 'system_utility'];
export const ACTION_BASE = { find_book: 'base.marketplace', buy: 'base.marketplace', post_discuss: 'base.community', team_track: 'base.team', personal_log: 'base.personal',
  run_tool: 'base.ai', watch_numbers: 'base.data', use_api: 'base.devtool', follow_program: 'base.program', automate: 'base.automation', widget: 'base.widget', publish: 'base.publication' };
const BASE_KEY = { 'base.data': 'data', 'base.devtool': 'api', 'base.program': 'program', 'base.automation': 'automation', 'base.widget': 'widget', 'base.publication': 'publication' };
function decideFit(raw, base, note) {
  const actions = [...new Set((Array.isArray(raw.actions) ? raw.actions : []).map((a) => String(a || '').trim().toLowerCase()).filter((a) => ACTIONS.includes(a)))].slice(0, 3);
  if (!actions.length) return { actions, base, decision: 'unknown', missing: [] };
  const want = ACTION_BASE[actions[0]];
  let chosen = base;
  if (want && want !== base) {
    const key = BASE_KEY[want];
    if (!key || (raw[key] && typeof raw[key] === 'object')) { note('B014', 'changed', 'base', `The main action is ${actions[0]}: used ${want} instead of ${base}`); chosen = want; }
    else note('B014', 'kept', 'base', `The main action ${actions[0]} fits ${want}, but the answer has no "${key}": kept ${base}`);
  }
  const doneBy = (a) => ACTION_BASE[a] === chosen || (chosen === 'base.marketplace' && (a === 'find_book' || a === 'buy'));
  const missing = actions.slice(1).filter((a) => !doneBy(a));
  const decision = !want ? 'nearest' : !doneBy(actions[0]) ? 'nearest' : missing.length ? 'template+additions' : 'template';
  return { actions, base: chosen, decision, missing };
}
