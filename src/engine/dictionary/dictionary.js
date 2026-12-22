// @ts-check
// StartZig Language - Dictionary v0.1
// Created: 2026-12-20. v0.3 added 2026-12-22 (concepts for the five bases, from the 774-idea test)
// Target path in the project: src/engine/dictionary/dictionary.js
//
// Source: 843 real products (Indie Hackers, BetaList, Product Hunt, TAAFT),
// manually tagged by structure, plus core concepts from the long architecture doc.
// The AI interpreter may return ONLY ids that exist here. Code rejects anything else.
// To grow the language: add entries or aliases. No other code changes are needed.

/** @typedef {import('../model/types').DictEntry} DictEntry */
/** @typedef {import('../model/types').Expression} Expression */

export const DICTIONARY_VERSION = '0.3.0';

/* ------------------------------------------------------------------ */
/* Structures: who is inside the app. Decides roles and screens.       */
/* share = share of the 843 products (manual tag).                     */
/* demo = a pattern exists in v0.1 and can be shown as a demo.          */
/* ------------------------------------------------------------------ */
/** @type {DictEntry[]} */
export const STRUCTURES = [
  { id: 'structure.solo', kind: 'structure', name: 'Solo tool', roles: ['owner'], share: 0.572, demo: false,
    aliases: ['tool', 'app', 'assistant', 'editor', 'generator', 'converter', 'tracker', 'planner', 'single user'] },
  { id: 'structure.team', kind: 'structure', name: 'Team tool', roles: ['member', 'admin'], share: 0.084, demo: false,
    aliases: ['for teams', 'team', 'workspace', 'shared workspace', 'team inbox', 'collaboration', 'internal tool'] },
  { id: 'structure.api', kind: 'structure', name: 'API / infrastructure', roles: ['developer'], share: 0.082, demo: false, noScreens: true,
    aliases: ['api', 'sdk', 'gateway', 'backend', 'mcp', 'library', 'framework', 'infrastructure'] },
  { id: 'structure.business_clients', kind: 'structure', name: 'Business and its clients', roles: ['business', 'client'], share: 0.075, demo: false,
    aliases: ['booking page', 'form builder', 'customer support', 'kiosk', 'client portal', 'for local businesses', 'appointments'] },
  { id: 'structure.direct', kind: 'structure', name: 'Company sells its own', roles: ['company', 'customer'], share: 0.040, demo: false,
    aliases: ['store', 'service', 'course', 'subscription service', 'rental service', 'brand', 'direct to consumer'] },
  { id: 'structure.marketplace', kind: 'structure', name: 'Two-sided marketplace', roles: ['provider', 'consumer'], share: 0.033, demo: true,
    aliases: ['marketplace', 'c2c', 'p2p', 'peer to peer', 'connects', 'hire', 'match', 'job board', 'platform for hosts', 'two-sided'] },
  { id: 'structure.publication', kind: 'structure', name: 'Content for readers', roles: ['publisher', 'reader'], share: 0.033, demo: false,
    aliases: ['newsletter', 'directory', 'reports', 'reviews site', 'blog', 'curated list'] },
  { id: 'structure.community', kind: 'structure', name: 'Community of peers', roles: ['member'], share: 0.030, demo: false,
    aliases: ['community', 'social network', 'social', 'meet people', 'forum', 'members'] },
  { id: 'structure.human_service', kind: 'structure', name: 'Human service', roles: ['provider', 'client'], share: 0.027, demo: false, noScreens: true,
    aliases: ['agency', 'consulting', 'done for you', 'as a service', 'coaching service', 'freelance team'] },
  { id: 'structure.private_group', kind: 'structure', name: 'Private group', roles: ['member'], share: 0.024, demo: false,
    aliases: ['family', 'friends', 'couples', 'group chat', 'league', 'household'] },
];

