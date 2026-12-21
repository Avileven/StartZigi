"use client";
// StartZig Language - Capability implementations v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/ui/capabilities.jsx
//
// What each capability shows in each slot, which actions it runs, and which events it listens to.
// The contract (what it needs and gives) lives in ../capabilities/contracts.js.
// Adding a capability = one contract + one entry here. The engine and the views do not change.

import { useState } from "react";
import { Bell as BellIcon } from "lucide-react";

/* ---------------- helpers shared by capabilities ---------------- */

export function seatsLeft(rt, item) {
  const booked = rt.all("booking", (b) => b.itemId === item.id && b.status === "active").reduce((s, b) => s + (b.seats || 1), 0);
  return Math.max(0, (item.seats || 0) - (item.seededTaken || 0) - booked);
}
function myBooking(rt, item) {
  return rt.all("booking", (b) => b.itemId === item.id && b.userId === rt.currentUserId && b.status === "active")[0];
}
function userName(rt, id) {
  const u = rt.get(id);
  return u ? u.name : "Someone";
}
function title(ctx, item) {
  return ctx.model.content.overrides[`record.${item.id}.title`] ?? item.title;
}
function capLabel(ctx, capId, key, fallback) {
  const c = ctx.model.capabilities[capId];
  return (c && c.labels && c.labels[key]) || fallback;
}
async function notify(rt, userId, text) {
  if (!rt.has("cap.notify") || !userId) return;
  await rt.put({ id: rt.newId("n"), entity: "notification", userId, text, read: false, at: Date.now() });
}

const btn = "rounded-lg bg-slate-900 text-white text-sm px-3 py-1.5 disabled:opacity-40";
const btnGhost = "rounded-lg border border-slate-300 text-sm px-3 py-1.5";
const chip = "inline-block rounded-md bg-slate-100 text-slate-700 text-xs px-2 py-0.5";

/* ---------------- implementations ---------------- */

