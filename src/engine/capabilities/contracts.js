// @ts-check
// StartZig Language - Capability contracts v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/capabilities/contracts.js
//
// Declarations only. The composer and validator read these; they never read UI code.
// UI for each capability arrives on day 2-3, in src/engine/capabilities/<id>/.
// To add a capability: add one contract here (and its UI later). The engine does not change.

/** @typedef {import('../model/types').CapabilityContract} CapabilityContract */

/** @type {CapabilityContract[]} */
export const CONTRACTS = [
  {
    id: 'cap.identity', kind: 'module', version: '0.1',
    labels: { en: 'Sign up and profiles', he: 'הרשמה ופרופילים' },
    requires: { capabilities: [], bind: [] },
    provides: {
      entities: [{ key: 'profile', concept: 'identity.profile',
        attributes: { bio: 'text', photo: 'file' }, relations: [{ type: 'rel.created_by', target: 'user' }] }],
      actions: ['signIn', 'switchUser', 'editProfile'], events: ['UserSignedIn'],
    },
    consumes: [], rules: ['a demo user acts only as themselves'],
    slots: ['app.header', 'profile.sections'], recommendWhen: {},
  },
  {
    id: 'cap.session_listing', kind: 'feature', version: '0.1',
    labels: { en: 'Providers list items', he: 'המציע מפרסם פריטים' },
    requires: { capabilities: ['cap.identity'], bind: ['item'] },
    provides: { entities: [], actions: ['createItem', 'editItem'], events: ['ItemCreated', 'ItemUpdated'] },
    consumes: [], rules: ['only the provider who created an item can edit it'],
    slots: [], recommendWhen: {},
  },
  {
    id: 'cap.browse', kind: 'feature', version: '0.1',
    labels: { en: 'Browse', he: 'רשימה ודף פריט' },
    requires: { capabilities: ['cap.session_listing'], bind: ['item'] },
    provides: { entities: [], actions: ['openItem'], events: [] },
    consumes: ['ItemCreated', 'ItemUpdated'], rules: [],
    slots: ['list.toolbar'], recommendWhen: {},
  },
  {
    id: 'cap.booking', kind: 'feature', version: '0.1',
    labels: { en: 'Booking', he: 'הזמנת מקום' },
    requires: { capabilities: ['cap.identity', 'cap.session_listing'], bind: ['item'] },
    provides: {
      entities: [{ key: 'booking', concept: 'scheduling.booking',
        attributes: { seats: { type: 'integer', required: true }, status: { type: 'enum', values: ['active', 'cancelled'] } },
        relations: [{ type: 'rel.reserves', target: '@item' }, { type: 'rel.made_by', target: 'user' }] }],
      actions: ['book', 'cancelBooking'], events: ['BookingCreated', 'BookingCancelled'],
    },
    consumes: [], rules: ['cannot book more seats than are left', 'a provider cannot book their own item'],
    slots: ['detail.actions', 'card.badges'],
    recommendWhen: { jobs: ['job.book'] },
  },
  {
    id: 'cap.payment', kind: 'module', version: '0.1',
    labels: { en: 'Payment (simulated)', he: 'תשלום (מדומה)' },
    requires: { capabilities: ['cap.booking'], bind: [] },
    provides: {
      entities: [{ key: 'payment', concept: 'commerce.payment',
        attributes: { amount: { type: 'money', required: true }, simulated: 'boolean' },
        relations: [{ type: 'rel.pays_for', target: 'booking' }] }],
      actions: ['pay'], events: ['PaymentSucceeded'],
    },
    consumes: [], rules: ['payments are simulated; no money moves'],
    slots: ['booking.form'], recommendWhen: { traits: ['trait.paid'] },
  },
  {
    id: 'cap.rating', kind: 'feature', version: '0.1',
    labels: { en: 'Ratings', he: 'ביקורות' },
    requires: { capabilities: ['cap.identity', 'cap.booking'], bind: ['item'] },
    provides: {
      entities: [{ key: 'rating', concept: 'social.rating',
        attributes: { stars: { type: 'integer', required: true }, text: 'text' },
        relations: [{ type: 'rel.rates', target: '@item' }, { type: 'rel.created_by', target: 'user' }] }],
      actions: ['rate'], events: ['RatingCreated'],
    },
    consumes: [], rules: ['only users with a booking on the item can rate it', 'one rating per user per item'],
    slots: ['card.badges', 'detail.sections', 'profile.sections'],
    recommendWhen: { traits: ['trait.paid'] },
  },
  {
    id: 'cap.waitlist', kind: 'feature', version: '0.1',
    labels: { en: 'Waitlist', he: 'רשימת המתנה' },
    requires: { capabilities: ['cap.booking'], bind: ['item'] },
    provides: {
      entities: [{ key: 'waitlist', concept: 'scheduling.waitlist', attributes: { position: 'integer' },
        relations: [{ type: 'rel.waits_for', target: '@item' }, { type: 'rel.created_by', target: 'user' }] }],
      actions: ['joinWaitlist', 'leaveWaitlist'], events: ['WaitlistJoined'],
    },
    consumes: ['BookingCancelled'], rules: ['only shown when no seats are left'],
    slots: ['detail.actions'], recommendWhen: { traits: ['trait.limited'] },
  },
  {
    id: 'cap.checklist', kind: 'feature', version: '0.1',
    labels: { en: 'Checklist', he: 'רשימת הכנה' },
    requires: { capabilities: ['cap.session_listing'], bind: ['item'] },
    provides: {
      entities: [{ key: 'checklist', concept: 'core.checklist', attributes: { items: 'array' },
        relations: [{ type: 'rel.attached_to', target: '@item' }] }],
      actions: ['editChecklist'], events: [],
    },
    consumes: [], rules: ['only the provider edits the checklist'],
    slots: ['detail.sections'], recommendWhen: { traits: ['trait.active_participation'] },
    defaultLabels: { title: "What you'll need" },
  },
  {
    id: 'cap.booking_note', kind: 'feature', version: '0.1',
    labels: { en: 'Booking note', he: 'שדה הערות בהזמנה' },
    requires: { capabilities: ['cap.booking'], bind: [] },
    provides: { entities: [], actions: [], events: [] },
    consumes: [], rules: ['the note is visible to the provider only'],
    slots: ['booking.form'], recommendWhen: { traits: ['trait.in_person'] },
    defaultLabels: { label: 'Notes' },
  },
  {
    id: 'cap.messaging', kind: 'feature', version: '0.1',
    labels: { en: 'Messages', he: 'הודעות' },
    requires: { capabilities: ['cap.identity'], bind: [] },
    provides: {
      entities: [{ key: 'message', concept: 'communication.message', attributes: { text: { type: 'text', required: true } },
        relations: [{ type: 'rel.created_by', target: 'user' }, { type: 'rel.sent_to', target: 'user' }] }],
      actions: ['sendMessage'], events: ['MessageSent'],
    },
    consumes: [], rules: ['only sender and recipient can read a message'],
    slots: ['detail.actions', 'profile.sections'],
    recommendWhen: { structure: ['structure.marketplace', 'structure.community'] },
  },
  {
    id: 'cap.notify', kind: 'module', version: '0.1',
    labels: { en: 'Notifications (email simulated)', he: 'התראות (מייל מדומה)' },
    requires: { capabilities: ['cap.identity'], bind: [] },
    provides: {
      entities: [{ key: 'notification', concept: 'core.notification', attributes: { text: 'string', read: 'boolean' },
        relations: [{ type: 'rel.sent_to', target: 'user' }] }],
      actions: ['markRead'], events: [],
    },
    consumes: ['BookingCreated', 'PaymentSucceeded', 'RatingCreated', 'WaitlistJoined', 'MessageSent'],
    rules: ['no real email is sent in the demo'],
    slots: ['app.header'], recommendWhen: { jobs: ['job.book'] },
  },
  {
    id: 'cap.save', kind: 'feature', version: '0.1',
    labels: { en: 'Favorites', he: 'מועדפים' },
    requires: { capabilities: ['cap.identity'], bind: ['item'] },
    provides: {
      entities: [{ key: 'save', concept: 'social.save', attributes: {},
        relations: [{ type: 'rel.saves', target: '@item' }, { type: 'rel.created_by', target: 'user' }] }],
      actions: ['save', 'unsave'], events: [],
    },
    consumes: [], rules: [], slots: ['card.footer'], recommendWhen: {},
  },
  {
    id: 'cap.search', kind: 'feature', version: '0.1',
    labels: { en: 'Search and date filter', he: 'חיפוש וסינון לפי תאריך' },
    requires: { capabilities: ['cap.browse'], bind: ['item'] },
    provides: { entities: [], actions: ['search', 'filterByDate'], events: [] },
    consumes: [], rules: [], slots: ['list.toolbar'], recommendWhen: { traits: ['trait.time_bound'] },
  },
];

const BY_ID = new Map(CONTRACTS.map((c) => [c.id, c]));

/** @param {string} id */
export function getContract(id) {
  return BY_ID.get(id);
}