/* ------------------------------------------------------------------ */
/* Jobs: what the product does. Aliases are words seen in the data.     */
/* ------------------------------------------------------------------ */
/** @type {DictEntry[]} */
export const JOBS = [
  { id: 'job.create', kind: 'job', name: 'Create and convert',
    aliases: ['turns', 'turn', 'converts', 'convert', 'generates', 'generate', 'makes', 'creates', 'create', 'from', 'into', 'edits', 'transcribes', 'translates', 'designs', 'writes', 'drafts', 'summarizes'] },
  { id: 'job.automate', kind: 'job', name: 'Automate',
    aliases: ['automates', 'automate', 'automation', 'runs', 'autopilot', 'on your behalf', 'agent', 'workflow'] },
  { id: 'job.communicate', kind: 'job', name: 'Communicate',
    aliases: ['chat', 'email', 'message', 'messaging', 'reply', 'outreach', 'inbox', 'dm', 'calls', 'sms'] },
  { id: 'job.manage', kind: 'job', name: 'Manage and organize',
    aliases: ['manages', 'manage', 'organizes', 'organize', 'crm', 'notes', 'planner', 'records', 'catalog'] },
  { id: 'job.find', kind: 'job', name: 'Find and match',
    aliases: ['finds', 'find', 'discovers', 'discover', 'compares', 'compare', 'matches', 'searches', 'search', 'recommends'] },
  { id: 'job.track', kind: 'job', name: 'Track and analyze',
    aliases: ['tracks', 'track', 'monitors', 'monitor', 'analytics', 'insights', 'alerts', 'audits', 'dashboard', 'metrics'] },
  { id: 'job.publish', kind: 'job', name: 'Publish and share',
    aliases: ['publishes', 'publish', 'posts', 'shares', 'share', 'streams', 'schedules posts', 'broadcast'] },
  { id: 'job.sell', kind: 'job', name: 'Sell and pay',
    aliases: ['sells', 'sell', 'shop', 'invoices', 'invoice', 'buys', 'buy', 'trades', 'checkout', 'pay', 'pays'] },
  { id: 'job.learn', kind: 'job', name: 'Learn and practice',
    aliases: ['learn', 'learning', 'tutor', 'course', 'lessons', 'practice', 'coach', 'teach', 'hands-on', 'workshop'] },
  { id: 'job.book', kind: 'job', name: 'Book and schedule',
    aliases: ['books', 'book', 'booking', 'schedules', 'schedule', 'appointments', 'reserves', 'reserve', 'availability', 'host'] },
  { id: 'job.protect', kind: 'job', name: 'Protect and control',
    aliases: ['blocks', 'block', 'secures', 'protects', 'limits', 'verifies', 'locks', 'parental control'] },
];

/* ------------------------------------------------------------------ */
/* Objects: what is worked on. Decides fields and display.              */
/* ------------------------------------------------------------------ */
/** @type {DictEntry[]} */
export const OBJECTS = [
  { id: 'object.text', kind: 'object', name: 'Text', aliases: ['text', 'content', 'post', 'article', 'script', 'copy', 'essay'] },
  { id: 'object.image', kind: 'object', name: 'Image', aliases: ['image', 'photo', 'picture', 'icon', 'sticker', 'sketch', 'visual'] },
  { id: 'object.video', kind: 'object', name: 'Video', aliases: ['video', 'clip', 'reel', 'film', 'youtube', 'animation'] },
  { id: 'object.audio', kind: 'object', name: 'Audio', aliases: ['audio', 'voice', 'music', 'song', 'podcast', 'call recording'] },
  { id: 'object.document', kind: 'object', name: 'Document', aliases: ['pdf', 'document', 'doc', 'contract', 'invoice document', 'resume', 'report', 'form', 'book'] },
  { id: 'object.code', kind: 'object', name: 'Code', aliases: ['code', 'software', 'repo', 'codebase', 'app code'] },
  { id: 'object.website', kind: 'object', name: 'Website', aliases: ['website', 'web page', 'site', 'url', 'link', 'seo', 'wordpress'] },
  { id: 'object.data', kind: 'object', name: 'Data', aliases: ['data', 'dataset', 'metrics', 'analytics data'] },
  { id: 'object.person', kind: 'object', name: 'Person', aliases: ['contact', 'lead', 'prospect', 'candidate', 'customer', 'client', 'investor'] },
  { id: 'object.message', kind: 'object', name: 'Message', aliases: ['email', 'message', 'dm', 'sms', 'whatsapp message'] },
  { id: 'object.money', kind: 'object', name: 'Money', aliases: ['payment', 'money', 'budget', 'stock', 'crypto', 'expense', 'price'] },
  { id: 'object.timeslot', kind: 'object', name: 'Time slot', aliases: ['appointment', 'slot', 'shift', 'calendar', 'availability'] },
  { id: 'object.task', kind: 'object', name: 'Task', aliases: ['task', 'project', 'todo', 'ticket', 'okr'] },
  { id: 'object.place', kind: 'object', name: 'Place', aliases: ['place', 'location', 'map', 'parking', 'rental', 'room', 'venue'] },
  { id: 'object.product', kind: 'object', name: 'Product', aliases: ['product', 'item', 'goods', 'gift', 'merch'] },
  { id: 'object.session', kind: 'object', name: 'Session', aliases: ['session', 'event', 'meeting', 'dinner party', 'class', 'workshop session', 'tour', 'meetup', 'webinar'] },
];

