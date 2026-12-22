"use client";
// StartZig Language - Board section v0.3 (columns by a choice field)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Board.jsx
//
// One column per option of the status field. Drag a card to another column, or use the arrows.
// Each column can add a card in place.

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useDemo } from "../kit";
import { FieldValue } from "./ui";
import { roles, val, titleOf, entityOf, mainEntity } from "../runtime.js";

export default function Board({ section }) {
  const c = useDemo();
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  const R = roles(entity);
  const col = R.status;
  const [drag, setDrag] = useState(null);
  const [adding, setAdding] = useState(null);
  const [text, setText] = useState("");
  if (!col) return null;
  const list = c.data.records[entity.id] || [];
  const opts = col.options;
  const move = (r, k) => { const i = opts.indexOf(val(r, col)); const to = opts[Math.max(0, Math.min(opts.length - 1, (i < 0 ? 0 : i) + k))]; c.A.setValue(entity.id, r.id, col.id, to); };
  const add = (o) => {
    if (!text.trim() || !R.title) return;
    const v = { [R.title.id]: text.trim(), [col.id]: o };
    for (const f of entity.fields) if (f.type === "choice" && !v[f.id]) v[f.id] = f.options[0];
    c.A.saveRecord(entity.id, v); setText(""); setAdding(null);
  };
  const extra = entity.fields.filter((f) => f !== R.title && f !== col && ["person", "date", "money", "number", "choice"].includes(f.type)).slice(0, 2);
  return (
    <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: `repeat(${opts.length}, minmax(0, 1fr))` }}>
      {opts.map((o) => {
        const cards = list.filter((r) => (val(r, col) || opts[0]) === o);
        return (
          <div key={o} data-column={o} className="rounded-2xl bg-zinc-100 p-3 min-h-[240px]"
            onDragOver={(e) => { if (drag) { e.preventDefault(); e.stopPropagation(); } }}
            onDrop={(e) => { if (!drag) return; e.preventDefault(); e.stopPropagation(); c.A.setValue(entity.id, drag, col.id, o); setDrag(null); }}>
            <div className="flex items-center justify-between mb-2"><span className="font-bold text-sm">{o}</span><span className="text-xs text-zinc-500">{cards.length}</span></div>
            {cards.map((r) => (
              <div key={r.id} draggable onDragStart={(e) => { e.stopPropagation(); e.dataTransfer.setData("text/record", r.id); setDrag(r.id); }} onDragEnd={() => setDrag(null)}
                className="rounded-xl bg-white border border-zinc-200 p-3 mb-2 cursor-grab">
                <button type="button" onClick={() => c.go({ screen: "record", id: r.id })} className="font-semibold text-sm text-left w-full">{titleOf(entity, r)}</button>
                {extra.map((f) => <div key={f.id} className="text-xs text-zinc-500 mt-1"><FieldValue field={f} value={val(r, f)} compact /></div>)}
                <div className="flex justify-end gap-1 mt-1">
                  <button type="button" aria-label={`Move ${titleOf(entity, r)} back`} disabled={opts.indexOf(o) === 0} onClick={() => move(r, -1)} className="p-1 rounded hover:bg-zinc-100 disabled:opacity-20"><ChevronLeft size={14} /></button>
                  <button type="button" aria-label={`Move ${titleOf(entity, r)} forward`} disabled={opts.indexOf(o) === opts.length - 1} onClick={() => move(r, 1)} className="p-1 rounded hover:bg-zinc-100 disabled:opacity-20"><ChevronRight size={14} /></button>
                </div>
              </div>
            ))}
            {adding === o ? (
              <form onSubmit={(e) => { e.preventDefault(); add(o); }}><input autoFocus value={text} onChange={(e) => setText(e.target.value)} onBlur={() => !text && setAdding(null)} placeholder={`New ${entity.name.toLowerCase()}`} className="w-full h-9 rounded-lg border border-zinc-300 px-2 text-sm" /></form>
            ) : <button type="button" onClick={() => { setAdding(o); setText(""); }} className="w-full text-left text-sm text-zinc-500 hover:text-zinc-900 flex items-center gap-1 px-1 py-1"><Plus size={14} />Add to {o}</button>}
          </div>
        );
      })}
    </div>
  );
}
