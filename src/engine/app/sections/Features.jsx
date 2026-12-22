"use client";
// StartZig Language - Screens of the features added after the 774-idea test v0.3
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Features.jsx
//
// Pages: Cart, Orders, Applications, Matches, Plans, Approvals.
// Blocks: Reminders and Money in & out and Split costs (on the Dashboard), Lessons and Remind me and
// Apply and Order and Send for approval (on a record page), Export (on lists).

import { useState } from "react";
import { Bell, Check, X, Download, ShoppingCart, Heart, Plus, Trash2, GraduationCap } from "lucide-react";
import { Img, Zone, money, ago, useDemo } from "../kit";
import { Btn, Empty, FieldValue, nameOfUser, statusChip } from "./ui";
import { roles, val, titleOf, mainEntity, findRecord, entityOf, L } from "../runtime.js";

const box = "rounded-2xl border border-zinc-200 bg-white p-5";

/* ===================================================================== */
/* Feature pages                                                          */
/* ===================================================================== */

export default function FeatureSection({ section }) {
  const V = { "f.cart": CartPage, "f.order": OrdersPage, "f.apply": ApplicationsPage, "f.match": MatchesPage, "f.subscriptions": PlansPage, "f.approval": ApprovalsPage }[section.feature];
  return V ? <V /> : null;
}

function CartPage() {
  const c = useDemo();
  const { data: d, A, has } = c;
  const entity = mainEntity(c.bp);
  const R = roles(entity);
  const [done, setDone] = useState(0);
  const mine = L(d, "cart").filter((x) => x.userId === c.meId).map((x) => ({ ...x, rec: (findRecord(d, x.itemId) || {}).rec })).filter((x) => x.rec);
  const total = mine.reduce((s, x) => s + (Number(val(x.rec, R.price)) || 0) * x.qty, 0);
  if (done) return <div className={box + " max-w-lg"}><div className="font-bold text-lg">Order placed</div><div className="text-sm text-zinc-600 mt-1">{done} {done === 1 ? "item" : "items"} ordered. See them in Orders.</div><Btn kind="dark" className="mt-4" onClick={() => c.go({ page: "orders" })}>Orders</Btn></div>;
  if (!mine.length) return <Empty>Your cart is empty. Open a {entity.name.toLowerCase()} and add it to the cart.</Empty>;
  return (
    <div className="max-w-2xl">
      <div className={box + " space-y-3"}>
        {mine.map((x) => (
          <div key={x.itemId} className="flex items-center gap-3">
            <Img k={`rec.${x.itemId}`} word={entity.name} n={x.rec.n} className="w-16 h-12 rounded-lg" editable={false} />
            <div className="flex-1"><div className="font-semibold">{titleOf(entity, x.rec)}</div><div className="text-sm text-zinc-500">{money(val(x.rec, R.price))}</div></div>
            <select aria-label={`Quantity of ${titleOf(entity, x.rec)}`} value={x.qty} onChange={(e) => A.setCartQty(x.itemId, Number(e.target.value))} className="h-9 rounded-lg border border-zinc-200 px-2">{[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 0 ? "Remove" : n}</option>)}</select>
          </div>
        ))}
        <div className="border-t border-zinc-100 pt-3 flex justify-between"><span>Total</span><b>{money(total)}</b></div>
        {has("f.payment") && <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-sm">Test card ending 4242 · <span className="text-zinc-500">no real money moves in a demo</span></div>}
        <Btn className="w-full h-12" onClick={() => setDone(A.checkoutCart(has("f.payment")))}>{has("f.payment") ? `Pay ${money(total)}` : "Place order"}</Btn>
      </div>
    </div>
  );
}