/* ------------------------------------------------------------------ */
/* Traits: facts the interpreter may state about the idea.              */
/* ------------------------------------------------------------------ */
/** @type {DictEntry[]} */
export const TRAITS = [
  { id: 'trait.paid', kind: 'trait', name: 'Consumer pays', aliases: ['pay', 'pays', 'paid', 'fee', 'price', 'earn money', 'tickets'] },
  { id: 'trait.free', kind: 'trait', name: 'Free for consumers', aliases: ['free', 'no cost'] },
  { id: 'trait.subscription', kind: 'trait', name: 'Recurring payment', aliases: ['subscription', 'monthly', 'membership'] },
  { id: 'trait.limited', kind: 'trait', name: 'Limited quantity', aliases: ['seats', 'spots', 'limited', 'capacity', 'small groups'] },
  { id: 'trait.time_bound', kind: 'trait', name: 'Happens at a set time', aliases: ['date', 'evening', 'tonight', 'schedule', 'weekly'] },
  { id: 'trait.in_person', kind: 'trait', name: 'In person', aliases: ['in person', 'at home', 'kitchen', 'nearby', 'local'] },
  { id: 'trait.online', kind: 'trait', name: 'Online', aliases: ['online', 'remote', 'video call', 'live stream'] },
  { id: 'trait.group', kind: 'trait', name: 'Group', aliases: ['group', 'together', 'collectively', 'party', 'class'] },
  { id: 'trait.one_to_one', kind: 'trait', name: 'One to one', aliases: ['one-on-one', '1:1', 'private session'] },
  { id: 'trait.active_participation', kind: 'trait', name: 'Consumer takes part', aliases: ['hands-on', 'co-cooking', 'cook together', 'prepare', 'practice', 'make together'] },
  { id: 'trait.passive_participation', kind: 'trait', name: 'Consumer receives', aliases: ['watch', 'attend', 'experiential dining', 'enjoy'] },
];

