// @ts-check
// StartZig Language - Section types v0.3
// Created: 2026-12-22
// Changed: 2026-12-27: storefront, player, heatmap, recordings, countdown (phase 7, from the 101-idea story test).
// Target path in the project: src/engine/library/sections.js
//
// A page is a list of sections. These are the only section types a Blueprint may use (rule B001).
// phase = the build phase where the section gets real screens (2 = the 13 core sections, 5 = sections for the
// 98 ideas that the 774-idea test could not build). The validator accepts all of them.
// needs = what the section must have (rule B004):
//   entity    the section shows records of one entity
//   field     the entity must have a field of this type (the validator adds one and logs it)
// options = the only allowed values of a section setting; the first is the default.
// built = has screens in this version. The prompt offers only built sections; the validator drops the others (logged).

export const SECTIONS = [
  // ---- core (approved 22.12, spec v0.3) ----
  { id: 'hero', name: 'Top banner', phase: 2, built: true, needs: {} },
  { id: 'collection', name: 'List of records', phase: 2, built: true, needs: { entity: true },
    options: { view: ['grid', 'list', 'table'], scope: ['all', 'mine'] } },
  { id: 'board', name: 'Board with columns', phase: 2, built: true, needs: { entity: true, field: 'choice' } },
  { id: 'calendar', name: 'Calendar', phase: 2, built: true, needs: { entity: true, field: 'date' } },
  { id: 'detail', name: 'Full page of one record', phase: 2, built: true, needs: { entity: true } },
  { id: 'form', name: 'Form to add a record', phase: 2, built: true, needs: { entity: true } },
  { id: 'stats', name: 'Numbers', phase: 2, built: true, needs: { entity: true }, options: { scope: ['mine', 'all'] } },
  { id: 'feed', name: 'Feed of posts', phase: 2, built: true, needs: { entity: true } },
  { id: 'conversation', name: 'Chat', phase: 2, built: true, needs: {} },
  { id: 'notifications', name: 'Notifications', phase: 2, built: true, needs: {} },
  { id: 'profile', name: 'Profile', phase: 2, built: true, needs: {} },
  { id: 'action', name: 'Main action button', phase: 2, built: true, needs: { entity: true },
    options: { does: ['book', 'order', 'apply', 'join', 'pay', 'request'] } },
  { id: 'generate', name: 'AI tool: input and result', phase: 2, built: true, needs: {},
    options: { form: ['one', 'chat', 'agent'] } },
  // ---- for the ideas the test could not build (approved 22.12, built in phase 5) ----
  { id: 'canvas', name: 'Drag board for text, pictures, shapes and blocks', phase: 5, built: true, needs: {} },
  { id: 'desktop', name: 'Computer window that shows what the tool does', phase: 5, built: true, needs: {} },
  { id: 'aiscreen', name: 'A screen the AI built for one request (26.12)', phase: 5, built: true, needs: {}, custom: true },
  { id: 'live', name: 'Live room: camera, people and messages', phase: 5, built: true, needs: {} },
  { id: 'game', name: 'Simple game', phase: 5, built: true, needs: {}, options: { kind: ['quiz', 'guess', 'wheel', 'cards'] } },
  { id: 'code', name: 'Code box with run and result', phase: 5, built: true, needs: {} },
  { id: 'voice', name: 'Talk and listen', phase: 5, built: true, needs: {} },
  { id: 'model3d', name: '3D model you can turn', phase: 5, built: true, needs: {} },
  { id: 'map', name: 'Map', phase: 5, built: true, needs: { entity: true, field: 'place' } },
  { id: 'device', name: 'Readings from a device', phase: 5, built: true, needs: {} },
  // ---- Data dashboard (25.12) ----
  { id: 'metrics', name: 'Numbers dashboard: headline numbers with change, chart, breakdowns, live activity', phase: 6, built: true, needs: {} },
  { id: 'alerts', name: 'Alerts when a number goes over or under a limit', phase: 6, built: true, needs: {} },
  { id: 'sources', name: 'Where the data comes from', phase: 6, built: true, needs: {} },
  // ---- Developer console (25.12) ----
  { id: 'playground', name: 'API playground: pick an endpoint, send, see the response and code', phase: 6, built: true, needs: {} },
  { id: 'apilogs', name: 'Request logs with filters and details', phase: 6, built: true, needs: {} },
  { id: 'apikeys', name: 'API keys: create, reveal, revoke', phase: 6, built: true, needs: {} },
  { id: 'webhooks', name: 'Webhook endpoints and deliveries', phase: 6, built: true, needs: {} },
  { id: 'apidocs', name: 'API reference of the endpoints', phase: 6, built: true, needs: {} },
  // ---- Guided program (25.12) ----
  { id: 'path', name: 'Path of steps with the next step to do', phase: 6, built: true, needs: {} },
  { id: 'progress', name: 'Streak, progress and badges', phase: 6, built: true, needs: {} },
  { id: 'checkin', name: 'Weekly check-in with the coach', phase: 6, built: true, needs: {} },
  { id: 'challenges', name: 'Challenges to join', phase: 6, built: true, needs: {} },
  { id: 'builder', name: 'Program builder for the coach', phase: 6, built: true, needs: {} },
  { id: 'participants', name: 'Participants and their progress, for the coach', phase: 6, built: true, needs: {} },
  // ---- Automation builder (25.12) ----
  { id: 'automations', name: 'Automations list and the step editor', phase: 6, built: true, needs: {} },
  { id: 'runs', name: 'Run history with step details and replay', phase: 6, built: true, needs: {} },
  { id: 'templates', name: 'Automation templates', phase: 6, built: true, needs: {} },
  { id: 'connections', name: 'Connected apps', phase: 6, built: true, needs: {} },
  // ---- Widget on a site (25.12) ----
  { id: 'widgetpreview', name: 'The widget live on a sample site, with its settings', phase: 6, built: true, needs: {} },
  { id: 'install', name: 'How to install: code snippet or extension', phase: 6, built: true, needs: {} },
  // ---- Publication (25.12) ----
  { id: 'pubhome', name: 'Publication home: pinned post, latest posts, subscribe', phase: 6, built: true, needs: {} },
  { id: 'archive', name: 'All posts with tags and search', phase: 6, built: true, needs: {} },
  { id: 'pubabout', name: 'About the publication and the writer', phase: 6, built: true, needs: {} },
  { id: 'pubposts', name: 'The writer\'s posts, editor and stats', phase: 6, built: true, needs: {} },
  { id: 'subscribers', name: 'Subscribers and growth', phase: 6, built: true, needs: {} },
  // 27.12 (101-idea test): parts that were missing in the stories
  { id: 'storefront', name: 'The business\'s own store as its customers see it: its brand, its products, basket and checkout', phase: 7, built: true, needs: { entity: true } },
  { id: 'player', name: 'Play and mix sounds or music: tracks with their own volume, a timer and a breathing guide', phase: 7, built: true, needs: {} },
  { id: 'heatmap', name: 'Heatmap of where visitors click, move and scroll on a page', phase: 7, built: true, needs: {} },
  { id: 'recordings', name: 'Recordings of visits: watch the cursor move and click', phase: 7, built: true, needs: {} },
  { id: 'countdown', name: 'Big live countdown to a date over an animated scene', phase: 7, built: true, needs: {} },
];

const BY_ID = new Map(SECTIONS.map((s) => [s.id, s]));
/** @param {string} id */
export const getSection = (id) => BY_ID.get(id) || null;
