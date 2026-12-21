// @ts-check
// StartZig Language - Feature library v0.2
// Created: 2026-12-21
// Target path in the project: src/engine/library/library.js
//
// ONE library of features and modules for all templates (many-to-many).
// The level of a feature is set per template:  core | advanced | later | none
//   core      always in the demo of that template
//   advanced  added by the person (drag or click)
//   later     shown as "Coming later" (set aside with the founder's approval)
//   none      not offered in that template
// A feature that is advanced in a template is put in from the start when the idea states it (promoteWhen).
// Source: "doc" = in the project definition document (sections 4, 7, 8, 15), "proposal" = added by Claude, marked.
// Modules are services behind features (doc 3.2 "Runtime Service"). A feature that needs a module brings it in.

/** @typedef {'core'|'advanced'|'later'|'none'} Level */

export const TEMPLATES = [
  { id: 'tpl.marketplace', name: 'Marketplace', structure: 'structure.marketplace', ready: true,
    blurb: 'Providers list things, customers find and book them' },
  { id: 'tpl.personal', name: 'Personal tool', structure: 'structure.solo', ready: false,
    blurb: 'One person manages something of their own' },
  { id: 'tpl.team', name: 'Team workspace', structure: 'structure.team', ready: false,
    blurb: 'A team works on shared things together' },
  { id: 'tpl.business', name: 'Business & clients', structure: 'structure.business_clients', ready: false,
    blurb: 'A business and its own customers' },
];

export const MODULES = [
  { id: 'mod.auth', name: 'Sign-in', blurb: 'Accounts, sign up and sign in (simulated)', level: { 'tpl.marketplace': 'core' } },
  { id: 'mod.storage', name: 'File storage', blurb: 'Keeps uploaded pictures', level: { 'tpl.marketplace': 'core' } },
  { id: 'mod.email', name: 'Email', blurb: 'Sends emails. In the demo they go to the Outbox', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'mod.sms', name: 'SMS', blurb: 'Sends text messages. In the demo they go to the Outbox', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'mod.payments', name: 'Payments', blurb: 'Takes payments. In the demo with a test card only', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'mod.search', name: 'Search engine', blurb: 'Finds items by words and filters', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'mod.maps', name: 'Maps', blurb: 'Shows places on a map', level: { 'tpl.marketplace': 'later' } },
  { id: 'mod.calsync', name: 'Calendar sync', blurb: 'Google Calendar and iCal', level: { 'tpl.marketplace': 'later' } },
];

