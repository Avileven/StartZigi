// ============================================================
// FILE DESTINATION: app/api/lab-images/route.js  (NEW file)
// Created: 2026-12-28
//
// The demo's photo library (src/engine/library/images.js) in our own storage. Owner only.
//   GET                                   -> { total, stored, hidden }   how many files are already ours
//   POST { action: "import", from, count } -> copies the next photos (two sizes each: 480 and 1400 wide) from
//                                            Unsplash's image server into the public Supabase bucket "lab-images"
//                                            (made on the first call). The owner page calls it in small batches.
//   POST { action: "hide", id, hidden }    -> hides a photo from the library (a small file hidden.json next to them)
// The keys stay on the server (SUPABASE_SERVICE_ROLE_KEY).
// ============================================================

import { NextResponse } from "next/server";
import { whoIs, OWNERS } from "../_ai/common.js";
import { LIBRARY, SIZES, BUCKET } from "@/engine/library/images.js";

export const runtime = "nodejs";
export const maxDuration = 60;

const URL0 = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const SOURCE = process.env.LAB_IMAGES_SOURCE || "https://images.unsplash.com"; // tests point this at a local server
const H = () => ({ apikey: KEY, Authorization: `Bearer ${KEY}` });
const IDS = [...new Set(Object.values(LIBRARY).flat().map(([id]) => id))];
const fail = (status, error) => NextResponse.json({ error }, { status });

async function owner(req) { const u = await whoIs(req); return !!(u && OWNERS.includes(u.email)); }

async function ensureBucket() {
  const r = await fetch(`${URL0}/storage/v1/bucket`, { method: "POST", headers: { ...H(), "Content-Type": "application/json" }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true }) });
  if (r.ok) return true;
  const t = await r.text().catch(() => "");
  return /exist|duplicate/i.test(t); // already there is fine
}

async function listStored() {
  const names = new Set();
  for (let offset = 0; offset < 5000; offset += 1000) {
    const r = await fetch(`${URL0}/storage/v1/object/list/${BUCKET}`, { method: "POST", headers: { ...H(), "Content-Type": "application/json" }, body: JSON.stringify({ prefix: "", limit: 1000, offset }) });
    if (!r.ok) break;
    const a = await r.json().catch(() => []);
    a.forEach((o) => o && o.name && names.add(o.name));
    if (a.length < 1000) break;
  }
  return names;
}

async function put(name, body, type) {
  const r = await fetch(`${URL0}/storage/v1/object/${BUCKET}/${name}`, { method: "POST", headers: { ...H(), "Content-Type": type, "x-upsert": "true", "cache-control": "31536000" }, body });
  return r.ok;
}

async function readHidden() {
  const r = await fetch(`${URL0}/storage/v1/object/public/${BUCKET}/hidden.json?t=${Date.now()}`, { cache: "no-store" });
  if (!r.ok) return [];
  const a = await r.json().catch(() => []);
  return Array.isArray(a) ? a : [];
}

export async function GET(req) {
  if (!URL0 || !KEY) return fail(500, "Storage is not set up (Supabase keys).");
  if (!(await owner(req))) return fail(403, "Owner only");
  await ensureBucket();
  const names = await listStored();
  const stored = IDS.filter((id) => SIZES.every((w) => names.has(`${id}-${w}.jpg`))).length;
  return NextResponse.json({ total: IDS.length, stored, hidden: await readHidden() });
}

export async function POST(req) {
  if (!URL0 || !KEY) return fail(500, "Storage is not set up (Supabase keys).");
  if (!(await owner(req))) return fail(403, "Owner only");
  let body = {};
  try { body = await req.json(); } catch { return fail(400, "Bad request"); }

  if (body.action === "hide") {
    const id = String(body.id || "");
    if (!IDS.includes(id)) return fail(400, "Unknown photo");
    const set = new Set(await readHidden());
    if (body.hidden) set.add(id); else set.delete(id);
    const ok = await put("hidden.json", JSON.stringify([...set]), "application/json");
    return ok ? NextResponse.json({ hidden: [...set] }) : fail(502, "Could not save");
  }

  if (body.action === "import") {
    if (!(await ensureBucket())) return fail(502, "Could not make the storage bucket");
    const from = Math.max(0, Number(body.from) || 0);
    const count = Math.min(10, Math.max(1, Number(body.count) || 6));
    const names = await listStored();
    const done = [], failed = [];
    for (const id of IDS.slice(from, from + count)) {
      let ok = true;
      for (const w of SIZES) {
        const name = `${id}-${w}.jpg`;
        if (names.has(name)) continue;
        try {
          const r = await fetch(`${SOURCE}/photo-${id}?w=${w}&q=${w > 600 ? 72 : 75}&fm=jpg&fit=crop`, { signal: AbortSignal.timeout(20000) });
          if (!r.ok) { ok = false; continue; }
          const buf = Buffer.from(await r.arrayBuffer());
          if (!(await put(name, buf, "image/jpeg"))) ok = false;
        } catch { ok = false; }
      }
      (ok ? done : failed).push(id);
    }
    return NextResponse.json({ from, next: from + count, total: IDS.length, done, failed });
  }
  return fail(400, "Unknown action");
}