function OrdersPage() {
  const c = useDemo();
  const { data: d, A } = c;
  const entity = mainEntity(c.bp);
  const all = L(d, "orders");
  const sold = all.filter((o) => (findRecord(d, o.itemId) || {}).rec?.ownerId === c.meId);
  const bought = all.filter((o) => o.customerId === c.meId);
  const row = (o, seller) => {
    const item = (findRecord(d, o.itemId) || {}).rec;
    return (
      <div key={o.id} className="flex items-center gap-4 p-4 border-b border-zinc-100 last:border-0">
        <div className="flex-1"><div className="font-semibold">{seller ? `${nameOfUser(d, o.customerId)} · ` : ""}{o.qty} × {item ? titleOf(entity, item) : "Removed"}</div><div className="text-sm text-zinc-500">{money(o.amount)}{o.paid ? " · paid" : ""} · {ago(o.createdAt)}</div></div>
        <span className="rounded-full px-3 py-1 text-xs font-semibold capitalize bg-zinc-100">{o.status}</span>
        {seller && o.status !== "delivered" && <Btn kind="dark" onClick={() => A.advanceOrder(o.id)}>{o.status === "placed" ? "Mark shipped" : "Mark delivered"}</Btn>}
      </div>
    );
  };
  return (
    <div className="space-y-6">
      {sold.length > 0 && <div><div className="font-bold mb-2">Orders to handle</div><div className="rounded-2xl border border-zinc-200 bg-white">{sold.map((o) => row(o, true))}</div></div>}
      <div><div className="font-bold mb-2">My orders</div>{bought.length ? <div className="rounded-2xl border border-zinc-200 bg-white">{bought.map((o) => row(o, false))}</div> : <Empty>No orders yet.</Empty>}</div>
    </div>
  );
}

function ApplicationsPage() {
  const c = useDemo();
  const { data: d, A } = c;
  const entity = mainEntity(c.bp);
  const all = L(d, "applications");
  const incoming = all.filter((a) => (findRecord(d, a.itemId) || {}).rec?.ownerId === c.meId);
  const mine = all.filter((a) => a.userId === c.meId);
  const name = (a) => { const r = (findRecord(d, a.itemId) || {}).rec; return r ? titleOf(entity, r) : "Removed"; };
  const chip = (s) => <span className={"rounded-full px-3 py-1 text-xs font-semibold capitalize " + (s === "accepted" ? "bg-emerald-50 text-emerald-800" : s === "declined" ? "bg-zinc-100 text-zinc-600" : "bg-amber-50 text-amber-800")}>{s}</span>;
  return (
    <div className="space-y-6">
      {incoming.length > 0 && <div><div className="font-bold mb-2">Applications to review</div><div className="rounded-2xl border border-zinc-200 bg-white">{incoming.map((a) => (
        <div key={a.id} className="flex items-start gap-4 p-4 border-b border-zinc-100 last:border-0">
          <div className="flex-1"><div className="font-semibold">{nameOfUser(d, a.userId)} · {name(a)}</div>{a.text && <div className="text-sm text-zinc-600 mt-1">“{a.text}”</div>}</div>
          {a.status === "sent" ? <div className="flex gap-2"><Btn onClick={() => A.decideApplication(a.id, true)}><Check size={16} />Accept</Btn><Btn kind="ghost" onClick={() => A.decideApplication(a.id, false)}><X size={16} />Decline</Btn></div> : chip(a.status)}
        </div>))}</div></div>}
      <div><div className="font-bold mb-2">My applications</div>{mine.length ? <div className="rounded-2xl border border-zinc-200 bg-white">{mine.map((a) => (
        <div key={a.id} className="flex items-center gap-4 p-4 border-b border-zinc-100 last:border-0"><div className="flex-1 font-semibold">{name(a)}</div>{chip(a.status)}</div>))}</div> : <Empty>No applications yet. Open a {entity.name.toLowerCase()} and apply.</Empty>}</div>
    </div>
  );
}

