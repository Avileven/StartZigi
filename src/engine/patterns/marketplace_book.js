// @ts-check
// StartZig Language - Pattern: marketplace x book (v0.1)
// Created: 2026-12-21
// Target path in the project: src/engine/patterns/marketplace_book.js
//
// A pattern turns the interpreter's few words into a full Application Model.
// It holds no UI and no logic of its own: only which entities, relations,
// capabilities and views this kind of app starts with.

/** @typedef {import('../model/types').InterpreterOutput} InterpreterOutput */
/** @typedef {import('../model/types').ApplicationModel} ApplicationModel */

export const PATTERN_ID = 'pattern.marketplace_book';

export const pattern = {
  id: PATTERN_ID,
  name: 'Marketplace with booking',
  structure: 'structure.marketplace',

  /** @param {InterpreterOutput} i */
  matches(i) {
    if (i.structure !== 'structure.marketplace') return false;
    return i.jobs.includes('job.book') || i.objects.includes('object.session') || i.traits.includes('trait.limited');
  },

  /**
   * Capabilities the pattern always starts with.
   * Payment is added only if the idea says the consumer pays.
   * @param {InterpreterOutput} i
   */
  baseCapabilities(i) {
    const caps = ['cap.identity', 'cap.session_listing', 'cap.browse', 'cap.booking'];
    if (i.traits.includes('trait.paid')) caps.push('cap.payment');
    return caps;
  },

  /**
   * @param {InterpreterOutput} i
   * @param {string} idea
   * @returns {ApplicationModel}
   */
  build(i, idea) {
    const itemLabel = i.names.item || 'Session';
    return {
      modelVersion: '0.1',
      application: {
        id: 'app.' + slug(i.names.app || itemLabel),
        name: i.names.app || itemLabel + 's',
        pattern: PATTERN_ID,
        surface: i.surface || 'surface.phone',
        idea,
        primaryEntity: 'session',
      },
      meaning: {
        structure: i.structure, jobs: [...i.jobs], objects: [...i.objects],
        traits: [...i.traits], modifiers: [...i.modifiers], missing: [...i.missing],
      },
      roles: {
        provider: { label: i.roles.provider || 'Provider' },
        consumer: { label: i.roles.consumer || 'Member' },
      },
      entities: {
        user: { concept: 'identity.user', label: 'User',
          attributes: { name: { type: 'string', required: true }, role: { type: 'enum', values: ['provider', 'consumer'] } } },
        session: { concept: 'scheduling.session', label: itemLabel,
          attributes: {
            title: { type: 'string', required: true },
            when: 'datetime', place: 'string', price: 'money',
            seats: { type: 'integer', required: true }, level: 'string',
          } },
      },
      relationships: {
        'session-provider': { type: 'rel.created_by', source: 'session', target: 'user' },
      },
      capabilities: {},
      views: {
        home: { type: 'list', entity: 'session' },
        item: { type: 'detail', entity: 'session' },
        create: { type: 'form', entity: 'session' },
        profile: { type: 'detail', entity: 'user' },
      },
      samples: (i.samples || []).slice(0, 3).map((s, n) => ({
        title: s.title || `${itemLabel} ${n + 1}`,
        provider: s.provider || '', when: s.when || '', place: s.place || '',
        price: s.price || '', seats: num(s.seats, 8), taken: num(s.taken, n === 2 ? num(s.seats, 8) : 3),
        level: s.level || '', checklist: Array.isArray(s.checklist) ? s.checklist.slice(0, 6) : [],
      })),
      content: { overrides: {} },
      actions: {}, events: {}, rules: {}, stateMachines: {}, workflows: {},
    };
  },
};

/** @param {string} s */
function slug(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'demo';
}

/** @param {unknown} v @param {number} d */
function num(v, d) {
  const n = parseInt(String(v), 10);
  return Number.isFinite(n) && n >= 0 ? n : d;
}
