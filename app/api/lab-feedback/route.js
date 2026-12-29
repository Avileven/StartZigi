// ============================================================
// FILE DESTINATION: app/api/lab-feedback/route.js  (NEW file)
// Created: 2026-12-25
// Changed: 2026-12-29: the answer to "What feature would you consider adding?", and a short email to the owner
//   (founder: only that feedback came on the venture, by its name, and a link to read it; no answers in the email).
//
// A viewer sends feedback on a shared demo. Signed-in people only (founder, 25.12: no anonymous scribbles,
// and every answer brings a StartZig account). One answer per person per demo: a second one updates the first.
// The owner cannot answer on their own demo.
//   POST { code, q1: { score|null, missing }, q2: { score|null, missing }, feature, note, pendingAt? }
//        score 1..10, null = "Not enough information to answer". "missing" is kept only under 6.
//        pendingAt: when the viewer answered before signing in; an account made after that time
//        counts as "joined through this link".
// ============================================================
import { NextResponse } from "next/server";
import { db } from "../_ai/common.js";
import { userOf, shareByCode, s, OUR_QUESTION, dbNew, sendEmail, siteUrl, esc } from "../_ai/share.js";

export const dynamic = "force-dynamic";

const fail = (status, error) => NextResponse.json({ error }, { status });
const score = (v) => (Number.isInteger(v) && v >= 1 && v <= 10 ? v : null);
const answer = (q) => {
  const x = q && typeof q === "object" ? q : {};
  const sc = score(x.score);
  return { score: sc, missing: sc !== null && sc < 6 ? s(x.missing, 600) : "" };
};

export async function POST(req) {
  const user = await userOf(req);
  if (!user) return fail(401, "SIGN_IN");
  let body = {};
  try { body = await req.json(); } catch {}
  const share = await shareByCode(s(body.code, 20).toLowerCase());
  if (!share || !share.is_on) return fail(404, "OFF");
  if (share.user_id === user.id) return fail(403, "OWN_DEMO");
  const q1 = answer(body.q1);
  const q2 = share.question ? answer(body.q2) : { score: null, missing: "" };
  const note = s(body.note, 1500);
  const feature = s(body.feature, 300);
  const answered = body.q1 && (body.q1.score === null || q1.score !== null);
  if (!answered) return fail(400, "Answer the first question.");
  const pendingAt = Number(body.pendingAt) || 0;
  const joined = !!(pendingAt && user.createdAt && user.createdAt >= pendingAt - 60000 && Date.now() - user.createdAt < 7 * 86400000);
  const row = {
    share_id: share.id, user_id: user.id, name: user.name, email: user.email,
    q1_text: OUR_QUESTION, q1_score: q1.score, q1_missing: q1.missing,
    q2_text: share.question || null, q2_score: q2.score, q2_missing: q2.missing,
    note, feature, updated_at: new Date().toISOString(),
  };
  // keep "joined through this link" if it was already true
  const old = await db(`lab_feedback?share_id=eq.${share.id}&user_id=eq.${user.id}&select=id,joined_via_link`);
  const prev = old.ok && Array.isArray(old.data) ? old.data[0] : null;
  const r = prev
    ? await dbNew(`lab_feedback?id=eq.${prev.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...row, joined_via_link: prev.joined_via_link || joined }) }, ["feature"])
    : await dbNew("lab_feedback", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...row, joined_via_link: joined }) }, ["feature"]);
  if (!r.ok) return fail(500, "SAVE_FAILED");
  await tellOwner(req, share);
  return NextResponse.json({ ok: true, updated: !!prev, owner: String(share.owner_name || "").split(" ")[0] || "the founder" });
}

// The owner's email: that feedback came, the venture's name, and a link that opens the Feedback tab.
async function tellOwner(req, share) {
  const to = String(share.owner_email || "");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return;
  const app = s(share.app, 60) || "your demo";
  const link = `${siteUrl(req)}/lab?demo=${encodeURIComponent(share.demo_id)}&tab=feedback`;
  await sendEmail({
    to,
    subject: `New feedback on ${app}`,
    text: `New feedback arrived on ${app}.\n\nRead it: ${link}\n`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#18181b;line-height:1.5">
<p>New feedback arrived on <b>${esc(app)}</b>.</p>
<p><a href="${esc(link)}" style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-weight:bold">Read the feedback</a></p>
<p style="color:#71717a;font-size:12px">StartZig</p></div>`,
  }).catch(() => {});
}