function MatchesPage() {
  const c = useDemo();
  const { data: d, A, bp, has } = c;
  const people = bp.base !== "base.marketplace";
  const entity = mainEntity(bp);
  const seen = L(d, "matches").filter((m) => m.userId === c.meId);
  const pool = people ? d.users.filter((u) => u.id !== c.meId) : (d.records[entity.id] || []).filter((r) => r.ownerId !== c.meId);
  const next = pool.find((x) => !seen.some((m) => m.targetId === x.id));
  const [last, setLast] = useState(null);
  const mutual = seen.filter((m) => m.mutual);
  const label = (id) => people ? nameOfUser(d, id) : (() => { const r = (findRecord(d, id) || {}).rec; return r ? titleOf(entity, r) : ""; })();
  return (
    <div className="grid grid-cols-[1fr_300px] gap-6">
      <div>
        {last && <div className="rounded-xl bg-emerald-50 text-emerald-800 p-3 text-sm font-semibold mb-3">It's a match with {label(last)}!</div>}
        {next ? (
          <div className={box + " max-w-md"}>
            <Img k={people ? `user.${next.id}` : `rec.${next.id}`} word={people ? "portrait" : entity.name} n={(next.n || 2) + 1} className="h-56 rounded-xl mb-4" editable={false} />
            <div className="text-xl font-extrabold">{people ? next.name : titleOf(entity, next)}</div>
            <div className="text-sm text-zinc-500 mt-1">{people ? (next.bio || `${bp.names.roles[0]} on ${bp.names.app}`) : (roles(entity).desc ? val(next, roles(entity).desc) : "")}</div>
            <div className="flex gap-2 mt-4">
              <Btn kind="ghost" className="flex-1" onClick={() => { A.swipe(next.id, false); setLast(null); }}><X size={16} />Pass</Btn>
              <Btn className="flex-1" onClick={() => setLast(A.swipe(next.id, true) ? next.id : null)}><Heart size={16} />Connect</Btn>
            </div>
          </div>
        ) : <Empty>No more suggestions for now.</Empty>}
      </div>
      <div className={box + " self-start"}>
        <div className="font-bold mb-2">Your matches</div>
        {mutual.length ? mutual.map((m) => (
          <div key={m.targetId} className="flex items-center justify-between py-2 text-sm"><span>{label(m.targetId)}</span>
            {people && has("f.messages") && <button type="button" className="text-rose-600 font-semibold" onClick={() => { const t = A.openThread(c.meId, m.targetId, null); c.go({ page: "messages", id: t }); }}>Message</button>}
          </div>)) : <div className="text-sm text-zinc-500">No matches yet.</div>}
      </div>
    </div>
  );
}

const PLANS = [["Free", 0, "The basics"], ["Pro", 9, "Everything, for one person"], ["Team", 29, "Everything, for up to 10 people"]];
function PlansPage() {
  const c = useDemo();
  const { data: d, A, has } = c;
  const sub = L(d, "subs").find((s) => s.userId === c.meId);
  const current = sub ? sub.plan : "Free";
  return (
    <div className="grid grid-cols-3 gap-5">
      {PLANS.map(([name, price, blurb]) => (
        <div key={name} className={"rounded-2xl border bg-white p-6 " + (current === name ? "border-zinc-900 border-2" : "border-zinc-200")}>
          <div className="font-bold">{name}</div>
          <div className="text-3xl font-extrabold mt-2">{price ? `$${price}` : "$0"}<span className="text-sm font-normal text-zinc-500">/month</span></div>
          <div className="text-sm text-zinc-500 mt-2 h-10">{blurb}</div>
          {current === name ? <div className="mt-4 text-sm font-semibold text-emerald-700 flex items-center gap-1"><Check size={16} />Your plan</div>
            : <Btn className="w-full mt-4" onClick={() => A.subscribe(name === "Free" ? null : name, has("f.payment") && price > 0)}>{price ? (has("f.payment") ? `Subscribe · test card` : "Subscribe") : "Switch to Free"}</Btn>}
        </div>
      ))}
    </div>
  );
}

function ApprovalsPage() {
  const c = useDemo();
  const { data: d, A, bp } = c;
  const rows = bp.entities.flatMap((e) => (d.records[e.id] || []).filter((r) => r.approval).map((r) => ({ e, r })));
  const waiting = rows.filter((x) => x.r.approval === "waiting");
  const done = rows.filter((x) => x.r.approval !== "waiting");
  return (
    <div className="space-y-6">
      <div><div className="font-bold mb-2">Waiting for you</div>{waiting.length ? <div className="rounded-2xl border border-zinc-200 bg-white">{waiting.map(({ e, r }) => (
        <div key={r.id} className="flex items-center gap-4 p-4 border-b border-zinc-100 last:border-0">
          <button type="button" onClick={() => c.go({ screen: "record", id: r.id })} className="flex-1 text-left"><div className="font-semibold">{titleOf(e, r)}</div><div className="text-sm text-zinc-500">{nameOfUser(d, r.ownerId)}</div></button>
          <Btn onClick={() => A.decideApproval(e.id, r.id, true)}><Check size={16} />Approve</Btn><Btn kind="ghost" onClick={() => A.decideApproval(e.id, r.id, false)}><X size={16} />Reject</Btn>
        </div>))}</div> : <Empty>Nothing waiting.</Empty>}</div>
      {done.length > 0 && <div><div className="font-bold mb-2">Decided</div><div className="rounded-2xl border border-zinc-200 bg-white">{done.map(({ e, r }) => <div key={r.id} className="flex justify-between p-3 border-b border-zinc-100 last:border-0 text-sm"><span>{titleOf(e, r)}</span><span className="capitalize font-semibold">{r.approval}</span></div>)}</div></div>}
    </div>
  );
}

/* ===================================================================== */
/* Blocks on the Dashboard                                                */
/* ===================================================================== */

export function DashboardBlocks() {
  const c = useDemo();
  return <>{c.has("f.reminders") && <Reminders />}{c.has("f.ledger") && <Ledger />}{c.has("f.split") && <Split />}</>;
}

function Reminders() {
  const c = useDemo();
  const { data: d, A } = c;
  const [text, setText] = useState("");
  const [at, setAt] = useState("");
  const list = L(d, "reminders").filter((r) => r.userId === c.meId).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  return (
    <Zone f="f.reminders" className="mb-6">
      <div className={box}>
        <div className="font-bold mb-3 flex items-center gap-2"><Bell size={16} />Reminders</div>
        {list.map((r) => (
          <div key={r.id} className="flex items-center gap-3 py-2 border-t border-zinc-100 first:border-0 text-sm">
            <input type="checkbox" aria-label={`Done: ${r.text}`} checked={r.done} onChange={() => A.doneReminder(r.id)} />
            <span className={"flex-1 " + (r.done ? "line-through text-zinc-400" : "")}>{r.text}</span>
            <span className="text-zinc-500">{r.at ? r.at.replace("T", " ") : "No time"}</span>
            {r.sent ? <span className="text-xs text-emerald-700 font-semibold">Sent</span> : <button type="button" className="text-xs text-rose-600 font-semibold" onClick={() => A.fireReminder(r.id)}>Remind now</button>}
          </div>
        ))}
        {!list.length && <div className="text-sm text-zinc-500 mb-2">No reminders yet.</div>}
        <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { A.remind(null, at, text.trim()); setText(""); setAt(""); } }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Remind me to…" className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
          <input type="datetime-local" aria-label="When" value={at} onChange={(e) => setAt(e.target.value)} className="h-10 rounded-xl border border-zinc-200 px-2 text-sm" />
          <Btn type="submit" kind="dark">Add</Btn>
        </form>
      </div>
    </Zone>
  );
}

