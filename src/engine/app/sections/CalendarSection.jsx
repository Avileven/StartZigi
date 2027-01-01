"use client";
// StartZig Language - Calendar section v0.3
// Created: 2026-12-22
// Changed: 2027-01-01: phone view: short day letters, low cells with dots, tapping a day lists it under the month with an Add box.
// Target path in the project: src/engine/app/sections/CalendarSection.jsx
//
// Marketplace: the provider's dates with how many are booked. Any other app: a month view of the
// records by their date field; click a day to add a record on it, click a record to open it.

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDemo } from "../kit";
import { Empty } from "./ui";
import { roles, val, titleOf, entityOf, mainEntity, LIVE } from "../runtime.js";

export default function CalendarSection({ section }) {
  const c = useDemo();
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  return c.bp.base === "base.marketplace" ? <MarketDates entity={entity} /> : <Month entity={entity} />;
}

function MarketDates({ entity }) {
  const c = useDemo();
  const { data: d, go, has } = c;
  const mine = (d.records[entity.id] || []).filter((i) => i.ownerId === c.meId || c.side !== "provider");
  const rows = mine.flatMap((i) => i.dates.map((x) => ({ item: i, date: x, booked: d.bookings.filter((b) => b.itemId === i.id && b.dateId === x.id && LIVE.includes(b.status)).reduce((s, b) => s + b.qty, 0) })));
  return rows.length ? (
    <div className="rounded-2xl border border-zinc-200 bg-white">{rows.map(({ item, date, booked }) => (
      <button key={date.id} type="button" onClick={() => go({ screen: "record", id: item.id })} className="w-full flex items-center gap-4 p-4 border-b border-zinc-100 last:border-0 text-left hover:bg-zinc-50">
        <span className="w-28 font-bold">{date.label}</span><span className="flex-1">{titleOf(entity, item)}</span>
        <span className="text-sm text-zinc-600">{booked} booked{has("f.capacity") ? ` of ${item.spots}` : ""}</span>
      </button>))}</div>
  ) : <Empty>Add dates to your {entity.plural.toLowerCase()} to see them here.</Empty>;
}

const iso = (y, m, day) => `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

function Month({ entity }) {
  const c = useDemo();
  const R = roles(entity);
  const list = c.data.records[entity.id] || [];
  const dated = list.filter((r) => /^\d{4}-\d{2}-\d{2}/.test(String(val(r, R.date) || "")));
  const first = dated.length ? new Date(String(val(dated[0], R.date)).slice(0, 10)) : new Date();
  const [ym, setYm] = useState({ y: first.getFullYear(), m: first.getMonth() });
  const [quick, setQuick] = useState(null);
  const [text, setText] = useState("");
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const lead = new Date(ym.y, ym.m, 1).getDay();
  const label = new Date(ym.y, ym.m, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
  const move = (k) => setYm(({ y, m }) => { const t = new Date(y, m + k, 1); return { y: t.getFullYear(), m: t.getMonth() }; });
  const add = (day) => {
    if (!text.trim() || !R.title) return;
    const v = { [R.title.id]: text.trim(), [R.date.id]: day };
    for (const f of entity.fields) if (f.type === "choice" && !v[f.id]) v[f.id] = f.options[0];
    c.A.saveRecord(entity.id, v); setText(""); // the day stays open, so the new one shows in its list
  };
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4">
      <div className="flex items-center justify-between mb-3">
        <button type="button" aria-label="Previous month" onClick={() => move(-1)} className="p-2 rounded-lg hover:bg-zinc-100"><ChevronLeft size={18} /></button>
        <div className="font-bold">{label}</div>
        <button type="button" aria-label="Next month" onClick={() => move(1)} className="p-2 rounded-lg hover:bg-zinc-100"><ChevronRight size={18} /></button>
      </div>
      {/* 1.1.2027: on a phone the days are short letters, the cells low, and a day shows dots; tapping a day lists
          its records under the month, with a box to add one. On a tablet or computer it stays as it was. */}
      <div className="grid grid-cols-7 gap-1 text-xs text-zinc-500 mb-1">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((x) => <div key={x} className="px-1 text-center sm:text-left"><span className="sm:hidden">{x[0]}</span><span className="hidden sm:inline">{x}</span></div>)}</div>
      <div className="grid grid-cols-7 gap-1" data-month-grid>
        {Array.from({ length: lead }, (_, i) => <div key={`x${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const day = iso(ym.y, ym.m, i + 1);
          const here = dated.filter((r) => String(val(r, R.date)).slice(0, 10) === day);
          return (
            <div key={day} data-day={day} className={"min-w-0 min-h-[46px] sm:min-h-[84px] rounded-lg border p-1 text-xs hover:border-zinc-300 " + (quick === day ? "border-zinc-900" : "border-zinc-100")} style={quick === day ? { outline: "2px solid #18181b", outlineOffset: "-1px" } : undefined} onClick={() => { setQuick(day); setText(""); }}>
              <div className="text-zinc-400 text-center sm:text-left">{i + 1}</div>
              {here.length > 0 && <div className="flex justify-center gap-0.5 mt-1 sm:hidden" data-day-dots>{here.slice(0, 3).map((r) => <span key={r.id} className="w-1.5 h-1.5 rounded-full bg-rose-500" />)}</div>}
              <div className="hidden sm:block">
                {here.map((r) => <button key={r.id} type="button" onClick={(e) => { e.stopPropagation(); c.go({ screen: "record", id: r.id }); }} className="block w-full truncate text-left rounded bg-rose-50 text-rose-800 px-1 py-0.5 mt-0.5">{titleOf(entity, r)}</button>)}
                {quick === day && (
                  <form onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); add(day); }} className="mt-1">
                    <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={`New ${entity.name.toLowerCase()}`} className="w-full rounded border border-zinc-300 px-1 py-0.5" />
                  </form>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {quick && (
        <div className="sm:hidden mt-3 rounded-xl border border-zinc-200 p-3" data-day-panel>
          <div className="font-semibold text-sm mb-2">{new Date(quick + "T12:00:00").toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div>
          {dated.filter((r) => String(val(r, R.date)).slice(0, 10) === quick).map((r) => (
            <button key={r.id} type="button" onClick={() => c.go({ screen: "record", id: r.id })} className="block w-full text-left rounded-lg bg-rose-50 text-rose-800 px-3 py-2 mb-2 text-sm">{titleOf(entity, r)}</button>
          ))}
          <form onSubmit={(e) => { e.preventDefault(); add(quick); }} className="flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`New ${entity.name.toLowerCase()}`} className="flex-1 min-w-0 rounded-lg border border-zinc-300 px-3 h-10 text-sm" />
            <button type="submit" className="h-10 px-4 rounded-lg bg-zinc-900 text-white text-sm font-semibold">Add</button>
          </form>
        </div>
      )}
      {!dated.length && <div className="text-sm text-zinc-500 mt-3">Click a day to add a {entity.name.toLowerCase()} on it.</div>}
    </div>
  );
}
