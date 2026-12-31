// @ts-check
// StartZig Language - Demo runtime v0.3
// Created: 2026-12-22
// Changed: 2026-12-26: features the lexicon brings into another template start with one record (orders, applications, approval).
// Changed 2026-12-31: quotes link to a record also when the AI wrote a category or part of a name (matchRecord).
// Changed 2026-12-30: the Messages chat uses the domain's own lines when the build picked a domain.
// Changed 2026-12-29: every demo gets f.faq (questions & answers) once; adding it shows the home page's questions.
// Target path in the project: src/engine/app/runtime.js
//
// Everything the demo needs that is not a screen: turning a checked Blueprint into starting data,
// reading records, which pages each side sees, and every action that changes the data. No AI here,
// except the AI tool section, which asks the server through the function the site passes in.
//
// Data of a demo:
//   users    [{ id, name, side, bio }]            side = 'customer' | 'provider' (the first or second role)
//   records  { [entityId]: [record] }              record = { id, ownerId, createdAt, n, v: { fieldId: value }, spots, dates, bring, unit }
//   bookings, reviews, favs, follows, questions, threads, messages, notes, outbox, waitlist, settings, comments, reactions, runs
//   me       { customer: userId, provider: userId }

import { validateBlueprint } from '../compose/blueprint.js';
import { customPages } from '../compose/recipe.js';
import { uid, normalizeContent } from '../library/content.js';

export const SIDES = ['customer', 'provider'];
export const LIVE = ['requested', 'confirmed'];

/** Features the screens really do in this version. The panel offers only these (no "Coming later"). */
export const IMPLEMENTED = new Set([
  'f.profiles', 'f.items', 'f.catalog', 'f.categories', 'f.images', 'f.booking', 'f.search', 'f.favorites', 'f.reviews', 'f.comments',
  'f.messages', 'f.notifications', 'f.calendar', 'f.capacity', 'f.payment', 'f.stats', 
  'f.posts', 'f.reactions', 'f.assign', 'f.generate', 'f.history', 'f.community', 
  'f.order', 'f.cart', 'f.reminders', 'f.faq', 'f.ledger', 'f.match', 'f.apply', 'f.split', 'f.subscriptions', 'f.approval',
  'mod.auth', 'mod.storage', 'mod.email', 'mod.sms', 'mod.payments', 'mod.search', 'mod.ai',
]);

/**
 * Community posts (24.12): from the AI ("community" in the Blueprint), each maybe about one sample record.
 * Written from the names when the AI gave none. Authors are the demo's other people, in turn.
 * @param {any} demo
 */
/* 31.12: link a quote to a record even when the AI wrote a category ("Tents") or part of a name ("tent")
   instead of the exact record title. Order: exact title, a choice value (category), shared words. Records already
   linked to another quote are taken last. No match -> null (the quote stays unlinked, as before). */
export function matchRecord(about, list, titleOfRow, entity, used = new Set()) {
  const a = String(about || '').trim().toLowerCase();
  if (!a || !list || !list.length) return null;
  const order = [...list.filter((r) => !used.has(r.id)), ...list.filter((r) => used.has(r.id))];
  const exact = order.find((r) => titleOfRow(r).toLowerCase() === a);
  if (exact) return exact;
  const choices = ((entity && entity.fields) || []).filter((f) => f.type === 'choice');
  const byCat = order.find((r) => choices.some((f) => String(r.v[f.id] || '').toLowerCase() === a));
  if (byCat) return byCat;
  const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '');
  const words = a.split(/[^a-z0-9]+/).filter((w) => w.length >= 3).map(stem);
  if (!words.length) return null;
  let best = null, top = 0;
  for (const r of order) {
    const t = titleOfRow(r).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem);
    const n = words.filter((w) => t.includes(w)).length;
    if (n > top) { top = n; best = r; }
  }
  return best;
}

export function communityOf(demo) {
  const d = demo.data, bp = demo.blueprint;
  if (d.posts) return d.posts;
  const main = mainEntity(bp);
  const list = d.records[main.id] || [];
  const R = roles(main);
  const titleOfRow = (r) => String((R.title && r.v[R.title.id]) || main.name);
  const people = d.users.filter((u) => u.id !== d.me.customer);
  const from = (bp.community && bp.community.length ? bp.community : list.slice(0, 3).map((r, i) => ({
    about: titleOfRow(r),
    text: [`Just tried "${titleOfRow(r)}". Worth it, would do it again.`, `Anyone else here into "${titleOfRow(r)}"? Would love some tips.`, `Sharing my first week with ${bp.names.app}: "${titleOfRow(r)}" was the highlight.`][i % 3],
  })));
  const used = new Set();
  return from.slice(0, 6).map((x, i) => {
    const rec = x.about ? matchRecord(x.about, list, titleOfRow, main, used) : null;
    if (rec) used.add(rec.id);
    const author = people.length ? people[i % people.length] : d.users[0];
    return { id: `post${i + 1}`, userId: author ? author.id : null, recId: rec ? rec.id : null, text: x.text, createdAt: Date.now() - (i + 1) * 3 * 3600e3 };
  });
}

/** FAQ and Contact (23.12): from the AI, or written from the names when the AI gave none. */
export function siteOf(bp) {
  const app = bp.names.app;
  const site = bp.site || { faq: [], contact: {} };
  const main = (bp.entities || [])[0] || { name: 'item', plural: 'items' };
  const one = String(main.name).toLowerCase(), many = String(main.plural || main.name + 's').toLowerCase();
  const paid = bp.pricing && bp.pricing.plans && bp.pricing.plans.find((p) => p.price > 0);
  const faq = site.faq && site.faq.length >= 3 ? site.faq : [
    { q: `What is ${app}?`, a: (bp.brand && bp.brand.subline) || `${app} is the place for ${many}.` },
    { q: 'How do I get started?', a: `Sign up for free, look around, and add your first ${one} in a minute.` },
    { q: 'How much does it cost?', a: paid ? `You can start for free. Paid plans start at $${paid.price} a month, see Pricing.` : 'It is free to start. See Pricing for the plans.' },
    { q: 'Can I cancel at any time?', a: 'Yes. You can cancel your plan whenever you like, with no fees.' },
    { q: 'How do I reach you?', a: 'Write to us on the Contact page and we will answer within one working day.' },
  ];
  const slug = String(app).toLowerCase().replace(/[^a-z0-9]+/g, '') || 'app';
  const ct = site.contact || {};
  return { faq: faq.map((x) => ({ ...x })), contact: { email: ct.email || `hello@${slug}.com`, phone: ct.phone || '+1 (555) 014-2290', hours: ct.hours || 'Sunday to Thursday, 9:00 to 17:00' } };
}

/* ===================================================================== */
/* Blueprint helpers                                                      */
/* ===================================================================== */

/** The entity that the demo is about (not the AI history). @param {any} bp */
export const mainEntity = (bp) => bp.entities.find((e) => e.id !== 'run') || bp.entities[0];
/** @param {any} bp @param {string} id */
export const entityOf = (bp, id) => bp.entities.find((e) => e.id === id) || null;

/** The fields that play known parts, so screens can show any entity. @param {any} e */
export function roles(e) {
  const by = (t) => (e ? e.fields.find((f) => f.type === t) : null) || null;
  const named = (re, t) => (e ? e.fields.find((f) => f.type === t && re.test(f.name)) : null);
  return {
    title: by('text'), desc: by('longtext'), price: by('money'), place: by('place'), image: by('image'), date: by('date'),
    cat: named(/categor|type|kind|genre|cuisine/i, 'choice') || by('choice'), status: named(/status|stage|state/i, 'choice') || by('choice'),
    person: by('person'), number: by('number'), rating: by('rating'), media: by('media'), file: by('file'), link: by('link'),
  };
}
/** @param {any} rec @param {any} field */
export const val = (rec, field) => (rec && field ? rec.v[field.id] : undefined);
/** The name of a record. @param {any} e @param {any} rec */
export const titleOf = (e, rec) => {
  const t = roles(e).title;
  return String((t && rec && rec.v[t.id]) || (rec && Object.values(rec.v).find((x) => typeof x === 'string')) || 'Untitled');
};

