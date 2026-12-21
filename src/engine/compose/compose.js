// @ts-check
// StartZig Language - Composer v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/compose/compose.js
//
// Turns the interpreter's words into a full Application Model, and applies changes
// (add / remove capability, edit text) WITHOUT AI. Every function is pure: it returns
// a new model and never changes the one it was given.

import { getEntry } from '../dictionary/dictionary.js';
import { CONTRACTS, getContract } from '../capabilities/contracts.js';
import { validateModel } from '../validate/validate.js';
import { pattern as marketplaceBook } from '../patterns/marketplace_book.js';

/** @typedef {import('../model/types').InterpreterOutput} InterpreterOutput */
/** @typedef {import('../model/types').ApplicationModel} ApplicationModel */
/** @typedef {import('../model/types').ValidationIssue} ValidationIssue */

/** Patterns available in this version. A new pattern = one new file + one line here. */
export const PATTERNS = [marketplaceBook];

/**
 * Words to model. One AI call happened before this; nothing here calls AI.
 * @param {InterpreterOutput} words
 * @param {string} idea
 * @returns {{ ok: boolean, reason?: 'NO_SCREENS'|'NO_PATTERN'|'INVALID', model: ApplicationModel|null,
 *            patternId: string|null, recommended: { id: string, reason: string }[], issues: ValidationIssue[] }}
 */
export function compose(words, idea) {
  const sdef = words.structure ? getEntry(words.structure) : undefined;
  if (sdef && sdef.noScreens) {
    return { ok: false, reason: 'NO_SCREENS', model: null, patternId: null, recommended: [], issues: [] };
  }
  const p = PATTERNS.find((x) => x.matches(words));
  if (!p) return { ok: false, reason: 'NO_PATTERN', model: null, patternId: null, recommended: [], issues: [] };

  let model = p.build(words, idea);
  for (const id of p.baseCapabilities(words)) model = addCapability(model, id, 'pattern').model;
  const v = validateModel(model);
  return {
    ok: v.ok, reason: v.ok ? undefined : 'INVALID', model, patternId: p.id,
    recommended: recommend(model), issues: v.issues,
  };
}

/**
 * Install a capability and everything it needs. Existing parts of the model are kept as they are.
 * @param {ApplicationModel} model
 * @param {string} id
 * @param {'pattern'|'interpreter'|'user'|'dependency'} [addedBy]
 * @returns {{ model: ApplicationModel, added: string[], issues: ValidationIssue[] }}
 */
export function addCapability(model, id, addedBy = 'user') {
  const next = clone(model);
  /** @type {string[]} */
  const added = [];
  /** @type {ValidationIssue[]} */
  const issues = [];

  /** @param {string} cid @param {any} by */
  const install = (cid, by) => {
    if (next.capabilities[cid]) return;
    const c = getContract(cid);
    if (!c) { issues.push({ rule: 'V009', level: 'error', path: `capabilities.${cid}`, message: `Unknown capability "${cid}"` }); return; }
    for (const need of c.requires.capabilities) install(need, 'dependency');

    /** @type {Object<string, string>} */
    const bind = {};
    for (const role of c.requires.bind) bind[role] = next.application.primaryEntity;
    next.capabilities[cid] = { ref: cid, bind, labels: { ...(c.defaultLabels || {}) }, addedBy: by };

    for (const t of c.provides.entities) {
      if (!next.entities[t.key]) next.entities[t.key] = { concept: t.concept, attributes: { ...t.attributes } };
      for (const rel of t.relations || []) {
        const target = rel.target === '@item' ? bind.item || next.application.primaryEntity : rel.target;
        const key = `${t.key}-${rel.type.replace('rel.', '')}-${target}`;
        if (!next.relationships[key]) next.relationships[key] = { type: rel.type, source: t.key, target };
      }
    }
    added.push(cid);
  };

  install(id, addedBy);
  return { model: next, added, issues };
}

