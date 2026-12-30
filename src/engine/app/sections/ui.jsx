"use client";
// StartZig Language - Shared pieces of the sections v0.3
// Changed 2026-12-30 (later): a card shows a picture only if the person added one; otherwise a small topic icon (Add picture in Edit mode).
// Created: 2026-12-22
// Changed 2026-12-30: in Edit mode a card has an X that removes the record (with Undo; never the last one).
// Target path in the project: src/engine/app/sections/ui.jsx

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Heart, Star, ExternalLink, FileText, Play } from "lucide-react";
import { TopicIcon, AddPicture, hasPicture, RemoveX, Img, Zone, money, useDemo, glow } from "../kit";
import { MediaPlayer, MediaInput } from "./Media";
import { roles, val, titleOf, spotsLeft, ratingOf } from "../runtime.js";

export function Btn({ children, onClick, kind = "primary", className = "", disabled, type = "button", label }) {
  const k = kind === "primary" ? "bg-rose-600 text-white hover:bg-rose-700" : kind === "dark" ? "bg-zinc-900 text-white" : kind === "danger" ? "border border-rose-300 text-rose-700 bg-white" : "border border-zinc-300 bg-white hover:bg-zinc-50";
  return <button type={type} aria-label={label} disabled={disabled} onClick={onClick} className={"sz-btn inline-flex items-center justify-center gap-1.5 rounded-xl px-4 h-10 text-sm font-semibold disabled:opacity-40 " + k + " " + className}>{children}</button>;
}
export function Empty({ children }) { return <div data-empty="" className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-500">{children}</div>; }
export function H1({ children }) { return <h1 className="text-2xl font-extrabold tracking-tight mb-4">{children}</h1>; }
export function Stars({ value, size = 14 }) {
  return <span className="inline-flex text-amber-500">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} fill={i <= Math.round(value) ? "currentColor" : "none"} />)}</span>;
}
export function Back({ label = "Back" }) {
  const { back } = useDemo();
  return <button type="button" onClick={back} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 mb-4"><ArrowLeft size={16} /> {label}</button>;
}
export const statusChip = (s) => ({
  requested: "bg-amber-50 text-amber-800", confirmed: "bg-emerald-50 text-emerald-800", declined: "bg-zinc-100 text-zinc-600",
  cancelled: "bg-zinc-100 text-zinc-600", completed: "bg-sky-50 text-sky-800",
}[s]);
export const nameOfUser = (d, id) => (d.users.find((u) => u.id === id) || {}).name || "Someone";

/** Shows one value by its field type. */
export function FieldValue({ field, value, compact = false }) {
  if ((value === undefined || value === null || value === "") && field.type !== "media") return <span className="text-zinc-400">—</span>;
  switch (field.type) {
    case "money": return <span>{money(value)}</span>;
    case "bool": return <span>{value === true || value === "true" || value === "Yes" ? "Yes" : "No"}</span>;
    case "rating": return <Stars value={Number(value) || 0} />;
    case "link": return <a href={String(value).startsWith("http") ? value : `https://${value}`} target="_blank" rel="noreferrer" className="text-rose-600 inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>{String(value)}<ExternalLink size={12} /></a>;
    case "file": return <span className="inline-flex items-center gap-1"><FileText size={14} />{String(value)}</span>;
    case "media": return <MediaPlayer field={field} value={value} compact={compact} />;
    case "image": return null;
    case "choice": return <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold">{String(value)}</span>;
    default: return <span>{Array.isArray(value) ? value.join(", ") : String(value)}</span>;
  }
}