/* ------------------------------------------------------------------ */
/* Core concepts for the first project (categories from the long doc). */
/* ------------------------------------------------------------------ */
/** @type {DictEntry[]} */
export const CONCEPTS = [
  { id: 'identity.user', kind: 'concept', category: 'entity', name: 'User', aliases: ['member', 'account', 'person'] },
  { id: 'identity.profile', kind: 'concept', category: 'entity', name: 'Profile', aliases: ['host page', 'bio', 'profile page'] },
  { id: 'identity.role', kind: 'concept', category: 'actor', name: 'Role', aliases: ['host', 'chef', 'guest', 'attendee', 'provider', 'consumer'] },
  { id: 'scheduling.session', kind: 'concept', category: 'entity', name: 'Session', aliases: ['dinner', 'class', 'workshop', 'tour', 'meetup', 'gathering'] },
  { id: 'scheduling.booking', kind: 'concept', category: 'entity', name: 'Booking', aliases: ['reservation', 'ticket', 'spot', 'seat'] },
  { id: 'scheduling.waitlist', kind: 'concept', category: 'entity', name: 'Waitlist entry', aliases: ['waitlist', 'join waitlist', 'queue'] },
  { id: 'commerce.payment', kind: 'concept', category: 'entity', name: 'Payment', aliases: ['payment', 'checkout', 'charge'] },
  { id: 'social.rating', kind: 'concept', category: 'entity', name: 'Rating', aliases: ['review', 'rating', 'stars', 'feedback'] },
  { id: 'core.checklist', kind: 'concept', category: 'entity', name: 'Checklist', aliases: ['ingredients', 'what to bring', 'prep list', 'checklist'] },
  { id: 'communication.message', kind: 'concept', category: 'entity', name: 'Message', aliases: ['chat message', 'dm', 'message host'] },
  { id: 'core.notification', kind: 'concept', category: 'entity', name: 'Notification', aliases: ['notification', 'alert', 'email notice'] },
  { id: 'social.save', kind: 'concept', category: 'entity', name: 'Saved item', aliases: ['favorite', 'wishlist', 'saved'] },
  { id: 'process.review', kind: 'concept', category: 'entity', name: 'Approval review', aliases: ['approval', 'approve', 'moderation'] },
  // v0.2 (21.12): concepts used by the feature library, all from the project document (sections 4.1-4.7)
  { id: 'commerce.listing', kind: 'concept', category: 'entity', name: 'Listing', aliases: ['listing', 'item', 'offer', 'rental', 'product page'] },
  { id: 'core.category', kind: 'concept', category: 'entity', name: 'Category', aliases: ['category', 'type', 'kind'] },
  { id: 'core.file', kind: 'concept', category: 'entity', name: 'File', aliases: ['photo', 'picture', 'image', 'upload'] },
  { id: 'core.comment', kind: 'concept', category: 'entity', name: 'Comment', aliases: ['question', 'comment', 'q&a'] },
  { id: 'social.follow', kind: 'concept', category: 'relationship', name: 'Follow', aliases: ['follow', 'subscribe to host'] },
  { id: 'communication.conversation', kind: 'concept', category: 'entity', name: 'Conversation', aliases: ['chat', 'inbox', 'thread'] },
  { id: 'scheduling.availability', kind: 'concept', category: 'entity', name: 'Availability', aliases: ['availability', 'open dates', 'calendar'] },
  { id: 'scheduling.time_slot', kind: 'concept', category: 'entity', name: 'Time slot', aliases: ['date', 'slot', 'time'] },
  { id: 'scheduling.capacity', kind: 'concept', category: 'attribute', name: 'Capacity', aliases: ['spots', 'seats', 'places', 'limited'] },
  { id: 'commerce.invoice', kind: 'concept', category: 'entity', name: 'Invoice', aliases: ['receipt', 'invoice'] },
  { id: 'commerce.cart', kind: 'concept', category: 'entity', name: 'Cart', aliases: ['cart', 'basket'] },
  { id: 'commerce.order', kind: 'concept', category: 'entity', name: 'Order', aliases: ['order', 'purchase'] },
  { id: 'commerce.subscription', kind: 'concept', category: 'entity', name: 'Subscription', aliases: ['subscription', 'monthly plan'] },
  { id: 'process.approval', kind: 'concept', category: 'entity', name: 'Approval', aliases: ['listing approval', 'moderation queue'] },
  { id: 'analytics.metric', kind: 'concept', category: 'entity', name: 'Metric', aliases: ['stats', 'earnings', 'dashboard'] },
  // v0.3 (22.12): concepts for the new features, from the 774-idea paper test
  { id: 'core.task', kind: 'concept', category: 'entity', name: 'Task', aliases: ['task', 'to-do', 'assignment', 'assignee'] },
  { id: 'core.reminder', kind: 'concept', category: 'entity', name: 'Reminder', aliases: ['reminder', 'remind', 'follow-up', 'nudge'] },
  { id: 'social.post', kind: 'concept', category: 'entity', name: 'Post', aliases: ['post', 'update', 'thread post', 'share a post'] },
  { id: 'social.reaction', kind: 'concept', category: 'entity', name: 'Reaction', aliases: ['like', 'reaction', 'upvote', 'clap'] },
  { id: 'social.match', kind: 'concept', category: 'relationship', name: 'Match', aliases: ['match', 'matching', 'pair up', 'connect people'] },
  { id: 'learning.course', kind: 'concept', category: 'entity', name: 'Course', aliases: ['course', 'lesson', 'module', 'curriculum', 'progress'] },
  { id: 'finance.entry', kind: 'concept', category: 'entity', name: 'Money entry', aliases: ['expense', 'income', 'budget', 'transaction', 'ledger'] },
  { id: 'finance.split', kind: 'concept', category: 'entity', name: 'Split', aliases: ['split', 'split the bill', 'who owes', 'settle up'] },
  { id: 'work.application', kind: 'concept', category: 'entity', name: 'Application', aliases: ['apply', 'application', 'candidate', 'job post'] },
  { id: 'ai.run', kind: 'concept', category: 'entity', name: 'AI run', aliases: ['generate', 'analyze', 'transcribe', 'summarize', 'ai result'] },
  { id: 'ai.preset', kind: 'concept', category: 'entity', name: 'Saved input', aliases: ['preset', 'prompt template', 'saved prompt'] },
  { id: 'process.confirm', kind: 'concept', category: 'entity', name: 'Confirm before action', aliases: ['confirm before', 'approve each step', 'human in the loop'] },
  { id: 'core.export', kind: 'concept', category: 'entity', name: 'Export', aliases: ['export', 'download as', 'csv'] },
];

