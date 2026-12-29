// ============================================================
// FILE DESTINATION: app/api/_ai/share.js  (NEW file)
// Created: 2026-12-25
// Changed: 2026-12-29: the feature question, and a write that still works before sql/lab_feedback_more.sql is run.
//
// What the sharing routes share (app/api/lab-share, lab-demo, lab-feedback, lab-invite):
// who is calling (with the name and the date the account was made), a new link code, short text cleaners,
// and sending one email through Resend from the verified startzig.com domain.
// ============================================================
import { db } from "./common.js";

// The question every shared demo asks. The founder can change the words here at any time.
export const OUR_QUESTION = "How likely are you to use this app?";
// 29.12: one more question, in the viewer's words; the owner can ask the AI to add what they suggest.
export const FEATURE_QUESTION = "What feature would you consider adding?";
export const INVITES_A_DAY = 10;
export const MAX_DEMO_BYTES = 3_500_000; // Vercel takes up to about 4.5 MB in one request

export const s = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");

// The caller, with the name from the account and when the account was made.
export async function userOf(req) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    const u = await res.json();
    if (!u || !u.id) return null;
    const m = u.user_metadata || {};
    const email = String(u.email || "").toLowerCase();
    const name = s(m.username || m.full_name || m.name || "", 60) || email.split("@")[0] || "Someone";
    return { id: u.id, email, name, createdAt: u.created_at ? Date.parse(u.created_at) : 0 };
  } catch {
    return null;
  }
}

// A link code that is hard to guess: 10 letters and digits.
export function newCode() {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

export const shareByCode = async (code) => {
  if (!/^[a-z0-9]{6,20}$/.test(String(code || ""))) return null;
  const r = await db(`lab_shares?code=eq.${code}&select=*`);
  return r.ok && Array.isArray(r.data) && r.data[0] ? r.data[0] : null;
};
export const shareOfDemo = async (userId, demoId) => {
  const r = await db(`lab_shares?user_id=eq.${userId}&demo_id=eq.${encodeURIComponent(demoId)}&select=*`);
  return r.ok && Array.isArray(r.data) && r.data[0] ? r.data[0] : null;
};

export function siteUrl(req) {
  const env = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (env) return env.replace(/\/$/, "");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  return host ? `${proto}://${host}` : "https://www.startzig.com";
}

// Names and texts people wrote go into the email only after this.
export const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// One email through Resend, the same way the other StartZig emails are sent.
export async function sendEmail({ to, replyTo, subject, html, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "NO_EMAIL_KEY" };
  try {
    const res = await fetch(`${process.env.RESEND_BASE_URL || "https://api.resend.com"}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "StartZig <invite@startzig.com>", to: [to], ...(replyTo ? { reply_to: replyTo } : {}), subject, html, text }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, id: data.id } : { ok: false, error: data.message || "SEND_FAILED" };
  } catch {
    return { ok: false, error: "SEND_FAILED" };
  }
}

// 29.12: new columns (sql/lab_feedback_more.sql). Until the founder runs that SQL, a write with them fails,
// so the same write is tried once more without them. Nothing breaks before the SQL; the new parts just wait for it.
export async function dbNew(path, opts, newCols) {
  const r = await db(path, opts);
  if (r.ok || !opts || !opts.body) return r;
  let body; try { body = JSON.parse(opts.body); } catch { return r; }
  const rows = Array.isArray(body) ? body : [body];
  if (!rows.some((x) => newCols.some((c) => c in x))) return r;
  const strip = (x) => Object.fromEntries(Object.entries(x).filter(([k]) => !newCols.includes(k)));
  return db(path, { ...opts, body: JSON.stringify(Array.isArray(body) ? rows.map(strip) : strip(body)) });
}
// A read that asks for new columns: if they are not there yet, read without them.
export async function dbRead(path, newCols) {
  const r = await db(path);
  if (r.ok) return r;
  const m = path.match(/select=([^&]*)/);
  if (!m) return r;
  const cols = m[1].split(",").filter((c) => !newCols.includes(c)).join(",");
  return db(path.replace(m[0], "select=" + cols));
}