/** An input for one field, by its type. */
export function FieldInput({ field, value, onChange, people = [] }) {
  const cls = "mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 font-normal bg-white";
  switch (field.type) {
    case "longtext": return <textarea value={value || ""} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full h-24 rounded-xl border border-zinc-200 p-3 font-normal" />;
    case "money": case "number": case "rating":
      return <input value={value ?? ""} inputMode="decimal" onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))} className={cls} />;
    case "date": return <input type="date" value={value || ""} onChange={(e) => onChange(e.target.value)} className={cls} />;
    case "time": return <input value={value || ""} placeholder="e.g. 18:30" onChange={(e) => onChange(e.target.value)} className={cls} />;
    case "bool": return <span className="flex items-center gap-2 mt-2 font-normal"><input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} />Yes</span>;
    case "choice": return <select value={value || ""} onChange={(e) => onChange(e.target.value)} className={cls}>{(field.options || []).map((o) => <option key={o}>{o}</option>)}</select>;
    case "person": return <select value={value || ""} onChange={(e) => onChange(e.target.value)} className={cls}><option value="">Nobody</option>{people.map((p) => <option key={p}>{p}</option>)}</select>;
    case "image": return null;
    case "media": return <MediaInput value={value} onChange={onChange} />;
    default: return <input value={value || ""} placeholder={field.type === "link" ? "https://" : field.type === "media" || field.type === "file" ? "File name" : ""} onChange={(e) => onChange(e.target.value)} className={cls} />;
  }
}

