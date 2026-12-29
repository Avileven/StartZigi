// ============================================================
// FILE DESTINATION: app/api/lab-demo/route.js  (NEW file)
// Created: 2026-12-25
// Changed: 2026-12-29: the feature question, and the viewer's earlier answer to it.
//
// The public side of a shared demo (startzig.com/d/<code>). No sign-in needed to look.
//   GET ?code=<code>  -> the demo, the two questions and the owner's first name.
//                        If the viewer is signed in: whether this is their own demo, and their earlier answer.
//                        Every look by someone who is not the owner counts one view.
// A link that is off, or was replaced by a new link, answers { off: true }.
// ============================================================
import { NextResponse } from "next/server";
import { db } from "../_ai/common.js";
import { userOf, shareByCode, s, OUR_QUESTION, FEATURE_QUESTION, dbRead } from "../_ai/share.js";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const code = s(new URL(req.url).searchParams.get("code"), 20).toLowerCase();
  const share = await shareByCode(code);
  if (!share || !share.is_on) return NextResponse.json({ off: true }, { status: 404 });
  const user = await userOf(req);
  const isOwner = !!(user && user.id === share.user_id);
  let mine = null;
  if (user && !isOwner) {
    const r = await dbRead(`lab_feedback?share_id=eq.${share.id}&user_id=eq.${user.id}&select=q1_score,q1_missing,q2_score,q2_missing,note,feature,updated_at`, ["feature"]);
    mine = r.ok && Array.isArray(r.data) && r.data[0] ? r.data[0] : null;
  }
  if (!isOwner) await db("rpc/lab_share_view", { method: "POST", body: JSON.stringify({ p_code: share.code }) });
  return NextResponse.json({
    demo: share.demo, app: share.app || "", owner: String(share.owner_name || "").split(" ")[0] || "the founder",
    ourQuestion: OUR_QUESTION, featureQuestion: FEATURE_QUESTION, question: share.question || "", isOwner, signedIn: !!user, mine,
  }, { headers: { "Cache-Control": "no-store" } });
}
