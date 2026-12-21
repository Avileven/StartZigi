// @ts-check
// StartZig Language - Content of a demo v0.2
// Created: 2026-12-21
// Target path in the project: src/engine/library/content.js
//
// Cleans the names, categories and sample listings that come with the one AI answer,
// and builds the starting data of a Marketplace demo from them. No AI here.

const str = (v, n = 80) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const int = (v, d) => (Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : d);

export function normalizeContent(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const names = r.names || {};
  const roles = r.roles || {};
  let categories = (Array.isArray(r.categories) ? r.categories : []).map((c) => str(c, 30)).filter(Boolean).slice(0, 5);
  const samples = (Array.isArray(r.samples) ? r.samples : []).slice(0, 8).map((s) => ({
    title: str(s && s.title, 60) || 'Untitled',
    description: str(s && s.description, 200),
    price: int(s && s.price, 0),
    unit: str(s && s.unit, 20),
    place: str(s && (s.place || s.location), 40),
    category: str(s && s.category, 30),
    provider: str(s && s.provider, 30) || 'Maya',
    spots: int(s && (s.spots || s.seats), 6) || 6,
    dates: (Array.isArray(s && s.dates) ? s.dates : []).map((d) => str(d, 30)).filter(Boolean).slice(0, 4),
    bring: (Array.isArray(s && s.bring) ? s.bring : []).map((d) => str(d, 40)).filter(Boolean).slice(0, 5),
  }));
  if (!categories.length) categories = [...new Set(samples.map((s) => s.category).filter(Boolean))].slice(0, 5);
  if (!categories.length) categories = ['General'];
  for (const s of samples) if (!categories.includes(s.category)) s.category = categories[0];
  return {
    names: {
      app: str(names.app, 30) || 'My Marketplace',
      item: str(names.item, 30) || 'Listing',
      items: str(names.items, 30) || 'Listings',
      action: str(names.action, 30) || 'Book',
    },
    roles: { provider: str(roles.provider, 20) || 'Provider', customer: str(roles.consumer || roles.customer, 20) || 'Customer' },
    categories,
    samples,
  };
}

let seq = 0;
export const uid = (p) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** Starting data: providers from the samples, two customers, the listings. */
export function seedData(content) {
  const users = [];
  const byName = {};
  for (const s of content.samples) {
    if (!byName[s.provider]) {
      const u = { id: uid('u'), name: s.provider, role: 'provider', bio: `${content.roles.provider} on ${content.names.app}` };
      byName[s.provider] = u.id; users.push(u);
    }
  }
  if (!users.length) { const u = { id: uid('u'), name: 'Maya', role: 'provider', bio: '' }; byName.Maya = u.id; users.push(u); }
  users.push({ id: uid('u'), name: 'Dana', role: 'customer', bio: '' }, { id: uid('u'), name: 'Avi', role: 'customer', bio: '' });
  const items = content.samples.map((s, n) => ({
    id: uid('i'), title: s.title, description: s.description, price: s.price, unit: s.unit, place: s.place, category: s.category,
    providerId: byName[s.provider] || users[0].id, spots: s.spots,
    dates: (s.dates.length ? s.dates : ['Thu 19:00', 'Sat 11:00']).map((label) => ({ id: uid('d'), label })),
    bring: s.bring, n: n + 1, createdAt: Date.now() - (content.samples.length - n) * 3600e3,
  }));
  // A little history so every screen has something in it.
  const dana = users.find((u) => u.name === 'Dana');
  const avi = users.find((u) => u.name === 'Avi');
  const bookings = [];
  const reviews = [];
  if (items[1]) bookings.push({ id: uid('b'), itemId: items[1].id, customerId: avi.id, dateId: items[1].dates[0].id, qty: 2, note: '', status: 'requested', paid: false, amount: items[1].price * 2, createdAt: Date.now() - 7200e3 });
  if (items[2]) {
    const b = { id: uid('b'), itemId: items[2].id, customerId: avi.id, dateId: items[2].dates[0].id, qty: 1, note: '', status: 'completed', paid: false, amount: items[2].price, createdAt: Date.now() - 86400e3 * 5 };
    bookings.push(b);
    reviews.push({ id: uid('r'), itemId: items[2].id, bookingId: b.id, authorId: avi.id, stars: 5, text: 'Great experience, would book again.', createdAt: Date.now() - 86400e3 * 4 });
  }
  return {
    users, items, bookings, reviews, favs: [], follows: [], questions: [], threads: [], messages: [], notes: [], outbox: [], waitlist: [],
    settings: {}, me: { customer: dana.id, provider: users[0].id },
  };
}
