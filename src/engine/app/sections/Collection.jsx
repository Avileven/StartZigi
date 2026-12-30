"use client";
// StartZig Language - Collection section v0.3 (a list of records)
// Changed 2026-12-30: in Edit mode a row has an X that removes the record (with Undo; never the last one).
// Created: 2026-12-22
// Changed 2026-12-28: on a phone a list row wraps (title on top, details under it) and a table scrolls sideways.
// Target path in the project: src/engine/app/sections/Collection.jsx
//
// scope all   = every record (search, categories and "Following" when those features are on)
// scope mine  = my records (in a marketplace: the provider's own listings with Edit and Delete)
// scope saved = my favorites
// entity "@booking" = bookings: the customer's own, or the requests on the provider's listings
// view grid | list | table

import { useState } from "react";
import { Search, Plus, Pencil, Trash2, Check, X, Receipt } from "lucide-react";
import { Img, Text, Zone, money, useDemo, RemoveX } from "../kit";
import { Btn, Card, Empty, FieldValue, OptionChips, statusChip, nameOfUser } from "./ui";
import { roles, val, titleOf, mainEntity, entityOf, LIVE } from "../runtime.js";
import { ExportButton } from "./Features";
import { PAGE_EYEBROW } from "../skin.js";

export default function Collection({ section, page }) {
  const c = useDemo();
  if (section.entity === "@booking") return c.side === "provider" && c.bp.base === "base.marketplace" ? <Requests /> : <MyBookings />;
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  if (section.scope === "saved") return <Saved entity={entity} />;
  if (section.scope === "mine") return c.bp.base === "base.marketplace" ? <MyListings entity={entity} /> : <Records entity={entity} section={section} mine />;
  const afterHero = page && page.sections[0] && page.sections[0].type === "hero" && page.sections[1] === section;
  return (
    <>
      {afterHero && (
        <div className="mb-5">
          <div className="sz-eyebrow flex items-center gap-2 text-xs font-semibold mb-1"><span className="inline-block w-6 h-px" style={{ background: "currentColor" }} /><Text p={`eyebrow.${page.id}`} d={PAGE_EYEBROW.explore} /></div>
          <h2 className="sz-display text-4xl font-extrabold tracking-tight"><Text p={`title.list.${page.id}`} d={`All ${entity.plural.toLowerCase()}`} /></h2>
        </div>
      )}
      <Records entity={entity} section={section} />
    </>
  );
}

/* ---------------- any records ---------------- */