export const FEATURES = [
  // ---- core of the marketplace ----
  { id: 'f.profiles', name: 'Profiles & roles', source: 'doc', concepts: ['identity.user', 'identity.profile', 'identity.role'], needs: ['mod.auth'],
    blurb: 'Sign up, a profile, and two roles: provider and customer', level: { 'tpl.marketplace': 'core' } },
  { id: 'f.items', name: 'Listings', source: 'doc', concepts: ['commerce.listing'], needs: [],
    blurb: 'Providers create, edit and delete their listings', level: { 'tpl.marketplace': 'core' } },
  { id: 'f.catalog', name: 'Catalog', source: 'doc', concepts: ['commerce.listing'], needs: [],
    blurb: 'Home page with all listings and a full page for each', level: { 'tpl.marketplace': 'core' } },
  { id: 'f.categories', name: 'Categories', source: 'doc', concepts: ['core.category'], needs: [],
    blurb: 'Listings grouped by category', level: { 'tpl.marketplace': 'core' } },
  { id: 'f.images', name: 'Pictures', source: 'doc', concepts: ['core.file'], needs: ['mod.storage'],
    blurb: 'Upload pictures for listings and profiles', level: { 'tpl.marketplace': 'core' } },
  { id: 'f.booking', name: 'Booking management', source: 'doc', concepts: ['scheduling.booking'], needs: [],
    blurb: 'Request, approve, decline and cancel bookings', level: { 'tpl.marketplace': 'core' } },

  // ---- advanced in the marketplace ----
  { id: 'f.search', name: 'Search & filters', source: 'doc', concepts: ['commerce.listing'], needs: ['mod.search'],
    blurb: 'Search box, price and place filters, sorting', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.favorites', name: 'Favorites', source: 'doc', concepts: ['social.save'], needs: [],
    blurb: 'A heart on every listing and a Saved tab', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.reviews', name: 'Ratings & reviews', source: 'doc', concepts: ['social.rating'], needs: [],
    blurb: 'Rate after a booking, reviews on listings and providers', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.comments', name: 'Questions', source: 'doc', concepts: ['core.comment'], needs: [],
    blurb: 'Ask the provider a question on the listing page', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.follow', name: 'Follow providers', source: 'doc', concepts: ['social.follow'], needs: [],
    blurb: 'Follow a provider and hear about new listings', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.messages', name: 'Messages', source: 'doc', concepts: ['communication.conversation', 'communication.message'], needs: [],
    blurb: 'A Messages tab and chats between customer and provider', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.notifications', name: 'Notifications', source: 'doc', concepts: ['core.notification'], needs: [],
    blurb: 'A bell, a notifications page, settings, and email or SMS when those modules are on', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.calendar', name: 'Dates & calendar', source: 'doc', concepts: ['scheduling.availability', 'scheduling.time_slot'], needs: [],
    blurb: 'Dates on each listing and a calendar for the provider', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.capacity', name: 'Spots & waitlist', source: 'doc', concepts: ['scheduling.capacity', 'scheduling.waitlist'], needs: [],
    blurb: 'Limited spots, and a waitlist when a listing is full', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.payment', name: 'Payment', source: 'doc', concepts: ['commerce.payment'], needs: ['mod.payments'],
    blurb: 'Pay when booking (test card), refund when cancelled', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.receipts', name: 'Receipts', source: 'doc', concepts: ['commerce.invoice'], needs: ['mod.payments'], requires: ['f.payment'],
    blurb: 'A receipt for every paid booking', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.stats', name: 'Dashboard & stats', source: 'doc', concepts: ['analytics.metric'], needs: [],
    blurb: 'Earnings, bookings and rating for the provider', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.checklist', name: 'What to bring', source: 'proposal', concepts: ['core.checklist'], needs: [],
    blurb: 'A list on the listing page that the provider writes', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.note', name: 'Booking note', source: 'proposal', concepts: ['scheduling.booking'], needs: [],
    blurb: 'Customers add a note when booking, the provider sees it', level: { 'tpl.marketplace': 'advanced' } },
  { id: 'f.share', name: 'Share link', source: 'proposal', concepts: ['commerce.listing'], needs: [],
    blurb: 'Copy a link to a listing', level: { 'tpl.marketplace': 'advanced' } },

  // ---- set aside in the marketplace (approved 21.12) ----
  { id: 'f.cart', name: 'Cart & orders', source: 'doc', concepts: ['commerce.cart', 'commerce.order'], needs: [],
    blurb: 'Buying instead of booking', level: { 'tpl.marketplace': 'later' } },
  { id: 'f.approval', name: 'Listing approval', source: 'doc', concepts: ['process.approval'], needs: [],
    blurb: 'A site admin approves listings before they go live', level: { 'tpl.marketplace': 'later' } },
  { id: 'f.subscriptions', name: 'Subscriptions', source: 'doc', concepts: ['commerce.subscription'], needs: [],
    blurb: 'Monthly plans', level: { 'tpl.marketplace': 'none' } },
];

/** Words of the idea that put an advanced feature in from the start. */
export const PROMOTE = {
  'f.payment': { traits: ['trait.paid'], why: 'your idea says customers pay' },
  'f.capacity': { traits: ['trait.limited'], why: 'your idea has limited spots' },
  'f.calendar': { traits: ['trait.time_bound'], jobs: ['job.book'], why: 'your idea is about booking times' },
  'f.checklist': { traits: ['trait.active_participation'], why: 'customers take part, so they need to know what to bring' },
  'f.reviews': { traits: ['trait.group'], why: 'strangers meet, so trust matters' },
};

