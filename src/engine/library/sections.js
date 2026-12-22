// @ts-check
// StartZig Language - Section types v0.3
// Created: 2026-12-22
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
  { id: 'canvas', name: 'Drag board for text, pictures, shapes and blocks', phase: 5, built: false, needs: {} },
  { id: 'desktop', name: 'Computer window that shows what the tool does', phase: 5, built: false, needs: {} },
  { id: 'live', name: 'Live room: camera, people and messages', phase: 5, built: false, needs: {} },
  { id: 'game', name: 'Simple game', phase: 5, built: false, needs: {}, options: { kind: ['quiz', 'guess', 'wheel', 'cards'] } },
  { id: 'code', name: 'Code box with run and result', phase: 5, built: false, needs: {} },
  { id: 'voice', name: 'Talk and listen', phase: 5, built: false, needs: {} },
  { id: 'model3d', name: '3D model you can turn', phase: 5, built: false, needs: {} },
  { id: 'map', name: 'Map', phase: 5, built: false, needs: { entity: true, field: 'place' } },
  { id: 'device', name: 'Readings from a device', phase: 5, built: false, needs: {} },
];

const BY_ID = new Map(SECTIONS.map((s) => [s.id, s]));
/** @param {string} id */
export const getSection = (id) => BY_ID.get(id) || null;