/** Money in & out. If the main entity already has an amount and an income/expense choice, it counts those records. */
function Ledger() {
  const c = useDemo();
  const { data: d, A } = c;
  const entity = mainEntity(c.bp);
  const R = roles(entity);
  const kind = entity.fields.find((f) => f.type === "choice" && f.options.some((o) => /income|in\b|earn/i.test(o)) && f.options.some((o) => /expense|out\b|spend|cost/i.test(o)));
  const fromRecords = R.price && kind;
  const [text, setText] = useState("");
  const [amount, setAmount] = useState("");
  const [dir, setDir] = useState("in");
  const rows = fromRecords
    ? (d.records[entity.id] || []).map((r) => ({ id: r.id, text: titleOf(entity, r), amount: Number(val(r, R.price)) || 0, dir: /income|in\b|earn/i.test(String(val(r, kind))) ? "in" : "out" }))
    : L(d, "ledger").filter((x) => x.userId === c.meId);
  const tin = rows.filter((x) => x.dir === "in").reduce((s, x) => s + x.amount, 0);
  const tout = rows.filter((x) => x.dir === "out").reduce((s, x) => s + x.amount, 0);
  return (
    <Zone f="f.ledger" className="mb-6">
      <div className={box}>
        <div className="font-bold mb-3">Money in & out</div>
        <div className="grid grid-cols-3 gap-3 mb-3">
          {[["In", tin, "text-emerald-700"], ["Out", tout, "text-rose-700"], ["Balance", tin - tout, ""]].map(([l, v, k]) => <div key={l} className="rounded-xl bg-zinc-50 p-3"><div className="text-xs text-zinc-500">{l}</div><div className={"text-xl font-extrabold " + k}>{money(v)}</div></div>)}
        </div>
        {!fromRecords && (
          <>
            {rows.slice(0, 6).map((x) => <div key={x.id} className="flex items-center gap-3 py-1.5 text-sm border-t border-zinc-100"><span className="flex-1">{x.text}</span><span className={x.dir === "in" ? "text-emerald-700" : "text-rose-700"}>{x.dir === "in" ? "+" : "−"}{money(x.amount)}</span><button type="button" aria-label={`Remove ${x.text}`} onClick={() => A.removeLedger(x.id)} className="text-zinc-400"><Trash2 size={14} /></button></div>)}
            <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); if (text.trim() && amount) { A.addLedger(text.trim(), amount, dir); setText(""); setAmount(""); } }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="What" className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
              <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Amount" className="w-28 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
              <select aria-label="In or out" value={dir} onChange={(e) => setDir(e.target.value)} className="h-10 rounded-xl border border-zinc-200 px-2 text-sm"><option value="in">In</option><option value="out">Out</option></select>
              <Btn type="submit" kind="dark">Add</Btn>
            </form>
          </>
        )}
      </div>
    </Zone>
  );
}

