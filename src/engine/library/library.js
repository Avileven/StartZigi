// @ts-check
// StartZig Language - Feature library v0.3
// Created: 2026-12-21. v0.3 changed 2026-12-22: levels for the five bases, new features from the 774-idea test
// Changed 2026-12-29: f.faq (Questions & answers): in every app by default, can be removed.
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
//
// v0.3: levels are also set per base (base.personal, base.team, base.marketplace, base.community, base.ai),
// in the LEVELS table at the end of the lists. "tpl.marketplace" is kept as it was, for the v0.2 Studio.
// The base levels are a proposal by Claude (22.12), except base.ai which the founder approved.
// 23.12: a feature is offered in a base only where it has a place on the screen (founder: every feature shown must change the demo).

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
  { id: 'mod.ai', name: 'AI', blurb: 'Answers the person\'s own input through Gemini on the server, within the monthly limit', level: {} },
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
  { id: 'f.cart', name: 'Cart', source: 'doc', concepts: ['commerce.cart', 'commerce.order'], needs: [], requires: ['f.order'],
    blurb: 'Put several things in a cart and order them together', level: { 'tpl.marketplace': 'later' } },
  { id: 'f.approval', name: 'Listing approval', source: 'doc', concepts: ['process.approval'], needs: [],
    blurb: 'A site admin approves listings before they go live', level: { 'tpl.marketplace': 'later' } },
  { id: 'f.subscriptions', name: 'Pricing', source: 'doc', concepts: ['commerce.subscription'], needs: [],
    blurb: 'A pricing page: plans, prices and what each includes, all editable', level: { 'tpl.marketplace': 'none' } },
  // ---- v0.3 (22.12): new features from the 774-idea test ----
  { id: 'f.order', name: 'Orders', source: 'test774', concepts: ['commerce.order'], needs: [],
    blurb: 'Order a product or a service package, the provider handles the order', level: {} },
  { id: 'f.assign', name: 'Assign to people', source: 'test774', concepts: ['core.task'], needs: [],
    blurb: 'Give a record to a person, see what is yours', level: {} },
  // 29.12 (founder): questions & answers is a feature of every app: in by default, on the home page, can be removed and edited
  { id: 'f.faq', name: 'Questions & answers', source: 'founder', concepts: [], needs: [],
    blurb: 'Common questions and their answers, on the home page', level: {} },
  { id: 'f.reminders', name: 'Reminders', source: 'test774', concepts: ['core.reminder'], needs: [],
    blurb: 'Set a reminder on a record and get it on time', level: {} },
  { id: 'f.posts', name: 'Posts', source: 'test774', concepts: ['social.post'], needs: [],
    blurb: 'Members write posts with text and a picture', level: {} },
  { id: 'f.reactions', name: 'Reactions', source: 'test774', concepts: ['social.reaction'], needs: [],
    blurb: 'Like and react to posts and records', level: {} },
  { id: 'f.community', name: 'Community', source: 'founder 24.12', concepts: ['social.post'], needs: [],
    blurb: 'A community tab: people post, like and comment, also about each item', level: {} },
  { id: 'f.course', name: 'Lessons & progress', source: 'test774', concepts: ['learning.course'], needs: [],
    blurb: 'Lessons in order, mark as done, see progress', level: {} },
  { id: 'f.ledger', name: 'Money in & out', source: 'test774', concepts: ['finance.entry'], needs: [],
    blurb: 'Income and expenses with totals', level: {} },
  { id: 'f.match', name: 'Matching', source: 'test774', concepts: ['social.match'], needs: [],
    blurb: 'Suggests people or offers that fit, accept or pass', level: {} },
  { id: 'f.apply', name: 'Apply', source: 'test774', concepts: ['work.application'], needs: [],
    blurb: 'Apply to an offer, the provider reviews applications', level: {} },
  { id: 'f.split', name: 'Split costs', source: 'test774', concepts: ['finance.split'], needs: [],
    blurb: 'Split an expense between people and see who owes whom', level: {} },
  { id: 'f.generate', name: 'AI tool', source: 'test774', concepts: ['ai.run'], needs: ['mod.ai'],
    blurb: 'Give an input (text, file, picture or link) and get a result', level: {} },
  { id: 'f.history', name: 'History', source: 'test774', concepts: ['ai.run'], needs: [], requires: ['f.generate'],
    blurb: 'Every run is saved and can be opened again', level: {} },
  { id: 'f.export', name: 'Export', source: 'test774', concepts: ['core.export'], needs: [],
    blurb: 'Download records or results as a file', level: {} },
  { id: 'f.presets', name: 'Saved inputs', source: 'test774', concepts: ['ai.preset'], needs: [], requires: ['f.generate'],
    blurb: 'Ready inputs you click instead of typing', level: {} },
  { id: 'f.confirm', name: 'Approve before action', source: 'test774', concepts: ['process.confirm'], needs: [], requires: ['f.generate'],
    blurb: 'The AI shows each step and waits for your OK', level: {} },
];

