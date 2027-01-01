// ============================================================
// FILE DESTINATION: app/api/lab-zigs/route.js  (NEW file)
// Created: 2027-01-01
//
// The Pro tab of the Lab:
//   GET                      -> { plan, left, limit, renews, openDemos, proZigs, plans }   (a guest gets plan "guest")
//   POST { want: "pro_1m" }  -> keeps the person's wish for Pro until payments exist (the founder sees it in lab_zigs)
// The numbers come from app/api/_ai/zigs.js. No AI, no cost.
// ============================================================
import { NextResponse } from "next/server";
import { whoIs } from "../_ai/common.js";
import { ZIGS, zigsOf, stateOf, wantPro } from "../_ai/zigs.js";

export const dynamic = "force-dynamic";

const extra = { openDemos: ZIGS.openDemos, proZigs: ZIGS.proZigs, plans: ZIGS.plans };

export async function GET(req) {
  const user = await whoIs(req);
  const z = await zigsOf(user);
  // before the SQL is run: the numbers still show, Pro says it is not ready
  if (!z.ok) return NextResponse.json({ ...stateOf(null, user), ...extra, ...(user ? { plan: "free", left: 0, unavailable: true } : {}) });
  return NextResponse.json({ ...z.state, ...extra });
}

export async function POST(req) {
  const user = await whoIs(req);
  if (!user) return NextResponse.json({ error: "SIGN_IN" }, { status: 401 });
  let body = {};
  try { body = await req.json(); } catch {}
  const plan = ZIGS.plans.find((p) => p.id === body.want);
  if (!plan) return NextResponse.json({ error: "No plan." }, { status: 400 });
  const ok = await wantPro(user, plan.id);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "FAILED" }, { status: 503 });
}