function Records({ entity, section, mine = false }) {
  const c = useDemo();
  const { data: d, has, bp, go } = c;
  const R = roles(entity);
  const market = bp.base === "base.marketplace";
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [place, setPlace] = useState("");
  const [sort, setSort] = useState("new");
  const [following, setFollowing] = useState(false);
  const me = d.users.find((u) => u.id === c.meId);
  let list = d.records[entity.id] || [];
  if (mine) list = list.filter((r) => r.ownerId === c.meId || (R.person && val(r, R.person) === me?.name));
  const cats = R.cat ? R.cat.options : [];
  if (has("f.categories") && R.cat) list = list.filter((r) => cat === "All" || val(r, R.cat) === cat);
  if (has("f.search")) {
    if (q) list = list.filter((r) => Object.values(r.v).join(" ").toLowerCase().includes(q.toLowerCase()));
    if (maxPrice && R.price) list = list.filter((r) => Number(val(r, R.price)) <= Number(maxPrice));
    if (place && R.place) list = list.filter((r) => val(r, R.place) === place);
    list = [...list].sort((a, b) => (sort === "low" && R.price ? val(a, R.price) - val(b, R.price) : sort === "high" && R.price ? val(b, R.price) - val(a, R.price) : b.createdAt - a.createdAt));
  }
  if (has("f.follow") && following) list = list.filter((r) => d.follows.some((f) => f.userId === c.meId && f.providerId === r.ownerId));
  const places = R.place ? [...new Set((d.records[entity.id] || []).map((r) => val(r, R.place)).filter(Boolean))] : [];
  const view = section.view || "grid";
  // a tab from a feature request, or a thing kept by this side (27.12, "for"): people add to it, also in a marketplace
  const own = !!entity.custom || entity.side === c.side || (market && entity.id !== mainEntity(c.bp).id && !entity.side);
  const canAdd = !market || own || c.side === "provider";
  return (
    <div className="mb-6">
      {section.title && <div className="font-bold mb-3">{section.title}</div>}
      <Zone f="f.search" className="mb-4">
        <div className="flex flex-wrap gap-2 items-center bg-white rounded-2xl border border-zinc-200 p-2">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] px-2"><Search size={16} className="text-zinc-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${entity.plural.toLowerCase()}`} className="flex-1 h-9 outline-none text-sm" /></div>
          {R.place && <select value={place} onChange={(e) => setPlace(e.target.value)} className="h-9 rounded-lg border border-zinc-200 px-2 text-sm"><option value="">Any place</option>{places.map((p) => <option key={p}>{p}</option>)}</select>}
          {R.price && <input value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ""))} placeholder="Max price" className="h-9 w-28 rounded-lg border border-zinc-200 px-2 text-sm" />}
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-9 rounded-lg border border-zinc-200 px-2 text-sm"><option value="new">Newest</option>{R.price && <><option value="low">Price: low to high</option><option value="high">Price: high to low</option></>}</select>
        </div>
      </Zone>
      {has("f.categories") && R.cat ? (
        <Zone f="f.categories"><OptionChips entityId={entity.id} field={R.cat} value={cat} onPick={setCat} extra={
          <Zone f="f.follow" inline><button type="button" onClick={() => setFollowing(!following)} className={"rounded-full px-4 h-9 text-sm font-semibold border " + (following ? "bg-rose-600 text-white border-rose-600" : "bg-white border-zinc-200")}>Following</button></Zone>} /></Zone>
      ) : has("f.follow") ? (
        <div className="flex flex-wrap gap-2 mb-5"><Zone f="f.follow" inline><button type="button" onClick={() => setFollowing(!following)} className={"rounded-full px-4 h-9 text-sm font-semibold border " + (following ? "bg-rose-600 text-white border-rose-600" : "bg-white border-zinc-200")}>Following</button></Zone></div>
      ) : null}
      {(!market || own) && canAdd && <div className="mb-3 flex gap-2"><Btn kind="dark" onClick={() => go({ screen: "edit", entity: entity.id })}><Plus size={16} />New {entity.name.toLowerCase()}</Btn><ExportButton entity={entity} list={list} /></div>}
      {!list.length ? <Empty>{mine ? `You have no ${entity.plural.toLowerCase()} yet.` : `No ${entity.plural.toLowerCase()} match.`}</Empty>
        : view === "table" ? <Table entity={entity} list={list} />
        : view === "list" ? <div className="space-y-2">{list.map((r) => <Row key={r.id} entity={entity} rec={r} />)}</div>
        : <div className="grid grid-cols-3 gap-5">{list.map((r) => <Card key={r.id} entity={entity} rec={r} />)}</div>}
    </div>
  );
}

function Row({ entity, rec }) {
  const c = useDemo();
  const R = roles(entity);
  const extra = entity.fields.filter((f) => f !== R.title && f.type !== "longtext" && f.type !== "image").slice(0, 3);
  return (
    <div role="button" tabIndex={0} data-rec={rec.id} onClick={() => c.go({ screen: "record", id: rec.id })} onKeyDown={(e) => { if (e.key === "Enter") c.go({ screen: "record", id: rec.id }); }}
      className="relative flex flex-wrap md:flex-nowrap items-center gap-x-4 gap-y-2 rounded-2xl border border-zinc-200 bg-white p-3 pr-10 cursor-pointer hover:bg-zinc-50">
      <RemoveX count={(c.data.records[entity.id] || []).length} label="Remove this item" onRemove={() => c.A.deleteRecord(entity.id, rec.id)} className="!top-1/2 !-translate-y-1/2" />
      {R.image ? <Img k={`rec.${rec.id}`} word={entity.name} n={rec.n} className="w-16 h-12 rounded-lg" editable={false} />
        : <Zone f="f.images" inline><Img k={`rec.${rec.id}`} word={entity.name} n={rec.n} className="w-16 h-12 rounded-lg" editable={false} /></Zone>}
      <div className="flex-1 min-w-0 font-semibold">{titleOf(entity, rec)}</div>
      {extra.map((f) => <div key={f.id} className="text-sm text-zinc-600 w-[calc(33%-0.75rem)] md:w-40 truncate"><span className="text-xs text-zinc-400 block">{f.name}</span><FieldValue field={f} value={val(rec, f)} compact /></div>)}
    </div>
  );
}

function Table({ entity, list }) {
  const c = useDemo();
  const cols = entity.fields.filter((f) => f.type !== "image" && f.type !== "longtext").slice(0, 6);
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-zinc-50 text-zinc-500"><tr>{cols.map((f) => <th key={f.id} className="text-left font-semibold px-4 py-2">{f.name}</th>)}</tr></thead>
        <tbody>{list.map((r) => (
          <tr key={r.id} data-rec={r.id} onClick={() => c.go({ screen: "record", id: r.id })} className="border-t border-zinc-100 hover:bg-zinc-50 cursor-pointer">
            {cols.map((f) => <td key={f.id} className="px-4 py-2"><FieldValue field={f} value={val(r, f)} compact /></td>)}
          </tr>))}</tbody>
      </table>
    </div>
  );
}

function Saved({ entity }) {
  const c = useDemo();
  const list = (c.data.records[entity.id] || []).filter((r) => c.data.favs.some((f) => f.userId === c.meId && f.itemId === r.id));
  return list.length ? <div className="grid grid-cols-3 gap-5">{list.map((r) => <Card key={r.id} entity={entity} rec={r} />)}</div>
    : <Empty>Tap the heart on any {entity.name.toLowerCase()} to save it here.</Empty>;
}

/* ---------------- marketplace: the provider's listings ---------------- */

function MyListings({ entity }) {
  const c = useDemo();
  const { data: d, go, A } = c;
  const R = roles(entity);
  const [confirm, setConfirm] = useState(null);
  const mine = (d.records[entity.id] || []).filter((r) => r.ownerId === c.meId);
  return (
    <div>
      <div className="flex items-center justify-end mb-4 -mt-12"><Btn kind="dark" onClick={() => go({ screen: "edit", entity: entity.id })}><Plus size={16} />New {entity.name.toLowerCase()}</Btn></div>
      {mine.length ? <div className="space-y-3">{mine.map((r) => (
        <div key={r.id} className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-3">
          <Img k={`rec.${r.id}`} word={entity.name} n={r.n} className="w-24 h-16 rounded-lg" />
          <button type="button" onClick={() => go({ screen: "record", id: r.id })} className="flex-1 text-left"><div className="font-bold">{titleOf(entity, r)}</div>
            <div className="text-sm text-zinc-500">{[R.cat && val(r, R.cat), R.price && `${money(val(r, R.price))} ${r.unit}`].filter(Boolean).join(" · ")}</div></button>
          <Btn kind="ghost" onClick={() => go({ screen: "edit", entity: entity.id, id: r.id })}><Pencil size={16} />Edit</Btn>
          {confirm === r.id ? <><Btn kind="danger" onClick={() => { A.deleteRecord(entity.id, r.id); setConfirm(null); }}>Yes, delete</Btn><Btn kind="ghost" onClick={() => setConfirm(null)}>Keep</Btn></>
            : <Btn kind="ghost" label={`Delete ${titleOf(entity, r)}`} onClick={() => setConfirm(r.id)}><Trash2 size={16} /></Btn>}
        </div>))}</div> : <Empty>You have no {entity.plural.toLowerCase()} yet.</Empty>}
    </div>
  );
}

/* ---------------- bookings ---------------- */

function useBookingParts() {
  const c = useDemo();
  const entity = mainEntity(c.bp);
  const find = (id) => (c.data.records[entity.id] || []).find((r) => r.id === id);
  return { entity, find };
}

function MyBookings() {
  const c = useDemo();
  const { data: d, go, A, bp } = c;
  const { entity, find } = useBookingParts();
  const [rate, setRate] = useState({});
  const [receipt, setReceipt] = useState(null);
  const list = d.bookings.filter((b) => b.customerId === c.meId).sort((a, b) => b.createdAt - a.createdAt);
  const waits = d.waitlist.filter((w) => w.userId === c.meId);
  return (
    <div>
      {list.length ? <div className="space-y-3">{list.map((b) => {
        const item = find(b.itemId);
        const date = item?.dates.find((x) => x.id === b.dateId);
        const reviewed = d.reviews.some((r) => r.bookingId === b.id);
        const rs = rate[b.id] || { stars: 5, text: "" };
        return (
          <div key={b.id} className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center gap-4">
              <Img k={`rec.${b.itemId}`} word={entity.name} n={item?.n || 0} className="w-20 h-16 rounded-lg" editable={false} />
              <button type="button" onClick={() => item && go({ screen: "record", id: item.id })} className="flex-1 text-left">
                <div className="font-bold">{item ? titleOf(entity, item) : "Removed"}</div>
                <div className="text-sm text-zinc-500">{date ? date.label + " · " : ""}{b.qty} × · {money(b.amount)}{b.paid ? (b.refunded ? " · refunded" : " · paid") : ""}</div>
              </button>
              <span className={"rounded-full px-3 py-1 text-xs font-semibold capitalize " + statusChip(b.status)}>{b.status}</span>
              {LIVE.includes(b.status) && <Btn kind="danger" onClick={() => A.cancel(b)}>Cancel</Btn>}
              <Zone f="f.receipts" inline>{(b.paid || ["confirmed", "completed"].includes(b.status)) && <Btn kind="ghost" onClick={() => setReceipt(receipt === b.id ? null : b.id)}><Receipt size={16} />Receipt</Btn>}</Zone>
            </div>
            {receipt === b.id && (
              <div className="mt-3 rounded-xl bg-zinc-50 border border-zinc-200 p-4 text-sm font-mono">
                <div className="font-bold font-sans">{c.demo.texts["app.name"] || bp.names.app} · Receipt {b.id.slice(-6).toUpperCase()}</div>
                <div>{item ? titleOf(entity, item) : ""} × {b.qty}</div><div>Total {money(b.amount)} · {b.paid ? "Paid by card 4242" : "Pay on arrival"}</div>{b.refunded && <div>Refunded {money(b.amount)}</div>}
              </div>
            )}
            <Zone f="f.reviews">
              {b.status === "completed" && !reviewed && (
                <form className="mt-3 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); A.review(b, rs.stars, rs.text.trim()); }}>
                  <select value={rs.stars} onChange={(e) => setRate({ ...rate, [b.id]: { ...rs, stars: Number(e.target.value) } })} className="h-10 rounded-xl border border-zinc-200 px-2">{[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s} ★</option>)}</select>
                  <input value={rs.text} onChange={(e) => setRate({ ...rate, [b.id]: { ...rs, text: e.target.value } })} placeholder="How was it?" className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
                  <Btn type="submit">Rate</Btn>
                </form>
              )}
              {reviewed && <div className="mt-2 text-sm text-emerald-700">You reviewed this.</div>}
            </Zone>
          </div>
        );
      })}</div> : <Empty>No bookings yet.</Empty>}
      <Zone f="f.capacity" className="mt-6">
        {waits.length > 0 && <div><div className="font-bold mb-2">Waitlists</div>{waits.map((w) => {
          const item = find(w.itemId);
          return <div key={w.id} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3 mb-2 text-sm"><span>{item ? titleOf(entity, item) : ""}{w.dateId ? ` · ${item?.dates.find((x) => x.id === w.dateId)?.label}` : ""}</span><Btn kind="ghost" onClick={() => A.leaveWaitlist(w)}>Leave</Btn></div>;
        })}</div>}
      </Zone>
    </div>
  );
}

function Requests() {
  const c = useDemo();
  const { data: d, A, go, has } = c;
  const { entity, find } = useBookingParts();
  const mine = (d.records[entity.id] || []).filter((r) => r.ownerId === c.meId);
  const ids = mine.map((i) => i.id);
  const bookings = d.bookings.filter((b) => ids.includes(b.itemId)).sort((a, b) => b.createdAt - a.createdAt);
  const requests = bookings.filter((b) => b.status === "requested");
  const upcoming = bookings.filter((b) => b.status === "confirmed");
  const row = (b, actions) => {
    const item = find(b.itemId);
    const date = item?.dates.find((x) => x.id === b.dateId);
    return (
      <div key={b.id} className="flex items-center gap-4 p-4 border-b border-zinc-100 last:border-0">
        <div className="flex-1">
          <div className="font-semibold">{nameOfUser(d, b.customerId)} · {b.qty} × {item ? titleOf(entity, item) : ""}</div>
          <div className="text-sm text-zinc-500">{date ? date.label + " · " : ""}{money(b.amount)}{b.paid ? " · paid" : ""}{b.note && has("f.note") ? <span className="ml-1 text-zinc-700">· Note: “{b.note}”</span> : ""}</div>
        </div>
        {actions}
      </div>
    );
  };
  return (
    <div>
      <div className="grid grid-cols-2 gap-6">
        <div>
          <div className="font-bold mb-2"><Text p="label.requests" d="Requests to approve" /></div>
          <div className="rounded-2xl border border-zinc-200 bg-white">{requests.length ? requests.map((b) => row(b, <div className="flex gap-2"><Btn onClick={() => A.decide(b, true)}><Check size={16} />Approve</Btn><Btn kind="ghost" onClick={() => A.decide(b, false)}><X size={16} />Decline</Btn></div>)) : <div className="p-4 text-sm text-zinc-500">No new requests.</div>}</div>
        </div>
        <div>
          <div className="font-bold mb-2"><Text p="label.confirmed" d="Confirmed" /></div>
          <div className="rounded-2xl border border-zinc-200 bg-white">{upcoming.length ? upcoming.map((b) => row(b, <Btn kind="ghost" onClick={() => A.complete(b)}>Mark done</Btn>)) : <div className="p-4 text-sm text-zinc-500">Nothing confirmed yet.</div>}</div>
        </div>
      </div>
      <Zone f="f.capacity" className="mt-6">
        {d.waitlist.some((w) => ids.includes(w.itemId)) && <div><div className="font-bold mb-2">Waitlists</div><div className="rounded-2xl border border-zinc-200 bg-white">{d.waitlist.filter((w) => ids.includes(w.itemId)).map((w) => {
          const item = find(w.itemId);
          return <div key={w.id} className="p-3 border-b border-zinc-100 last:border-0 text-sm">{nameOfUser(d, w.userId)} is waiting for {item ? titleOf(entity, item) : ""}{w.dateId ? ` · ${item?.dates.find((x) => x.id === w.dateId)?.label}` : ""}</div>;
        })}</div></div>}
      </Zone>
      <div className="mt-6"><Btn kind="dark" onClick={() => go({ screen: "edit", entity: entity.id })}><Plus size={16} />New {entity.name.toLowerCase()}</Btn></div>
    </div>
  );
}
