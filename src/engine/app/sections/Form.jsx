"use client";
// StartZig Language - Form section v0.3 (add or edit a record)
// Created: 2026-12-22
// Changed: 2026-12-27: a second thing is not a listing (no "per person", no Publish); "Based on" picks from the main list.
// Changed 2026-12-28: a picture picked from the library ("lib:<id>") shows in the form too (imageSrc).
// Target path in the project: src/engine/app/sections/Form.jsx
//
// One input per field, by its type. Features add their own inputs: Picture (f.images), Spots (f.capacity),
// Dates (f.calendar, in a marketplace), What to bring (f.checklist).

import { useState } from "react";
import { X, ImagePlus } from "lucide-react";
import { Zone, pickPicture, useDemo, imageSrc } from "../kit";
import { Back, Btn, FieldInput } from "./ui";
import { roles, findRecord, entityOf, mainEntity, titleOf } from "../runtime.js";
import { uid } from "../../library/content.js";

/** As a section on a page: an empty form that adds a record. */
export default function FormSection({ section }) {
  const c = useDemo();
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  return <RecordForm entityId={entity.id} embedded />;
}

export function RecordForm({ entityId, id, embedded = false }) {
  const c = useDemo();
  const { data: d, A, go, bp } = c;
  const entity = entityOf(bp, entityId) || mainEntity(bp);
  const R = roles(entity);
  // a tab from a feature request is a plain list, also in a marketplace (no spots, dates or "Publish")
  const market = bp.base === "base.marketplace" && !entity.custom && entity.id === mainEntity(bp).id; // 27.12: only the listings are listings (not a second thing)
  const found = id ? findRecord(d, id) : null;
  const rec = found ? found.rec : null;
  const meName = (d.users.find((u) => u.id === c.meId) || {}).name || "";
  const blank = () => Object.fromEntries(entity.fields.map((f) => [f.id, f.type === "choice" ? (f.options || [])[0] : f.type === "bool" ? false : f.type === "person" && entity.custom ? meName : ""]));
  const [v, setV] = useState(() => (rec ? { ...rec.v } : blank()));
  const [ext, setExt] = useState(() => (rec ? { spots: rec.spots, unit: rec.unit, dates: rec.dates.map((x) => ({ ...x })), bring: [...rec.bring] } : { spots: 6, unit: "", dates: [], bring: [] }));
  const [pic, setPic] = useState(null);
  const [newDate, setNewDate] = useState("");
  const [newBring, setNewBring] = useState("");
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(false);
  const people = d.users.map((u) => u.name);
  const set = (f) => (value) => { setV({ ...v, [f.id]: value }); setErr(""); };
  const input = "mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 font-normal";
  const submit = (e) => {
    e.preventDefault();
    if (R.title && !String(v[R.title.id] || "").trim()) { setErr(`Give it a ${R.title.name.toLowerCase()}`); return; }
    const clean = { ...v };
    for (const f of entity.fields) if (["money", "number", "rating"].includes(f.type) && clean[f.id] !== "") clean[f.id] = Number(clean[f.id]) || 0;
    if (R.title) clean[R.title.id] = String(clean[R.title.id]).trim();
    const nid = A.saveRecord(entity.id, clean, rec?.id, { ...ext, spots: Math.max(1, Number(ext.spots) || 1) });
    if (pic) c.setImage(`rec.${nid}`, pic);
    if (embedded) { setV(blank()); setPic(null); setSaved(true); setTimeout(() => setSaved(false), 1600); return; }
    if (rec) c.back(); else go({ screen: "record", id: nid }, true);
  };
  const fields = entity.fields.filter((f) => f.type !== "image");
  const mainE = mainEntity(bp);
  const mainTitles = entity.id === mainE.id ? [] : (d.records[mainE.id] || []).map((r) => titleOf(mainE, r)).filter(Boolean);
  const basedOn = (f) => f.type === "text" && mainTitles.length > 0 && /^based on$/i.test(f.name);
  return (
    <div className={embedded ? "" : "max-w-4xl"}>
      {!embedded && <Back />}
      {!embedded && <h1 className="text-2xl font-extrabold tracking-tight mb-4">{rec ? `Edit ${entity.name.toLowerCase()}` : `New ${entity.name.toLowerCase()}`}</h1>}
      <form className="grid md:grid-cols-2 gap-x-6 gap-y-4 rounded-2xl border border-zinc-200 bg-white p-6 [&>*]:md:col-span-2" onSubmit={submit}>
        {fields.map((f) => (
          <div key={f.id} className={f.type === "longtext" || f === R.title ? "" : "md:!col-span-1"}>
            <label className="block text-sm font-semibold">{f.name}{basedOn(f)
              // 27.12: "Based on" a thing of the main list (a maker's product): pick it from that list
              ? <select value={v[f.id] || ""} onChange={(e) => set(f)(e.target.value)} className="mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 font-normal bg-white" data-based-on>
                  <option value="">Choose…</option>{mainTitles.map((t) => <option key={t}>{t}</option>)}
                </select>
              : <FieldInput field={f} value={v[f.id]} onChange={set(f)} people={people} />}</label>
            {f === R.title && err && <div className="text-sm text-rose-700 mt-1">{err}</div>}
            {f === R.price && market && <label className="block text-sm font-semibold mt-3">Per<input value={ext.unit} onChange={(e) => setExt({ ...ext, unit: e.target.value })} placeholder="per person" className={input} /></label>}
          </div>
        ))}
        {(R.image || (c.has("f.images") && !entity.custom)) && (
          <div>
            <div className="text-sm font-semibold mb-1">Picture</div>
            <div className="flex items-center gap-3">
              {pic || (rec && c.demo.images[`rec.${rec.id}`]) ? <img src={pic || imageSrc(c.demo.images[`rec.${rec.id}`])} alt="" className="w-24 h-16 object-cover rounded-lg" /> : <div className="w-24 h-16 rounded-lg bg-zinc-100" />}
              <Btn kind="ghost" onClick={async () => { const p = await pickPicture(); if (p) setPic(p); }}><ImagePlus size={16} />Upload</Btn>
            </div>
          </div>
        )}
        {market && <Zone f="f.capacity"><label className="block text-sm font-semibold">Spots<input value={ext.spots} onChange={(e) => setExt({ ...ext, spots: e.target.value.replace(/[^\d]/g, "") })} className={input + " w-32"} /></label></Zone>}
        {market && (
          <Zone f="f.calendar">
            <div className="text-sm font-semibold mb-1">Dates</div>
            <div className="flex flex-wrap gap-2 mb-2">{ext.dates.map((x) => <span key={x.id} className="flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1 text-sm">{x.label}<button type="button" aria-label={`Remove ${x.label}`} onClick={() => setExt({ ...ext, dates: ext.dates.filter((y) => y.id !== x.id) })}><X size={12} /></button></span>)}</div>
            <div className="flex gap-2"><input value={newDate} onChange={(e) => setNewDate(e.target.value)} placeholder="e.g. Fri 20:00" className="h-10 rounded-xl border border-zinc-200 px-3 text-sm" /><Btn kind="ghost" onClick={() => { if (newDate.trim()) { setExt({ ...ext, dates: [...ext.dates, { id: uid("d"), label: newDate.trim() }] }); setNewDate(""); } }}>Add date</Btn></div>
          </Zone>
        )}
        {!entity.custom && <Zone f="f.checklist">
          <div className="text-sm font-semibold mb-1">What to bring</div>
          <div className="flex flex-wrap gap-2 mb-2">{ext.bring.map((x, i) => <span key={i} className="flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1 text-sm">{x}<button type="button" aria-label={`Remove ${x}`} onClick={() => setExt({ ...ext, bring: ext.bring.filter((_, j) => j !== i) })}><X size={12} /></button></span>)}</div>
          <div className="flex gap-2"><input value={newBring} onChange={(e) => setNewBring(e.target.value)} placeholder="e.g. Comfortable shoes" className="h-10 rounded-xl border border-zinc-200 px-3 text-sm" /><Btn kind="ghost" onClick={() => { if (newBring.trim()) { setExt({ ...ext, bring: [...ext.bring, newBring.trim()] }); setNewBring(""); } }}>Add</Btn></div>
        </Zone>}
        <div className="flex gap-2 pt-2 items-center"><Btn type="submit">{rec ? "Save changes" : market ? "Publish" : "Add"}</Btn>{!embedded && <Btn kind="ghost" onClick={() => c.back()}>Cancel</Btn>}{saved && <span className="text-sm text-emerald-700">Added</span>}</div>
      </form>
    </div>
  );
}