/** A record as a card. Works for any entity; marketplace parts show when their features are on. */
export function Card({ entity, rec }) {
  const c = useDemo();
  const { data: d, go, has, bp } = c;
  const R = roles(entity);
  const market = bp.base === "base.marketplace";
  const fav = d.favs.some((f) => f.userId === c.meId && f.itemId === rec.id);
  const r = ratingOf(d, [rec.id]);
  const owner = d.users.find((u) => u.id === rec.ownerId);
  const left = has("f.capacity") && market ? (rec.dates.length && has("f.calendar") ? rec.dates.reduce((s, x) => s + spotsLeft(d, rec, x.id), 0) : spotsLeft(d, rec, null)) : null;
  // 30.12 (founder): minimal look: a picture only if the person added one; otherwise a small icon by topic
  const showImg = hasPicture(c, `rec.${rec.id}`);
  const sub = [R.cat && val(rec, R.cat), R.place && val(rec, R.place)].filter(Boolean).join(" · ");
  const others = entity.fields.filter((f) => ![R.title, R.desc, R.price, R.place, R.cat, R.image].includes(f)).slice(0, 2);
  return (
    <div role="button" tabIndex={0} onClick={() => go({ screen: "record", id: rec.id })} onKeyDown={(e) => { if (e.key === "Enter") go({ screen: "record", id: rec.id }); }}
      className="relative text-left rounded-2xl bg-white border border-zinc-200 overflow-hidden hover:shadow-md transition cursor-pointer" data-rec={rec.id}>
      <RemoveX count={(d.records[entity.id] || []).length} label={`Remove ${titleOf(entity, rec) || "this item"}`} onRemove={() => c.A.deleteRecord(entity.id, rec.id)} className={showImg && has("f.favorites") ? "!right-12" : "!top-4"} />
      {showImg && (
        <div className="relative">
          <Img k={`rec.${rec.id}`} word={entity.name} n={rec.n} className="h-44" />
          {R.cat && val(rec, R.cat) && <span className="sz-tag absolute top-3 left-3 px-2.5 py-1 text-[11px] font-bold pointer-events-none">{val(rec, R.cat)}</span>}
          <Zone f="f.favorites" inline className="absolute top-2 right-2">
            <button type="button" aria-label={fav ? "Remove from saved" : "Save"} onClick={(e) => { e.stopPropagation(); c.A.toggleFav(rec.id); }}
              className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-rose-600"><Heart size={16} fill={fav ? "currentColor" : "none"} /></button>
          </Zone>
        </div>
      )}
      {!showImg && (
        <div className="flex items-center gap-2 px-4 pt-4" data-card-head>
          <TopicIcon words={[R.cat && val(rec, R.cat), entity.name]} className="w-9 h-9" />
          {R.cat && val(rec, R.cat) && <span className="sz-tag px-2.5 py-1 text-[11px] font-bold">{val(rec, R.cat)}</span>}
          <span className="ml-auto flex items-center gap-1 mr-8">
            <AddPicture k={`rec.${rec.id}`} word={entity.name} label="Picture" />
            <Zone f="f.favorites" inline>
              <button type="button" aria-label={fav ? "Remove from saved" : "Save"} onClick={(e) => { e.stopPropagation(); c.A.toggleFav(rec.id); }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-rose-600 hover:bg-rose-50"><Heart size={16} fill={fav ? "currentColor" : "none"} /></button>
            </Zone>
          </span>
        </div>
      )}
      <div className="p-4 relative group/card">
        {c.mode === "edit" && <button type="button" data-open="" onClick={(e) => { e.stopPropagation(); go({ screen: "record", id: rec.id }); }} className="absolute bottom-3 right-3 z-10 rounded-full bg-zinc-900 text-white text-xs font-semibold px-3 py-1 opacity-0 group-hover/card:opacity-100 focus:opacity-100">Open →</button>}
        {sub && <div className="text-xs text-zinc-500 mb-1">{[R.cat, R.place].filter((f) => f && val(rec, f)).map((f, i) => <span key={f.id}>{i ? " · " : ""}<EditableValue entityId={entity.id} rec={rec} field={f}>{val(rec, f)}</EditableValue></span>)}</div>}
        <div className="sz-display text-lg font-bold leading-snug">{R.title ? <EditableValue entityId={entity.id} rec={rec} field={R.title}>{titleOf(entity, rec)}</EditableValue> : titleOf(entity, rec)}</div>
        {market && <div className="text-sm text-zinc-500 mt-0.5">{owner?.name}</div>}
        {!market && others.map((f) => <div key={f.id} className="text-sm text-zinc-500 mt-0.5"><EditableValue entityId={entity.id} rec={rec} field={f}><FieldValue field={f} value={val(rec, f)} compact /></EditableValue></div>)}
        {(R.price || market) && (
          <div className="flex items-center justify-between mt-3">
            {R.price ? <span className="font-extrabold"><EditableValue entityId={entity.id} rec={rec} field={R.price}>{money(val(rec, R.price))}</EditableValue> <span className="text-xs font-normal text-zinc-500">{rec.unit}</span></span> : <span />}
            <span className="flex items-center gap-2 text-xs">
              <Zone f="f.reviews" inline>{r ? <span className="flex items-center gap-1"><Star size={12} className="text-amber-500" fill="currentColor" />{r.avg.toFixed(1)} ({r.n})</span> : <span className="text-zinc-400">New</span>}</Zone>
              {market && <Zone f="f.capacity" inline><span className={"rounded-md px-1.5 py-0.5 " + (left ? "bg-zinc-100" : "bg-rose-50 text-rose-700")}>{left ? `${left} ${left === 1 ? "spot" : "spots"}` : "Full"}</span></Zone>}
            </span>
          </div>
        )}
        {false && <Zone f="f.favorites" inline className="mt-2">
          <button type="button" aria-label={fav ? "Remove from saved" : "Save"} onClick={(e) => { e.stopPropagation(); c.A.toggleFav(rec.id); }} className="text-rose-600 text-xs font-semibold flex items-center gap-1"><Heart size={14} fill={fav ? "currentColor" : "none"} />{fav ? "Saved" : "Save"}</button>
        </Zone>}
      </div>
    </div>
  );
}

/** A value of a record. In Edit mode a click turns it into an input; Enter or leaving the box saves it. */
export function EditableValue({ entityId, rec, field, className = "", children }) {
  const c = useDemo();
  const [on, setOn] = useState(false);
  const [v, setV] = useState("");
  const box = useRef(null);
  const shown = useRef(null);
  const [saved, setSaved] = useState(0);
  const value = rec.v[field.id];
  useEffect(() => { if (saved) glow(shown.current); }, [saved]);
  useEffect(() => { if (on && box.current) { const el = box.current.querySelector("input,textarea,select"); if (el) { el.focus(); if (el.select) el.select(); } } }, [on]);
  if (c.mode !== "edit" || field.type === "image") return <span className={className}>{children ?? <FieldValue field={field} value={value} />}</span>;
  if (!on && (field.type === "media" || field.type === "link")) {
    return (
      <span className={className + " inline-flex items-center gap-2"}>
        {children ?? <FieldValue field={field} value={value} />}
        <button type="button" data-edit={field.name} onClick={(e) => { e.stopPropagation(); setV(value ?? ""); setOn(true); }} className="text-xs text-rose-600 font-semibold">Change</button>
      </span>
    );
  }
  if (!on) {
    return (
      <span ref={shown} role="button" tabIndex={0} title="Click to edit" data-edit={field.name} className={className + " rounded cursor-text hover:outline hover:outline-2 hover:outline-dashed hover:outline-rose-400"}
        onClick={(e) => { e.stopPropagation(); setV(value ?? ""); setOn(true); }} onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setV(value ?? ""); setOn(true); } }}>
        {children ?? <FieldValue field={field} value={value} />}
      </span>
    );
  }
  const save = (x) => {
    setOn(false);
    let out = x;
    if (["money", "number", "rating"].includes(field.type)) out = x === "" ? "" : Number(x) || 0;
    if (out !== value) { c.A.setValue(entityId, rec.id, field.id, out); setSaved((n) => n + 1); if (c.saved) c.saved(); }
  };
  return (
    <span ref={box} className="inline-block min-w-[200px]" onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" && field.type !== "longtext") { e.preventDefault(); save(v); } if (e.key === "Escape") setOn(false); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) save(v); }}>
      <FieldInput field={field} value={v} onChange={setV} people={c.data.users.map((u) => u.name)} />
    </span>
  );
}

