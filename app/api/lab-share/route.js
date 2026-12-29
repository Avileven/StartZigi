// ============================================================
// FILE DESTINATION: app/api/lab-share/route.js  (NEW file)
// Created: 2026-12-25
// Changed: 2026-12-29: the owner's email is kept (for the "new feedback" email), the feature answers,
//   how many answers are new since the owner last looked, and PATCH { seen: true } when the owner opens the Feedback tab.
//
// The owner's side of sharing a demo (approved 25.12). Signed-in owners only.
//   GET    ?demo=<id>                       -> the link of this demo, its feedback and how many invites are left today
//   POST   { demoId, demo, meta }           -> make the link (first time) or update the shared copy (every save)
//   PATCH  { demoId, on?, question?, newLink?, seen? } -> turn the link on/off, the owner's question, a new link
//   DELETE ?feedback=<id>                   -> remove one answer from the owner's demo
// Uses the tables in sql/lab_sharing.sql.
// ============================================================
import { NextResponse } from "next/server";
import { db } from "../_ai/common.js";
import { userOf, newCode, shareOfDemo, s, OUR_QUESTION, FEATURE_QUESTION, INVITES_A_DAY, MAX_DEMO_BYTES, dbNew, dbRead } from "../_ai/share.js";

export const dynamic = "force-dynamic";

const fail = (status, error) => NextResponse.json({ error }, { status });
const view = (r) => r && { code: r.code, on: r.is_on, question: r.question || "", views: r.views || 0, app: r.app || "" };
const color = (v) => (typeof v === "string" && /^#[0-9a-f]{3,8}$/i.test(v) ? v : undefined);
const meta = (m) => {
  const x = m && typeof m === "object" ? m : {};
  const l = x.look && typeof x.look === "object" ? x.look : {};
  return {
    app: s(x.app, 60) || "My app", tagline: s(x.tagline, 140), subtitle: s(x.subtitle, 220),
    look: { hero: color(l.hero), heroInk: color(l.heroInk), heroAccent: color(l.heroAccent), primary: color(l.primary), primaryInk: color(l.primaryInk) },
  };
};

export async function GET(req) {
  const user = await userOf(req);
  if (!user) return fail(401, "SIGN_IN");
  const demoId = s(new URL(req.url).searchParams.get("demo"), 80);
  if (!demoId) return fail(400, "No demo.");
  const share = await shareOfDemo(user.id, demoId);
  const since = new Date(Date.now() - 86400000).toISOString();
  const inv = await db(`lab_invites?user_id=eq.${user.id}&created_at=gte.${since}&select=id`);
  const invitesLeft = Math.max(0, INVITES_A_DAY - (inv.ok && Array.isArray(inv.data) ? inv.data.length : 0));
  if (!share) return NextResponse.json({ share: null, feedback: [], unseen: 0, invitesLeft, ourQuestion: OUR_QUESTION, featureQuestion: FEATURE_QUESTION });
  const fb = await dbRead(`lab_feedback?share_id=eq.${share.id}&select=id,created_at,updated_at,name,q1_text,q1_score,q1_missing,q2_text,q2_score,q2_missing,note,feature,joined_via_link&order=updated_at.desc&limit=500`, ["feature"]);
  const feedback = fb.ok && Array.isArray(fb.data) ? fb.data : [];
  // new since the owner last opened the Feedback tab (before the SQL: nothing is marked new)
  const seen = share.feedback_seen_at ? Date.parse(share.feedback_seen_at) : null;
  const unseen = "feedback_seen_at" in share ? feedback.filter((f) => seen === null || Date.parse(f.updated_at || f.created_at) > seen).length : 0;
  return NextResponse.json({ share: view(share), feedback, unseen, invitesLeft, ourQuestion: OUR_QUESTION, featureQuestion: FEATURE_QUESTION });
}

export async function POST(req) {
  const user = await userOf(req);
  if (!user) return fail(401, "SIGN_IN");
  const raw = await req.text();
  if (raw.length > MAX_DEMO_BYTES) return fail(413, "TOO_BIG");
  let body = {};
  try { body = JSON.parse(raw); } catch {}
  const demoId = s(body.demoId, 80);
  const demo = body.demo && typeof body.demo === "object" ? body.demo : null;
  if (!demoId || !demo || !demo.blueprint || !demo.data) return fail(400, "No demo.");
  const m = meta(body.meta);
  const now = new Date().toISOString();
  const old = await shareOfDemo(user.id, demoId);
  if (old) {
    const r = await dbNew(`lab_shares?id=eq.${old.id}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ ...m, owner_name: user.name, owner_email: user.email, demo, updated_at: now }) }, ["owner_email"]);
    if (!r.ok) return fail(500, "SAVE_FAILED");
    return NextResponse.json({ share: view(Array.isArray(r.data) ? r.data[0] : old) });
  }
  // a new link; in the very rare case of the same code twice, try again
  for (let i = 0; i < 3; i++) {
    const r = await dbNew("lab_shares", { method: "POST", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ ...m, user_id: user.id, owner_name: user.name, owner_email: user.email, demo_id: demoId, code: newCode(), demo, is_on: true }) }, ["owner_email"]);
    if (r.ok && Array.isArray(r.data) && r.data[0]) return NextResponse.json({ share: view(r.data[0]) });
  }
  return fail(500, "SAVE_FAILED");
}

export async function PATCH(req) {
  const user = await userOf(req);
  if (!user) return fail(401, "SIGN_IN");
  let body = {};
  try { body = await req.json(); } catch {}
  const share = await shareOfDemo(user.id, s(body.demoId, 80));
  if (!share) return fail(404, "Not shared yet.");
  const change = { updated_at: new Date().toISOString() };
  if (typeof body.on === "boolean") change.is_on = body.on;
  if (typeof body.question === "string") change.question = s(body.question, 200);
  if (body.newLink === true) change.code = newCode();
  if (body.seen === true) {
    // only "seen": the shared copy's date stays as it was
    delete change.updated_at; change.feedback_seen_at = new Date().toISOString();
    const r = await dbNew(`lab_shares?id=eq.${share.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(change) }, ["feedback_seen_at"]);
    return r.ok ? NextResponse.json({ share: view(share), unseen: 0 }) : fail(500, "SAVE_FAILED");
  }
  const r = await db(`lab_shares?id=eq.${share.id}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(change) });
  if (!r.ok) return fail(500, "SAVE_FAILED");
  return NextResponse.json({ share: view(Array.isArray(r.data) ? r.data[0] : { ...share, ...change }) });
}

export async function DELETE(req) {
  const user = await userOf(req);
  if (!user) return fail(401, "SIGN_IN");
  const id = s(new URL(req.url).searchParams.get("feedback"), 60);
  if (!/^[0-9a-f-]{10,60}$/i.test(id)) return fail(400, "No answer.");
  const fb = await db(`lab_feedback?id=eq.${id}&select=id,share_id`);
  const row = fb.ok && Array.isArray(fb.data) ? fb.data[0] : null;
  if (!row) return fail(404, "Not found.");
  const sh = await db(`lab_shares?id=eq.${row.share_id}&user_id=eq.${user.id}&select=id`);
  if (!(sh.ok && Array.isArray(sh.data) && sh.data[0])) return fail(403, "Not your demo.");
  const r = await db(`lab_feedback?id=eq.${id}`, { method: "DELETE" });
  return r.ok ? NextResponse.json({ ok: true }) : fail(500, "DELETE_FAILED");
}