/**
 * Remove a capability. Refused if another installed capability needs it.
 * Entities it brought are removed from the model; stored demo data is kept by the runtime,
 * so adding the capability back brings the data back.
 * @param {ApplicationModel} model
 * @param {string} id
 * @returns {{ model: ApplicationModel, removed: boolean, blockedBy: string[], issues: ValidationIssue[] }}
 */
export function removeCapability(model, id) {
  if (!model.capabilities[id]) return { model, removed: false, blockedBy: [], issues: [] };
  const blockedBy = Object.keys(model.capabilities).filter((other) => {
    const c = getContract(other);
    return other !== id && !!c && c.requires.capabilities.includes(id);
  });
  if (blockedBy.length) {
    return { model, removed: false, blockedBy, issues: [{ rule: 'R001', level: 'error', path: `capabilities.${id}`,
      message: `Cannot remove: ${blockedBy.join(', ')} need it` }] };
  }
  const next = clone(model);
  const c = getContract(id);
  delete next.capabilities[id];
  const stillProvided = new Set(Object.keys(next.capabilities).flatMap((o) => {
    const oc = getContract(o);
    return oc ? oc.provides.entities.map((t) => t.key) : [];
  }));
  for (const t of (c && c.provides.entities) || []) {
    if (stillProvided.has(t.key)) continue;
    delete next.entities[t.key];
    for (const [k, r] of Object.entries(next.relationships)) {
      if (r.source === t.key || r.target === t.key) delete next.relationships[k];
    }
  }
  return { model: next, removed: true, blockedBy: [], issues: [] };
}

/**
 * Edit a piece of text shown on screen. Stored as an override; the model's structure is untouched.
 * @param {ApplicationModel} model @param {string} path e.g. "samples.0.title" @param {string} value
 */
export function editText(model, path, value) {
  const next = clone(model);
  next.content.overrides[path] = String(value);
  return next;
}

/**
 * Capabilities that fit the model's meaning and are not installed yet, with the reason.
 * An empty recommendWhen means "available, not recommended".
 * @param {ApplicationModel} model
 * @returns {{ id: string, reason: string }[]}
 */
export function recommend(model) {
  const m = model.meaning;
  /** @type {Object<string, string[]>} */
  const have = { structure: m.structure ? [m.structure] : [], jobs: m.jobs, objects: m.objects, traits: m.traits };
  const out = [];
  for (const c of CONTRACTS) {
    if (model.capabilities[c.id]) continue;
    const when = /** @type {Object<string, string[]>} */ (c.recommendWhen || {});
    const keys = Object.keys(when);
    if (!keys.length) continue;
    const hits = keys.map((k) => when[k].filter((w) => (have[k] || []).includes(w)));
    if (hits.every((h) => h.length)) out.push({ id: c.id, reason: hits.flat().join(', ') });
  }
  return out;
}

/**
 * What changed between two models. Used to prove that a change touched only what it should.
 * @param {ApplicationModel} a @param {ApplicationModel} b
 */
export function diff(a, b) {
  const keysDiff = (/** @type {object} */ x, /** @type {object} */ y) => ({
    added: Object.keys(y).filter((k) => !(k in x)),
    removed: Object.keys(x).filter((k) => !(k in y)),
    changed: Object.keys(x).filter((k) => k in y && JSON.stringify(x[k]) !== JSON.stringify(y[k])),
  });
  return {
    entities: keysDiff(a.entities, b.entities),
    relationships: keysDiff(a.relationships, b.relationships),
    capabilities: keysDiff(a.capabilities, b.capabilities),
    views: keysDiff(a.views, b.views),
    samplesChanged: JSON.stringify(a.samples) !== JSON.stringify(b.samples),
    overrides: keysDiff(a.content.overrides, b.content.overrides),
  };
}

/** @template T @param {T} x @returns {T} */
function clone(x) {
  return JSON.parse(JSON.stringify(x));
}