/** The options of a choice field as chips. In Edit mode: add, rename (double-click) and remove options. */
export function OptionChips({ entityId, field, value, onPick, extra = null }) {
  const c = useDemo();
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState(null);
  const [text, setText] = useState("");
  const edit = c.mode === "edit" && c.setOptions;
  const opts = field.options || [];
  const commit = () => {
    const t = text.trim();
    if (renaming !== null) { if (t && !opts.includes(t)) { c.setOptions(entityId, field.id, opts.map((o) => (o === renaming ? t : o)), renaming, t); if (value === renaming) onPick(t); } setRenaming(null); }
    else { if (t && !opts.includes(t)) c.setOptions(entityId, field.id, [...opts, t]); setAdding(false); }
    setText("");
  };
  const input = <input autoFocus value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } if (e.key === "Escape") { setAdding(false); setRenaming(null); } }} aria-label="Option name" className="h-9 w-32 rounded-full border-2 border-rose-500 px-3 text-sm outline-none" />;
  return (
    <div className="flex flex-wrap gap-2 mb-5">
      {["All", ...opts].map((x) => (renaming === x ? <span key={x}>{input}</span> : (
        <span key={x} className="relative group/chip">
          <button type="button" onClick={() => onPick(x)} onDoubleClick={() => { if (edit && x !== "All") { setRenaming(x); setText(x); } }} title={edit && x !== "All" ? "Double-click to rename" : undefined}
            className={"rounded-full px-4 h-9 text-sm font-semibold border " + (value === x ? "bg-zinc-900 text-white border-zinc-900" : "bg-white border-zinc-200")}>{x}</button>
          {edit && x !== "All" && opts.length > 1 && <button type="button" aria-label={`Remove option ${x}`} onClick={() => { c.setOptions(entityId, field.id, opts.filter((o) => o !== x), x, null); if (value === x) onPick("All"); }} className="absolute -top-1.5 -right-1.5 hidden group-hover/chip:flex w-5 h-5 rounded-full bg-zinc-900 text-white text-xs items-center justify-center">×</button>}
        </span>
      )))}
      {edit && (adding ? input : <button type="button" onClick={() => { setAdding(true); setText(""); }} className="rounded-full px-4 h-9 text-sm font-semibold border border-dashed border-zinc-400 text-zinc-500">+ Add {field.name.toLowerCase()}</button>)}
      {extra}
    </div>
  );
}