export const IMPLS = {
  "cap.identity": {
    slots: {
      "app.header": ({ ctx }) => {
        const me = ctx.rt.me();
        return <span className="text-xs text-slate-500">{me ? me.name : ""}</span>;
      },
      "profile.sections": ({ ctx }) => {
        const me = ctx.rt.me();
        if (!me) return null;
        const label = ctx.model.roles[me.role] ? ctx.model.roles[me.role].label : me.role;
        return (
          <div className="flex items-center gap-3 py-2">
            <div className="w-12 h-12 rounded-full bg-sky-100 text-sky-800 flex items-center justify-center font-semibold">{me.name[0]}</div>
            <div><div className="font-semibold">{me.name}</div><div className="text-xs text-slate-500">{label}</div></div>
          </div>
        );
      },
    },
    actions: {},
  },

  "cap.session_listing": {
    slots: {},
    actions: {
      createItem: async (rt, a) => {
        const me = rt.me();
        if (!me || me.role !== "provider") return { ok: false, error: "Only providers can add items" };
        if (!a.title || !String(a.title).trim()) return { ok: false, error: "Title is required" };
        const id = rt.newId("s");
        await rt.put({ id, entity: rt.model.application.primaryEntity, title: String(a.title).trim(), when: a.when || "", place: a.place || "",
          price: a.price || "", seats: Math.max(1, parseInt(a.seats, 10) || 1), seededTaken: 0, level: a.level || "", providerId: me.id, createdBy: me.id });
        await rt.emit("ItemCreated", { itemId: id });
        return { ok: true, id };
      },
    },
  },

  "cap.browse": { slots: {}, actions: {} },

  "cap.booking": {
    slots: {
      "card.badges": ({ ctx, item }) => {
        const left = seatsLeft(ctx.rt, item);
        return <span className={chip}>{left ? `${left} of ${item.seats} left` : "Full"}</span>;
      },
      "detail.actions": ({ ctx, item, Slot }) => <BookingBox ctx={ctx} item={item} Slot={Slot} />,
    },
    actions: {
      book: async (rt, a) => {
        const item = rt.get(a.itemId);
        const me = rt.me();
        const seats = Math.max(1, parseInt(a.seats, 10) || 1);
        if (!item || !me) return { ok: false, error: "Not found" };
        if (item.providerId === me.id) return { ok: false, error: "You cannot book your own item" };
        if (myBooking(rt, item)) return { ok: false, error: "You already booked this" };
        if (seats > seatsLeft(rt, item)) return { ok: false, error: "Not enough seats left" };
        const id = rt.newId("b");
        await rt.put({ id, entity: "booking", itemId: item.id, userId: me.id, seats, status: "active", note: a.note || "", at: Date.now() });
        if (rt.has("cap.payment")) {
          await rt.put({ id: rt.newId("p"), entity: "payment", bookingId: id, userId: me.id, amount: item.price || "", simulated: true });
          await rt.emit("PaymentSucceeded", { bookingId: id, userId: me.id, amount: item.price });
        }
        await rt.emit("BookingCreated", { bookingId: id, itemId: item.id, userId: me.id, seats, note: a.note || "" });
        return { ok: true };
      },
      cancelBooking: async (rt, a) => {
        const b = rt.get(a.bookingId);
        if (!b || b.userId !== rt.currentUserId) return { ok: false, error: "Only the guest who booked can cancel" };
        await rt.put({ ...b, status: "cancelled" });
        await rt.emit("BookingCancelled", { bookingId: b.id, itemId: b.itemId, userId: b.userId });
        return { ok: true };
      },
    },
  },

  "cap.payment": {
    slots: {
      "booking.form": ({ item }) => (
        <div className="text-xs text-slate-500">Total {item.price || "free"} · simulated payment, no money moves</div>
      ),
    },
    actions: {},
  },

  "cap.rating": {
    slots: {
      "card.badges": ({ ctx, item }) => {
        const rs = ctx.rt.all("rating", (r) => r.itemId === item.id);
        if (!rs.length) return <span className={chip}>No ratings yet</span>;
        const avg = rs.reduce((s, r) => s + r.stars, 0) / rs.length;
        return <span className={chip}>★ {avg.toFixed(1)} ({rs.length})</span>;
      },
      "detail.sections": ({ ctx, item }) => <RatingSection ctx={ctx} item={item} />,
      "profile.sections": ({ ctx }) => {
        const me = ctx.rt.me();
        if (!me || me.role !== "provider") return null;
        const mine = ctx.rt.all(ctx.model.application.primaryEntity, (s) => s.providerId === me.id).map((s) => s.id);
        const rs = ctx.rt.all("rating", (r) => mine.includes(r.itemId));
        return <div className="text-sm py-1">Your rating: {rs.length ? "★ " + (rs.reduce((s, r) => s + r.stars, 0) / rs.length).toFixed(1) + ` (${rs.length})` : "none yet"}</div>;
      },
    },
    actions: {
      rate: async (rt, a) => {
        const me = rt.me();
        const item = rt.get(a.itemId);
        if (!me || !item) return { ok: false, error: "Not found" };
        const booked = rt.all("booking", (b) => b.itemId === item.id && b.userId === me.id).length > 0;
        if (!booked) return { ok: false, error: "Only guests who booked can rate" };
        if (rt.all("rating", (r) => r.itemId === item.id && r.userId === me.id).length) return { ok: false, error: "You already rated this" };
        const stars = Math.min(5, Math.max(1, parseInt(a.stars, 10) || 5));
        await rt.put({ id: rt.newId("r"), entity: "rating", itemId: item.id, userId: me.id, stars, text: a.text || "", at: Date.now() });
        await rt.emit("RatingCreated", { itemId: item.id, userId: me.id, stars });
        return { ok: true };
      },
    },
  },

  "cap.waitlist": {
    slots: {
      "detail.actions": ({ ctx, item }) => {
        const rt = ctx.rt;
        const me = rt.me();
        if (!me || item.providerId === me.id || seatsLeft(rt, item) > 0 || myBooking(rt, item)) return null;
        const list = rt.all("waitlist", (w) => w.itemId === item.id).sort((a, b) => a.at - b.at);
        const mine = list.find((w) => w.userId === me.id);
        return (
          <div className="flex items-center justify-between gap-2 py-1">
            <span className="text-sm text-slate-600">{mine ? `You are #${list.indexOf(mine) + 1} on the waitlist` : `Full · ${list.length} waiting`}</span>
            <button className={btnGhost} onClick={() => ctx.run("cap.waitlist", mine ? "leave" : "join", { itemId: item.id })}>{mine ? "Leave" : "Join waitlist"}</button>
          </div>
        );
      },
    },
    actions: {
      join: async (rt, a) => {
        const me = rt.me();
        if (rt.all("waitlist", (w) => w.itemId === a.itemId && w.userId === me.id).length) return { ok: false, error: "Already on the waitlist" };
        await rt.put({ id: rt.newId("w"), entity: "waitlist", itemId: a.itemId, userId: me.id, at: Date.now() });
        await rt.emit("WaitlistJoined", { itemId: a.itemId, userId: me.id });
        return { ok: true };
      },
      leave: async (rt, a) => {
        for (const w of rt.all("waitlist", (x) => x.itemId === a.itemId && x.userId === rt.currentUserId)) await rt.remove(w.id);
        return { ok: true };
      },
    },
  },

  "cap.checklist": {
    slots: { "detail.sections": ({ ctx, item }) => <ChecklistSection ctx={ctx} item={item} /> },
    actions: {
      addItem: async (rt, a) => {
        const item = rt.get(a.itemId);
        if (!item || item.providerId !== rt.currentUserId) return { ok: false, error: "Only the provider edits the list" };
        if (!a.text || !String(a.text).trim()) return { ok: false, error: "Write something first" };
        const existing = rt.all("checklist", (c) => c.itemId === item.id)[0];
        const rec = existing || { id: rt.newId("c"), entity: "checklist", itemId: item.id, items: [] };
        await rt.put({ ...rec, items: [...rec.items, String(a.text).trim()] });
        return { ok: true };
      },
    },
  },

  "cap.booking_note": {
    slots: {
      "booking.form": ({ ctx }) => (
        <input className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" placeholder={capLabel(ctx, "cap.booking_note", "label", "Notes")}
          defaultValue={ctx.form.current.note || ""} onChange={(e) => { ctx.form.current.note = e.target.value; }} />
      ),
    },
    actions: {},
  },

  "cap.messaging": {
    slots: {
      "detail.actions": ({ ctx, item }) => <MessageBox ctx={ctx} otherId={item.providerId} />,
      "profile.sections": ({ ctx }) => {
        const n = ctx.rt.all("message", (m) => m.to === ctx.rt.currentUserId).length;
        return <div className="text-sm py-1">Messages received: {n}</div>;
      },
    },
    actions: {
      send: async (rt, a) => {
        if (!a.text || !String(a.text).trim()) return { ok: false, error: "Write a message first" };
        if (a.to === rt.currentUserId) return { ok: false, error: "You cannot message yourself" };
        await rt.put({ id: rt.newId("m"), entity: "message", from: rt.currentUserId, to: a.to, text: String(a.text).trim(), at: Date.now() });
        await rt.emit("MessageSent", { from: rt.currentUserId, to: a.to });
        return { ok: true };
      },
    },
  },

  "cap.notify": {
    slots: { "app.header": ({ ctx }) => <Bell ctx={ctx} /> },
    actions: {
      markAllRead: async (rt) => {
        for (const n of rt.all("notification", (x) => x.userId === rt.currentUserId && !x.read)) await rt.put({ ...n, read: true });
        return { ok: true };
      },
    },
    on: {
      BookingCreated: async (rt, p) => {
        const item = rt.get(p.itemId);
        await notify(rt, item && item.providerId, `${userName(rt, p.userId)} booked ${p.seats} for "${item ? item.title : ""}"${p.note ? ` · note: ${p.note}` : ""}`);
      },
      PaymentSucceeded: async (rt, p) => notify(rt, p.userId, `Payment ${p.amount || ""} received (simulated)`),
      RatingCreated: async (rt, p) => {
        const item = rt.get(p.itemId);
        await notify(rt, item && item.providerId, `${userName(rt, p.userId)} rated "${item ? item.title : ""}" ${p.stars}★`);
      },
      WaitlistJoined: async (rt, p) => {
        const item = rt.get(p.itemId);
        await notify(rt, item && item.providerId, `${userName(rt, p.userId)} joined the waitlist`);
      },
      MessageSent: async (rt, p) => notify(rt, p.to, `New message from ${userName(rt, p.from)}`),
      BookingCancelled: async (rt, p) => {
        if (!rt.has("cap.waitlist")) return;
        const first = rt.all("waitlist", (w) => w.itemId === p.itemId).sort((a, b) => a.at - b.at)[0];
        if (first) await notify(rt, first.userId, "A seat opened up. Book it now.");
      },
    },
  },

  "cap.save": {
    slots: {
      "card.footer": ({ ctx, item }) => {
        const saved = ctx.rt.all("save", (s) => s.itemId === item.id && s.userId === ctx.rt.currentUserId)[0];
        return (
          <button className="text-sm text-slate-600" onClick={(e) => { e.stopPropagation(); ctx.run("cap.save", "toggle", { itemId: item.id }); }}>
            {saved ? "♥ Saved" : "♡ Save"}
          </button>
        );
      },
    },
    actions: {
      toggle: async (rt, a) => {
        const s = rt.all("save", (x) => x.itemId === a.itemId && x.userId === rt.currentUserId)[0];
        if (s) await rt.remove(s.id);
        else await rt.put({ id: rt.newId("v"), entity: "save", itemId: a.itemId, userId: rt.currentUserId });
        return { ok: true };
      },
    },
  },

  "cap.search": {
    slots: {
      "list.toolbar": ({ ctx }) => (
        <input className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" placeholder="Search"
          value={ctx.filter} onChange={(e) => ctx.setFilter(e.target.value)} />
      ),
    },
    actions: {},
  },
};