/**
 * Levels per base (v0.3). c = core, a = advanced, l = later, n = none.
 * Columns:          personal team market community ai
 */
const LEVELS = {
  'f.profiles':      'n c c c c c c c c c c',
  'f.items':         'c c c n n n n n n n n',
  'f.catalog':       'n n c n n n n n n n n',
  'f.categories':    'a a c a n n n n n n n',
  'f.images':        'a a c a n n n n n n n',
  'f.booking':       'n n c n n n n n n n n',
  'f.search':        'a a a a n a a n n n a',
  'f.favorites':     'a a a a a a n n n n n',
  'f.reviews':       'n n a n n n n n n n n',
  'f.comments':      'n c a c n n n n n n n',
  'f.follow':        'n n a a n n n n n n n',
  'f.messages':      'n a a a n n n a n n n',
  'f.notifications': 'a a a a a a a a a a a',
  'f.calendar':      'a a a a n n n a n n n',
  'f.capacity':      'n n a n n n n n n n n',
  'f.payment':       'n n a n n n n n n n n',
  'f.receipts':      'n n a n n n n n n n n',
  'f.stats':         'a a a a n n n n n n n',
  'f.checklist':     'n n a n n n n n n n n',
  'f.note':          'n n a n n n n n n n n',
  'f.share':         'a a a a a a n a a n a',
  'f.cart':          'n n a n n n n n n n n',
  'f.approval':      'n a l n n n n n n n n',
  'f.subscriptions': 'a a a a a a a a a a c',
  'f.order':         'n n a n n n n n n n n',
  'f.assign':        'n c n n n n n n n n n',
  'f.reminders':     'a a a n n n n a n n n',
  'f.faq':           'a a a a a a a a a a a',
  'f.community':     'a a a n a n n a n n a',
  'f.posts':         'n n n c n n n n n n n',
  'f.reactions':     'n n n c n n n n n n n',
  'f.course':        'a n a a n n n n n n n',
  'f.ledger':        'a a n n n n n n n n n',
  'f.match':         'n n a a n n n n n n n',
  'f.apply':         'n n a n n n n n n n n',
  'f.split':         'n a n a n n n n n n n',
  'f.generate':      'a a a a c a a a a a a',
  'f.history':       'n n n n c n n n n n n',
  'f.export':        'a a n n a n n n n n n',
  'f.presets':       'n n n n a n n n n n n',
  'f.confirm':       'n n n n a n n n n n n',
  'mod.auth':        'a c c c c c c c c c c',
  'mod.storage':     'a c c c a a a a a a a',
  'mod.email':       'a a a a a a a a a a a',
  'mod.sms':         'a a a a a a a a a a a',
  'mod.payments':    'a n a a a a a a a a a',
  'mod.search':      'a a a a n a a a a a a',
  'mod.maps':        'l l l l l l l l l l l',
  'mod.calsync':     'l l l l l l l l l l l',
  'mod.ai':          'a a a a c a a a a a a',
};
const BASE_COLS = ['base.personal', 'base.team', 'base.marketplace', 'base.community', 'base.ai', 'base.data', 'base.devtool', 'base.program', 'base.automation', 'base.widget', 'base.publication'];
const LETTER = { c: 'core', a: 'advanced', l: 'later', n: 'none' };

/** Blurbs outside the marketplace (the marketplace keeps the blurbs above). */
const GENERIC_BLURBS = {
  'f.categories': 'Records grouped by category', 'f.images': 'Upload pictures', 'f.search': 'Search box and filters',
  'f.favorites': 'Mark records as favorites and see them together', 'f.messages': 'Chats between people',
  'f.notifications': 'A bell and a notifications page, email or SMS when those modules are on',
  'f.faq': 'Common questions and their answers, on the home page', 'f.calendar': 'Dates on records and a calendar', 'f.payment': 'Pay inside the app (test card)',
  'f.checklist': 'A checklist on each record', 'f.share': 'Copy a link to a record',
  'f.approval': 'An admin approves records before they count', 'f.capacity': 'Limited spots and a waitlist',
  'f.follow': 'Follow people and hear what they post', 'f.subscriptions': 'A pricing page: plans, prices and what each includes, all editable',
};

