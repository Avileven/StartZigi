// ============================================================
// FILE DESTINATION: app/api/_ai/zigs.js  (NEW file)
// Created: 2027-01-01 (founder approved 1.1.2027: "everything is free, except Pro")
//
// FREE, with no counter: building a demo, editing, the library, directions, versions, history, sharing, feedback.
//   Only a quiet limit against abuse: BUILDS_A_DAY AI build calls a day (per account, or per network for guests).
// PRO (counted in Zigs): the AI builds something that is not in the library - a feature asked for in words,
//   "Try it" on an AI idea that is not in the library, and changing a screen the AI built.
//   A Zig is taken only when the AI built it. If the AI fails, nothing is taken.
//   A free account gets FREE_ZIGS a month to taste it. A Pro account gets PRO_ZIGS a month.
// Owners (OWNER_EMAILS) have no limits.
// All the numbers are here, in one place. Change them here only.
// Needs the table lab_zigs (the SQL of 1.1.2027). Until it exists: builds are not limited, Pro answers "not available".
// ============================================================
import crypto from "crypto";
import { db, OWNERS } from "./common.js";

export const ZIGS = {
  freeZigs: 3,        // a free account, every month (a taste of Pro)
  proZigs: 100,       // a Pro account, every month
  buildsADay: 25,     // AI build calls a day (about 20 demos; a build that is read badly asks twice)
  openDemos: 5,       // demos kept at the same time; the versions of one demo count as one
  plans: [
    { id: "pro_1m", name: "Pro monthly", price: "$8", per: "a month" },
    { id: "pro_3m", name: "Pro 3 months", price: "$18", per: "every 3 months", note: "Save 25%" },
  ],
};

const monthNow = () => new Date().toISOString().slice(0, 7);  // "2027-01" (UTC)
const dayNow = () => new Date().toISOString().slice(0, 10);   // "2027-01-01" (UTC)
const nextMonth = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString(); };

export const isOwner = (user) => !!(user && OWNERS.includes(user.email));
const whoOf = (user) => `user:${user.id}`;
// a guest: the network, hashed, so no address is kept
export function guestOf(req) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY || "startzig";
  return "ip:" + crypto.createHash("sha256").update(salt + "|" + ip).digest("hex").slice(0, 24);
}

async function rowOf(who) {
  const r = await db(`lab_zigs?who=eq.${encodeURIComponent(who)}&select=*`);
  if (!r.ok || !Array.isArray(r.data)) return { ok: false };
  return { ok: true, row: r.data[0] || null };
}

/** What the person sees: { plan: "free"|"pro"|"owner"|"guest", left, limit, renews } */
export function stateOf(row, user) {
  if (!user) return { plan: "guest", left: 0, limit: ZIGS.freeZigs, renews: nextMonth() };
  if (isOwner(user)) return { plan: "owner", left: null, limit: null, renews: null };
  const pro = !!(row && row.plan === "pro" && (!row.plan_until || Date.parse(row.plan_until) > Date.now()));
  const limit = pro ? ZIGS.proZigs : ZIGS.freeZigs;
  const used = row && row.month === monthNow() ? Number(row.used) || 0 : 0;
  return { plan: pro ? "pro" : "free", left: Math.max(0, limit - used), limit, renews: nextMonth() };
}

export async function zigsOf(user) {
  if (!user || isOwner(user)) return { ok: true, state: stateOf(null, user) };
  const r = await rowOf(whoOf(user));
  if (!r.ok) return { ok: false, error: "NO_TABLE" };
  return { ok: true, state: stateOf(r.row, user), row: r.row };
}

// one change to a row, only if nobody changed it in between (two tabs at once cannot both spend the last Zig)
async function swap(who, row, change) {
  const stamp = { ...change, updated_at: new Date().toISOString() };
  if (!row) {
    const add = await db("lab_zigs", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ who, month: monthNow(), used: 0, day: dayNow(), builds: 0, ...stamp }) });
    return add.ok;
  }
  const r = await db(`lab_zigs?who=eq.${encodeURIComponent(who)}&updated_at=eq.${encodeURIComponent(row.updated_at)}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(stamp) });
  return r.ok && Array.isArray(r.data) && r.data.length === 1;
}

/** Spends one Zig. { ok: true, state } | { ok: false, state } (none left) | { error } */
export async function spendZig(user) {
  if (isOwner(user)) return { ok: true, state: stateOf(null, user) };
  const who = whoOf(user);
  for (let i = 0; i < 4; i++) {
    const r = await rowOf(who);
    if (!r.ok) return { error: "NO_TABLE" };
    const st = stateOf(r.row, user);
    if (st.left <= 0) return { ok: false, state: st };
    const used = st.limit - st.left;
    if (await swap(who, r.row, { user_id: user.id, month: monthNow(), used: used + 1 })) return { ok: true, state: { ...st, left: st.left - 1 } };
  }
  return { error: "BUSY" };
}

/** The quiet limit on free builds. true = go ahead. A missing table never stops a build. */
export async function takeBuild(req, user) {
  if (isOwner(user)) return true;
  const who = user ? whoOf(user) : guestOf(req);
  for (let i = 0; i < 4; i++) {
    const r = await rowOf(who);
    if (!r.ok) return true;
    const today = dayNow();
    const n = r.row && r.row.day === today ? Number(r.row.builds) || 0 : 0;
    if (n >= ZIGS.buildsADay) return false;
    if (await swap(who, r.row, { ...(user ? { user_id: user.id } : {}), day: today, builds: n + 1 })) return true;
  }
  return true;
}

/* A pass for the screen calls that belong to one Pro action: the request (or the first screen call) pays one Zig,
   and the screen it builds, with its second try, uses this pass for 10 minutes. Signed with the server key. */
const sign = (t) => crypto.createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY || "startzig").update(t).digest("hex").slice(0, 32);
export function passFor(user) {
  const t = `${user.id}.${Date.now() + 10 * 60 * 1000}`;
  return `${t}.${sign(t)}`;
}
export function passOk(pass, user) {
  const p = String(pass || "").split(".");
  if (p.length !== 3 || !user || p[0] !== user.id || !(Number(p[1]) > Date.now())) return false;
  const want = sign(`${p[0]}.${p[1]}`);
  return want.length === p[2].length && crypto.timingSafeEqual(Buffer.from(want), Buffer.from(p[2]));
}

/** The founder's "I want Pro" before payments exist: kept, so he sees who asked. */
export async function wantPro(user, plan) {
  const who = whoOf(user);
  const r = await rowOf(who);
  if (!r.ok) return false;
  const change = { user_id: user.id, email: user.email || null, wish: plan, wish_at: new Date().toISOString() };
  if (await swap(who, r.row, change)) return true;
  const again = await rowOf(who);
  return again.ok && (await swap(who, again.row, change));
}
