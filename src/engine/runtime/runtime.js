// @ts-check
// StartZig Language - Runtime v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/runtime/runtime.js
//
// Runs a demo in the browser: records, simulated users, events, actions.
// Data is kept in IndexedDB (Dexie), per demo. Removing a capability never deletes its records,
// so adding it back brings the data back. No AI is used here.

/** @typedef {import('../model/types').ApplicationModel} ApplicationModel */
/** @typedef {{ id: string, entity: string, [k: string]: any }} Rec */

let dbPromise = null;
async function getDb() {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = import('dexie').then(({ default: Dexie }) => {
      const db = new Dexie('startzig_lab');
      db.version(1).stores({ records: 'key, demo, [demo+entity]', models: 'id' });
      return db;
    }).catch(() => null);
  }
  return dbPromise;
}

/** Save and load models locally (Supabase saving comes after its table is approved). */
export async function saveModelLocal(model) {
  const db = await getDb();
  if (db) await db.table('models').put({ id: 'last', model, savedAt: Date.now() });
}
export async function loadModelLocal() {
  const db = await getDb();
  if (!db) return null;
  const row = await db.table('models').get('last');
  return row ? row.model : null;
}

export class DemoRuntime {
  /** @param {ApplicationModel} model @param {Object<string, any>} impls capability implementations */
  constructor(model, impls) {
    this.model = model;
    this.impls = impls;
    this.demo = model.application.id;
    /** @type {Map<string, Rec>} */
    this.records = new Map();
    this.currentUserId = '';
    this.version = 0;
    /** @type {Set<() => void>} */
    this.listeners = new Set();
    /** @type {{ at: number, text: string }[]} */
    this.log = [];
  }

  /** @param {ApplicationModel} model */
  setModel(model) { this.model = model; this.bump(); }

  /** Load stored records, or seed from the model's samples. */
  async open() {
    const db = await getDb();
    if (db) {
      const rows = await db.table('records').where('demo').equals(this.demo).toArray();
      for (const r of rows) this.records.set(r.data.id, r.data);
    }
    if (!this.all('user').length) await this.seed();
    const firstConsumer = this.all('user').find((u) => u.role === 'consumer');
    this.currentUserId = (firstConsumer || this.all('user')[0]).id;
    this.bump();
  }

  async seed() {
    const s = this.model.samples.length ? this.model.samples : [{ title: 'First item', seats: 8, taken: 2 }, { title: 'Second item', seats: 6, taken: 6 }];
    const providerNames = [...new Set(s.map((x) => x.provider).filter(Boolean))];
    if (!providerNames.length) providerNames.push('Maya');
    let n = 0;
    const providerIds = {};
    for (const name of providerNames) { const id = 'u' + ++n; providerIds[name] = id; await this.put({ id, entity: 'user', name, role: 'provider' }); }
    await this.put({ id: 'u' + ++n, entity: 'user', name: 'Dana', role: 'consumer' });
    await this.put({ id: 'u' + ++n, entity: 'user', name: 'Avi', role: 'consumer' });
    for (const [i, x] of s.entries()) {
      await this.put({ id: 's' + i, entity: this.model.application.primaryEntity, title: x.title, when: x.when || '', place: x.place || '',
        price: x.price || '', seats: x.seats || 8, seededTaken: Math.min(x.taken || 0, x.seats || 8), level: x.level || '',
        providerId: providerIds[x.provider] || 'u1', createdBy: providerIds[x.provider] || 'u1' });
      if (x.checklist && x.checklist.length) await this.put({ id: 'c' + i, entity: 'checklist', itemId: 's' + i, items: x.checklist });
    }
  }

  async reset() {
    const db = await getDb();
    if (db) await db.table('records').where('demo').equals(this.demo).delete();
    this.records.clear();
    this.log = [];
    await this.open();
  }

  /** @param {Rec} rec */
  async put(rec) {
    this.records.set(rec.id, rec);
    const db = await getDb();
    if (db) await db.table('records').put({ key: this.demo + ':' + rec.id, demo: this.demo, entity: rec.entity, data: rec });
    this.bump();
    return rec;
  }

  /** @param {string} id */
  async remove(id) {
    this.records.delete(id);
    const db = await getDb();
    if (db) await db.table('records').delete(this.demo + ':' + id);
    this.bump();
  }

  /** @param {string} entity @param {(r: Rec) => boolean} [pred] @returns {Rec[]} */
  all(entity, pred) {
    const out = [];
    for (const r of this.records.values()) if (r.entity === entity && (!pred || pred(r))) out.push(r);
    return out;
  }
  /** @param {string} id */
  get(id) { return this.records.get(id); }
  me() { return this.records.get(this.currentUserId); }
  /** @param {string} id */
  setUser(id) { this.currentUserId = id; this.bump(); }
  /** @param {string} capId */
  has(capId) { return !!this.model.capabilities[capId]; }
  /** @param {string} prefix */
  newId(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /**
   * Run an action of an installed capability. Rules are checked inside the action.
   * @param {string} capId @param {string} action @param {any} args
   * @returns {Promise<{ ok: boolean, error?: string }>}
   */
  async act(capId, action, args) {
    if (!this.has(capId)) return { ok: false, error: 'This feature is not in the app' };
    const impl = this.impls[capId];
    const fn = impl && impl.actions && impl.actions[action];
    if (!fn) return { ok: false, error: `Unknown action ${action}` };
    try {
      const res = await fn(this, args || {});
      return res || { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  }

  /** Publish an event to every installed capability that listens to it. @param {string} name @param {any} payload */
  async emit(name, payload) {
    this.log.unshift({ at: Date.now(), text: name });
    for (const capId of Object.keys(this.model.capabilities)) {
      const impl = this.impls[capId];
      const h = impl && impl.on && impl.on[name];
      if (h) await h(this, payload);
    }
    this.bump();
  }

  /** @param {() => void} fn */
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  bump() { this.version++; for (const fn of this.listeners) fn(); }
}