function Split() {
  const c = useDemo();
  const { data: d, A } = c;
  const people = d.users;
  const [text, setText] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(c.meId);
  const list = L(d, "splits");
  // who owes whom
  const owe = {};
  for (const s of list) {
    const share = s.amount / s.among.length;
    for (const u of s.among) if (u !== s.paidBy && !s.settled.includes(u)) owe[`${u}>${s.paidBy}`] = (owe[`${u}>${s.paidBy}`] || 0) + share;
  }
  const debts = Object.entries(owe).map(([k, v]) => { const [from, to] = k.split(">"); return { from, to, v }; }).filter((x) => x.v > 0.004);
  return (
    <Zone f="f.split" className="mb-6">
      <div className={box}>
        <div className="font-bold mb-3">Split costs</div>
        {debts.length ? debts.map((x) => (
          <div key={x.from + x.to} className="flex items-center gap-3 py-1.5 text-sm"><span className="flex-1"><b>{nameOfUser(d, x.from)}</b> owes <b>{nameOfUser(d, x.to)}</b> {money(x.v.toFixed(2))}</span>
            {(x.from === c.meId || x.to === c.meId) && <button type="button" className="text-rose-600 font-semibold" onClick={() => A.settle(x.from, x.to)}>Settle up</button>}</div>
        )) : <div className="text-sm text-zinc-500">Everyone is even.</div>}
        <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); if (text.trim() && amount) { A.addSplit(text.trim(), amount, paidBy, people.map((u) => u.id)); setText(""); setAmount(""); } }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="What was paid" className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
          <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Amount" className="w-28 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
          <select aria-label="Paid by" value={paidBy} onChange={(e) => setPaidBy(e.target.value)} className="h-10 rounded-xl border border-zinc-200 px-2 text-sm">{people.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          <Btn type="submit" kind="dark">Split</Btn>
        </form>
        <div className="text-xs text-zinc-500 mt-2">Split equally between {people.map((u) => u.name).join(", ")}.</div>
      </div>
    </Zone>
  );
}

/* ===================================================================== */
/* Blocks on a record page                                                */
/* ===================================================================== */

export function RecordBlocks({ entity, rec }) {
  const c = useDemo();
  const market = c.bp.base === "base.marketplace";
  const main = entity.id === mainEntity(c.bp).id;
  return (
    <>
      {main && c.has("f.course") && <Lessons rec={rec} />}
      {c.has("f.reminders") && <RemindMe rec={rec} entity={entity} />}
      {c.has("f.approval") && !market && <ApprovalBox rec={rec} entity={entity} />}
    </>
  );
}

const DEFAULT_LESSONS = ["Getting started", "The core skills", "Practice together", "Your own project"];
function Lessons({ rec }) {
  const c = useDemo();
  const { data: d, A } = c;
  const [text, setText] = useState("");
  const lessons = rec.lessons || DEFAULT_LESSONS;
  const done = L(d, "progress").filter((p) => p.recId === rec.id && p.userId === c.meId).map((p) => p.idx);
  const pct = Math.round((done.length / Math.max(1, lessons.length)) * 100);
  const owner = rec.ownerId === c.meId;
  return (
    <Zone f="f.course" className="mt-6">
      <div className={box}>
        <div className="flex items-center justify-between mb-2"><div className="font-bold flex items-center gap-2"><GraduationCap size={16} />Lessons</div><span className="text-sm text-zinc-500">{pct}% done</span></div>
        <div className="h-2 bg-zinc-100 rounded-full mb-3"><div className="h-2 bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} /></div>
        {lessons.map((l, i) => (
          <label key={i} className="flex items-center gap-3 py-1.5 text-sm"><input type="checkbox" checked={done.includes(i)} onChange={() => A.toggleLesson(rec.id, i)} /><span className={done.includes(i) ? "line-through text-zinc-400" : ""}>{i + 1}. {l}</span>
            {owner && <button type="button" aria-label={`Remove lesson ${l}`} className="ml-auto text-zinc-400" onClick={(e) => { e.preventDefault(); A.setLessons(rec.id, lessons.filter((_, j) => j !== i)); }}><Trash2 size={13} /></button>}</label>
        ))}
        {owner && <form className="flex gap-2 mt-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { A.setLessons(rec.id, [...lessons, text.trim()]); setText(""); } }}><input value={text} onChange={(e) => setText(e.target.value)} placeholder="New lesson" className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm" /><Btn type="submit" kind="ghost"><Plus size={14} />Add lesson</Btn></form>}
      </div>
    </Zone>
  );
}

