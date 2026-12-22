"use client";
// StartZig Language - Map section v0.3 (phase 5)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/MapSection.jsx
//
// The records on a real map (OpenStreetMap, free). Each place is looked up once by its name
// (OpenStreetMap's Nominatim) and kept in the demo. Click a pin to open the record.

import { useEffect, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { useDemo } from "../kit";
import { Empty } from "./ui";
import { roles, val, titleOf, entityOf, mainEntity } from "../runtime.js";

const W = 720, H = 400, T = 256;
const px = (lat, lon, z) => { const s = T * 2 ** z; const r = (lat * Math.PI) / 180; return [((lon + 180) / 360) * s, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * s]; };

export default function MapSection({ section }) {
  const c = useDemo();
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  const R = roles(entity);
  const recs = (c.data.records[entity.id] || []).filter((r) => R.place && val(r, R.place));
  const geo = c.data.geo || {};
  const places = [...new Set(recs.map((r) => String(val(r, R.place)).trim()))];
  const missing = places.filter((p) => !(p in geo)).slice(0, 8);
  const [err, setErr] = useState("");
  const [sel, setSel] = useState(null);

  useEffect(() => {
    if (!missing.length) return undefined;
    let stop = false;
    (async () => {
      const found = {};
      for (const p of missing) {
        if (stop) return;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(p)}`, { headers: { Accept: "application/json" } });
          const j = await res.json();
          found[p] = j && j[0] ? [Number(j[0].lat), Number(j[0].lon)] : null;
        } catch { setErr("The map could not be reached right now."); return; }
        await new Promise((r) => setTimeout(r, 1100));
      }
      if (!stop) c.act((d) => { d.geo = { ...(d.geo || {}), ...found }; });
    })();
    return () => { stop = true; };
  }, [missing.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const pins = recs.map((r) => ({ r, ll: geo[String(val(r, R.place)).trim()] })).filter((x) => x.ll);
  const view = useMemo(() => {
    if (!pins.length) return null;
    const lats = pins.map((p) => p.ll[0]), lons = pins.map((p) => p.ll[1]);
    let z = 14;
    for (; z > 2; z -= 1) { const [x1, y1] = px(Math.max(...lats), Math.min(...lons), z); const [x2, y2] = px(Math.min(...lats), Math.max(...lons), z); if (x2 - x1 < W - 80 && y2 - y1 < H - 80) break; }
    const [cx, cy] = px((Math.max(...lats) + Math.min(...lats)) / 2, (Math.max(...lons) + Math.min(...lons)) / 2, z);
    return { z, ox: cx - W / 2, oy: cy - H / 2 };
  }, [pins.map((p) => p.ll.join()).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!recs.length) return <Empty>Add a place to your {entity.plural.toLowerCase()} to see them on the map.</Empty>;
  const tiles = [];
  if (view) {
    const n = 2 ** view.z;
    for (let tx = Math.floor(view.ox / T); tx <= Math.floor((view.ox + W) / T); tx += 1)
      for (let ty = Math.floor(view.oy / T); ty <= Math.floor((view.oy + H) / T); ty += 1)
        if (ty >= 0 && ty < n) tiles.push({ tx, ty, x: tx * T - view.ox, y: ty * T - view.oy, u: ((tx % n) + n) % n });
  }
  return (
    <div className="mb-6" data-map>
      <div className="relative rounded-2xl overflow-hidden border border-zinc-200 bg-sky-50" style={{ width: "100%", maxWidth: W, height: H }}>
        {tiles.map((t) => <img key={`${t.tx}.${t.ty}`} alt="" src={`https://tile.openstreetmap.org/${view.z}/${t.u}/${t.ty}.png`} className="absolute select-none" draggable={false} style={{ left: t.x, top: t.y, width: T, height: T }} />)}
        {view && pins.map(({ r, ll }) => { const [x, y] = px(ll[0], ll[1], view.z); return (
          <button key={r.id} type="button" aria-label={`Pin ${titleOf(entity, r)}`} onClick={() => setSel(r.id === sel ? null : r.id)} className="absolute -translate-x-1/2 -translate-y-full text-rose-600 drop-shadow" style={{ left: x - view.ox, top: y - view.oy }}><MapPin size={30} fill="currentColor" stroke="white" /></button>); })}
        {view && sel && (() => { const p = pins.find((x) => x.r.id === sel); if (!p) return null; const [x, y] = px(p.ll[0], p.ll[1], view.z); return (
          <button type="button" onClick={() => c.go({ screen: "record", id: sel })} className="absolute -translate-x-1/2 rounded-xl bg-white shadow-lg px-3 py-2 text-sm font-semibold" style={{ left: x - view.ox, top: y - view.oy - 76 }}>{titleOf(entity, p.r)} →</button>); })()}
        {!view && <div className="absolute inset-0 flex items-center justify-center text-sm text-zinc-500">{err || "Finding the places on the map…"}</div>}
        <div className="absolute bottom-0 right-0 bg-white/80 text-[10px] px-1">© OpenStreetMap contributors</div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">{recs.map((r) => (
        <button key={r.id} type="button" onClick={() => c.go({ screen: "record", id: r.id })} className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-2 text-sm text-left">
          <MapPin size={14} className={geo[String(val(r, R.place)).trim()] ? "text-rose-600" : "text-zinc-300"} /><b>{titleOf(entity, r)}</b><span className="text-zinc-500">{val(r, R.place)}</span>
        </button>))}</div>
    </div>
  );
}