/** Names that read better per base (the feature itself is the same). */
const BASE_BLURBS = {
  // 25.12 Data dashboard
  'f.notifications': { 'base.data': 'Alerts reach you by the bell, email or SMS', 'base.devtool': 'Failed webhooks and errors reach you by the bell, email or SMS', 'base.program': 'Reminders to keep the streak and replies from the coach', 'base.automation': 'Failed runs reach you by the bell, email or SMS', 'base.widget': 'A weekly summary by the bell, email or SMS', 'base.publication': 'New posts reach readers by the bell, email or SMS' },
  'f.generate': { 'base.data': 'Ask AI what changed in your numbers', 'base.devtool': 'Ask AI to write code for the API', 'base.program': 'An AI coach answers questions about the program', 'base.automation': 'Describe an automation and AI builds the steps', 'base.widget': 'AI writes the messages the widget shows', 'base.publication': 'AI helps the writer draft a post' },
  'f.favorites': { 'base.data': 'Star the items you watch' },
  'f.items': { 'base.personal': 'Add, edit and delete your own records', 'base.team': 'Shared records the team adds and edits' },
  'f.profiles': { 'base.personal': 'Your account', 'base.ai': 'Your account', 'base.data': 'Your account', 'base.devtool': 'Your account', 'base.program': 'Members and their coach', 'base.automation': 'Your account', 'base.widget': 'Your account', 'base.publication': 'Readers and the writer', 'base.team': 'Members and an admin', 'base.community': 'Member profiles' },
  'f.stats': { 'base.personal': 'Your numbers on your Dashboard', 'base.team': 'Your numbers on your Dashboard', 'base.community': 'Your numbers on your Dashboard' },
  'f.booking': { 'base.community': 'Sign up to events' },
  'f.comments': { 'base.team': 'Comments on records', 'base.community': 'Comments on posts' },
};

/** Words of the idea that put an advanced feature in from the start. */
export const PROMOTE = {
  'f.payment': { traits: ['trait.paid'], why: 'your idea says customers pay' },
  'f.capacity': { traits: ['trait.limited'], why: 'your idea has limited spots' },
  'f.calendar': { traits: ['trait.time_bound'], jobs: ['job.book'], why: 'your idea is about booking times' },
  'f.checklist': { traits: ['trait.active_participation'], why: 'customers take part, so they need to know what to bring' },
  'f.reviews': { traits: ['trait.group'], why: 'strangers meet, so trust matters' },
  'f.order': { jobs: ['job.sell'], why: 'your idea sells things' },
  'f.course': { jobs: ['job.learn'], why: 'your idea teaches' },
};

for (const p of [...FEATURES, ...MODULES]) {
  const row = LEVELS[p.id];
  if (!row) continue;
  row.trim().split(/\s+/).forEach((l, i) => { p.level[BASE_COLS[i]] = LETTER[l]; });
}

const BY_ID = new Map([...FEATURES, ...MODULES].map((x) => [x.id, x]));
export const getPart = (/** @type {string} */ id) => BY_ID.get(id) || null;
export const isModule = (/** @type {string} */ id) => id.startsWith('mod.');

/**
 * Features taken out on 23.12 by the founder: each was only a line or a small button, not something people use.
 * They are not offered anywhere. f.course (Lessons) is to come back later as a real feature of the learning field only.
 */
export const RETIRED = new Set(['f.checklist', 'f.note', 'f.receipts', 'f.course', 'f.confirm', 'f.share', 'f.follow', 'f.export', 'f.presets']);

/** @param {string} id @param {string} tpl @returns {Level} */
export function levelOf(id, tpl) {
  if (RETIRED.has(id)) return 'none';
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

/** The blurb of a part in a base. @param {string} id @param {string} base */
export function blurbOf(id, base) {
  const p = getPart(id);
  if (BASE_BLURBS[id] && BASE_BLURBS[id][base]) return BASE_BLURBS[id][base];
  if (base !== 'base.marketplace' && base !== 'tpl.marketplace' && GENERIC_BLURBS[id]) return GENERIC_BLURBS[id];
  return p ? p.blurb : '';
}

/** All parts offered in a base (core or advanced), for the prompt and the panel. @param {string} base */
export function partsOf(base) {
  return [...FEATURES, ...MODULES].filter((p) => ['core', 'advanced'].includes(levelOf(p.id, base)));
}