function RemindMe({ rec, entity }) {
  const c = useDemo();
  const [at, setAt] = useState("");
  const [set, setSet] = useState(false);
  const mine = L(c.data, "reminders").filter((r) => r.recId === rec.id && r.userId === c.meId && !r.done);
  return (
    <Zone f="f.reminders" className="mt-6">
      <div className={box + " flex items-center gap-3 flex-wrap"}>
        <Bell size={16} /><span className="font-bold">Remind me</span>
        <input type="datetime-local" aria-label="Reminder time" value={at} onChange={(e) => setAt(e.target.value)} className="h-9 rounded-lg border border-zinc-200 px-2 text-sm" />
        <Btn kind="dark" onClick={() => { c.A.remind(rec.id, at, titleOf(entity, rec)); setSet(true); setTimeout(() => setSet(false), 1500); }}>{set ? "Reminder set" : "Set reminder"}</Btn>
        {mine.length > 0 && <span className="text-sm text-zinc-500">{mine.length} active</span>}
      </div>
    </Zone>
  );
}

function ApprovalBox({ rec, entity }) {
  const c = useDemo();
  const s = rec.approval;
  return (
    <Zone f="f.approval" className="mt-6">
      <div className={box + " flex items-center gap-3"}>
        <span className="font-bold">Approval</span>
        <span className={"rounded-full px-3 py-1 text-xs font-semibold capitalize " + (s === "approved" ? "bg-emerald-50 text-emerald-800" : s === "rejected" ? "bg-rose-50 text-rose-700" : s === "waiting" ? "bg-amber-50 text-amber-800" : "bg-zinc-100")}>{s || "Not sent"}</span>
        {(!s || s === "rejected") && <Btn kind="dark" onClick={() => c.A.askApproval(entity.id, rec.id)}>Send for approval</Btn>}
      </div>
    </Zone>
  );
}

/** In the marketplace aside: order now, add to cart, apply. */
export function BuyBlocks({ item }) {
  const c = useDemo();
  const { A, has, go } = c;
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [text, setText] = useState("");
  const applied = L(c.data, "applications").find((a) => a.itemId === item.id && a.userId === c.meId);
  return (
    <>
      <Zone f="f.order">
        <div className="flex gap-2 items-center">
          <select aria-label="Order quantity" value={qty} onChange={(e) => setQty(Number(e.target.value))} className="h-10 rounded-xl border border-zinc-200 px-2">{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select>
          <Btn kind="dark" className="flex-1" onClick={() => { A.order(item, qty, has("f.payment")); go({ page: "orders" }); }}>Order now</Btn>
        </div>
      </Zone>
      <Zone f="f.cart"><Btn kind="ghost" className="w-full" onClick={() => { A.addToCart(item.id); setAdded(true); setTimeout(() => setAdded(false), 1500); }}><ShoppingCart size={16} />{added ? "Added to cart" : "Add to cart"}</Btn></Zone>
      <Zone f="f.apply">
        {applied ? <div className="text-sm">You applied · <span className="capitalize font-semibold">{applied.status}</span></div> : (
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); A.apply(item, text.trim()); setText(""); }}>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="A few words about you (optional)" className="w-full h-16 rounded-xl border border-zinc-200 p-3 text-sm" />
            <Btn type="submit" kind="dark" className="w-full">Apply</Btn>
          </form>
        )}
      </Zone>
    </>
  );
}

/** Download a list as a CSV file. */
export function ExportButton({ entity, list }) {
  const c = useDemo();
  if (!c.has("f.export")) return null;
  const go = () => {
    const cols = entity.fields.filter((f) => f.type !== "image");
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [cols.map((f) => esc(f.name)).join(","), ...list.map((r) => cols.map((f) => esc(val(r, f))).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${entity.plural.toLowerCase().replace(/\W+/g, "-")}.csv`;
    a.click();
  };
  return <Zone f="f.export" inline><Btn kind="ghost" onClick={go}><Download size={16} />Export</Btn></Zone>;
}
