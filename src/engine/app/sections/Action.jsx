"use client";
// StartZig Language - Action section v0.3, and the booking steps (checkout, done)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Action.jsx
//
// The action section puts the main action of the app on a page: pick a record and do it.
// In this version the action that runs is booking; checkout appears when Payment is on.

import { useState } from "react";
import { Check } from "lucide-react";
import { Img, useDemo, money } from "../kit";
import { Back, Btn, Empty, nameOfUser } from "./ui";
import { roles, val, titleOf, findRecord, mainEntity, entityOf } from "../runtime.js";

export default function ActionSection({ section }) {
  const c = useDemo();
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  const list = c.data.records[entity.id] || [];
  const [pick, setPick] = useState("");
  const label = c.bp.names.action || ({ book: "Book", order: "Order", apply: "Apply", join: "Join", pay: "Pay", request: "Request" }[section.does] || "Book");
  if (!list.length) return <Empty>No {entity.plural.toLowerCase()} yet.</Empty>;
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 flex items-center gap-3 mb-6">
      <select aria-label={`Choose a ${entity.name.toLowerCase()}`} value={pick || list[0].id} onChange={(e) => setPick(e.target.value)} className="flex-1 h-11 rounded-xl border border-zinc-200 px-3">
        {list.map((r) => <option key={r.id} value={r.id}>{titleOf(entity, r)}</option>)}
      </select>
      <Btn className="h-11" onClick={() => c.go({ screen: "record", id: pick || list[0].id })}>{label}</Btn>
    </div>
  );
}

export function Checkout({ id, draft }) {
  const c = useDemo();
  const { data: d, go, A } = c;
  const found = findRecord(d, id);
  if (!found || !draft) return <Empty>Nothing to pay for.</Empty>;
  const entity = entityOf(c.bp, found.entity);
  const item = found.rec;
  const R = roles(entity);
  const price = Number(val(item, R.price)) || 0;
  const date = item.dates.find((x) => x.id === draft.dateId);
  return (
    <div className="max-w-lg mx-auto">
      <Back />
      <h1 className="text-2xl font-extrabold tracking-tight mb-4">Checkout</h1>
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
        <div className="flex gap-3"><Img k={`rec.${item.id}`} word={entity.name} n={item.n} className="w-20 h-16 rounded-lg" editable={false} /><div><div className="font-bold">{titleOf(entity, item)}</div><div className="text-sm text-zinc-500">{date ? date.label + " · " : ""}{draft.qty} × {money(price)}</div></div></div>
        <div className="border-t border-zinc-100 pt-3 flex justify-between"><span>Total</span><b>{money(price * draft.qty)}</b></div>
        <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-sm">Test card ending 4242 · <span className="text-zinc-500">no real money moves in a demo</span></div>
        <Btn className="w-full h-12" onClick={() => { const bid = A.book(item, { ...draft, pay: true }); go({ screen: "done", id: bid }); }}>Pay {money(price * draft.qty)}</Btn>
      </div>
    </div>
  );
}

export function Done({ id }) {
  const c = useDemo();
  const { data: d, go } = c;
  const b = d.bookings.find((x) => x.id === id);
  const found = b && findRecord(d, b.itemId);
  const entity = found ? entityOf(c.bp, found.entity) : mainEntity(c.bp);
  return (
    <div className="max-w-lg mx-auto text-center py-10">
      <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto"><Check size={28} /></div>
      <h1 className="text-2xl font-extrabold mt-4">Request sent</h1>
      <p className="text-zinc-600 mt-2">{found ? `${nameOfUser(d, found.rec.ownerId)} will confirm "${titleOf(entity, found.rec)}".` : ""}{b?.paid ? " Paid with the test card." : ""}</p>
      <div className="flex gap-2 justify-center mt-6"><Btn kind="dark" onClick={() => go({ page: "my_bookings" })}>My bookings</Btn><Btn kind="ghost" onClick={() => go({ page: "explore" })}>Keep exploring {entity.plural.toLowerCase()}</Btn></div>
    </div>
  );
}
