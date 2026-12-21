"use client";
// StartZig Language - Demo site view v0.2
// Created: 2026-12-21
// Target path in the project: src/engine/ui/DemoSite.jsx
//
// The demo as a full-width web app, built only from the model (no AI).
// mode "edit": texts are editable, each feature shows an X to remove it.
// mode "try":  the demo is used like a real app.

import { createContext, useContext, useState } from "react";
import { IMPLS, seatsLeft } from "./capabilities";

const Ctx = createContext(null);
const INLINE = new Set(["card.badges", "app.header"]);

function Slot({ name, item }) {
  const ctx = useContext(Ctx);
  const parts = [];
  for (const capId of Object.keys(ctx.model.capabilities)) {
    const C = IMPLS[capId] && IMPLS[capId].slots && IMPLS[capId].slots[name];
    if (!C) continue;
    const el = <C ctx={ctx} item={item} Slot={Slot} />;
    if (ctx.mode !== "edit") { parts.push(<span key={capId} className={INLINE.has(name) ? "" : "block"}>{el}</span>); continue; }
    const Tag = INLINE.has(name) ? "span" : "div";
    parts.push(
      <Tag key={capId} className={"relative group rounded-md outline-offset-2 hover:outline hover:outline-1 hover:outline-rose-300 " + (INLINE.has(name) ? "inline-block" : "block")}>
        {el}
        <button type="button" aria-label={"Remove " + ctx.labelOf(capId)} title={"Remove " + ctx.labelOf(capId)}
          className="absolute -top-2 -right-2 z-10 hidden group-hover:flex w-5 h-5 rounded-full bg-zinc-900 text-white text-[11px] items-center justify-center"
          onClick={(e) => { e.stopPropagation(); ctx.removeCap(capId); }}>✕</button>
      </Tag>
    );
  }
  return parts.length ? <>{parts}</> : null;
}

function Text({ path, value, className, as: Tag = "span" }) {
  const ctx = useContext(Ctx);
  const v = ctx.model.content.overrides[path] ?? value;
  if (ctx.mode !== "edit") return <Tag className={className}>{v}</Tag>;
  return (
    <Tag contentEditable suppressContentEditableWarning
      className={(className || "") + " outline-none rounded cursor-text hover:outline hover:outline-2 hover:outline-dashed hover:outline-rose-400 focus:outline focus:outline-2 focus:outline-rose-500"}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
      onBlur={(e) => { const t = e.currentTarget.textContent.trim(); if (t && t !== v) ctx.editText(path, t); else e.currentTarget.textContent = v; }}>
      {v}
    </Tag>
  );
}

/** A generic photo for the template: chosen by the item word, with a soft colour if it does not load. */
export function Photo({ word, n, className }) {
  const [failed, setFailed] = useState(false);
  const tones = ["#f5d0a9", "#cfe3f5", "#d8ecd0", "#ecd8f0", "#f3e3a3"];
  const kw = encodeURIComponent(String(word || "people").toLowerCase().split(" ")[0]);
  return (
    <div className={"overflow-hidden bg-zinc-100 " + (className || "")} style={{ background: tones[n % tones.length] }}>
      {!failed && <img src={`https://loremflickr.com/800/500/${kw}?lock=${n + 7}`} alt="" className="w-full h-full object-cover" onError={() => setFailed(true)} />}
    </div>
  );
}

export default function DemoSite({ ctx }) {
  return <Ctx.Provider value={ctx}><Site /></Ctx.Provider>;
}

