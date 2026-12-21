// @ts-check
// StartZig Language - Validator v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/validate/validate.js
//
// Two checks:
// 1. validateInterpretation: cleans the AI answer. Unknown words are dropped and reported, never guessed.
// 2. validateModel: checks a model before it is composed or shown. Every finding has an exact path.
// Rule numbers V001-V012 follow the long architecture doc. V004, V006 and V007 check
// actions, rules and states, which are reserved (empty) in v0.1, so they have nothing to check yet.

import { getEntry, isKnownId } from '../dictionary/dictionary.js';
import { CONTRACTS } from '../capabilities/contracts.js';

/** @typedef {import('../model/types').InterpreterOutput} InterpreterOutput */
/** @typedef {import('../model/types').ApplicationModel} ApplicationModel */
/** @typedef {import('../model/types').ValidationIssue} ValidationIssue */
/** @typedef {import('../model/types').CapabilityContract} CapabilityContract */

/**
 * Clean the raw AI answer into a valid InterpreterOutput.
 * @param {any} raw
 * @returns {{ output: InterpreterOutput, issues: ValidationIssue[] }}
 */
export function validateInterpretation(raw) {
  /** @type {ValidationIssue[]} */
  const issues = [];
  const r = raw && typeof raw === 'object' ? raw : {};

  /** @param {any} v @param {any} kind @param {string} path */
  const one = (v, kind, path) => {
    if (v == null || v === '' || v === 'unknown') return null;
    if (isKnownId(String(v), kind)) return String(v);
    issues.push({ rule: 'I001', level: 'warning', path, message: `Unknown ${kind} "${v}" was dropped` });
    return null;
  };
  /** @param {any} v @param {any} kind @param {string} path */
  const many = (v, kind, path) => {
    const out = [];
    for (const [n, x] of (Array.isArray(v) ? v : []).entries()) {
      const id = one(x, kind, `${path}[${n}]`);
      if (id && !out.includes(id)) out.push(id);
    }
    return out;
  };

  const structure = one(r.structure, 'structure', 'structure');
  const jobs = many(r.jobs, 'job', 'jobs');
  const objects = many(r.objects, 'object', 'objects');
  let traits = many(r.traits, 'trait', 'traits');
  const modifiers = many(r.modifiers, 'modifier', 'modifiers');
  const surface = one(r.surface, 'surface', 'surface');
  const missing = (Array.isArray(r.missing) ? r.missing : []).map(String).filter(Boolean);

  // A contradiction is not resolved by guessing: both traits go to "missing".
  if (traits.includes('trait.paid') && traits.includes('trait.free')) {
    traits = traits.filter((t) => t !== 'trait.paid' && t !== 'trait.free');
    if (!missing.includes('trait.paid')) missing.push('trait.paid');
    issues.push({ rule: 'I002', level: 'warning', path: 'traits', message: 'Both paid and free were given; payment is marked as not stated' });
  }
  if (!structure) {
    if (!missing.includes('structure')) missing.push('structure');
    issues.push({ rule: 'I003', level: 'warning', path: 'structure', message: 'No structure was identified' });
  }

  const str = (/** @type {any} */ v) => (typeof v === 'string' ? v.trim().slice(0, 80) : '');
  const roles = r.roles && typeof r.roles === 'object' ? r.roles : {};
  const names = r.names && typeof r.names === 'object' ? r.names : {};
  /** @type {Object<string, string>} */
  const evidence = {};
  if (r.evidence && typeof r.evidence === 'object') {
    for (const [k, v] of Object.entries(r.evidence)) evidence[k] = str(Array.isArray(v) ? v.join(', ') : v);
  }
  const samples = (Array.isArray(r.samples) ? r.samples : []).slice(0, 3).map((/** @type {any} */ s) => ({
    title: str(s && s.title), provider: str(s && s.provider), when: str(s && s.when), place: str(s && s.place),
    price: str(s && s.price), seats: s && s.seats, taken: s && s.taken, level: str(s && s.level),
    checklist: Array.isArray(s && s.checklist) ? s.checklist.map(str).filter(Boolean).slice(0, 6) : [],
  }));

  return {
    output: {
      structure, jobs, objects, traits, modifiers, surface,
      roles: { provider: str(roles.provider), consumer: str(roles.consumer) },
      names: { app: str(names.app), item: str(names.item), items: str(names.items), action: str(names.action) },
      missing, evidence, samples,
    },
    issues,
  };
}

/**
 * Check a model. Returns every finding; never changes the model.
 * @param {ApplicationModel} model
 * @param {CapabilityContract[]} [registry]
 * @returns {{ ok: boolean, issues: ValidationIssue[] }}
 */