/* ------------------------------------------------------------------ */
/* Relationships v0.1                                                   */
/* ------------------------------------------------------------------ */
/** @type {DictEntry[]} */
export const RELATIONSHIPS = [
  { id: 'rel.created_by', kind: 'relationship', name: 'CreatedBy', source: '*', target: 'identity.user', cardinality: 'many-to-one', aliases: [] },
  { id: 'rel.reserves', kind: 'relationship', name: 'Reserves', source: 'scheduling.booking', target: 'scheduling.session', cardinality: 'many-to-one', aliases: [] },
  { id: 'rel.made_by', kind: 'relationship', name: 'MadeBy', source: 'scheduling.booking', target: 'identity.user', cardinality: 'many-to-one', aliases: [] },
  { id: 'rel.pays_for', kind: 'relationship', name: 'PaysFor', source: 'commerce.payment', target: 'scheduling.booking', cardinality: 'one-to-one', aliases: [] },
  { id: 'rel.rates', kind: 'relationship', name: 'Rates', source: 'social.rating', target: 'scheduling.session', cardinality: 'many-to-one', aliases: [] },
  { id: 'rel.attached_to', kind: 'relationship', name: 'AttachedTo', source: 'core.checklist', target: 'scheduling.session', cardinality: 'one-to-one', aliases: [] },
  { id: 'rel.waits_for', kind: 'relationship', name: 'WaitsFor', source: 'scheduling.waitlist', target: 'scheduling.session', cardinality: 'many-to-one', aliases: [] },
  { id: 'rel.sent_to', kind: 'relationship', name: 'SentTo', source: '*', target: 'identity.user', cardinality: 'many-to-one', aliases: [] },
  { id: 'rel.saves', kind: 'relationship', name: 'Saves', source: 'social.save', target: 'scheduling.session', cardinality: 'many-to-one', aliases: [] },
];

/* ------------------------------------------------------------------ */
/* Modifiers change HOW, not WHAT. Surfaces set the demo frame.         */
/* ------------------------------------------------------------------ */
/** @type {DictEntry[]} */
export const MODIFIERS = [
  { id: 'mod.ai', kind: 'modifier', name: 'AI-powered', aliases: ['ai', 'ai-powered', 'llm', 'gpt'] },
  { id: 'mod.agentic', kind: 'modifier', name: 'Works with agents', aliases: ['agents', 'agentic', 'for agents'] },
  { id: 'mod.auto', kind: 'modifier', name: 'Automatic', aliases: ['automatic', 'auto'] },
  { id: 'mod.private', kind: 'modifier', name: 'Private or local', aliases: ['private', 'local', 'on-device', 'offline', 'self-hosted'] },
  { id: 'mod.realtime', kind: 'modifier', name: 'Real time', aliases: ['real-time', 'realtime', 'live'] },
  { id: 'mod.open_source', kind: 'modifier', name: 'Open source', aliases: ['open-source', 'open source'] },
];

/** @type {DictEntry[]} */
export const SURFACES = [
  { id: 'surface.web', kind: 'surface', name: 'Web', aliases: ['web', 'website', 'browser app'] },
  { id: 'surface.phone', kind: 'surface', name: 'Phone', aliases: ['mobile', 'iphone', 'android', 'ios', 'phone app'] },
  { id: 'surface.desktop', kind: 'surface', name: 'Desktop', aliases: ['mac', 'windows', 'desktop'] },
  { id: 'surface.in_assistant', kind: 'surface', name: 'Inside an AI assistant', aliases: ['inside claude', 'in chatgpt', 'mcp server', 'claude code'] },
  { id: 'surface.extension', kind: 'surface', name: 'Browser extension', aliases: ['extension', 'chrome extension'] },
  { id: 'surface.in_messaging', kind: 'surface', name: 'Inside a messaging app', aliases: ['whatsapp bot', 'slack bot', 'telegram bot'] },
];

