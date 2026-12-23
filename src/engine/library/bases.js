// @ts-check
// StartZig Language - Bases v0.3
// Created: 2026-12-22
// Target path in the project: src/engine/library/bases.js
//
// Approved 22.12: the person never sees a base. The AI picks the nearest base and adapts it with a Blueprint.
// Five bases (the fifth, AI Tool, approved after the 774-idea test). "Business & clients" and "directory"
// are a Marketplace with one provider.
//
// pages = the starting pages, used when a Blueprint says  "pages": "base".
//   "$main" = the first entity of the Blueprint. Roles: [] = everyone.
//   Every base has a Dashboard: the user's own place (his data, actions, tasks, projects). Approved 22.12:
//   no dashboard for the owner of the venture in the demo.
// Features and their level in each base are in library.js.

export const BASES = [
  {
    id: 'base.personal', name: 'Personal tool', blurb: 'One person manages something of their own',
    structures: ['structure.solo'], roles: ['Me'], design: 'design.classic',
    pages: [
      { name: 'Dashboard', roles: [], sections: [{ type: 'stats', entity: '$main', scope: 'mine' }, { type: 'collection', entity: '$main', view: 'list', scope: 'mine' }] },
      { name: 'Add', roles: [], sections: [{ type: 'form', entity: '$main' }] },
    ],
  },
  {
    id: 'base.team', name: 'Team workspace', blurb: 'A team works on shared things together',
    structures: ['structure.team', 'structure.private_group'], roles: ['Member', 'Admin'], design: 'design.classic',
    pages: [
      { name: 'Dashboard', roles: [], sections: [{ type: 'stats', entity: '$main', scope: 'mine' }, { type: 'collection', entity: '$main', view: 'list', scope: 'mine' }] },
      { name: 'Board', roles: [], sections: [{ type: 'board', entity: '$main' }] },
      { name: 'All', roles: [], sections: [{ type: 'collection', entity: '$main', view: 'table', scope: 'all' }] },
      { name: 'Profile', roles: [], sections: [{ type: 'profile' }] },
    ],
  },
  {
    id: 'base.marketplace', name: 'Marketplace', blurb: 'Providers offer things, customers find and book or buy them. One provider = a business with its clients',
    structures: ['structure.marketplace', 'structure.business_clients', 'structure.direct', 'structure.human_service', 'structure.publication'],
    roles: ['Customer', 'Provider'], design: 'design.editorial',
    // $customer / $provider = the first / second role; $items = the plural of the main entity
    pages: [
      { name: 'Explore', roles: ['$customer'], sections: [{ type: 'hero' }, { type: 'collection', entity: '$main', view: 'grid', scope: 'all' }] },
      { name: 'My bookings', roles: ['$customer'], sections: [{ type: 'collection', entity: '@booking', view: 'list', scope: 'mine' }] },
      { name: 'Dashboard', roles: ['$provider'], sections: [{ type: 'stats', entity: '$main', scope: 'mine' }, { type: 'collection', entity: '@booking', view: 'list', scope: 'mine' }] },
      { name: 'My $items', roles: ['$provider'], sections: [{ type: 'collection', entity: '$main', view: 'list', scope: 'mine' }] },
      { name: 'Profile', roles: [], sections: [{ type: 'profile' }] },
    ],
  },
  {
    id: 'base.community', name: 'Community', blurb: 'Peers post, react and connect',
    structures: ['structure.community'], roles: ['Member'], design: 'design.playful',
    pages: [
      { name: 'Feed', roles: [], sections: [{ type: 'hero' }, { type: 'feed', entity: '$main' }] },
      { name: 'Dashboard', roles: [], sections: [{ type: 'stats', entity: '$main', scope: 'mine' }, { type: 'collection', entity: '$main', view: 'list', scope: 'mine' }] },
      { name: 'Profile', roles: [], sections: [{ type: 'profile' }] },
    ],
  },
  {
    id: 'base.ai', name: 'AI Tool', blurb: 'The person gives an input, AI returns a result',
    structures: ['structure.solo'], roles: ['Me'], design: 'design.digital',
    forms: ['one', 'chat', 'agent'],
    // The AI base always has a "Run" entity for the history; the validator adds it when missing (logged).
    runEntity: { name: 'Run', plural: 'Runs', fields: [
      { name: 'Title', type: 'text' },
      { name: 'Input', type: 'longtext' }, { name: 'Result', type: 'longtext' }, { name: 'Created', type: 'date' }] },
    pages: [
      { name: 'Tool', roles: [], sections: [{ type: 'hero' }, { type: 'generate' }] },
      { name: 'Dashboard', roles: [], sections: [{ type: 'stats', entity: '$run', scope: 'mine' }, { type: 'collection', entity: '$run', view: 'list', scope: 'mine' }] },
      { name: 'Account', roles: [], sections: [{ type: 'profile' }] },
    ],
  },
];

const BY_ID = new Map(BASES.map((b) => [b.id, b]));
/** @param {string} id */
export const getBase = (id) => BY_ID.get(id) || null;

/** Old template ids (v0.2 Studio) to bases. */
export const TEMPLATE_TO_BASE = { 'tpl.marketplace': 'base.marketplace', 'tpl.personal': 'base.personal', 'tpl.team': 'base.team', 'tpl.business': 'base.marketplace' };

/** The nearest base for a dictionary structure (used when the Blueprint names no valid base). @param {string} structure */
export function baseForStructure(structure) {
  const b = BASES.find((x) => x.id !== 'base.ai' && x.structures.includes(structure));
  return b ? b.id : 'base.personal';
}