export function validateModel(model, registry = CONTRACTS) {
  /** @type {ValidationIssue[]} */
  const issues = [];
  const err = (/** @type {string} */ rule, /** @type {string} */ path, /** @type {string} */ message) => issues.push({ rule, level: 'error', path, message });
  const warn = (/** @type {string} */ rule, /** @type {string} */ path, /** @type {string} */ message) => issues.push({ rule, level: 'warning', path, message });
  const reg = new Map(registry.map((c) => [c.id, c]));
  const entities = model.entities || {};
  const installed = Object.keys(model.capabilities || {});

  // V001 every entity references a known concept
  for (const [key, e] of Object.entries(entities)) {
    if (!isKnownId(e.concept, 'concept')) err('V001', `entities.${key}.concept`, `Unknown concept "${e.concept}"`);
  }

  // V002 every relationship endpoint exists, and V013 its type fits the endpoints' concepts
  for (const [key, r] of Object.entries(model.relationships || {})) {
    for (const end of /** @type {const} */ (['source', 'target'])) {
      if (!entities[r[end]]) err('V002', `relationships.${key}.${end}`, `Entity "${r[end]}" does not exist`);
    }
    const def = getEntry(r.type);
    if (!def || def.kind !== 'relationship') { err('V013', `relationships.${key}.type`, `Unknown relationship type "${r.type}"`); continue; }
    if (def.source && def.source !== '*' && entities[r.source] && entities[r.source].concept !== def.source)
      err('V013', `relationships.${key}.source`, `${r.type} must start from ${def.source}`);
    if (def.target && def.target !== '*' && entities[r.target] && entities[r.target].concept !== def.target)
      err('V013', `relationships.${key}.target`, `${r.type} must point to ${def.target}`);
  }

  // V003 every reference attribute targets an existing entity
  for (const [key, e] of Object.entries(entities)) {
    for (const [name, a] of Object.entries(e.attributes || {})) {
      if (typeof a === 'object' && a.type === 'reference' && !entities[a.ref || ''])
        err('V003', `entities.${key}.attributes.${name}.ref`, `Reference target "${a.ref}" does not exist`);
    }
  }

  // V005 every event a capability listens to is produced by some capability in the library
  const produced = new Set(registry.flatMap((c) => c.provides.events));
  for (const id of installed) {
    const c = reg.get(id);
    for (const ev of (c && c.consumes) || []) {
      if (!produced.has(ev)) warn('V005', `capabilities.${id}`, `Listens to "${ev}", which no capability produces`);
    }
  }

  // V008 requirements satisfied, V009 capability known, V015 provided entities present
  for (const id of installed) {
    const ref = model.capabilities[id];
    const c = reg.get(ref.ref || id);
    if (!c) { err('V009', `capabilities.${id}`, `Unknown capability "${ref.ref || id}"`); continue; }
    for (const need of c.requires.capabilities) {
      if (!model.capabilities[need]) err('V008', `capabilities.${id}`, `Requires ${need}, which is not installed`);
    }
    for (const role of c.requires.bind) {
      const target = ref.bind && ref.bind[role];
      if (!target || !entities[target]) err('V008', `capabilities.${id}.bind.${role}`, `Must be bound to an existing entity`);
    }
    for (const t of c.provides.entities) {
      if (!entities[t.key]) err('V015', `capabilities.${id}`, `Provides entity "${t.key}", which is missing from the model`);
    }
  }

  // V010 every view's data source exists
  for (const [key, v] of Object.entries(model.views || {})) {
    if (!entities[v.entity]) err('V010', `views.${key}.entity`, `Entity "${v.entity}" does not exist`);
  }

  // V011 roles are valid for the structure
  const structure = model.meaning && model.meaning.structure;
  const sdef = structure ? getEntry(structure) : undefined;
  if (sdef && sdef.roles) {
    for (const role of Object.keys(model.roles || {})) {
      if (!sdef.roles.includes(role)) err('V011', `roles.${role}`, `Role "${role}" is not part of ${structure}`);
    }
  }

  // V012 no circular dependencies in the library
  for (const cycle of findCycles(registry)) err('V012', 'capabilities', `Circular dependency: ${cycle.join(' -> ')}`);

  // V014 the meaning uses only known words
  const m = model.meaning || { structure: null, jobs: [], objects: [], traits: [], modifiers: [], missing: [] };
  const words = [m.structure, ...(m.jobs || []), ...(m.objects || []), ...(m.traits || []), ...(m.modifiers || [])].filter(Boolean);
  for (const w of words) if (!isKnownId(/** @type {string} */ (w))) err('V014', 'meaning', `Unknown word "${w}"`);

  return { ok: !issues.some((i) => i.level === 'error'), issues };
}

/**
 * @param {CapabilityContract[]} registry
 * @returns {string[][]}
 */
export function findCycles(registry) {
  const reg = new Map(registry.map((c) => [c.id, c]));
  /** @type {string[][]} */
  const cycles = [];
  const state = new Map(); // 1 = visiting, 2 = done
  /** @param {string} id @param {string[]} stack */
  const visit = (id, stack) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) { cycles.push([...stack.slice(stack.indexOf(id)), id]); return; }
    state.set(id, 1);
    const c = reg.get(id);
    for (const d of (c && c.requires.capabilities) || []) visit(d, [...stack, id]);
    state.set(id, 2);
  };
  for (const c of registry) visit(c.id, []);
  return cycles;
}