/** Sides of a demo: one per role. @param {any} bp */
export const sidesOf = (bp) => SIDES.slice(0, Math.max(1, Math.min(2, bp.names.roles.length)));
/** @param {any} bp @param {string} side */
export const roleName = (bp, side) => bp.names.roles[SIDES.indexOf(side)] || bp.names.roles[0];

/**
 * The pages one side sees: the Blueprint pages for that role, plus the pages that features bring.
 * @param {any} demo @param {string} side
 */
export function pagesFor(demo, side) {
  const bp = demo.blueprint;
  const has = (id) => demo.parts.includes(id);
  const role = roleName(bp, side);
  const market = bp.base === 'base.marketplace';
  const main = mainEntity(bp).id;
  const mine = bp.pages.filter((p) => !p.roles.length || p.roles.includes(role));
  const types = new Set(mine.flatMap((p) => p.sections.map((s) => s.type)));
  const extra = [];
  const customer = side === 'customer';
  if (has('f.favorites') && (!market || customer)) extra.push({ id: 'saved', name: 'Saved', roles: [], feature: 'f.favorites', sections: [{ type: 'collection', entity: main, scope: 'saved', view: 'grid' }] });
  if (has('f.calendar') && !types.has('calendar') && (!market || !customer)) extra.push({ id: 'calendar', name: 'Calendar', roles: [], feature: 'f.calendar', sections: [{ type: 'calendar', entity: main }] });
  if (has('f.messages') && !types.has('conversation')) extra.push({ id: 'messages', name: 'Messages', roles: [], feature: 'f.messages', sections: [{ type: 'conversation' }] });
  const fp = (id, name, feature, onlySide) => { if (has(feature) && (!onlySide || onlySide === side)) extra.push({ id, name, roles: [], feature, sections: [{ type: 'feature', feature }] }); };
  fp('cart', 'Cart', 'f.cart', market ? 'customer' : null);
  fp('orders', 'Orders', 'f.order');
  fp('applications', 'Applications', 'f.apply');
  fp('matches', 'Matches', 'f.match');
  fp('pricing', 'Pricing', 'f.subscriptions');
  fp('community', 'Community', 'f.community');
  if (has('f.generate') && !types.has('generate')) extra.push({ id: 'ai', name: 'AI', roles: [], feature: 'f.generate', sections: [{ type: 'generate' }] });
  fp('approvals', 'Approvals', 'f.approval', sidesOf(bp).length > 1 ? 'provider' : null);
  const at = mine.findIndex((p) => p.id === 'profile' || p.id === 'account');
  // a Guided program with challenges or missions gets a tab to join them (25.12)
  if (bp.program && bp.program.challenges && bp.program.challenges.length && side === 'customer') extra.push({ id: 'challenges', name: 'Challenges', roles: [], sections: [{ type: 'challenges' }] });
  // tabs built from the person's own feature requests (compose/recipe.js, 24.12)
  extra.push(...customPages(demo));
  const list = at < 0 ? [...mine, ...extra] : [...mine.slice(0, at), ...extra, ...mine.slice(at)];
  // a page that only shows a feature's section is hidden while that feature is off
  return list.filter((p) => p.sections.some((s) => sectionOn(demo, s)));
}

/** A section shows only when the features it stands on are in the demo. @param {any} demo @param {any} s */
export function sectionOn(demo, s) {
  const has = (id) => demo.parts.includes(id);
  if (s.own) return true;
  if (s.type === 'conversation') return has('f.messages');
  if (s.type === 'notifications') return has('f.notifications');
  if (s.type === 'generate') return has('f.generate');
  if (s.type === 'feed') return has('f.posts') || demo.blueprint.base !== 'base.team';
  if (s.entity === '@booking') return has('f.booking');
  if (s.type === 'feature') return has(s.feature);
  return true;
}

/* ===================================================================== */
/* From the v0.2 answer (words + content) to a Blueprint                   */
/* ===================================================================== */

/** The v0.2 Studio still reads ideas the old way; this turns that answer into a v0.3 marketplace Blueprint. */
export function blueprintFromContent(content, words) {
  const c = content.samples ? content : normalizeContent(content);
  const item = c.names.item || 'Listing';
  const items = c.names.items || `${item}s`;
  const roles2 = [c.roles.customer || 'Customer', c.roles.provider || 'Provider'];
  const raw = {
    base: 'base.marketplace', design: 'design.warm',
    names: { app: c.names.app, roles: roles2, action: c.names.action },
    entities: [{ name: item, plural: items, fields: [
      { name: 'Title', type: 'text' }, { name: 'Description', type: 'longtext' }, { name: 'Price', type: 'money' },
      { name: 'Place', type: 'place' }, { name: 'Category', type: 'choice', options: c.categories }] }],
    pages: [
      { name: 'Explore', roles: [roles2[0]], sections: [{ type: 'hero' }, { type: 'collection', entity: item, view: 'grid', scope: 'all' }] },
      { name: 'My bookings', roles: [roles2[0]], sections: [{ type: 'collection', entity: '@booking', view: 'list', scope: 'mine' }] },
      { name: 'Dashboard', roles: [roles2[1]], sections: [{ type: 'stats', entity: item, scope: 'mine' }, { type: 'collection', entity: '@booking', view: 'list', scope: 'mine' }] },
      { name: `My ${items.toLowerCase()}`, roles: [roles2[1]], sections: [{ type: 'collection', entity: item, view: 'list', scope: 'mine' }] },
      { name: 'Profile', roles: [], sections: [{ type: 'profile' }] },
    ],
    features: [],
    content: { [item]: c.samples.map((s) => ({ Title: s.title, Description: s.description, Price: s.price, Place: s.place, Category: s.category })) },
  };
  const { blueprint, log } = validateBlueprint(raw, words || {});
  return { blueprint, log, samples: c.samples };
}

/* ===================================================================== */
/* Starting data                                                          */
/* ===================================================================== */

const PEOPLE = ['Dana', 'Avi', 'Noa', 'Yossi', 'Maya', 'Lior'];

/**
 * Starting data from a checked Blueprint. samples = the v0.2 samples (provider, spots, dates, bring, unit), when there are.
 * @param {any} bp @param {any[]} [samples]
 */