function Site() {
  const ctx = useContext(Ctx);
  const { rt, model, names } = ctx;
  const ent = model.application.primaryEntity;
  const itemWord = names.item || model.entities[ent].label || "Item";
  const itemsWord = names.items || itemWord + "s";
  const [open, setOpen] = useState(null);
  const [panel, setPanel] = useState(null);
  const t = (it) => model.content.overrides[`record.${it.id}.title`] ?? it.title;

  let items = rt.all(ent);
  if (ctx.filter) items = items.filter((x) => (t(x) + " " + x.place).toLowerCase().includes(ctx.filter.toLowerCase()));
  const openItem = open && rt.get(open);

  return (
    <div className="relative bg-white rounded-2xl border border-zinc-200 min-h-full" dir="ltr">
      <nav className="flex items-center justify-between px-8 py-5">
        <Text path="app.name" value={model.application.name} className="text-2xl font-extrabold text-rose-700" />
        <div className="flex items-center gap-6 text-[15px] text-zinc-600">
          <span>{itemsWord}</span>
          {model.capabilities["cap.booking"] && <button type="button" onClick={() => setPanel("mine")}>My bookings</button>}
          <Slot name="app.header" />
        </div>
      </nav>

      <div className="px-8">
        <div className="relative h-56 rounded-2xl overflow-hidden mb-6">
          <Photo word={itemWord} n={0} className="absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/65 to-black/10" />
          <div className="absolute left-9 top-10 text-white max-w-xl">
            <Text as="div" path="hero.title" value={`Find your next ${itemWord.toLowerCase()}`} className="text-4xl font-extrabold tracking-tight" />
            <Text as="div" path="hero.subtitle" value={`${itemsWord} from ${(model.roles.provider.label || "people").toLowerCase()}s near you`} className="text-lg mt-2 opacity-90" />
          </div>
        </div>

        <div className="mb-4"><Slot name="list.toolbar" /></div>

        <div className="grid grid-cols-3 gap-5 pb-8">
          {items.map((it, n) => (
            <div key={it.id} className="rounded-2xl border border-zinc-200 overflow-hidden bg-white cursor-pointer" onClick={() => setOpen(it.id)}>
              <Photo word={itemWord} n={n + 1} className="h-44" />
              <div className="p-4">
                <Text as="div" path={`record.${it.id}.title`} value={it.title} className="text-lg font-bold" />
                <div className="text-sm text-zinc-500 mt-1">{[rt.get(it.providerId)?.name, it.when, it.place].filter(Boolean).join(" · ")}</div>
                <div className="flex items-center justify-between mt-3 gap-2">
                  <div className="flex flex-wrap gap-1.5"><Slot name="card.badges" item={it} /></div>
                  <span className="font-extrabold">{it.price}</span>
                </div>
                <Slot name="card.footer" item={it} />
                {model.capabilities["cap.booking"] && (seatsLeft(rt, it) > 0
                  ? <div className="mt-3 h-10 rounded-xl bg-rose-600 text-white font-bold flex items-center justify-center">{names.action || "Book"}</div>
                  : <div className="mt-3 h-10 rounded-xl border-2 border-zinc-900 font-bold flex items-center justify-center">{model.capabilities["cap.waitlist"] ? "Join waitlist" : "Full"}</div>)}
              </div>
            </div>
          ))}
          {!items.length && <div className="text-zinc-500">No {itemsWord.toLowerCase()} yet</div>}
        </div>
      </div>

      {openItem && (
        <Overlay onClose={() => setOpen(null)}>
          <Photo word={itemWord} n={items.indexOf(openItem) + 1} className="h-44 rounded-xl" />
          <Text as="div" path={`record.${openItem.id}.title`} value={openItem.title} className="text-2xl font-extrabold mt-4" />
          <div className="text-zinc-500 mt-1">{[openItem.when, openItem.place].filter(Boolean).join(" · ")}</div>
          <div className="mt-2">{model.roles.provider.label}: {rt.get(openItem.providerId)?.name}{openItem.price ? ` · ${openItem.price}` : ""}</div>
          <div className="border-t border-zinc-100 mt-4 pt-3"><Slot name="detail.actions" item={openItem} /></div>
          <Slot name="detail.sections" item={openItem} />
        </Overlay>
      )}

      {panel === "mine" && (
        <Overlay onClose={() => setPanel(null)}>
          <Slot name="profile.sections" />
          <div className="font-bold mt-3 mb-1">My bookings</div>
          {rt.all("booking", (b) => b.userId === rt.currentUserId && b.status === "active").map((b) => (
            <div key={b.id} className="text-sm py-1">{rt.get(b.itemId) ? t(rt.get(b.itemId)) : ""} · {b.seats}</div>
          ))}
          {!rt.all("booking", (b) => b.userId === rt.currentUserId && b.status === "active").length && <div className="text-sm text-zinc-500">None yet</div>}
        </Overlay>
      )}
    </div>
  );
}

function Overlay({ children, onClose }) {
  return (
    <div className="absolute inset-0 z-20 bg-black/40 rounded-2xl flex items-start justify-center pt-16" onClick={onClose}>
      <div className="w-[460px] max-h-[80%] overflow-y-auto bg-white rounded-2xl p-6 shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-label="Close" className="absolute top-3 right-4 text-zinc-400 text-xl" onClick={onClose}>×</button>
        {children}
      </div>
    </div>
  );
}
