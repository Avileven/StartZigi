// ============================================================
// FILE DESTINATION: app/api/lab-invite/route.js  (NEW file)
// Created: 2026-12-25
//
// The owner invites someone by email to look at the demo and give feedback (approved 25.12).
//   POST { demoId, email }
// Signed-in owners only, up to 10 emails a day. The link is built here from the owner's own shared demo,
// so this route cannot send any other link. Sent from invite@startzig.com (the verified domain, like the
// other StartZig invites); a reply goes straight to the owner.
// ============================================================
import { NextResponse } from "next/server";
import { db } from "../_ai/common.js";
import { userOf, shareOfDemo, s, esc, siteUrl, sendEmail, INVITES_A_DAY } from "../_ai/share.js";

export const dynamic = "force-dynamic";

const fail = (status, error) => NextResponse.json({ error }, { status });
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;

export async function POST(req) {
  const user = await userOf(req);
  if (!user) return fail(401, "SIGN_IN");
  let body = {};
  try { body = await req.json(); } catch {}
  const to = s(body.email, 120).toLowerCase();
  if (!EMAIL.test(to)) return fail(400, "BAD_EMAIL");
  const share = await shareOfDemo(user.id, s(body.demoId, 80));
  if (!share) return fail(404, "NOT_SHARED");
  if (!share.is_on) return fail(409, "LINK_OFF");
  const since = new Date(Date.now() - 86400000).toISOString();
  const inv = await db(`lab_invites?user_id=eq.${user.id}&created_at=gte.${since}&select=id`);
  const used = inv.ok && Array.isArray(inv.data) ? inv.data.length : 0;
  if (used >= INVITES_A_DAY) return fail(429, "DAY_LIMIT");

  const link = `${siteUrl(req)}/d/${share.code}`;
  const app = share.app || "My app";
  const who = user.name;
  const subject = `${who} invited you to try: ${app}`;
  const html = `
    <div style="font-family: Arial, sans-serif; padding: 28px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 600px; margin: auto;">
      <h1 style="color: #1e293b; font-size: 22px; margin: 0 0 10px;">Hello!</h1>
      <p style="color: #475569; font-size: 16px; line-height: 1.6;"><strong>${esc(who)}</strong> built a clickable demo of a new app and would love your feedback:</p>
      <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
        <h2 style="color: #6366f1; margin: 0;">${esc(app)}</h2>
        ${share.tagline ? `<p style="color: #475569; font-size: 15px; margin: 8px 0 0;">${esc(share.tagline)}</p>` : ""}
      </div>
      <p style="color: #475569; font-size: 16px; line-height: 1.6;">Click around the demo, then answer a couple of quick questions. It takes about two minutes.</p>
      <div style="text-align: center; margin-top: 26px;">
        <a href="${link}" style="background-color: #6366f1; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">Open the demo</a>
      </div>
      <p style="margin-top: 30px; font-size: 12px; color: #94a3b8; line-height: 1.5;">
        If the button doesn't work, copy this link into your browser:<br/><span style="color: #6366f1;">${link}</span><br/><br/>
        You got this email because ${esc(who)} (${esc(user.email)}) invited you. Reply to this email to answer them directly.
      </p>
    </div>`;
  const text = `${who} built a clickable demo of a new app and would love your feedback: ${app}\n\nOpen the demo: ${link}\n\nReply to this email to answer ${who} directly.`;
  const sent = await sendEmail({ to, replyTo: user.email, subject, html, text });
  if (!sent.ok) return fail(502, "SEND_FAILED");
  await db("lab_invites", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ share_id: share.id, user_id: user.id, email: to }) });
  return NextResponse.json({ ok: true, left: Math.max(0, INVITES_A_DAY - used - 1) });
}
