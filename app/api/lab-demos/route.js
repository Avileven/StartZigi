// ============================================================
// FILE DESTINATION: app/api/lab-demos/route.js  (NEW file)
// Created: 2026-12-31 (approved 31.12)
//
// The founder's demos follow the account: every demo a signed-in person saves is kept here too, so "My demos"
// shows the same list on every computer and phone. Guests (not signed in) keep their demos in the browser only.
//   GET                 -> the list: [{ id, updatedAt, app }] and who (the account id)   (small, no demo inside)
//   GET    ?id=<id>     -> one demo
//   POST   { demo }     -> save one demo (new or newer)
//   DELETE ?id=<id>     -> delete one demo (or one version)
// Needs the table from the SQL of 31.12 (lab_demos). No AI, no cost.
// 1.1.2027: at most ZIGS.openDemos demos at the same time (the versions of one demo count as one): a new demo
// beyond that answers 409 FIVE. The column "family" (the SQL of 1.1.2027) says which demo a version belongs to;
// until it exists, nothing is stopped.
// ============================================================
import { NextResponse } from "next/server";
import { db } from "../_ai/common.js";
import { userOf, s, MAX_DEMO_BYTES, dbNew } from "../_ai/share.js";
import { ZIGS, isOwner } from "../_ai/zigs.js";

export const dynamic = "force-dynamic";

const MAX_DEMOS = 300; // per account, so one person cannot fill the database
const fail = (status, error) => NextResponse.json({ error }, { status });
const idOf = (v) => s(v, 80).replace(/[^A-Za-z0-9_.:-]/g, "");

export async function GET(req) {
  const user = await userOf(req);
  if (!user) return fail(401, "SIGN_IN");
  const id = idOf(new URL(req.url).searchParams.get("id"));
  if (id) {
    const r = await db(`lab_demos?user_id=eq.${user.id}&demo_id=eq.${encodeURIComponent(id)}&select=demo,updated_at`);
    const row = r.ok && Array.isArray(r.data) ? r.data[0] : null;
    if (!row) return fail(404, "NOT_FOUND");
    return NextResponse.json({ demo: row.demo });
  }
  const r = await db(`lab_demos?user_id=eq.${user.id}&select=demo_id,updated_at,app&order=updated_at.desc&limit=${MAX_DEMOS}`);
  if (!r.ok) return fail(503, "NO_TABLE");
  const list = (Array.isArray(r.data) ? r.data : []).map((x) => ({ id: x.demo_id, updatedAt: Date.parse(x.updated_at) || 0, app: x.app || "" }));
  return NextResponse.json({ list, who: user.id });
}

export async function POST(req) {
  const user = await userOf(req);
  if (!user) return fail(401, "SIGN_IN");
  const raw = await req.text();
  if (raw.length > MAX_DEMO_BYTES) return fail(413, "TOO_BIG");
  let body = {};
  try { body = JSON.parse(raw); } catch {}
  const demo = body.demo && typeof body.demo === "object" ? body.demo : null;
  const id = demo ? idOf(demo.id) : "";
  if (!id || !demo.blueprint || !demo.data) return fail(400, "No demo.");
  const updated = new Date(Number(demo.updatedAt) || Date.now()).toISOString();
  const app = s(demo.blueprint && demo.blueprint.names && demo.blueprint.names.app, 60);
  const family = idOf(demo.family) || id;
  const row = { demo, updated_at: updated, app, family };
  // update it if it is already here; otherwise add it (when the account is not full)
  const up = await dbNew(`lab_demos?user_id=eq.${user.id}&demo_id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(row) }, ["family"]);
  if (!up.ok) return fail(503, "NO_TABLE");
  if (Array.isArray(up.data) && up.data.length) return NextResponse.json({ ok: true, updatedAt: Date.parse(updated), who: user.id });
  const n = await db(`lab_demos?user_id=eq.${user.id}&select=demo_id&limit=${MAX_DEMOS}`);
  if (n.ok && Array.isArray(n.data) && n.data.length >= MAX_DEMOS) return fail(409, "FULL");
  const fams = await db(`lab_demos?user_id=eq.${user.id}&select=demo_id,family&limit=${MAX_DEMOS}`);
  if (fams.ok && Array.isArray(fams.data) && !isOwner(user)) {
    const have = new Set(fams.data.map((x) => x.family || x.demo_id));
    if (!have.has(family) && have.size >= ZIGS.openDemos) return fail(409, "FIVE");
  }
  const add = await dbNew("lab_demos", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ user_id: user.id, demo_id: id, ...row }) }, ["family"]);
  if (!add.ok) return fail(500, "SAVE_FAILED");
  return NextResponse.json({ ok: true, updatedAt: Date.parse(updated), who: user.id });
}

export async function DELETE(req) {
  const user = await userOf(req);
  if (!user) return fail(401, "SIGN_IN");
  const id = idOf(new URL(req.url).searchParams.get("id"));
  if (!id) return fail(400, "No demo.");
  await db(`lab_demos?user_id=eq.${user.id}&demo_id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
  return NextResponse.json({ ok: true });
}