const BY_ID = new Map([...FEATURES, ...MODULES].map((x) => [x.id, x]));
export const getPart = (/** @type {string} */ id) => BY_ID.get(id) || null;
export const isModule = (/** @type {string} */ id) => id.startsWith('mod.');

/** @param {string} id @param {string} tpl @returns {Level} */
export function levelOf(id, tpl) {
  const p = getPart(id);
  return /** @type {Level} */ ((p && p.level && p.level[tpl]) || 'none');
}

/** Which template fits the words, best first. */
export function matchTemplates(words) {
  const s = words && words.structure;
  return TEMPLATES.map((t) => ({ ...t, fit: t.structure === s })).sort((a, b) => Number(b.fit) - Number(a.fit));
}

/** Everything a part needs (modules and required features), recursively. @param {string} id */
export function needsOf(id, seen = new Set()) {
  const p = getPart(id);
  if (!p || seen.has(id)) return [];
  seen.add(id);
  const direct = [...(p.needs || []), ...(p.requires || [])];
  return [...new Set(direct.flatMap((d) => [d, ...needsOf(d, seen)]))];
}

/** The starting set of a template for an idea: core parts + advanced ones the idea states. */
export function startSet(tpl, words) {
  const on = new Set();
  const why = {};
  for (const p of [...FEATURES, ...MODULES]) if (levelOf(p.id, tpl) === 'core') on.add(p.id);
  const traits = (words && words.traits) || [];
  const jobs = (words && words.jobs) || [];
  for (const [id, rule] of Object.entries(PROMOTE)) {
    if (levelOf(id, tpl) !== 'advanced') continue;
    const hit = (rule.traits || []).some((t) => traits.includes(t)) || (rule.jobs || []).some((j) => jobs.includes(j));
    if (hit) { on.add(id); why[id] = rule.why; }
  }
  for (const id of [...on]) for (const n of needsOf(id)) on.add(n);
  return { on: [...on], why };
}

/** Add a part and what it needs. Returns the new list and what came with it. */
export function addPart(list, id, tpl) {
  const lv = levelOf(id, tpl);
  if (lv !== 'advanced' && lv !== 'core') return { list, added: [], error: lv === 'later' ? 'This one is coming later' : 'Not offered in this template' };
  const set = new Set(list);
  const added = [id, ...needsOf(id)].filter((x) => !set.has(x));
  added.forEach((x) => set.add(x));
  return { list: [...set], added, error: '' };
}

/** Remove a part. Core parts and parts that others need cannot be removed. */
export function removePart(list, id, tpl) {
  if (levelOf(id, tpl) === 'core') return { list, error: 'Basic part of this template' };
  const users = list.filter((x) => x !== id && needsOf(x).includes(id));
  if (users.length) return { list, error: `Needed by ${users.map((u) => getPart(u)?.name).join(', ')}` };
  return { list: list.filter((x) => x !== id), error: '' };
}

/** Checks a list: every need is in, nothing from another template, nothing set aside. */
export function validateParts(list, tpl) {
  const issues = [];
  for (const id of list) {
    const lv = levelOf(id, tpl);
    if (lv === 'none' || lv === 'later') issues.push({ rule: 'L001', path: id, message: `${id} is ${lv} in ${tpl}` });
    for (const n of needsOf(id)) if (!list.includes(n)) issues.push({ rule: 'L002', path: id, message: `${id} needs ${n}` });
  }
  for (const p of [...FEATURES, ...MODULES]) if (levelOf(p.id, tpl) === 'core' && !list.includes(p.id)) issues.push({ rule: 'L003', path: p.id, message: `core ${p.id} is missing` });
  return issues;
}