/* ------------------------------------------------------------------ */
/* Expressions: fixed phrases that fill several words at once.          */
/* ------------------------------------------------------------------ */
/** @type {Expression[]} */
export const EXPRESSIONS = [
  { id: 'expr.airbnb_of', match: ['airbnb of', 'airbnb for', 'airbnb של'],
    sets: { structure: 'structure.marketplace', jobs: ['job.book'], traits: ['trait.paid'] } },
  { id: 'expr.uber_for', match: ['uber for', 'uber of', 'uber של'],
    sets: { structure: 'structure.marketplace', jobs: ['job.book'], traits: ['trait.paid', 'trait.in_person'] } },
  { id: 'expr.eatwith', match: ['eatwith'],
    sets: { structure: 'structure.marketplace', jobs: ['job.book'], objects: ['object.session'], traits: ['trait.paid', 'trait.in_person', 'trait.group'] } },
  { id: 'expr.alternative_to', match: ['alternative to', 'replacement for', 'חלופה ל'],
    sets: {} , note: 'Copies structure and job from the named product, when that product is in the dictionary.' },
  { id: 'expr.x_for_y', match: ['the * for *'],
    sets: {}, note: 'Takes structure and job from product X, and the users from Y.' },
];

/* ------------------------------------------------------------------ */
/* Slots (extension points) available in v0.1 views.                    */
/* ------------------------------------------------------------------ */
export const SLOTS = [
  'app.header', 'list.toolbar', 'card.badges', 'card.footer',
  'detail.sections', 'detail.actions', 'booking.form', 'profile.sections',
];

/* ------------------------------------------------------------------ */
/* Lookup helpers                                                        */
/* ------------------------------------------------------------------ */
const GROUPS = { structure: STRUCTURES, job: JOBS, object: OBJECTS, trait: TRAITS, concept: CONCEPTS,
  relationship: RELATIONSHIPS, modifier: MODIFIERS, surface: SURFACES };

/** @returns {DictEntry[]} */
export function allEntries() {
  return Object.values(GROUPS).flat();
}

const BY_ID = new Map(allEntries().map((e) => [e.id, e]));

/** @param {string} id @returns {DictEntry | undefined} */
export function getEntry(id) {
  return BY_ID.get(id);
}

/**
 * True if the id exists. If kind is given, it must also be of that kind.
 * @param {string} id @param {DictEntry['kind']} [kind]
 */
export function isKnownId(id, kind) {
  const e = BY_ID.get(id);
  return !!e && (!kind || e.kind === kind);
}

/**
 * Find the canonical id for a word (exact alias match, case-insensitive).
 * @param {string} word @param {DictEntry['kind']} kind @returns {string | null}
 */
export function resolveAlias(word, kind) {
  const w = String(word || '').trim().toLowerCase();
  if (!w) return null;
  const list = GROUPS[kind] || [];
  const hit = list.find((e) => e.id === w || e.name.toLowerCase() === w || (e.aliases || []).includes(w));
  return hit ? hit.id : null;
}

/** All ids of one kind, for building the interpreter's closed lists. @param {DictEntry['kind']} kind */
export function idsOf(kind) {
  return (GROUPS[kind] || []).map((e) => e.id);
}

/**
 * Self-check: unique ids, id prefix matches kind, no alias shared by two entries of the same kind.
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function checkDictionary() {
  const errors = [];
  const seen = new Set();
  const prefix = { structure: 'structure.', job: 'job.', object: 'object.', trait: 'trait.', relationship: 'rel.', modifier: 'mod.', surface: 'surface.' };
  for (const [kind, list] of Object.entries(GROUPS)) {
    const aliasOwner = new Map();
    for (const e of list) {
      if (seen.has(e.id)) errors.push(`Duplicate id: ${e.id}`);
      seen.add(e.id);
      if (e.kind !== kind) errors.push(`${e.id}: kind is ${e.kind}, expected ${kind}`);
      const p = prefix[kind];
      if (p && !e.id.startsWith(p)) errors.push(`${e.id}: id must start with ${p}`);
      for (const a of e.aliases || []) {
        if (a !== a.toLowerCase()) errors.push(`${e.id}: alias "${a}" must be lower case`);
        const owner = aliasOwner.get(a);
        if (owner && owner !== e.id) errors.push(`Alias "${a}" is used by both ${owner} and ${e.id}`);
        aliasOwner.set(a, e.id);
      }
    }
  }
  for (const r of RELATIONSHIPS) {
    for (const end of [r.source, r.target]) {
      if (end !== '*' && !BY_ID.has(end)) errors.push(`${r.id}: unknown endpoint ${end}`);
    }
  }
  for (const x of EXPRESSIONS) {
    const s = x.sets || {};
    const ids = [s.structure, ...(s.jobs || []), ...(s.objects || []), ...(s.traits || [])].filter(Boolean);
    for (const id of ids) if (!BY_ID.has(/** @type {string} */ (id))) errors.push(`${x.id}: unknown id ${id}`);
  }
  return { ok: errors.length === 0, errors };
}