export function seedData(bp, samples = []) {
  const users = [];
  const add = (name, side, bio = '') => { const u = { id: uid('u'), name, side, bio }; users.push(u); return u; };
  const market = bp.base === 'base.marketplace';
  const main = mainEntity(bp);
  const R = roles(main);
  const records = {};
  const byName = {};

  if (market) {
    // providers: from the samples, else from a person field, else three names
    const provNames = samples.length ? samples.map((s) => s.provider) : (bp.content[main.id] || []).map((r, i) => (R.person && r[R.person.id]) || ['Maya', 'Yossi', 'Noa'][i % 3]);
    for (const n of provNames) if (n && !byName[n]) byName[n] = add(n, 'provider', `${bp.names.roles[1]} on ${bp.names.app}`).id;
    if (!users.length) byName.Maya = add('Maya', 'provider').id;
    add('Dana', 'customer'); add('Avi', 'customer');
  } else {
    const sides = sidesOf(bp);
    add(bp.base === 'base.personal' || bp.base === 'base.ai' ? 'Dana' : 'Dana', 'customer');
    if (bp.base === 'base.team' || bp.base === 'base.community') for (const n of ['Avi', 'Noa', 'Yossi']) add(n, 'customer');
    if (sides.includes('provider')) add('Maya', 'provider');
    for (const u of users) byName[u.name] = u.id;
  }

  for (const e of bp.entities) {
    const rows = bp.content[e.id] || [];
    records[e.id] = rows.map((row, n) => {
      const s = (e.id === main.id && samples[n]) || null;
      const pf = roles(e).person;
      let ownerId;
      if (market && e.id === main.id) ownerId = byName[(s && s.provider) || (pf && row[pf.id])] || users[0].id;
      else if (pf && byName[row[pf.id]]) ownerId = byName[row[pf.id]];
      else ownerId = users[n % (bp.base === 'base.personal' || bp.base === 'base.ai' ? 1 : users.length)].id;
      const v = { ...row };
      if (pf && !v[pf.id]) v[pf.id] = users.find((u) => u.id === ownerId)?.name;
      const er = roles(e);
      const spotsField = e.fields.find((f) => f.type === 'number' && /spot|seat|capacity|places|guests/i.test(f.name));
      const dateLabel = er.date && /^\d{4}-\d{2}-\d{2}/.test(String(row[er.date.id] || ''))
        ? new Date(String(row[er.date.id]).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
      return {
        id: uid('r'), ownerId, n: n + 1, createdAt: Date.now() - (rows.length - n) * 3600e3, v,
        spots: (s && s.spots) || (spotsField && Number(row[spotsField.id])) || 6, unit: (s && s.unit) || '',
        dates: ((s && s.dates.length) ? s.dates : dateLabel ? [dateLabel] : (market ? ['Thu 19:00', 'Sat 11:00'] : [])).map((label) => ({ id: uid('d'), label })),
        bring: (s && s.bring) || [],
      };
    });
  }

  const data = {
    users, records, bookings: [], reviews: [], favs: [], follows: [], questions: [], threads: [], messages: [], notes: [], outbox: [], ...siteOf(bp), contactMsgs: [], postLikes: [], postComments: [],
    waitlist: [], settings: {}, comments: [], reactions: [], runs: [],
    reminders: [], ledger: [], splits: [], progress: [], orders: [], cart: [], applications: [], matches: [], subs: [], presets: [],
    me: { customer: (users.find((u) => u.side === 'customer') || users[0]).id, provider: (users.find((u) => u.side === 'provider') || users[0]).id },
  };

  if (bp.ai && records.run) {
    records.run = bp.ai.examples.map((x, n) => ({ id: uid('r'), ownerId: users[0].id, n: n + 1, createdAt: Date.now() - (3 - n) * 86400e3, spots: 0, unit: '', dates: [], bring: [],
      v: { title: x.input.slice(0, 60), input: x.input, result: x.result, created: new Date(Date.now() - (3 - n) * 86400e3).toISOString().slice(0, 10) } }));
  }
  // a little history so every screen has something in it
  const list = records[main.id] || [];
  const dana = users.find((u) => u.id === data.me.customer) || users[0];
  const titleOfRow = (r) => String((R.title && r.v[R.title.id]) || r.v[Object.keys(r.v)[0]] || main.name);
  if (market) {
    const avi = users.find((u) => u.name === 'Avi');
    const price = (r) => Number(R.price ? r.v[R.price.id] : 0) || 0;
    // the demo's user already has one booking that was confirmed and one waiting for the provider (seen in Admin)
    if (list[0]) data.bookings.push({ id: uid('b'), itemId: list[0].id, customerId: dana.id, dateId: list[0].dates[0]?.id || null, qty: 1, note: '', status: 'confirmed', paid: price(list[0]) > 0, amount: price(list[0]), createdAt: Date.now() - 86400e3 * 2 });
    if (list[1]) data.bookings.push({ id: uid('b'), itemId: list[1].id, customerId: dana.id, dateId: list[1].dates[0]?.id || null, qty: 1, note: '', status: 'requested', paid: false, amount: price(list[1]), createdAt: Date.now() - 7200e3 });
    if (list[2] && avi) {
      const b = { id: uid('b'), itemId: list[2].id, customerId: avi.id, dateId: list[2].dates[0]?.id || null, qty: 1, note: '', status: 'completed', paid: false, amount: price(list[2]), createdAt: Date.now() - 86400e3 * 5 };
      data.bookings.push(b);
      data.reviews.push({ id: uid('rv'), itemId: list[2].id, bookingId: b.id, authorId: avi.id, stars: 5, text: 'Great experience, would book again.', createdAt: Date.now() - 86400e3 * 4 });
    }
  }
  // saved: two records the user did not make
  const notMine = list.filter((r) => r.ownerId !== dana.id);
  for (const r of (notMine.length ? notMine : list).slice(0, 2)) data.favs.push({ userId: dana.id, itemId: r.id });
  // messages: one conversation with someone else in the demo
  const other = market ? users.find((u) => u.id === (list[0] && list[0].ownerId)) : users.find((u) => u.id !== dana.id);
  if (other && other.id !== dana.id) {
    const about = list.find((r) => r.ownerId === other.id) || list[0];
    const th = { id: uid('t'), customerId: dana.id, providerId: other.id, itemId: market && about ? about.id : null };
    data.threads.push(th);
    // 30.12: a domain's own chat when the build picked one ({item} = this record's title)
    const own = Array.isArray(bp.thread) && bp.thread.length === 4 ? bp.thread.map((x) => String(x).replace(/\{item\}/g, about ? titleOfRow(about) : main.name)) : null;
    const said = own ? own.map((text, i) => [i % 2 ? other.id : dana.id, text]) : [
      [dana.id, about ? `Hi! I have a question about "${titleOfRow(about)}".` : 'Hi! Do you have a minute?'],
      [other.id, 'Sure, happy to help. What would you like to know?'],
      [dana.id, 'Is it still on for this week?'],
      [other.id, 'Yes, it is. See you then!'],
    ];
    said.forEach(([fromId, text], i) => data.messages.push({ id: uid('m'), threadId: th.id, fromId, text, createdAt: Date.now() - (said.length - i) * 600e3, readBy: i < said.length - 1 ? [dana.id, other.id] : [other.id] }));
  }
  // reminders: one for each person the demo is seen as
  for (const id of [...new Set([data.me.customer, data.me.provider])]) {
    const r0 = list.find((r) => r.ownerId === id) || list[0];
    data.reminders.push({ id: uid('rm'), recId: r0 ? r0.id : null, userId: id, at: new Date(Date.now() + 86400e3).toISOString().slice(0, 10) + 'T09:00', text: r0 ? `Check "${titleOfRow(r0)}"` : 'Check in', done: false, sent: false, createdAt: Date.now() });
  }
  // matches: one match already made
  const matchWith = users.find((u) => u.id !== dana.id) || null;
  if (matchWith) data.matches.push({ userId: dana.id, targetId: matchWith.id, like: true, mutual: true });
  if (notMine[0]) data.matches.push({ userId: dana.id, targetId: notMine[0].id, like: true, mutual: true });
  // approvals (teams): one record waiting for the lead
  if (bp.base === 'base.team' && list[0]) list[0].approval = 'waiting';
  // 26.12: features the lexicon brought into another template start with one record too, so no tab is empty
  const F = new Set(bp.features || []);
  if (!market && list[0]) {
    const amount = Number(R.price ? list[0].v[R.price.id] : 0) || 0;
    // one for each person the demo is seen as (the user and, on two-sided demos, the admin side)
    for (const id of [...new Set([dana.id, data.me.provider])]) {
      if (F.has('f.order')) data.orders.push({ id: uid('o'), itemId: list[0].id, customerId: id, qty: 1, amount, paid: amount > 0, status: 'placed', createdAt: Date.now() - 86400e3 });
      if (F.has('f.apply')) data.applications.push({ id: uid('ap'), itemId: list[0].id, userId: id, text: 'I would love to take part.', status: 'sent', createdAt: Date.now() - 3600e3 });
    }
    if (F.has('f.approval') && bp.base !== 'base.team') list[0].approval = 'waiting';
  }

  return data;
}

/** A demo from a checked Blueprint. */
export function newDemo({ blueprint, log = [], words = {}, idea = '', samples = [], parts }) {
  const want = parts || blueprint.features;
  const later = want.filter((p) => !IMPLEMENTED.has(p));
  const fullLog = [...log, ...later.map((p) => ({ rule: 'B005', act: 'dropped', path: `features.${p}`, message: `${p} has no screens yet (planned for a later step)` }))];
  const demo = {
    v: 3, id: uid('demo'), idea, words, log: fullLog, blueprint, base: blueprint.base,
    // 29.12: questions & answers comes with every app (it can be removed later)
    parts: [...new Set([...want.filter((p) => IMPLEMENTED.has(p)), 'f.faq'])], faqAdded: true, why: {}, texts: {}, images: {}, data: seedData(blueprint, samples),
    createdAt: Date.now(), updatedAt: Date.now(), aiCalls: 1, changes: 0,
  };
  demo.data.posts = communityOf(demo);
  if (blueprint.data) Object.assign(demo.data, dataSeed(blueprint));
  if (blueprint.api) Object.assign(demo.data, devSeed(blueprint));
  if (blueprint.program) Object.assign(demo.data, programSeed(blueprint, demo.data));
  if (blueprint.automation) Object.assign(demo.data, automationSeed(blueprint));
  if (blueprint.publication) Object.assign(demo.data, publicationSeed(blueprint));
  return demo;
}

/** A Publication starts with its posts dated over the last weeks and a few recent subscribers. @param {any} bp */
export function publicationSeed(bp) {
  const P = bp.publication;
  const names = ['noa.k', 'avi.levi', 'maya.reads', 'lior.adler', 'yossi.bd', 'tamar.s'];
  return {
    postDates: Object.fromEntries(P.posts.map((p, i) => [p.id, Date.now() - (i * 6 + 2) * 86400e3])),
    subscribers: names.map((n, i) => ({ email: `${n}@mail.com`, plan: i % 3 === 1 ? 'paid' : 'free', at: Date.now() - (i + 1) * 31 * 3600e3 })),
    subscription: null, newPosts: [], openPost: null, postLikes2: [], postComments2: [],
  };
}

/** An Automation builder starts with its example automations on and a history of runs (two failed). @param {any} bp */
export function automationSeed(bp) {
  const A = bp.automation;
  const automations = A.examples.map((e, i) => ({ id: e.id, name: e.name, on: i < 2, runs: [48, 12, 3, 1][i % 4], last: Date.now() - (i + 1) * 40 * 60e3, trigger: { ...e.trigger }, steps: e.steps.map((s) => ({ ...s })) }));
  const runs = Array.from({ length: 14 }, (_, i) => {
    const a = automations[i % automations.length];
    const bad = i === 2 || i === 8;
    const fail = bad ? a.steps.length - 1 : -1;
    return { id: `run_s${i}`, autoId: a.id, name: a.name, at: Date.now() - (i * 37 + 5) * 60e3, status: bad ? 'errored' : 'success', source: 'Live', trigger: a.trigger,
      steps: a.steps.map((s, k) => ({ ...s, status: fail < 0 || k < fail ? 'success' : k === fail ? 'errored' : 'skipped' })), error: bad ? `${a.steps[fail].app} took too long to answer` : '' };
  });
  return { automations, runs, connections: {}, editing: null };
}

/** A Guided program starts two steps in, with a 3-day streak, one badge, one answered check-in and the coach's members. @param {any} bp @param {any} data */
export function programSeed(bp, data) {
  const P = bp.program;
  const steps = P.units.flatMap((u) => u.steps);
  const me = data.me.customer;
  const others = data.users.filter((u) => u.id !== me && u.id !== data.me.provider);
  const lines = ['Felt strong this week', 'Missed two days, back on track', 'The last step was hard', 'Loving the routine', 'Need help with the task'];
  return {
    progress: { done: steps.slice(0, 2).map((s) => s.id), days: [3, 2, 1].map((k) => Date.now() - k * 86400e3), badges: P.badges.slice(0, 1) },
    checkins: [{ id: 'ci0', userId: me, at: Date.now() - 6 * 86400e3, answers: P.checkin.map((q, i) => ({ q: q.q, a: q.type === 'scale' ? '4' : q.type === 'number' ? String(3 + i) : 'Finding the time' })),
      reply: { by: P.coach, text: 'Great start. Pick a fixed time of day for your steps, it makes the streak easy.', at: Date.now() - 6 * 86400e3 + 3600e3 } }],
    members: (others.length >= 4 ? others.map((u) => u.name) : ['Avi Levi', 'Noa Cohen', 'Yossi Ben-David', 'Maya Katz', 'Lior Adler']).slice(0, 5).map((name, i) => ({ userId: `m${i + 1}`, name, done: Math.min(steps.length, [7, 4, 2, 9, 1][i % 5]), streak: [12, 3, 0, 21, 1][i % 5], last: lines[i % lines.length] })),
    joined: [], addedSteps: {},
  };
}

/** A Developer console starts with requests in its log, two keys and one webhook endpoint with deliveries. @param {any} bp */
export function devSeed(bp) {
  const api = bp.api;
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const statuses = [200, 200, 200, 201, 200, 200, 400, 200, 429, 200, 401, 200, 500, 200];
  const apiLogs = Array.from({ length: 24 }, (_, i) => {
    const e = api.endpoints[i % api.endpoints.length];
    const params = Object.fromEntries(e.params.map((p) => [p.name, p.example]));
    const status = e.method === 'POST' && statuses[i % statuses.length] === 200 ? 201 : statuses[i % statuses.length];
    const path = e.path.replace(/\{(\w+)\}/g, (_, k) => params[k] || k);
    const body = status < 400 ? JSON.stringify(e.response, null, 2) : JSON.stringify({ error: { type: status === 429 ? 'rate_limited' : status === 401 ? 'unauthorized' : status === 500 ? 'server_error' : 'invalid_request', message: status === 429 ? 'Too many requests, slow down' : status === 401 ? 'The API key is not valid' : status === 500 ? 'Something went wrong on our side' : 'A parameter is missing' } }, null, 2);
    return { id: `req_${i}${rnd(9999)}`, method: e.method, path, status, ms: 40 + rnd(400), at: Date.now() - (i * 22 + rnd(20)) * 60e3, params, body, source: pick(['API', 'API', 'SDK']) };
  }).sort((a, b) => b.at - a.at);
  const key = (mode) => `${api.keyPrefix}_${mode}_${Array.from({ length: 24 }, () => 'abcdefghijkmnopqrstuvwxyz0123456789'[rnd(35)]).join('')}`;
  const apiKeys = [{ id: 'key_test', name: 'Sandbox key', secret: key('test'), created: Date.now() - 20 * 86400e3, used: Date.now() - 12 * 60e3 },
    { id: 'key_live', name: 'Production', secret: key('live'), created: Date.now() - 9 * 86400e3, used: Date.now() - 3 * 60e3 }];
  const webhooks = [{ id: 'wh_1', url: `https://hooks.${bp.names.app.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'myapp'}-customer.com/events`, events: api.events.slice(0, 3),
    deliveries: api.events.slice(0, 3).concat(api.events.slice(0, 2)).map((e, i) => ({ id: `evt_${i}`, event: e, status: i === 3 ? 500 : 200, at: Date.now() - (i + 1) * 47 * 60e3 })) }];
  return { apiLogs, apiKeys, webhooks };
}

/** A Data dashboard starts with two alerts (one already triggered) and its sources connected. @param {any} bp */
export function dataSeed(bp) {
  const m = bp.data.metrics;
  const alerts = [
    { id: uid('al'), metric: 0, op: m[0].good === 'down' ? 'above' : 'below', value: Math.round(m[0].typical * (m[0].good === 'down' ? 1.6 : 0.5)), channel: 'email', on: true },
    m[2] ? { id: uid('al'), metric: 2, op: m[2].good === 'down' ? 'above' : 'below', value: Math.round(m[2].typical * (m[2].good === 'down' ? 0.9 : 1.1) * 10) / 10, channel: 'sms', on: true } : null,
  ].filter(Boolean);
  return { alerts, sources: bp.data.sources.map((name, i) => ({ name, connected: true, synced: Date.now() - (i + 1) * 7 * 60e3 })) };
}

/** Demos saved by v0.2 (no Blueprint) are turned into v0.3 demos, keeping their data. @param {any} d */
export function migrateDemo(d) {
  if (!d) return d;
  // 29.12: demos made before questions & answers was a feature get it once (removing it later sticks)
  if (d.v === 3) return d.faqAdded ? d : { ...d, parts: d.parts.includes('f.faq') ? d.parts : [...d.parts, 'f.faq'], faqAdded: true };
  const { blueprint, log } = blueprintFromContent({ names: d.names, roles: d.roles, categories: d.categories, samples: [] }, d.words);
  const main = mainEntity(blueprint);
  const R = roles(main);
  const old = d.data || {};
  const records = { [main.id]: (old.items || []).map((i) => ({
    id: i.id, ownerId: i.providerId, n: i.n, createdAt: i.createdAt, spots: i.spots, unit: i.unit || '', dates: i.dates || [], bring: i.bring || [],
    v: { [R.title.id]: i.title, [R.desc.id]: i.description, [R.price.id]: i.price, [R.place.id]: i.place, [R.cat.id]: i.category } })) };
  const users = (old.users || []).map((u) => ({ id: u.id, name: u.name, side: u.role === 'provider' ? 'provider' : 'customer', bio: u.bio || '' }));
  const images = {};
  for (const [k, v] of Object.entries(d.images || {})) images[k.startsWith('item.') ? `rec.${k.slice(5)}` : k] = v;
  const texts = {};
  for (const [k, v] of Object.entries(d.texts || {})) {
    const m = k.match(/^nav\.(customer|provider)\.(\w+)$/);
    const map = { explore: 'explore', bookings: 'my_bookings', dashboard: 'dashboard', listings: `my_${main.plural.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`, profile: 'profile', saved: 'saved', messages: 'messages', calendar: 'calendar' };
    texts[m ? `nav.${m[1]}.${map[m[2]] || m[2]}` : k] = v;
  }
  return {
    v: 3, id: d.id, idea: d.idea, words: d.words || {}, log, blueprint, base: 'base.marketplace', parts: d.parts || blueprint.features, why: d.why || {},
    texts, images, createdAt: d.createdAt, updatedAt: d.updatedAt, aiCalls: d.aiCalls || 1, changes: d.changes || 0,
    data: { comments: [], reactions: [], runs: [], ...old, users, records, items: undefined },
  };
}

/* ===================================================================== */
/* Reading                                                                */
/* ===================================================================== */

/** @param {any} d @param {string} itemId @param {string|null} dateId @param {any} rec */
export function spotsLeft(d, rec, dateId) {
  const used = d.bookings.filter((b) => b.itemId === rec.id && LIVE.includes(b.status) && (b.dateId || null) === (dateId || null)).reduce((s, b) => s + b.qty, 0);
  return Math.max(0, (rec.spots || 0) - used);
}
/** @param {any} d @param {string[]} ids */
export function ratingOf(d, ids) {
  const r = d.reviews.filter((x) => ids.includes(x.itemId));
  return r.length ? { avg: r.reduce((s, x) => s + x.stars, 0) / r.length, n: r.length } : null;
}
/** Find a record in any entity. @param {any} d @param {string} id */
export function findRecord(d, id) {
  for (const [entity, list] of Object.entries(d.records)) {
    const r = list.find((x) => x.id === id);
    if (r) return { entity, rec: r };
  }
  return null;
}

/* ===================================================================== */
/* Actions: every change to the data goes through here                    */
/* ===================================================================== */

/** A list of the data, made if a demo saved before it existed. @param {any} d @param {string} k */
export const L = (d, k) => d[k] || (d[k] = []);

/** @param {any} ctx  { act, demo } */
export function makeActions(ctx) {
  const { act } = ctx;
  const bp = ctx.demo.blueprint;
  const main = mainEntity(bp);
  const R = roles(main);
  const tl = (rec) => titleOf(main, rec);
  const price = (rec) => Number(R.price ? rec.v[R.price.id] : 0) || 0;
  const rec = (d, id) => (findRecord(d, id) || {}).rec;
  return {
    // ---- records (any entity) ----
    saveRecord: (entityId, form, id, extra) => act((d, t) => {
      const list = d.records[entityId] || (d.records[entityId] = []);
      if (id) { const r = list.find((x) => x.id === id); Object.assign(r.v, form); if (extra) Object.assign(r, extra); return id; }
      const r = { id: uid('r'), ownerId: t.me, createdAt: Date.now(), n: list.length + 1, spots: 6, unit: '', dates: [], bring: [], v: { ...form }, ...(extra || {}) };
      list.unshift(r);
      const e = bp.entities.find((x) => x.id === entityId);
      if (entityId === main.id) for (const f of d.follows.filter((x) => x.providerId === t.me)) t.notify(f.userId, 'follow', `${t.name(t.me)} added "${titleOf(e, r)}"`, { screen: 'record', id: r.id }, `New from ${t.name(t.me)}`);
      return r.id;
    }),
    setValue: (entityId, id, fieldId, value) => act((d, t) => {
      const r = (d.records[entityId] || []).find((x) => x.id === id);
      if (!r) return;
      const before = r.v[fieldId];
      r.v[fieldId] = value;
      const e = bp.entities.find((x) => x.id === entityId);
      const f = e && e.fields.find((x) => x.id === fieldId);
      if (f && f.type === 'person' && value && value !== before) {
        const to = d.users.find((u) => u.name === value);
        if (to) t.notify(to.id, 'task', `${t.name(t.me)} gave you "${titleOf(e, r)}"`, { screen: 'record', id }, `Assigned: ${titleOf(e, r)}`);
      }
    }),
    deleteRecord: (entityId, id) => act((d) => { d.records[entityId] = (d.records[entityId] || []).filter((x) => x.id !== id); }),
    // ---- booking ----
    book: (item, { dateId, qty, note, pay }) => act((d, t) => {
      const b = { id: uid('b'), itemId: item.id, customerId: t.me, dateId: dateId || null, qty, note: note || '', status: 'requested', paid: !!pay, amount: price(item) * qty, createdAt: Date.now() };
      d.bookings.push(b);
      t.notify(item.ownerId, 'booking', `${t.name(t.me)} asked to book ${qty} × "${tl(item)}"${b.note ? ` · note: ${b.note}` : ''}`, { page: 'dashboard' }, `New booking request: ${tl(item)}`);
      d.waitlist = d.waitlist.filter((w) => !(w.itemId === item.id && w.userId === t.me && w.dateId === (dateId || null)));
      return b.id;
    }),
    decide: (b, ok) => act((d, t) => {
      const x = d.bookings.find((y) => y.id === b.id);
      x.status = ok ? 'confirmed' : 'declined';
      if (!ok && x.paid) x.refunded = true;
      const item = rec(d, x.itemId);
      t.notify(x.customerId, 'booking', ok ? `Your booking for "${tl(item)}" is confirmed` : `Your booking for "${tl(item)}" was declined${x.refunded ? ' · refunded' : ''}`,
        { page: 'my_bookings' }, ok ? `Confirmed: ${tl(item)}` : `Declined: ${tl(item)}`);
      if (!ok) t.freeSpot(x);
    }),
    cancel: (b) => act((d, t) => {
      const x = d.bookings.find((y) => y.id === b.id);
      x.status = 'cancelled';
      if (x.paid) x.refunded = true;
      const item = rec(d, x.itemId);
      t.notify(item.ownerId, 'booking', `${t.name(x.customerId)} cancelled "${tl(item)}"`, { page: 'dashboard' }, `Cancelled: ${tl(item)}`);
      t.freeSpot(x);
    }),
    complete: (b) => act((d, t) => {
      const x = d.bookings.find((y) => y.id === b.id);
      x.status = 'completed';
      const item = rec(d, x.itemId);
      if (t.has('f.reviews')) t.notify(x.customerId, 'review', `How was "${tl(item)}"? Leave a review`, { page: 'my_bookings' }, `Rate ${tl(item)}`);
    }),
    joinWaitlist: (item, dateId) => act((d, t) => {
      d.waitlist.push({ id: uid('w'), itemId: item.id, dateId: dateId || null, userId: t.me, createdAt: Date.now() });
      t.notify(item.ownerId, 'booking', `${t.name(t.me)} joined the waitlist for "${tl(item)}"`, { page: 'dashboard' }, 'Waitlist');
    }),
    leaveWaitlist: (w) => act((d) => { d.waitlist = d.waitlist.filter((x) => x.id !== w.id); }),
    // ---- social ----
    toggleFav: (itemId) => act((d, t) => {
      const i = d.favs.findIndex((f) => f.userId === t.me && f.itemId === itemId);
      if (i >= 0) d.favs.splice(i, 1); else d.favs.push({ userId: t.me, itemId });
    }),
    review: (b, stars, text) => act((d, t) => {
      const item = rec(d, b.itemId);
      d.reviews.unshift({ id: uid('rv'), itemId: b.itemId, bookingId: b.id, authorId: t.me, stars, text, createdAt: Date.now() });
      t.notify(item.ownerId, 'review', `${t.name(t.me)} rated "${tl(item)}" ${stars}★`, { screen: 'record', id: item.id }, `New review: ${stars}★`);
    }),
    ask: (item, text) => act((d, t) => {
      d.questions.unshift({ id: uid('q'), itemId: item.id, authorId: t.me, text, answer: '', createdAt: Date.now() });
      t.notify(item.ownerId, 'message', `${t.name(t.me)} asked about "${tl(item)}"`, { screen: 'record', id: item.id }, `New question: ${tl(item)}`);
    }),
    answer: (q, text) => act((d, t) => {
      const x = d.questions.find((y) => y.id === q.id);
      x.answer = text;
      const item = rec(d, x.itemId);
      t.notify(x.authorId, 'message', `${t.name(t.me)} answered your question on "${tl(item)}"`, { screen: 'record', id: item.id }, `Answer: ${tl(item)}`);
    }),
    comment: (recId, text) => act((d, t) => {
      const found = findRecord(d, recId);
      d.comments.push({ id: uid('c'), recId, authorId: t.me, text, createdAt: Date.now() });
      if (found) {
        const e = bp.entities.find((x) => x.id === found.entity);
        t.notify(found.rec.ownerId, 'message', `${t.name(t.me)} commented on "${titleOf(e, found.rec)}"`, { screen: 'record', id: recId }, 'New comment', text);
      }
    }),
    react: (recId) => act((d, t) => {
      const i = d.reactions.findIndex((r) => r.recId === recId && r.userId === t.me);
      if (i >= 0) { d.reactions.splice(i, 1); return; }
      d.reactions.push({ recId, userId: t.me });
      const found = findRecord(d, recId);
      if (found) t.notify(found.rec.ownerId, 'follow', `${t.name(t.me)} liked your post`, { screen: 'record', id: recId }, 'New like');
    }),
    follow: (providerId) => act((d, t) => {
      const i = d.follows.findIndex((f) => f.userId === t.me && f.providerId === providerId);
      if (i >= 0) d.follows.splice(i, 1);
      else { d.follows.push({ userId: t.me, providerId }); t.notify(providerId, 'follow', `${t.name(t.me)} started following you`, { page: 'profile' }, 'New follower'); }
    }),
    // ---- messages ----
    openThread: (a, b, itemId) => act((d) => {
      let th = d.threads.find((x) => (x.customerId === a && x.providerId === b) || (x.customerId === b && x.providerId === a));
      if (!th) { th = { id: uid('t'), customerId: a, providerId: b, itemId }; d.threads.push(th); }
      return th.id;
    }),
    send: (threadId, text) => act((d, t) => {
      const th = d.threads.find((x) => x.id === threadId);
      d.messages.push({ id: uid('m'), threadId, fromId: t.me, text, createdAt: Date.now(), readBy: [t.me] });
      const to = th.customerId === t.me ? th.providerId : th.customerId;
      t.notify(to, 'message', `New message from ${t.name(t.me)}`, { page: 'messages', id: threadId }, `Message from ${t.name(t.me)}`, text);
    }),
    readThread: (threadId) => act((d, t) => { for (const m of d.messages) if (m.threadId === threadId && !m.readBy.includes(t.me)) m.readBy.push(t.me); }),
    // ---- notifications and accounts ----
    readNotes: () => act((d, t) => { for (const n of d.notes) if (n.userId === t.me) n.read = true; }),
    setNoteSetting: (key, on) => act((d, t) => { d.settings[t.me] = { ...(d.settings[t.me] || {}), [key]: on }; }),
    switchUser: (side, id) => act((d) => { d.me[side] = id; }),
    signUp: (name, side) => act((d) => { const u = { id: uid('u'), name, side, bio: '' }; d.users.push(u); d.me[side] = u.id; return u.id; }),
    saveProfile: (form) => act((d, t) => { Object.assign(d.users.find((u) => u.id === t.me), form); }),
    // ---- v0.3 features (phase 3) ----
    remind: (recId, at, text) => act((d, t) => {
      const r = { id: uid('rm'), recId, userId: t.me, at, text, done: false, sent: false, createdAt: Date.now() };
      L(d, 'reminders').push(r);
      if (at && at <= new Date().toISOString().slice(0, 16)) { r.sent = true; t.notify(t.me, 'task', `Reminder: ${text}`, recId ? { screen: 'record', id: recId } : { page: 'dashboard' }, `Reminder: ${text}`, text, true); }
    }),
    fireReminder: (id) => act((d, t) => {
      const r = L(d, 'reminders').find((x) => x.id === id);
      if (!r) return;
      r.sent = true;
      t.notify(r.userId, 'task', `Reminder: ${r.text}`, r.recId ? { screen: 'record', id: r.recId } : { page: 'dashboard' }, `Reminder: ${r.text}`, r.text, true);
    }),
    doneReminder: (id) => act((d) => { const r = L(d, 'reminders').find((x) => x.id === id); if (r) r.done = !r.done; }),
    addLedger: (text, amount, dir) => act((d, t) => { L(d, 'ledger').unshift({ id: uid('lg'), userId: t.me, text, amount: Number(amount) || 0, dir, createdAt: Date.now() }); }),
    removeLedger: (id) => act((d) => { d.ledger = L(d, 'ledger').filter((x) => x.id !== id); }),
    addSplit: (text, amount, paidBy, among) => act((d, t) => {
      L(d, 'splits').unshift({ id: uid('sp'), text, amount: Number(amount) || 0, paidBy, among, settled: [], createdAt: Date.now() });
      for (const u of among) if (u !== paidBy) t.notify(u, 'task', `${t.name(paidBy)} paid "${text}". Your share is $${((Number(amount) || 0) / among.length).toFixed(2)}`, { page: 'dashboard' }, 'New shared cost');
    }),
    settle: (from, to) => act((d, t) => {
      for (const s of L(d, 'splits')) if (s.paidBy === to && s.among.includes(from) && !s.settled.includes(from)) s.settled.push(from);
      t.notify(to, 'task', `${t.name(from)} settled up with you`, { page: 'dashboard' }, 'Settled up');
    }),
    toggleLesson: (recId, idx) => act((d, t) => {
      const P = L(d, 'progress');
      const i = P.findIndex((x) => x.recId === recId && x.idx === idx && x.userId === t.me);
      if (i >= 0) P.splice(i, 1); else P.push({ recId, idx, userId: t.me });
    }),
    setLessons: (recId, lessons) => act((d) => { const f = findRecord(d, recId); if (f) f.rec.lessons = lessons; }),
    order: (item, qty, pay) => act((d, t) => {
      const o = { id: uid('o'), itemId: item.id, customerId: t.me, qty, amount: price(item) * qty, paid: !!pay, status: 'placed', createdAt: Date.now() };
      L(d, 'orders').unshift(o);
      t.notify(item.ownerId, 'booking', `${t.name(t.me)} ordered ${qty} × "${tl(item)}"`, { page: 'orders' }, `New order: ${tl(item)}`);
      return o.id;
    }),
    advanceOrder: (id) => act((d, t) => {
      const o = L(d, 'orders').find((x) => x.id === id);
      if (!o) return;
      o.status = o.status === 'placed' ? 'shipped' : 'delivered';
      const item = rec(d, o.itemId);
      t.notify(o.customerId, 'booking', `Your order "${item ? tl(item) : ''}" is ${o.status}`, { page: 'orders' }, `Order ${o.status}`);
    }),
    addToCart: (itemId) => act((d, t) => {
      const C = L(d, 'cart');
      const x = C.find((c) => c.userId === t.me && c.itemId === itemId);
      if (x) x.qty += 1; else C.push({ userId: t.me, itemId, qty: 1 });
    }),
    setCartQty: (itemId, qty) => act((d, t) => {
      d.cart = L(d, 'cart').map((c) => (c.userId === t.me && c.itemId === itemId ? { ...c, qty } : c)).filter((c) => c.qty > 0);
    }),
    checkoutCart: (pay) => act((d, t) => {
      const mine = L(d, 'cart').filter((c) => c.userId === t.me);
      for (const c of mine) {
        const item = rec(d, c.itemId);
        if (!item) continue;
        L(d, 'orders').unshift({ id: uid('o'), itemId: item.id, customerId: t.me, qty: c.qty, amount: price(item) * c.qty, paid: !!pay, status: 'placed', createdAt: Date.now() });
        t.notify(item.ownerId, 'booking', `${t.name(t.me)} ordered ${c.qty} × "${tl(item)}"`, { page: 'orders' }, `New order: ${tl(item)}`);
      }
      d.cart = L(d, 'cart').filter((c) => c.userId !== t.me);
      return mine.length;
    }),
    apply: (item, text) => act((d, t) => {
      L(d, 'applications').unshift({ id: uid('ap'), itemId: item.id, userId: t.me, text, status: 'sent', createdAt: Date.now() });
      t.notify(item.ownerId, 'booking', `${t.name(t.me)} applied to "${tl(item)}"`, { page: 'applications' }, `New application: ${tl(item)}`, text);
    }),
    decideApplication: (id, ok) => act((d, t) => {
      const a = L(d, 'applications').find((x) => x.id === id);
      if (!a) return;
      a.status = ok ? 'accepted' : 'declined';
      const item = rec(d, a.itemId);
      t.notify(a.userId, 'booking', `Your application to "${item ? tl(item) : ''}" was ${a.status}`, { page: 'applications' }, `Application ${a.status}`);
    }),
    swipe: (targetId, like) => act((d, t) => {
      const M = L(d, 'matches');
      M.push({ userId: t.me, targetId, like });
      // in a demo the other side answers at once: people with an even place in the list say yes
      const pool = [...d.users.map((u) => u.id), ...Object.values(d.records).flat().map((r) => r.id)];
      const yes = like && pool.indexOf(targetId) % 2 === 0;
      if (yes) {
        const m = M[M.length - 1];
        m.mutual = true;
        const other = d.users.find((u) => u.id === targetId) || d.users.find((u) => u.id === (rec(d, targetId) || {}).ownerId);
        if (other) t.notify(other.id, 'follow', `You matched with ${t.name(t.me)}`, { page: 'matches' }, 'New match');
      }
      return yes;
    }),
    subscribe: (plan, pay) => act((d, t) => {
      d.subs = L(d, 'subs').filter((s) => s.userId !== t.me);
      if (plan) d.subs.push({ userId: t.me, plan, paid: !!pay, since: Date.now() });
    }),
    askApproval: (entityId, id) => act((d, t) => {
      const r = (d.records[entityId] || []).find((x) => x.id === id);
      if (!r) return;
      r.approval = 'waiting';
      const e = bp.entities.find((x) => x.id === entityId);
      for (const u of d.users.filter((x) => x.side === 'provider')) t.notify(u.id, 'task', `${t.name(t.me)} asks to approve "${titleOf(e, r)}"`, { page: 'approvals' }, 'Approval needed');
    }),
    decideApproval: (entityId, id, ok) => act((d, t) => {
      const r = (d.records[entityId] || []).find((x) => x.id === id);
      if (!r) return;
      r.approval = ok ? 'approved' : 'rejected';
      const e = bp.entities.find((x) => x.id === entityId);
      t.notify(r.ownerId, 'task', `"${titleOf(e, r)}" was ${r.approval}`, { screen: 'record', id }, `Approval: ${r.approval}`);
    }),
    // ---- AI tool ----
    saveRun: (input, result) => act((d, t) => {
      const list = d.records.run || (d.records.run = []);
      const r = { id: uid('r'), ownerId: t.me, createdAt: Date.now(), n: list.length + 1, spots: 0, unit: '', dates: [], bring: [],
        v: { title: String(input).slice(0, 60), input, result, created: new Date().toISOString().slice(0, 10) } };
      list.unshift(r);
      t.notify(t.me, 'ai', 'Your result is ready', { screen: 'record', id: r.id }, 'Result ready', String(result).slice(0, 200), true);
      return r.id;
    }),
  };
}

/**
 * The tools every action gets: who I am, names, and notify (in-app note, and email or SMS to the Outbox when those modules are on).
 * @param {any} x the demo being changed  @param {string} side
 */
export function tools(x, side) {
  const D = x.data;
  const hasX = (id) => x.parts.includes(id);
  const name = (id) => (D.users.find((u) => u.id === id) || {}).name || 'Someone';
  const t = {
    me: D.me[side], name, has: hasX,
    notify(userId, type, text, link, subject, body, self) {
      if (!userId || (userId === D.me[side] && !self)) return;
      const s = D.settings[userId] || {};
      if (s[type] === false) return;
      if (hasX('f.notifications')) D.notes.push({ id: uid('n'), userId, type, text, link: link || { page: 'home' }, read: false, createdAt: Date.now() });
      const who = name(userId);
      const app = x.texts['app.name'] || x.blueprint.names.app;
      if (hasX('mod.email')) D.outbox.unshift({ id: uid('o'), channel: 'email', userId, to: `${who.toLowerCase().replace(/\W/g, '')}@example.com`, subject: subject || text, body: `Hi ${who},\n\n${body || text}`, link: link || null, read: false, createdAt: Date.now() });
      if (hasX('mod.sms')) D.outbox.unshift({ id: uid('o'), channel: 'sms', userId, to: who, subject: '', body: `${app}: ${text}`, link: link || null, read: false, createdAt: Date.now() });
    },
    freeSpot(b) {
      if (!hasX('f.capacity')) return;
      const w = D.waitlist.filter((y) => y.itemId === b.itemId && (y.dateId || null) === (b.dateId || null)).sort((a, c) => a.createdAt - c.createdAt)[0];
      const item = (findRecord(D, b.itemId) || {}).rec;
      if (w && item) t.notify(w.userId, 'booking', `A spot opened for "${titleOf(mainEntity(x.blueprint), item)}". Book it now`, { screen: 'record', id: item.id }, 'A spot opened');
    },
  };
  return t;
}

/* ===================================================================== */
/* Where to show a feature right after it is added (approved 22.12)       */
/* ===================================================================== */

const FEATURE_PAGE = { 'f.favorites': 'saved', 'f.calendar': 'calendar', 'f.messages': 'messages', 'f.cart': 'cart', 'f.order': 'orders',
  'f.apply': 'applications', 'f.match': 'matches', 'f.subscriptions': 'pricing', 'f.approval': 'approvals', 'f.community': 'community' };
const ON_DASHBOARD = ['f.reminders', 'f.ledger', 'f.split', 'f.stats'];
const ON_LIST = ['f.search', 'f.categories', 'f.follow', 'f.export'];
const ON_FEED = ['f.posts', 'f.reactions'];

/**
 * The side and the place where a just-added feature can be seen. null = nothing to move to (a module).
 * @param {any} demo @param {string} f @param {string} side
 */
export function focusTarget(demo, f, side) {
  if (f === 'mod.email' || f === 'mod.sms') return { side, link: { screen: 'inbox', tab: f === 'mod.sms' ? 'sms' : 'email' } };
  if (f.startsWith('mod.')) return null;
  if (f.startsWith('c.') || f.startsWith('s.')) { const p = pagesFor(demo, side).find((x) => x.feature === f); return p ? { side, link: { page: p.id } } : null; }
  const sides = [side, ...sidesOf(demo.blueprint).filter((s) => s !== side)];
  const find = (test) => { for (const s of sides) { const p = pagesFor(demo, s).find(test); if (p) return { side: s, link: { page: p.id } }; } return null; };
  if (f === 'f.faq') return { side: 'customer', link: { screen: 'home', at: 'faq' } };
  if (f === 'f.notifications') return { side, link: { screen: 'notifications' } };
  if (FEATURE_PAGE[f]) { const t = find((p) => p.id === FEATURE_PAGE[f]) || find((p) => p.sections.some((x) => x.type === (f === 'f.messages' ? 'conversation' : f === 'f.calendar' ? 'calendar' : '-'))); if (t) return t; }
  if (ON_DASHBOARD.includes(f)) { const t = find((p) => p.id === 'dashboard'); if (t) return t; }
  if (f === 'f.follow' && demo.blueprint.base === 'base.community') { const u = demo.data.users.find((x) => x.id !== demo.data.me[side]); if (u) return { side, link: { screen: 'person', id: u.id } }; }
  if (['f.generate', 'f.presets', 'f.confirm'].includes(f)) { const t = find((p) => p.sections.some((x) => x.type === 'generate')); if (t) return t; }
  if (f === 'f.history') { const t = find((p) => p.id === 'dashboard'); if (t) return t; }
  if (ON_FEED.includes(f)) { const t = find((p) => p.sections.some((x) => x.type === 'feed')); if (t) return t; }
  if (ON_LIST.includes(f)) { const t = find((p) => p.sections.some((x) => x.type === 'collection' && x.scope === 'all' && x.entity !== '@booking')) || find((p) => p.sections.some((x) => x.type === 'collection' && x.entity !== '@booking')); if (t) return t; }
  const main = mainEntity(demo.blueprint);
  const me = demo.data.me.customer;
  const booked = new Set((demo.data.bookings || []).filter((b) => b.customerId === me && b.status !== 'cancelled').map((b) => b.itemId));
  const recs = (demo.data.records[main.id] || []).filter((r) => demo.blueprint.base !== 'base.marketplace' || r.ownerId !== me);
  // a record the user has not booked yet, so the booking box (where many features show) is open
  const first = recs.find((r) => !booked.has(r.id)) || recs[0];
  if (first) return { side: demo.blueprint.base === 'base.marketplace' && side === 'provider' && !['f.course', 'f.checklist'].includes(f) ? 'customer' : side, link: { screen: 'record', id: first.id } };
  return null;
}

/* ===================================================================== */
/* Which features the panel offers (23.12)                                */
/* A feature is offered only if it fits THIS idea and has a place on the  */
/* screen in this demo. Founder: "every feature shown must change the     */
/* demo; a feature that does not fit the idea must not be offered".       */
/* ===================================================================== */

/** Can this feature show something in this demo? @param {any} demo @param {string} id */
export function canShow(demo, id) {
  const bp = demo.blueprint;
  const market = bp.base === 'base.marketplace';
  const R = roles(mainEntity(bp));
  const lists = bp.pages.some((p) => p.sections.some((s) => s.type === 'collection' && s.entity !== '@booking' && (s.scope === 'all' || !market)));
  switch (id) {
    case 'f.categories': return !!R.cat && lists;
    case 'f.calendar': return market || !!R.date;
    case 'f.stats': return market || !!(R.status || R.cat);
    case 'f.search': return lists;
    case 'f.export': return bp.base === 'base.ai' || (!market && lists);
    case 'f.follow': return market || bp.base === 'base.community';
    case 'f.confirm': return bp.base === 'base.ai' && (bp.form === 'agent' || (bp.ai && bp.ai.form === 'agent'));
    case 'f.assign': return !!R.person;
    case 'f.images': return !R.image;
    default: return true;
  }
}

const has = (bp, re) => re.test(bp.entities.map((e) => `${e.name} ${e.plural}`).join(' ') + ' ' + (bp.names.app || ''));
/** Rules used when the AI gave no "offer" list. @param {any} demo @param {string} id */
export function fitsByRules(demo, id) {
  const bp = demo.blueprint;
  const w = demo.words || {};
  const jobs = w.jobs || [], traits = w.traits || [];
  const R = roles(mainEntity(bp));
  const market = bp.base === 'base.marketplace';
  switch (id) {
    case 'f.payment': case 'f.receipts': return !!R.price || traits.includes('trait.paid');
    case 'f.capacity': return traits.includes('trait.limited') || bp.entities.some((e) => e.fields.some((f) => /spot|seat|capacity|guest/i.test(f.name)));
    case 'f.checklist': return traits.includes('trait.active_participation');
    case 'f.course': return jobs.includes('job.learn') || has(bp, /course|lesson|class|workshop|lecture|tutor/i);
    case 'f.apply': return has(bp, /job|role|position|gig|volunteer|intern|candidate|hire/i);
    case 'f.match': return bp.base === 'base.community' || jobs.includes('job.find') || has(bp, /match|partner|mentor|date|buddy/i);
    case 'f.order': case 'f.cart': return market && (jobs.includes('job.sell') || has(bp, /product|shop|store|item|food|meal|design|print|gift/i));
    case 'f.ledger': return !!R.price || jobs.includes('job.track') && has(bp, /money|budget|expense|income|finance/i);
    case 'f.split': return !!R.price;
    case 'f.reminders': return !!R.date || jobs.includes('job.book') || bp.base === 'base.personal';
    case 'f.generate': return jobs.includes('job.create') || jobs.includes('job.automate');
    case 'f.approval': return bp.base === 'base.team';
    case 'f.calendar': return market ? jobs.includes('job.book') || traits.includes('trait.time_bound') : !!R.date;
    case 'f.note': return market;
    default: return true;
  }
}

const ALWAYS = ['f.faq', 'f.subscriptions', 'f.community', 'mod.email', 'mod.sms'];
/** The final answer for the panel. @param {any} demo @param {string} id */
export function offered(demo, id) {
  if (!IMPLEMENTED.has(id) || !canShow(demo, id)) return false;
  if (demo.parts.includes(id) || ALWAYS.includes(id)) return true;
  const list = demo.blueprint.offer;
  return Array.isArray(list) ? list.includes(id) : fitsByRules(demo, id);
}
