// @ts-check
// StartZig Language - Bases v0.3
// Created: 2026-12-22
// Changed 2026-12-29: the banner moved to the demo's home page (app/sections/Home.jsx), so the first pages no longer start with it.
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
      { name: 'Explore', roles: ['$customer'], sections: [{ type: 'collection', entity: '$main', view: 'grid', scope: 'all' }] },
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
      { name: 'Feed', roles: [], sections: [{ type: 'feed', entity: '$main' }] },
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
      { name: 'Tool', roles: [], sections: [{ type: 'generate' }] },
      { name: 'Dashboard', roles: [], sections: [{ type: 'stats', entity: '$run', scope: 'mine' }, { type: 'collection', entity: '$run', view: 'list', scope: 'mine' }] },
      { name: 'Account', roles: [], sections: [{ type: 'profile' }] },
    ],
  },
  {
    // 25.12 (approved): for ideas whose main action is watching numbers (analytics, revenue, monitoring, rank tracking)
    id: 'base.data', name: 'Data dashboard', blurb: 'The person watches the numbers of a product or business: headline numbers with change, charts, breakdowns, live activity and alerts',
    structures: ['structure.solo'], roles: ['Me'], design: 'design.digital',
    pages: [
      { name: 'Overview', roles: [], sections: [{ type: 'metrics' }] },
      { name: '$items', roles: [], sections: [{ type: 'collection', entity: '$main', view: 'table', scope: 'all' }] },
      { name: 'Alerts', roles: [], sections: [{ type: 'alerts' }] },
      { name: 'Sources', roles: [], sections: [{ type: 'sources' }] },
    ],
  },
  {
    // 25.12 (approved): developer tools and APIs. Built on what Stripe's developer tools show.
    id: 'base.devtool', name: 'Developer console', blurb: 'Developers use an API or developer tool: try requests, see logs, manage keys and webhooks, read the docs',
    structures: ['structure.solo'], roles: ['Developer'], design: 'design.digital', noList: true, // its screens are not lists of records
    pages: [
      { name: 'Overview', roles: [], sections: [{ type: 'metrics' }] },
      { name: 'Playground', roles: [], sections: [{ type: 'playground' }] },
      { name: 'Logs', roles: [], sections: [{ type: 'apilogs' }] },
      { name: 'API keys', roles: [], sections: [{ type: 'apikeys' }] },
      { name: 'Webhooks', roles: [], sections: [{ type: 'webhooks' }] },
      { name: 'Docs', roles: [], sections: [{ type: 'apidocs' }] },
    ],
  },
  {
    // 25.12 (approved): courses, coaching programs, challenges and missions. Built on Duolingo's path and coaching apps.
    id: 'base.program', name: 'Guided program', blurb: 'People follow a program step by step: lessons, exercises, missions or challenges, with streaks, progress and check-ins with a coach',
    structures: ['structure.solo', 'structure.business_clients'], roles: ['Member', 'Coach'], design: 'design.playful', noList: true,
    pages: [
      { name: 'Path', roles: ['$customer'], sections: [{ type: 'path' }] },
      { name: 'Progress', roles: ['$customer'], sections: [{ type: 'progress' }] },
      { name: 'Check-in', roles: ['$customer'], sections: [{ type: 'checkin' }] },
      { name: 'Program', roles: ['$provider'], sections: [{ type: 'builder' }] },
      { name: 'Participants', roles: ['$provider'], sections: [{ type: 'participants' }] },
    ],
  },
  {
    // 25.12 (approved): no-code builders, workflow automation and agents. Built on Zapier's linear editor and its run history.
    id: 'base.automation', name: 'Automation builder', blurb: 'People connect apps and set up automations: when something happens, the steps run by themselves, with a history of every run',
    structures: ['structure.solo', 'structure.team'], roles: ['Me'], design: 'design.classic', noList: true,
    pages: [
      { name: 'Automations', roles: [], sections: [{ type: 'automations' }] },
      { name: 'Run history', roles: [], sections: [{ type: 'runs' }] },
      { name: 'Templates', roles: [], sections: [{ type: 'templates' }] },
      { name: 'Connections', roles: [], sections: [{ type: 'connections' }] },
    ],
  },
  {
    // 25.12 (approved): widgets, popups, chat bubbles and browser extensions that live inside other sites.
    id: 'base.widget', name: 'Widget on a site', blurb: 'A widget, popup, chat bubble or browser extension that runs inside other websites: a live preview on a sample site, its settings, numbers and install',
    structures: ['structure.solo'], roles: ['Site owner'], design: 'design.classic', noList: true,
    pages: [
      { name: 'Live preview', roles: [], sections: [{ type: 'widgetpreview' }] },
      { name: 'Analytics', roles: [], sections: [{ type: 'metrics' }] },
      { name: 'Install', roles: [], sections: [{ type: 'install' }] },
    ],
  },
  {
    // 25.12 (approved): newsletters, blogs and paid writing. Built on what Substack gives every publication.
    id: 'base.publication', name: 'Publication', blurb: 'A writer publishes posts to readers: a home page, posts with a paywall for paid ones, an archive, and the writer side with posts, subscribers and stats',
    structures: ['structure.publication', 'structure.solo'], roles: ['Reader', 'Writer'], design: 'design.editorial', noList: true,
    pages: [
      { name: 'Home', roles: ['$customer'], sections: [{ type: 'pubhome' }] },
      { name: 'Archive', roles: ['$customer'], sections: [{ type: 'archive' }] },
      { name: 'About', roles: ['$customer'], sections: [{ type: 'pubabout' }] },
      { name: 'Posts', roles: ['$provider'], sections: [{ type: 'pubposts' }] },
      { name: 'Subscribers', roles: ['$provider'], sections: [{ type: 'subscribers' }] },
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
  const b = BASES.find((x) => !['base.ai', 'base.data', 'base.devtool', 'base.program', 'base.automation', 'base.widget', 'base.publication'].includes(x.id) && x.structures.includes(structure));
  return b ? b.id : 'base.personal';
}