/* ---------------- components used by the implementations ---------------- */

function BookingBox({ ctx, item, Slot }) {
  const rt = ctx.rt;
  const me = rt.me();
  const [seats, setSeats] = useState(1);
  if (!me) return null;
  if (item.providerId === me.id) {
    const n = rt.all("booking", (b) => b.itemId === item.id && b.status === "active").length;
    return <div className="text-sm text-slate-600 py-1">This is yours · {n} booking{n === 1 ? "" : "s"}</div>;
  }
  const mine = myBooking(rt, item);
  if (mine) {
    return (
      <div className="flex items-center justify-between py-1">
        <span className="text-sm">You booked {mine.seats}</span>
        <button className={btnGhost} onClick={() => ctx.run("cap.booking", "cancelBooking", { bookingId: mine.id })}>Cancel</button>
      </div>
    );
  }
  const left = seatsLeft(rt, item);
  if (!left) return <div className="text-sm text-slate-500 py-1">Full</div>;
  const label = rt.has("cap.payment") && item.price ? `Pay ${item.price} · ${ctx.names.action || "Book"}` : ctx.names.action || "Book";
  return (
    <div className="space-y-2 py-1">
      <div className="flex items-center justify-between text-sm">
        <span>Seats ({left} left)</span>
        <select className="rounded-lg border border-slate-300 px-2 py-1" value={seats} onChange={(e) => setSeats(Number(e.target.value))}>
          {Array.from({ length: Math.min(left, 4) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </div>
      <Slot name="booking.form" item={item} />
      <button className={btn + " w-full"} onClick={() => ctx.run("cap.booking", "book", { itemId: item.id, seats, note: ctx.form.current.note })}>{label}</button>
    </div>
  );
}

function RatingSection({ ctx, item }) {
  const rt = ctx.rt;
  const me = rt.me();
  const [stars, setStars] = useState(5);
  const [text, setText] = useState("");
  const rs = rt.all("rating", (r) => r.itemId === item.id).sort((a, b) => b.at - a.at);
  const canRate = me && me.id !== item.providerId && rt.all("booking", (b) => b.itemId === item.id && b.userId === me.id).length > 0
    && !rs.some((r) => r.userId === me.id);
  return (
    <div className="py-2">
      <div className="text-xs font-semibold text-slate-500 mb-1">Ratings</div>
      {rs.length === 0 && <div className="text-sm text-slate-500">No ratings yet</div>}
      {rs.map((r) => <div key={r.id} className="text-sm py-0.5">{"★".repeat(r.stars)} {r.text} <span className="text-slate-400">· {userName(rt, r.userId)}</span></div>)}
      {canRate && (
        <div className="flex gap-2 mt-2">
          <select className="rounded-lg border border-slate-300 px-1" value={stars} onChange={(e) => setStars(Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s}★</option>)}
          </select>
          <input className="flex-1 rounded-lg border border-slate-300 px-2 py-1 text-sm" placeholder="How was it?" value={text} onChange={(e) => setText(e.target.value)} />
          <button className={btn} onClick={async () => { const r = await ctx.run("cap.rating", "rate", { itemId: item.id, stars, text }); if (r.ok) setText(""); }}>Rate</button>
        </div>
      )}
    </div>
  );
}

function ChecklistSection({ ctx, item }) {
  const rt = ctx.rt;
  const [text, setText] = useState("");
  const list = rt.all("checklist", (c) => c.itemId === item.id)[0];
  const mine = rt.currentUserId === item.providerId;
  return (
    <div className="py-2">
      <div className="text-xs font-semibold text-slate-500 mb-1">{capLabel(ctx, "cap.checklist", "title", "What you'll need")}</div>
      {list && list.items.length ? <ul className="text-sm list-disc pr-0 pl-5">{list.items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <div className="text-sm text-slate-500">Nothing listed yet</div>}
      {mine && (
        <div className="flex gap-2 mt-2">
          <input className="flex-1 rounded-lg border border-slate-300 px-2 py-1 text-sm" placeholder="Add an item" value={text} onChange={(e) => setText(e.target.value)} />
          <button className={btnGhost} onClick={async () => { const r = await ctx.run("cap.checklist", "addItem", { itemId: item.id, text }); if (r.ok) setText(""); }}>Add</button>
        </div>
      )}
    </div>
  );
}

function MessageBox({ ctx, otherId }) {
  const rt = ctx.rt;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  if (!otherId || otherId === rt.currentUserId) return null;
  const thread = rt.all("message", (m) => (m.from === rt.currentUserId && m.to === otherId) || (m.from === otherId && m.to === rt.currentUserId)).sort((a, b) => a.at - b.at);
  return (
    <div className="py-1">
      <button className={btnGhost} onClick={() => setOpen(!open)}>Message {userName(rt, otherId)}</button>
      {open && (
        <div className="mt-2 rounded-lg border border-slate-200 p-2 space-y-1">
          {thread.map((m) => <div key={m.id} className={"text-sm " + (m.from === rt.currentUserId ? "text-right" : "")}>{m.text}</div>)}
          <div className="flex gap-2">
            <input className="flex-1 rounded-lg border border-slate-300 px-2 py-1 text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" />
            <button className={btn} onClick={async () => { const r = await ctx.run("cap.messaging", "send", { to: otherId, text }); if (r.ok) setText(""); }}>Send</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Bell({ ctx }) {
  const rt = ctx.rt;
  const [open, setOpen] = useState(false);
  const mine = rt.all("notification", (n) => n.userId === rt.currentUserId).sort((a, b) => b.at - a.at);
  const unread = mine.filter((n) => !n.read).length;
  return (
    <span className="relative">
      <button className="text-sm" aria-label="Notifications" onClick={() => { setOpen(!open); if (!open && unread) ctx.run("cap.notify", "markAllRead", {}); }}>
        <BellIcon size={16} className="inline" />{unread ? <span className="ml-0.5 rounded-full bg-rose-600 text-white text-[10px] px-1.5">{unread}</span> : null}
      </button>
      {open && (
        <div className="absolute right-0 top-6 z-20 w-60 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
          {mine.length ? mine.slice(0, 8).map((n) => <div key={n.id} className="text-xs py-1 border-b border-slate-100 last:border-0">{n.text}</div>) : <div className="text-xs text-slate-500">No notifications</div>}
        </div>
      )}
    </span>
  );
}
