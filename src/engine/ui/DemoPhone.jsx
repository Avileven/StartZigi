"use client";
// StartZig Language - Demo views v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/ui/DemoPhone.jsx
//
// Four view types (list, detail, form, profile) drawn from the model, with slots where
// capabilities appear. The views know nothing about specific capabilities: they render slots.

import { createContext, useContext, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { IMPLS } from "./capabilities";
import { getContract } from "../capabilities/contracts.js";

/* A place in the screen where capabilities appear, and where a dragged capability can be dropped. */
function SlotZone({ ctx, name, item, children }) {
  const dragging = ctx.dragging;
  const allowed = !!dragging && !ctx.model.capabilities[dragging] && (getContract(dragging)?.slots || []).includes(name);
  const { setNodeRef, isOver } = useDroppable({ id: `slot:${name}:${item ? item.id : "app"}`, data: { slot: name }, disabled: !allowed });
  if (!allowed) return children;
  return (
    <div ref={setNodeRef} className={"rounded-lg border-2 border-dashed p-1 my-1 " + (isOver ? "border-rose-500 bg-rose-50" : "border-sky-400 bg-sky-50/50")}>
      {children}
      <div className="text-[11px] text-sky-700 text-center">Drop here · {name}</div>
    </div>
  );
}

const SlotCtx = createContext(null);
export const CtxProvider = SlotCtx.Provider;

/* One stable component for every slot, so feature state (open menus, typed text) survives re-renders. */
export function Slot({ name, item }) {
  const ctx = useContext(SlotCtx);
  const parts = [];
  for (const capId of Object.keys(ctx.model.capabilities)) {
    const C = IMPLS[capId] && IMPLS[capId].slots && IMPLS[capId].slots[name];
    if (C) parts.push(<C key={capId} ctx={ctx} item={item} Slot={Slot} />);
  }
  return <SlotZone ctx={ctx} name={name} item={item}>{parts.length ? parts : null}</SlotZone>;
}

function Editable({ value, onSave, className }) {
  return (
    <span contentEditable suppressContentEditableWarning className={"outline-none rounded hover:bg-amber-50 focus:bg-amber-50 " + (className || "")}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
      onBlur={(e) => { const v = e.currentTarget.textContent.trim(); if (v && v !== value) onSave(v); else e.currentTarget.textContent = value; }}>
      {value}
    </span>
  );
}

export default function DemoPhone({ ctx }) {
  return <SlotCtx.Provider value={ctx}><Phone ctx={ctx} /></SlotCtx.Provider>;
}

function Phone({ ctx }) {
  const { rt, model } = ctx;
  const ent = model.application.primaryEntity;
  const label = model.entities[ent].label || "Item";
  const me = rt.me();
  const { setNodeRef, isOver } = useDroppable({ id: "phone", data: { slot: "*" }, disabled: !ctx.dragging || !!model.capabilities[ctx.dragging] });
  const nav = ctx.nav;
  const appName = model.content.overrides["app.name"] ?? model.application.name;
  const t = (it) => model.content.overrides[`record.${it.id}.title`] ?? it.title;

  let items = rt.all(ent);
  if (ctx.filter) items = items.filter((x) => (t(x) + " " + x.place).toLowerCase().includes(ctx.filter.toLowerCase()));

  let body;
  if (nav.view === "item" && rt.get(nav.id)) {
    const it = rt.get(nav.id);
    const host = rt.get(it.providerId);
    body = (
      <div>
        <button className="text-sm text-slate-500 mb-2" onClick={() => ctx.setNav({ view: "home" })}>← Back</button>
        <div className="h-28 rounded-xl bg-sky-100 flex items-center justify-center text-3xl font-semibold text-sky-800 mb-3">{t(it)[0]}</div>
        <h2 className="text-lg font-semibold"><Editable value={t(it)} onSave={(v) => ctx.editText(`record.${it.id}.title`, v)} /></h2>
        <div className="text-sm text-slate-500">{[it.when, it.place].filter(Boolean).join(" · ")}</div>
        <div className="text-sm my-2">{model.roles.provider.label}: {host ? host.name : ""}{it.price ? ` · ${it.price}` : ""}</div>
        {it.level ? <span className="inline-block rounded-md bg-slate-100 text-xs px-2 py-0.5">{it.level}</span> : null}
        <div className="border-t border-slate-100 mt-3 pt-2"><Slot name="detail.actions" item={it} /></div>
        <Slot name="detail.sections" item={it} />
      </div>
    );
  } else if (nav.view === "create") {
    body = <CreateForm ctx={ctx} label={label} />;
  } else if (nav.view === "profile") {
    const mine = rt.all("booking", (b) => b.userId === rt.currentUserId && b.status === "active");
    body = (
      <div>
        <Slot name="profile.sections" />
        {ctx.model.capabilities["cap.booking"] && (
          <div className="py-2">
            <div className="text-xs font-semibold text-slate-500 mb-1">Your bookings</div>
            {mine.length ? mine.map((b) => <div key={b.id} className="text-sm">{rt.get(b.itemId) ? t(rt.get(b.itemId)) : ""} · {b.seats}</div>) : <div className="text-sm text-slate-500">None yet</div>}
          </div>
        )}
      </div>
    );
  } else {
    body = (
      <div>
        {me && me.role === "provider" && model.capabilities["cap.session_listing"] && (
          <button className="w-full rounded-lg border border-dashed border-slate-400 text-sm py-2 mb-2" onClick={() => ctx.setNav({ view: "create" })}>+ New {label.toLowerCase()}</button>
        )}
        <Slot name="list.toolbar" />
        <div className="space-y-3 mt-2">
          {items.map((it) => (
            <div key={it.id} className="rounded-xl border border-slate-200 bg-white p-3 cursor-pointer" onClick={() => ctx.setNav({ view: "item", id: it.id })}>
              <div className="h-16 rounded-lg bg-sky-100 flex items-center justify-center text-2xl font-semibold text-sky-800 mb-2">{t(it)[0]}</div>
              <div className="font-semibold">{t(it)}</div>
              <div className="text-xs text-slate-500">{[rt.get(it.providerId)?.name, it.when, it.place].filter(Boolean).join(" · ")}</div>
              <div className="flex items-center justify-between mt-2 gap-2">
                <div className="flex flex-wrap gap-1"><Slot name="card.badges" item={it} /></div>
                <span className="text-sm font-semibold">{it.price}</span>
              </div>
              <Slot name="card.footer" item={it} />
            </div>
          ))}
          {!items.length && <div className="text-sm text-slate-500">No {label.toLowerCase()}s</div>}
        </div>
      </div>
    );
  }

  return (
    <div ref={setNodeRef} className={"w-[360px] h-[720px] rounded-[40px] border-[10px] bg-slate-50 flex flex-col overflow-hidden " + (isOver ? "border-rose-500" : ctx.dragging ? "border-sky-500" : "border-slate-900")} dir="ltr">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 bg-white border-b border-slate-100">
        <span className="font-bold text-lg"><Editable value={appName} onSave={(v) => ctx.editText("app.name", v)} /></span>
        <span className="flex items-center gap-2"><Slot name="app.header" /></span>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3">{body}</div>
      <div className="flex justify-around border-t border-slate-200 bg-white py-2 text-sm">
        <button className={nav.view === "home" ? "font-semibold" : "text-slate-500"} onClick={() => ctx.setNav({ view: "home" })}>Home</button>
        <button className={nav.view === "profile" ? "font-semibold" : "text-slate-500"} onClick={() => ctx.setNav({ view: "profile" })}>Profile</button>
      </div>
      {ctx.dragging && !model.capabilities[ctx.dragging] && (
        <div className="text-center text-xs bg-sky-600 text-white py-1">Drop on the phone to add · highlighted spots show where it appears</div>
      )}
    </div>
  );
}

function CreateForm({ ctx, label }) {
  const [f, setF] = useState({ title: "", when: "", place: "", price: "", seats: "8" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const input = "w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm";
  return (
    <form className="space-y-2" onSubmit={async (e) => {
      e.preventDefault();
      const r = await ctx.run("cap.session_listing", "createItem", f);
      if (r.ok) ctx.setNav({ view: "item", id: r.id });
    }}>
      <div className="font-semibold">New {label.toLowerCase()}</div>
      <input className={input} placeholder="Title" value={f.title} onChange={set("title")} />
      <input className={input} placeholder="When" value={f.when} onChange={set("when")} />
      <input className={input} placeholder="Where" value={f.place} onChange={set("place")} />
      <input className={input} placeholder="Price" value={f.price} onChange={set("price")} />
      <input className={input} placeholder="Seats" type="number" min="1" value={f.seats} onChange={set("seats")} />
      <div className="flex gap-2">
        <button className="rounded-lg bg-slate-900 text-white text-sm px-3 py-1.5" type="submit">Publish</button>
        <button className="rounded-lg border border-slate-300 text-sm px-3 py-1.5" type="button" onClick={() => ctx.setNav({ view: "home" })}>Cancel</button>
      </div>
    </form>
  );
}
