"use client";
// StartZig Language - Canvas section v0.3 (phase 5)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Canvas.jsx
//
// A board to drag text, shapes, pictures and page blocks on. For builders and design tools.
// With an entity, each record has its own canvas (pick it at the top). Kept in the demo's data.

import { useRef, useState } from "react";
import { Type, Square, Circle, ImagePlus, LayoutTemplate, Trash2, Copy } from "lucide-react";
import { pickPicture, useDemo } from "../kit";
import { Btn } from "./ui";
import { titleOf, entityOf, L } from "../runtime.js";
import { uid } from "../../library/content.js";

const COLORS = ["#111827", "#e11d48", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed", "#ffffff"];
const BLOCKS = [["Heading", "Your big headline"], ["Button", "Get started"], ["Card", "A short card with a few words"]];

export default function Canvas({ section, page }) {
  const c = useDemo();
  const { data: d } = c;
  const entity = section.entity ? entityOf(c.bp, section.entity) : null;
  const recs = entity ? d.records[entity.id] || [] : [];
  const [pick, setPick] = useState(recs[0]?.id || "");
  const key = entity ? `rec.${pick || recs[0]?.id || "none"}` : `page.${page.id}`;
  const all = d.canvas || {};
  const items = all[key] || [];
  const [sel, setSel] = useState(null);
  const [editing, setEditing] = useState(null);
  const board = useRef(null);
  const drag = useRef(null);
  const save = (next) => c.act((dd) => { dd.canvas = dd.canvas || {}; dd.canvas[key] = next; });
  const add = (it) => { const n = { id: uid("cv"), x: 40 + (items.length % 5) * 30, y: 40 + (items.length % 5) * 30, color: "#111827", ...it }; save([...items, n]); setSel(n.id); };
  const set = (id, patch) => save(items.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const start = (e, it) => {
    if (editing === it.id) return;
    e.preventDefault(); e.stopPropagation(); setSel(it.id);
    const r = board.current.getBoundingClientRect();
    drag.current = { id: it.id, dx: e.clientX - r.left - it.x, dy: e.clientY - r.top - it.y, x: it.x, y: it.y };
    const move = (ev) => { const b = board.current.getBoundingClientRect(); const D = drag.current; if (!D) return; D.x = Math.max(0, Math.min(b.width - 40, ev.clientX - b.left - D.dx)); D.y = Math.max(0, Math.min(b.height - 30, ev.clientY - b.top - D.dy)); const el = board.current.querySelector(`[data-cv="${D.id}"]`); if (el) { el.style.left = D.x + "px"; el.style.top = D.y + "px"; } };
    const up = () => { const D = drag.current; drag.current = null; window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); if (D && (D.x !== it.x || D.y !== it.y)) set(D.id, { x: Math.round(D.x), y: Math.round(D.y) }); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const cur = items.find((x) => x.id === sel);
  return (
    <div className="mb-6">
      {entity && recs.length > 0 && (
        <select aria-label={`Choose a ${entity.name.toLowerCase()}`} value={pick || recs[0].id} onChange={(e) => { setPick(e.target.value); setSel(null); }} className="mb-3 h-10 rounded-xl border border-zinc-200 px-3">
          {recs.map((r) => <option key={r.id} value={r.id}>{titleOf(entity, r)}</option>)}
        </select>
      )}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Btn kind="ghost" onClick={() => add({ kind: "text", text: "Double-click to edit", size: 20 })}><Type size={16} />Text</Btn>
        <Btn kind="ghost" onClick={() => add({ kind: "rect", w: 160, h: 100, color: "#e11d48" })}><Square size={16} />Box</Btn>
        <Btn kind="ghost" onClick={() => add({ kind: "circle", w: 110, h: 110, color: "#2563eb" })}><Circle size={16} />Circle</Btn>
        <Btn kind="ghost" onClick={async () => { const p = await pickPicture(); if (p) add({ kind: "image", src: p, w: 220, h: 150 }); }}><ImagePlus size={16} />Picture</Btn>
        {BLOCKS.map(([k, t]) => <Btn key={k} kind="ghost" onClick={() => add({ kind: "block", block: k, text: t, w: k === "Heading" ? 360 : 220 })}><LayoutTemplate size={16} />{k}</Btn>)}
        {cur && (
          <span className="flex items-center gap-1 ml-auto">
            {COLORS.map((col) => <button key={col} type="button" aria-label={`Color ${col}`} onClick={() => set(cur.id, { color: col })} className={"w-6 h-6 rounded-full border " + (cur.color === col ? "ring-2 ring-offset-1 ring-zinc-900" : "border-zinc-300")} style={{ background: col }} />)}
            <Btn kind="ghost" label="Duplicate" onClick={() => add({ ...cur, id: undefined, x: cur.x + 20, y: cur.y + 20 })}><Copy size={16} /></Btn>
            <Btn kind="ghost" label="Delete item" onClick={() => { save(items.filter((x) => x.id !== cur.id)); setSel(null); }}><Trash2 size={16} /></Btn>
          </span>
        )}
      </div>
      <div ref={board} data-canvas className="relative h-[460px] rounded-2xl border border-zinc-200 bg-white overflow-hidden" style={{ backgroundImage: "radial-gradient(#e4e4e7 1px, transparent 1px)", backgroundSize: "18px 18px" }}
        onPointerDown={() => { setSel(null); setEditing(null); }}>
        {!items.length && <div className="absolute inset-0 flex items-center justify-center text-zinc-400 text-sm pointer-events-none">Add text, a box, a picture or a block, then drag it anywhere.</div>}
        {items.map((it) => {
          const base = { left: it.x, top: it.y, position: "absolute" };
          const ring = sel === it.id ? " outline outline-2 outline-offset-2 outline-sky-500" : "";
          const common = { "data-cv": it.id, onPointerDown: (e) => start(e, it), className: "cursor-move select-none" + ring };
          if (it.kind === "rect" || it.kind === "circle") return <div key={it.id} {...common} style={{ ...base, width: it.w, height: it.h, background: it.color, borderRadius: it.kind === "circle" ? "9999px" : 12 }} />;
          if (it.kind === "image") return <img key={it.id} {...common} alt="" src={it.src} draggable={false} style={{ ...base, width: it.w, height: it.h, objectFit: "cover", borderRadius: 12 }} />;
          const text = editing === it.id
            ? <input autoFocus defaultValue={it.text} aria-label="Edit text" onPointerDown={(e) => e.stopPropagation()} onBlur={(e) => { set(it.id, { text: e.target.value }); setEditing(null); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className="w-full bg-transparent outline-none" />
            : it.text;
          const dbl = { onDoubleClick: (e) => { e.stopPropagation(); setEditing(it.id); } };
          if (it.kind === "block") {
            const st = it.block === "Heading" ? "text-3xl font-extrabold" : it.block === "Button" ? "rounded-xl px-5 py-3 text-white font-semibold text-center" : "rounded-2xl border border-zinc-200 bg-white shadow-sm p-4";
            return <div key={it.id} {...common} {...dbl} className={common.className + " " + st} style={{ ...base, width: it.w, color: it.block === "Button" ? "#fff" : it.color, background: it.block === "Button" ? it.color : undefined }}>{text}</div>;
          }
          return <div key={it.id} {...common} {...dbl} style={{ ...base, color: it.color, fontSize: it.size, fontWeight: 700, minWidth: 80 }}>{text}</div>;
        })}
      </div>
    </div>
  );
}
