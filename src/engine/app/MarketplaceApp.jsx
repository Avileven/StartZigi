"use client";
// StartZig Language - Marketplace template v0.2 (the demo app)
// Created: 2026-12-21
// Target path in the project: src/engine/app/MarketplaceApp.jsx
//
// A generic marketplace: providers list things, customers find and book them. Nothing here is about one topic;
// names, categories and sample listings come from the idea. Every screen is real and every button works.
// Which parts show depends only on the feature list of the demo (ctx.has). No AI here.

import { useMemo, useState } from "react";
import {
  Home, Heart, CalendarCheck, MessageCircle, Bell, User, LayoutDashboard, List, CalendarDays, Search, Star, Share2,
  ArrowLeft, Plus, Check, X, MapPin, Users, Clock, Send, Receipt, UserPlus, UserCheck, HelpCircle, Trash2, Pencil, ImagePlus,
} from "lucide-react";
import { DemoCtx, Text, Img, Zone, money, ago, pickPicture, useDemo } from "./kit";
import { uid } from "../library/content.js";

/* ===================================================================== */
/* Actions: every change to the data goes through here                    */
/* ===================================================================== */

function makeActions(ctx) {
  const { act } = ctx;
  return {
    // ---- booking (core) ----
    book: (item, { dateId, qty, note, pay }) => act((d, t) => {
      const b = { id: uid("b"), itemId: item.id, customerId: t.me, dateId: dateId || null, qty, note: note || "", status: "requested",
        paid: !!pay, amount: item.price * qty, createdAt: Date.now() };
      d.bookings.push(b);
      t.notify(item.providerId, "booking", `${t.name(t.me)} asked to book ${qty} × "${item.title}"${b.note ? ` · note: ${b.note}` : ""}`, { screen: "dashboard" },
        `New booking request: ${item.title}`);
      d.waitlist = d.waitlist.filter((w) => !(w.itemId === item.id && w.userId === t.me && w.dateId === (dateId || null)));
      return b.id;
    }),
    decide: (b, ok) => act((d, t) => {
      const x = d.bookings.find((y) => y.id === b.id);
      x.status = ok ? "confirmed" : "declined";
      if (!ok && x.paid) x.refunded = true;
      const item = d.items.find((i) => i.id === x.itemId);
      t.notify(x.customerId, "booking", ok ? `Your booking for "${item.title}" is confirmed` : `Your booking for "${item.title}" was declined${x.refunded ? " · refunded" : ""}`,
        { screen: "bookings" }, ok ? `Confirmed: ${item.title}` : `Declined: ${item.title}`);
      if (!ok) t.freeSpot(x);
    }),
    cancel: (b) => act((d, t) => {
      const x = d.bookings.find((y) => y.id === b.id);
      x.status = "cancelled";
      if (x.paid) x.refunded = true;
      const item = d.items.find((i) => i.id === x.itemId);
      t.notify(item.providerId, "booking", `${t.name(x.customerId)} cancelled "${item.title}"`, { screen: "dashboard" }, `Cancelled: ${item.title}`);
      t.freeSpot(x);
    }),
    complete: (b) => act((d, t) => {
      const x = d.bookings.find((y) => y.id === b.id);
      x.status = "completed";
      const item = d.items.find((i) => i.id === x.itemId);
      if (t.has("f.reviews")) t.notify(x.customerId, "review", `How was "${item.title}"? Leave a review`, { screen: "bookings" }, `Rate ${item.title}`);
    }),
    // ---- listings (core) ----
    saveItem: (form, id) => act((d, t) => {
      if (id) { Object.assign(d.items.find((i) => i.id === id), form); return id; }
      const it = { id: uid("i"), providerId: t.me, createdAt: Date.now(), n: d.items.length + 1, dates: [], bring: [], spots: 6, ...form };
      d.items.unshift(it);
      for (const f of d.follows.filter((x) => x.providerId === t.me)) t.notify(f.userId, "follow", `${t.name(t.me)} added "${it.title}"`, { screen: "item", id: it.id }, `New from ${t.name(t.me)}`);
      return it.id;
    }),
    deleteItem: (id) => act((d) => { d.items = d.items.filter((i) => i.id !== id); }),
    // ---- advanced ----
    toggleFav: (itemId) => act((d, t) => {
      const i = d.favs.findIndex((f) => f.userId === t.me && f.itemId === itemId);
      if (i >= 0) d.favs.splice(i, 1); else d.favs.push({ userId: t.me, itemId });
    }),
    review: (b, stars, text) => act((d, t) => {
      const item = d.items.find((i) => i.id === b.itemId);
      d.reviews.unshift({ id: uid("r"), itemId: b.itemId, bookingId: b.id, authorId: t.me, stars, text, createdAt: Date.now() });
      t.notify(item.providerId, "review", `${t.name(t.me)} rated "${item.title}" ${stars}★`, { screen: "item", id: item.id }, `New review: ${stars}★`);
    }),
    ask: (item, text) => act((d, t) => {
      d.questions.unshift({ id: uid("q"), itemId: item.id, authorId: t.me, text, answer: "", createdAt: Date.now() });
      t.notify(item.providerId, "message", `${t.name(t.me)} asked about "${item.title}"`, { screen: "item", id: item.id }, `New question: ${item.title}`);
    }),
    answer: (q, text) => act((d, t) => {
      const x = d.questions.find((y) => y.id === q.id);
      x.answer = text;
      const item = d.items.find((i) => i.id === x.itemId);
      t.notify(x.authorId, "message", `${t.name(t.me)} answered your question on "${item.title}"`, { screen: "item", id: item.id }, `Answer: ${item.title}`);
    }),
    follow: (providerId) => act((d, t) => {
      const i = d.follows.findIndex((f) => f.userId === t.me && f.providerId === providerId);
      if (i >= 0) d.follows.splice(i, 1);
      else { d.follows.push({ userId: t.me, providerId }); t.notify(providerId, "follow", `${t.name(t.me)} started following you`, { screen: "profile" }, "New follower"); }
    }),
    openThread: (customerId, providerId, itemId) => act((d) => {
      let th = d.threads.find((x) => x.customerId === customerId && x.providerId === providerId);
      if (!th) { th = { id: uid("t"), customerId, providerId, itemId }; d.threads.push(th); }
      return th.id;
    }),
    send: (threadId, text) => act((d, t) => {
      const th = d.threads.find((x) => x.id === threadId);
      d.messages.push({ id: uid("m"), threadId, fromId: t.me, text, createdAt: Date.now(), readBy: [t.me] });
      const to = th.customerId === t.me ? th.providerId : th.customerId;
      t.notify(to, "message", `New message from ${t.name(t.me)}`, { screen: "messages", id: threadId }, `Message from ${t.name(t.me)}`, text);
    }),
    readThread: (threadId) => act((d, t) => { for (const m of d.messages) if (m.threadId === threadId && !m.readBy.includes(t.me)) m.readBy.push(t.me); }),
    joinWaitlist: (item, dateId) => act((d, t) => {
      d.waitlist.push({ id: uid("w"), itemId: item.id, dateId: dateId || null, userId: t.me, createdAt: Date.now() });
      t.notify(item.providerId, "booking", `${t.name(t.me)} joined the waitlist for "${item.title}"`, { screen: "dashboard" }, "Waitlist");
    }),
    leaveWaitlist: (w) => act((d) => { d.waitlist = d.waitlist.filter((x) => x.id !== w.id); }),
    readNotes: () => act((d, t) => { for (const n of d.notes) if (n.userId === t.me) n.read = true; }),
    setNoteSetting: (key, on) => act((d, t) => { d.settings[t.me] = { ...(d.settings[t.me] || {}), [key]: on }; }),
    switchUser: (side, id) => act((d) => { d.me[side] = id; }),
    signUp: (name, role) => act((d) => { const u = { id: uid("u"), name, role, bio: "" }; d.users.push(u); d.me[role] = u.id; return u.id; }),
    saveProfile: (form) => act((d, t) => { Object.assign(d.users.find((u) => u.id === t.me), form); }),
  };
}

/* ===================================================================== */
/* Helpers that read the data                                             */
/* ===================================================================== */

const LIVE = ["requested", "confirmed"];
export function spotsLeft(d, item, dateId) {
  const used = d.bookings.filter((b) => b.itemId === item.id && LIVE.includes(b.status) && (b.dateId || null) === (dateId || null)).reduce((s, b) => s + b.qty, 0);
  return Math.max(0, (item.spots || 0) - used);
}
const rating = (d, itemIds) => {
  const r = d.reviews.filter((x) => itemIds.includes(x.itemId));
  return r.length ? { avg: r.reduce((s, x) => s + x.stars, 0) / r.length, n: r.length } : null;
};

/* ===================================================================== */
/* The app                                                                */
/* ===================================================================== */

export default function MarketplaceApp({ ctx }) {
  const [nav, setNav] = useState({ screen: ctx.side === "provider" ? "dashboard" : "explore" });
  const [lastSide, setLastSide] = useState(ctx.side);
  if (lastSide !== ctx.side) { setLastSide(ctx.side); setNav({ screen: ctx.side === "provider" ? "dashboard" : "explore" }); }
  const A = useMemo(() => makeActions(ctx), [ctx]);
  const full = { ...ctx, A, nav, go: (screen, id, extra) => setNav({ screen, id, ...(extra || {}) }) };
  return (
    <DemoCtx.Provider value={full}>
      <Shell />
    </DemoCtx.Provider>
  );
}

function Shell() {
  const c = useDemo();
  const { data: d, side, nav, go, has, demo } = c;
  const me = d.users.find((u) => u.id === c.meId);
  const unreadNotes = d.notes.filter((n) => n.userId === c.meId && !n.read).length;
  const unreadMsgs = d.messages.filter((m) => !m.readBy.includes(c.meId) && d.threads.some((t) => t.id === m.threadId && (t.customerId === c.meId || t.providerId === c.meId))).length;

  const tabs = side === "provider"
    ? [["dashboard", LayoutDashboard, "Dashboard"], ["listings", List, `My ${demo.names.items.toLowerCase()}`], has("f.calendar") && ["calendar", CalendarDays, "Calendar"],
       has("f.messages") && ["messages", MessageCircle, "Messages", unreadMsgs], ["profile", User, "Profile"]]
    : [["explore", Home, "Explore"], has("f.favorites") && ["saved", Heart, "Saved"], ["bookings", CalendarCheck, "My bookings"],
       has("f.messages") && ["messages", MessageCircle, "Messages", unreadMsgs], ["profile", User, "Profile"]];

  let body;
  switch (nav.screen) {
    case "item": body = <ItemScreen id={nav.id} />; break;
    case "checkout": body = <Checkout id={nav.id} draft={nav.draft} />; break;
    case "done": body = <Done id={nav.id} />; break;
    case "saved": body = <Saved />; break;
    case "bookings": body = <MyBookings />; break;
    case "messages": body = <Messages threadId={nav.id} />; break;
    case "notifications": body = <Notifications />; break;
    case "profile": body = <Profile />; break;
    case "provider": body = <ProviderPage id={nav.id} />; break;
    case "dashboard": body = <Dashboard />; break;
    case "listings": body = <MyListings />; break;
    case "edit": body = <EditListing id={nav.id} />; break;
    case "calendar": body = <CalendarScreen />; break;
    default: body = <Explore />;
  }

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden min-h-[640px] flex flex-col" dir="ltr">
      <header className="flex items-center gap-6 px-6 h-16 border-b border-zinc-100">
        <button type="button" onClick={() => go(side === "provider" ? "dashboard" : "explore")} className="text-xl font-extrabold text-rose-600 whitespace-nowrap">
          <Text p="app.name" d={demo.names.app} dbl />
        </button>
        <nav className="flex items-center gap-1 flex-1 overflow-x-auto">
          {tabs.filter(Boolean).map(([key, Icon, label, badge]) => (
            <button key={key} type="button" onClick={() => go(key)}
              className={"flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap " + (nav.screen === key ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:text-zinc-900")}>
              <Icon size={16} /> <Text p={`nav.${side}.${key}`} d={label} dbl />
              {badge ? <span className="ml-0.5 rounded-full bg-rose-600 text-white text-[10px] px-1.5">{badge}</span> : null}
            </button>
          ))}
        </nav>
        <Zone f="f.notifications" inline>
          <button type="button" aria-label="Notifications" onClick={() => go("notifications")} className={"relative p-2 rounded-lg " + (nav.screen === "notifications" ? "bg-zinc-100" : "")}>
            <Bell size={18} />
            {unreadNotes > 0 && <span className="absolute -top-0.5 -right-0.5 rounded-full bg-rose-600 text-white text-[10px] px-1.5">{unreadNotes}</span>}
          </button>
        </Zone>
        <button type="button" onClick={() => go("profile")} className="flex items-center gap-2 text-sm">
          <Img k={`user.${me?.id}`} word="portrait" n={2} round className="w-8 h-8" editable={false} />
          <span className="font-semibold">{me?.name}</span>
        </button>
      </header>
      <main className="flex-1 p-6 bg-zinc-50/50">{body}</main>
    </div>
  );
}

/* ---------------- shared pieces ---------------- */

function Back({ to = "explore", id, label = "Back" }) {
  const { go } = useDemo();
  return <button type="button" onClick={() => go(to, id)} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 mb-4"><ArrowLeft size={16} /> {label}</button>;
}
function Btn({ children, onClick, kind = "primary", className = "", disabled, type = "button" }) {
  const k = kind === "primary" ? "bg-rose-600 text-white hover:bg-rose-700" : kind === "dark" ? "bg-zinc-900 text-white" : kind === "danger" ? "border border-rose-300 text-rose-700 bg-white" : "border border-zinc-300 bg-white hover:bg-zinc-50";
  return <button type={type} disabled={disabled} onClick={onClick} className={"inline-flex items-center justify-center gap-1.5 rounded-xl px-4 h-10 text-sm font-semibold disabled:opacity-40 " + k + " " + className}>{children}</button>;
}
function Empty({ children }) { return <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-500">{children}</div>; }
function Stars({ value, size = 14 }) {
  return <span className="inline-flex text-amber-500">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} fill={i <= Math.round(value) ? "currentColor" : "none"} />)}</span>;
}
function H1({ children }) { return <h1 className="text-2xl font-extrabold tracking-tight mb-4">{children}</h1>; }
const statusChip = (s) => ({
  requested: "bg-amber-50 text-amber-800", confirmed: "bg-emerald-50 text-emerald-800", declined: "bg-zinc-100 text-zinc-600",
  cancelled: "bg-zinc-100 text-zinc-600", completed: "bg-sky-50 text-sky-800",
}[s]);

function Card({ item }) {
  const c = useDemo();
  const { data: d, go, has, demo } = c;
  const fav = d.favs.some((f) => f.userId === c.meId && f.itemId === item.id);
  const r = rating(d, [item.id]);
  const prov = d.users.find((u) => u.id === item.providerId);
  const left = has("f.capacity") ? (item.dates.length && has("f.calendar") ? item.dates.reduce((s, x) => s + spotsLeft(d, item, x.id), 0) : spotsLeft(d, item, null)) : null;
  return (
    <div role="button" tabIndex={0} onClick={() => go("item", item.id)} onKeyDown={(e) => { if (e.key === "Enter") go("item", item.id); }}
      className="text-left rounded-2xl bg-white border border-zinc-200 overflow-hidden hover:shadow-md transition cursor-pointer">
      <div className="relative">
        <Img k={`item.${item.id}`} word={demo.names.item} n={item.n} className="h-40" />
        <Zone f="f.favorites" inline className="absolute top-2 right-2">
          <button type="button" aria-label={fav ? "Remove from saved" : "Save"} onClick={(e) => { e.stopPropagation(); c.A.toggleFav(item.id); }}
            className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-rose-600"><Heart size={16} fill={fav ? "currentColor" : "none"} /></button>
        </Zone>
      </div>
      <div className="p-4">
        <div className="text-xs text-zinc-500 mb-1">{item.category}{item.place ? ` · ${item.place}` : ""}</div>
        <div className="font-bold leading-snug">{item.title}</div>
        <div className="text-sm text-zinc-500 mt-0.5">{prov?.name}</div>
        <div className="flex items-center justify-between mt-3">
          <span className="font-extrabold">{money(item.price)} <span className="text-xs font-normal text-zinc-500">{item.unit}</span></span>
          <span className="flex items-center gap-2 text-xs">
            <Zone f="f.reviews" inline>{r ? <span className="flex items-center gap-1"><Star size={12} className="text-amber-500" fill="currentColor" />{r.avg.toFixed(1)} ({r.n})</span> : <span className="text-zinc-400">New</span>}</Zone>
            <Zone f="f.capacity" inline><span className={"rounded-md px-1.5 py-0.5 " + (left ? "bg-zinc-100" : "bg-rose-50 text-rose-700")}>{left ? `${left} ${left === 1 ? "spot" : "spots"}` : "Full"}</span></Zone>
          </span>
        </div>
      </div>
    </div>
  );
}

/* ================================ CUSTOMER ================================ */

function Explore() {
  const c = useDemo();
  const { data: d, demo, has } = c;
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [place, setPlace] = useState("");
  const [sort, setSort] = useState("new");
  const [following, setFollowing] = useState(false);
  let items = d.items.filter((i) => cat === "All" || i.category === cat);
  if (has("f.search")) {
    if (q) items = items.filter((i) => (i.title + " " + i.description + " " + i.place).toLowerCase().includes(q.toLowerCase()));
    if (maxPrice) items = items.filter((i) => i.price <= Number(maxPrice));
    if (place) items = items.filter((i) => i.place === place);
    items = [...items].sort((a, b) => (sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : b.createdAt - a.createdAt));
  }
  if (has("f.follow") && following) items = items.filter((i) => d.follows.some((f) => f.userId === c.meId && f.providerId === i.providerId));
  const places = [...new Set(d.items.map((i) => i.place).filter(Boolean))];
  return (
    <div>
      <div className="relative h-48 rounded-2xl overflow-hidden mb-6">
        <Img k="hero" word={demo.names.item} n={0} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent pointer-events-none" />
        <div className="absolute left-8 top-10 text-white max-w-lg">
          <Text as="div" p="hero.title" d={`Find your next ${demo.names.item.toLowerCase()}`} className="text-3xl font-extrabold tracking-tight" />
          <Text as="div" p="hero.subtitle" d={`${demo.names.items} from ${demo.roles.provider.toLowerCase()}s near you`} className="mt-2 opacity-90" />
        </div>
      </div>
      <Zone f="f.search" className="mb-4">
        <div className="flex flex-wrap gap-2 items-center bg-white rounded-2xl border border-zinc-200 p-2">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] px-2"><Search size={16} className="text-zinc-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${demo.names.items.toLowerCase()}`} className="flex-1 h-9 outline-none text-sm" /></div>
          <select value={place} onChange={(e) => setPlace(e.target.value)} className="h-9 rounded-lg border border-zinc-200 px-2 text-sm"><option value="">Any place</option>{places.map((p) => <option key={p}>{p}</option>)}</select>
          <input value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ""))} placeholder="Max price" className="h-9 w-28 rounded-lg border border-zinc-200 px-2 text-sm" />
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-9 rounded-lg border border-zinc-200 px-2 text-sm"><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>
        </div>
      </Zone>
      <div className="flex flex-wrap gap-2 mb-5">
        {["All", ...demo.categories].map((x) => (
          <button key={x} type="button" onClick={() => setCat(x)} className={"rounded-full px-4 h-9 text-sm font-semibold border " + (cat === x ? "bg-zinc-900 text-white border-zinc-900" : "bg-white border-zinc-200")}>{x}</button>
        ))}
        <Zone f="f.follow" inline>
          <button type="button" onClick={() => setFollowing(!following)} className={"rounded-full px-4 h-9 text-sm font-semibold border " + (following ? "bg-rose-600 text-white border-rose-600" : "bg-white border-zinc-200")}>Following</button>
        </Zone>
      </div>
      {items.length ? <div className="grid grid-cols-3 gap-5">{items.map((i) => <Card key={i.id} item={i} />)}</div> : <Empty>No {demo.names.items.toLowerCase()} match.</Empty>}
    </div>
  );
}

function ItemScreen({ id }) {
  const c = useDemo();
  const { data: d, demo, has, go, A } = c;
  const item = d.items.find((i) => i.id === id);
  const [dateId, setDateId] = useState(null);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState({});
  const [copied, setCopied] = useState(false);
  if (!item) return <Empty>This {demo.names.item.toLowerCase()} was removed.</Empty>;
  const prov = d.users.find((u) => u.id === item.providerId);
  const mine = item.providerId === c.meId;
  const useDates = has("f.calendar") && item.dates.length > 0;
  const chosenDate = useDates ? (dateId || item.dates[0].id) : null;
  const left = has("f.capacity") ? spotsLeft(d, item, chosenDate) : 99;
  const maxQty = Math.max(1, Math.min(6, left));
  const myWait = d.waitlist.find((w) => w.itemId === item.id && w.userId === c.meId && (w.dateId || null) === chosenDate);
  const reviews = d.reviews.filter((r) => r.itemId === item.id);
  const r = rating(d, [item.id]);
  const qs = d.questions.filter((x) => x.itemId === item.id);
  const fav = d.favs.some((f) => f.userId === c.meId && f.itemId === item.id);
  const actionLabel = demo.names.action || "Book";

  const proceed = () => {
    const draft = { dateId: chosenDate, qty, note };
    if (has("f.payment")) go("checkout", item.id, { draft });
    else { const bid = A.book(item, { ...draft, pay: false }); go("done", bid); }
  };

  return (
    <div>
      <Back />
      <div className="grid grid-cols-[1fr_340px] gap-8">
        <div>
          <Img k={`item.${item.id}`} word={demo.names.item} n={item.n} className="h-72 rounded-2xl" />
          <div className="flex items-start justify-between mt-5 gap-4">
            <div>
              <div className="text-sm text-zinc-500">{item.category}</div>
              <h1 className="text-3xl font-extrabold tracking-tight">{item.title}</h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-zinc-600">
                {item.place && <span className="flex items-center gap-1"><MapPin size={14} />{item.place}</span>}
                <Zone f="f.reviews" inline>{r ? <span className="flex items-center gap-1"><Stars value={r.avg} /> {r.avg.toFixed(1)} · {r.n} reviews</span> : <span>No reviews yet</span>}</Zone>
              </div>
            </div>
            <div className="flex gap-2">
              <Zone f="f.favorites" inline><Btn kind="ghost" onClick={() => A.toggleFav(item.id)}><Heart size={16} fill={fav ? "currentColor" : "none"} className="text-rose-600" />{fav ? "Saved" : "Save"}</Btn></Zone>
              <Zone f="f.share" inline><Btn kind="ghost" onClick={() => { try { navigator.clipboard.writeText(`https://${demo.names.app.toLowerCase().replace(/\W/g, "")}.demo.startzig.com/l/${item.id}`); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1800); }}><Share2 size={16} />{copied ? "Link copied" : "Share"}</Btn></Zone>
            </div>
          </div>
          <p className="mt-4 text-zinc-700 leading-relaxed">{item.description}</p>

          <button type="button" onClick={() => go("provider", prov.id)} className="mt-6 flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 w-full text-left hover:bg-zinc-50">
            <Img k={`user.${prov.id}`} word="portrait" n={3} round className="w-12 h-12" editable={false} />
            <div className="flex-1"><div className="text-xs text-zinc-500">{demo.roles.provider}</div><div className="font-bold">{prov.name}</div></div>
            <span className="text-sm text-rose-600 font-semibold">View profile</span>
          </button>

          <Zone f="f.checklist" className="mt-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <div className="font-bold mb-2"><Text p="label.bring" d="What to bring" /></div>
              {item.bring.length ? <ul className="space-y-1">{item.bring.map((x, i) => <li key={i} className="flex items-center gap-2 text-sm"><Check size={14} className="text-emerald-600" />{x}</li>)}</ul> : <div className="text-sm text-zinc-500">Nothing needed.</div>}
            </div>
          </Zone>

          <Zone f="f.reviews" className="mt-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <div className="font-bold mb-3">Reviews</div>
              {reviews.length ? reviews.map((rv) => (
                <div key={rv.id} className="py-3 border-t border-zinc-100 first:border-0">
                  <div className="flex items-center gap-2 text-sm"><Stars value={rv.stars} /><b>{d.users.find((u) => u.id === rv.authorId)?.name}</b><span className="text-zinc-400">{ago(rv.createdAt)}</span></div>
                  {rv.text && <div className="text-sm text-zinc-700 mt-1">{rv.text}</div>}
                </div>
              )) : <div className="text-sm text-zinc-500">No reviews yet. Customers can rate after their booking is completed.</div>}
            </div>
          </Zone>

          <Zone f="f.comments" className="mt-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <div className="font-bold mb-3">Questions</div>
              {qs.map((x) => (
                <div key={x.id} className="py-3 border-t border-zinc-100 first:border-0 text-sm">
                  <div><b>{d.users.find((u) => u.id === x.authorId)?.name}:</b> {x.text}</div>
                  {x.answer ? <div className="mt-1 ml-4 text-zinc-700"><b>{prov.name}:</b> {x.answer}</div>
                    : mine ? (
                      <form className="flex gap-2 mt-2 ml-4" onSubmit={(e) => { e.preventDefault(); if (answers[x.id]?.trim()) A.answer(x, answers[x.id].trim()); }}>
                        <input value={answers[x.id] || ""} onChange={(e) => setAnswers({ ...answers, [x.id]: e.target.value })} placeholder="Write an answer" className="flex-1 h-9 rounded-lg border border-zinc-200 px-3" />
                        <Btn type="submit" kind="dark">Answer</Btn>
                      </form>) : <div className="mt-1 ml-4 text-zinc-400">Waiting for an answer</div>}
                </div>
              ))}
              {!mine && (
                <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); if (question.trim()) { A.ask(item, question.trim()); setQuestion(""); } }}>
                  <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={`Ask ${prov.name} a question`} className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
                  <Btn type="submit" kind="dark"><HelpCircle size={16} />Ask</Btn>
                </form>
              )}
            </div>
          </Zone>
        </div>

        <aside className="self-start sticky top-4 rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
          <div className="text-2xl font-extrabold">{money(item.price)} <span className="text-sm font-normal text-zinc-500">{item.unit}</span></div>
          {mine ? (
            <div className="space-y-2">
              <div className="text-sm text-zinc-600">This is your {demo.names.item.toLowerCase()}.</div>
              <Btn kind="dark" className="w-full" onClick={() => go("edit", item.id)}><Pencil size={16} />Edit</Btn>
            </div>
          ) : (
            <>
              <Zone f="f.calendar">
                {useDates && (
                  <div>
                    <div className="text-sm font-semibold mb-2">Choose a date</div>
                    <div className="flex flex-wrap gap-2">
                      {item.dates.map((x) => {
                        const l = has("f.capacity") ? spotsLeft(d, item, x.id) : null;
                        return <button key={x.id} type="button" onClick={() => { setDateId(x.id); setQty(1); }}
                          className={"rounded-xl border px-3 py-2 text-sm text-left " + (chosenDate === x.id ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200")}>
                          <div className="font-semibold">{x.label}</div>{l !== null && <div className="text-xs opacity-70">{l ? `${l} left` : "Full"}</div>}</button>;
                      })}
                    </div>
                  </div>
                )}
              </Zone>
              {left > 0 ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold flex items-center gap-1"><Users size={14} />How many</span>
                    <select value={qty} onChange={(e) => setQty(Number(e.target.value))} className="h-9 rounded-lg border border-zinc-200 px-2">{Array.from({ length: maxQty }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
                  </div>
                  <Zone f="f.capacity"><div className="text-xs text-zinc-500">{left} of {item.spots} spots left</div></Zone>
                  <Zone f="f.note"><textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Note for ${prov.name} (optional)`} className="w-full h-20 rounded-xl border border-zinc-200 p-3 text-sm" /></Zone>
                  <div className="flex justify-between text-sm"><span>Total</span><b>{money(item.price * qty)}</b></div>
                  <Btn className="w-full h-12" onClick={proceed}><Text p="label.action" d={actionLabel} dbl /></Btn>
                  <div className="text-xs text-zinc-500 text-center">{prov.name} confirms the booking{has("f.payment") ? " · you pay now, refunded if declined" : ""}</div>
                </>
              ) : (
                <Zone f="f.capacity">
                  <div className="rounded-xl bg-rose-50 text-rose-800 p-3 text-sm font-semibold">Full on this date</div>
                  {myWait ? <div className="mt-3 space-y-2"><div className="text-sm">You are #{d.waitlist.filter((w) => w.itemId === item.id && (w.dateId || null) === chosenDate).sort((a, b) => a.createdAt - b.createdAt).indexOf(myWait) + 1} on the waitlist.</div><Btn kind="ghost" className="w-full" onClick={() => A.leaveWaitlist(myWait)}>Leave waitlist</Btn></div>
                    : <Btn kind="dark" className="w-full mt-3" onClick={() => A.joinWaitlist(item, chosenDate)}><Clock size={16} />Join waitlist</Btn>}
                </Zone>
              )}
              <Zone f="f.messages"><Btn kind="ghost" className="w-full" onClick={() => { const t = A.openThread(c.meId, prov.id, item.id); go("messages", t); }}><MessageCircle size={16} />Message {prov.name}</Btn></Zone>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function Checkout({ id, draft }) {
  const c = useDemo();
  const { data: d, go, A, demo } = c;
  const item = d.items.find((i) => i.id === id);
  if (!item || !draft) return <Empty>Nothing to pay for.</Empty>;
  const date = item.dates.find((x) => x.id === draft.dateId);
  return (
    <div className="max-w-lg mx-auto">
      <Back to="item" id={id} />
      <H1>Checkout</H1>
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
        <div className="flex gap-3"><Img k={`item.${item.id}`} word={demo.names.item} n={item.n} className="w-20 h-16 rounded-lg" editable={false} /><div><div className="font-bold">{item.title}</div><div className="text-sm text-zinc-500">{date ? date.label + " · " : ""}{draft.qty} × {money(item.price)}</div></div></div>
        <div className="border-t border-zinc-100 pt-3 flex justify-between"><span>Total</span><b>{money(item.price * draft.qty)}</b></div>
        <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-sm">Test card ending 4242 · <span className="text-zinc-500">no real money moves in a demo</span></div>
        <Btn className="w-full h-12" onClick={() => { const bid = A.book(item, { ...draft, pay: true }); go("done", bid); }}>Pay {money(item.price * draft.qty)}</Btn>
      </div>
    </div>
  );
}

function Done({ id }) {
  const { data: d, go, demo } = useDemo();
  const b = d.bookings.find((x) => x.id === id);
  const item = b && d.items.find((i) => i.id === b.itemId);
  return (
    <div className="max-w-lg mx-auto text-center py-10">
      <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto"><Check size={28} /></div>
      <h1 className="text-2xl font-extrabold mt-4">Request sent</h1>
      <p className="text-zinc-600 mt-2">{item ? `${d.users.find((u) => u.id === item.providerId)?.name} will confirm "${item.title}".` : ""}{b?.paid ? " Paid with the test card." : ""}</p>
      <div className="flex gap-2 justify-center mt-6"><Btn kind="dark" onClick={() => go("bookings")}>My bookings</Btn><Btn kind="ghost" onClick={() => go("explore")}>Keep exploring {demo.names.items.toLowerCase()}</Btn></div>
    </div>
  );
}

function Saved() {
  const c = useDemo();
  const items = c.data.items.filter((i) => c.data.favs.some((f) => f.userId === c.meId && f.itemId === i.id));
  return <div><H1><Text p="title.saved" d="Saved" /></H1>{items.length ? <div className="grid grid-cols-3 gap-5">{items.map((i) => <Card key={i.id} item={i} />)}</div> : <Empty>Tap the heart on any {c.demo.names.item.toLowerCase()} to save it here.</Empty>}</div>;
}

function MyBookings() {
  const c = useDemo();
  const { data: d, go, A, has, demo } = c;
  const [rate, setRate] = useState({});
  const [receipt, setReceipt] = useState(null);
  const list = d.bookings.filter((b) => b.customerId === c.meId).sort((a, b) => b.createdAt - a.createdAt);
  const waits = d.waitlist.filter((w) => w.userId === c.meId);
  return (
    <div>
      <H1><Text p="title.bookings" d="My bookings" /></H1>
      {list.length ? <div className="space-y-3">{list.map((b) => {
        const item = d.items.find((i) => i.id === b.itemId);
        const date = item?.dates.find((x) => x.id === b.dateId);
        const reviewed = d.reviews.some((r) => r.bookingId === b.id);
        const rs = rate[b.id] || { stars: 5, text: "" };
        return (
          <div key={b.id} className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center gap-4">
              <Img k={`item.${b.itemId}`} word={demo.names.item} n={item?.n || 0} className="w-20 h-16 rounded-lg" editable={false} />
              <button type="button" onClick={() => item && go("item", item.id)} className="flex-1 text-left">
                <div className="font-bold">{item ? item.title : "Removed"}</div>
                <div className="text-sm text-zinc-500">{date ? date.label + " · " : ""}{b.qty} × · {money(b.amount)}{b.paid ? (b.refunded ? " · refunded" : " · paid") : ""}</div>
              </button>
              <span className={"rounded-full px-3 py-1 text-xs font-semibold capitalize " + statusChip(b.status)}>{b.status}</span>
              {LIVE.includes(b.status) && <Btn kind="danger" onClick={() => A.cancel(b)}>Cancel</Btn>}
              <Zone f="f.receipts" inline>{b.paid && <Btn kind="ghost" onClick={() => setReceipt(receipt === b.id ? null : b.id)}><Receipt size={16} />Receipt</Btn>}</Zone>
            </div>
            {receipt === b.id && (
              <div className="mt-3 rounded-xl bg-zinc-50 border border-zinc-200 p-4 text-sm font-mono">
                <div className="font-bold font-sans">{demo.names.app} · Receipt {b.id.slice(-6).toUpperCase()}</div>
                <div>{item?.title} × {b.qty}</div><div>Total {money(b.amount)} · Test card 4242</div>{b.refunded && <div>Refunded {money(b.amount)}</div>}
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
          const item = d.items.find((i) => i.id === w.itemId);
          return <div key={w.id} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3 mb-2 text-sm"><span>{item?.title}{w.dateId ? ` · ${item?.dates.find((x) => x.id === w.dateId)?.label}` : ""}</span><Btn kind="ghost" onClick={() => A.leaveWaitlist(w)}>Leave</Btn></div>;
        })}</div>}
      </Zone>
    </div>
  );
}

function Messages({ threadId }) {
  const c = useDemo();
  const { data: d, A, go } = c;
  const [text, setText] = useState("");
  const threads = d.threads.filter((t) => t.customerId === c.meId || t.providerId === c.meId);
  const open = threads.find((t) => t.id === threadId) || null;
  const other = (t) => d.users.find((u) => u.id === (t.customerId === c.meId ? t.providerId : t.customerId));
  const msgs = open ? d.messages.filter((m) => m.threadId === open.id) : [];
  const unread = (t) => d.messages.filter((m) => m.threadId === t.id && !m.readBy.includes(c.meId)).length;
  if (open && unread(open)) setTimeout(() => A.readThread(open.id), 0);
  return (
    <div>
      <H1><Text p="title.messages" d="Messages" /></H1>
      <div className="grid grid-cols-[260px_1fr] gap-4 min-h-[420px]">
        <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
          {threads.length ? threads.map((t) => {
            const last = d.messages.filter((m) => m.threadId === t.id).slice(-1)[0];
            return <button key={t.id} type="button" onClick={() => go("messages", t.id)} className={"w-full text-left p-3 border-b border-zinc-100 " + (open?.id === t.id ? "bg-zinc-100" : "hover:bg-zinc-50")}>
              <div className="flex justify-between"><b className="text-sm">{other(t)?.name}</b>{unread(t) > 0 && <span className="rounded-full bg-rose-600 text-white text-[10px] px-1.5">{unread(t)}</span>}</div>
              <div className="text-xs text-zinc-500 truncate">{last ? last.text : "No messages yet"}</div></button>;
          }) : <div className="p-4 text-sm text-zinc-500">No conversations yet.</div>}
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white flex flex-col">
          {open ? (
            <>
              <div className="p-3 border-b border-zinc-100 font-bold">{other(open)?.name}</div>
              <div className="flex-1 p-4 space-y-2 overflow-y-auto">
                {msgs.map((m) => <div key={m.id} className={"max-w-[70%] rounded-2xl px-3 py-2 text-sm " + (m.fromId === c.meId ? "ml-auto bg-rose-600 text-white" : "bg-zinc-100")}>{m.text}</div>)}
                {!msgs.length && <div className="text-sm text-zinc-400">Say hello.</div>}
              </div>
              <form className="flex gap-2 p-3 border-t border-zinc-100" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { A.send(open.id, text.trim()); setText(""); } }}>
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
                <Btn type="submit"><Send size={16} />Send</Btn>
              </form>
            </>
          ) : <div className="m-auto text-sm text-zinc-500">Pick a conversation</div>}
        </div>
      </div>
    </div>
  );
}

function Notifications() {
  const c = useDemo();
  const { data: d, A, go, has } = c;
  const list = d.notes.filter((n) => n.userId === c.meId).sort((a, b) => b.createdAt - a.createdAt);
  const s = d.settings[c.meId] || {};
  const kinds = [["booking", "Bookings"], ["message", "Messages and questions"], ["review", "Reviews"], ["follow", "Followers and new listings"]];
  return (
    <div className="grid grid-cols-[1fr_280px] gap-6">
      <div>
        <div className="flex items-center justify-between mb-4"><h1 className="text-2xl font-extrabold"><Text p="title.notifications" d="Notifications" /></h1>{list.some((n) => !n.read) && <Btn kind="ghost" onClick={() => A.readNotes()}>Mark all as read</Btn>}</div>
        {list.length ? <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">{list.map((n) => (
          <button key={n.id} type="button" onClick={() => go(n.link.screen, n.link.id)} className={"w-full text-left flex items-start gap-3 p-4 border-b border-zinc-100 hover:bg-zinc-50 " + (n.read ? "" : "bg-rose-50/40")}>
            <span className={"mt-1.5 w-2 h-2 rounded-full " + (n.read ? "bg-transparent" : "bg-rose-600")} />
            <span className="flex-1 text-sm">{n.text}<span className="block text-xs text-zinc-400 mt-0.5">{ago(n.createdAt)}</span></span>
          </button>))}</div> : <Empty>Nothing yet. Notifications appear here when something happens.</Empty>}
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 self-start">
        <div className="font-bold mb-3">Notify me about</div>
        {kinds.map(([k, l]) => <label key={k} className="flex items-center justify-between py-2 text-sm"><span>{l}</span><input type="checkbox" checked={s[k] !== false} onChange={(e) => A.setNoteSetting(k, e.target.checked)} /></label>)}
        <div className="text-xs text-zinc-500 mt-2">{[has("mod.email") && "Email", has("mod.sms") && "SMS"].filter(Boolean).join(" and ") || "In the app only"}{has("mod.email") || has("mod.sms") ? " too · see the Outbox" : " · add the Email or SMS module to send them out"}</div>
      </div>
    </div>
  );
}

function Profile() {
  const c = useDemo();
  const { data: d, A, side, demo, go } = c;
  const me = d.users.find((u) => u.id === c.meId);
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio || "");
  const [newName, setNewName] = useState("");
  const [saved, setSaved] = useState(false);
  const others = d.users.filter((u) => u.role === side);
  const r = rating(d, d.items.filter((i) => i.providerId === me.id).map((i) => i.id));
  return (
    <div className="grid grid-cols-[1fr_300px] gap-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6">
        <H1>Your profile</H1>
        <div className="flex items-center gap-4 mb-4">
          <Img k={`user.${me.id}`} word="portrait" n={2} round className="w-20 h-20" />
          <div>
            <div className="text-sm text-zinc-500">{side === "provider" ? demo.roles.provider : demo.roles.customer}</div>
            {side === "provider" && <Zone f="f.reviews" inline>{r ? <span className="flex items-center gap-1 text-sm"><Stars value={r.avg} />{r.avg.toFixed(1)} ({r.n})</span> : <span className="text-sm text-zinc-500">No reviews yet</span>}</Zone>}
            <button type="button" className="text-sm text-rose-600 font-semibold flex items-center gap-1 mt-1" onClick={async () => { const p = await pickPicture(); if (p) c.setImage(`user.${me.id}`, p); }}><ImagePlus size={14} />Change photo</button>
          </div>
        </div>
        <form className="space-y-3 max-w-md" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { A.saveProfile({ name: name.trim(), bio: bio.trim() }); setSaved(true); setTimeout(() => setSaved(false), 1500); } }}>
          <label className="block text-sm font-semibold">Name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 font-normal" /></label>
          <label className="block text-sm font-semibold">About<textarea value={bio} onChange={(e) => setBio(e.target.value)} className="mt-1 w-full h-20 rounded-xl border border-zinc-200 p-3 font-normal" /></label>
          <Btn type="submit" kind="dark">{saved ? "Saved" : "Save"}</Btn>
        </form>
        {side === "provider" && <button type="button" onClick={() => go("provider", me.id)} className="mt-4 text-sm text-rose-600 font-semibold">See your public page</button>}
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 self-start">
        <div className="font-bold mb-2">Accounts</div>
        <div className="text-xs text-zinc-500 mb-3">Sign in as another {side === "provider" ? demo.roles.provider.toLowerCase() : demo.roles.customer.toLowerCase()} to see their side</div>
        {others.map((u) => <button key={u.id} type="button" onClick={() => A.switchUser(side, u.id)} className={"w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm mb-1 " + (u.id === me.id ? "bg-zinc-900 text-white" : "hover:bg-zinc-100")}>{u.name}{u.id === me.id && <Check size={14} />}</button>)}
        <form className="mt-3 border-t border-zinc-100 pt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); if (newName.trim()) { A.signUp(newName.trim(), side); setNewName(""); } }}>
          <div className="text-sm font-semibold flex items-center gap-1"><UserPlus size={14} />Sign up a new account</div>
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Name" className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-sm" />
          <Btn type="submit" kind="ghost" className="w-full">Sign up</Btn>
        </form>
      </div>
    </div>
  );
}

function ProviderPage({ id }) {
  const c = useDemo();
  const { data: d, A, demo, go } = c;
  const p = d.users.find((u) => u.id === id);
  if (!p) return <Empty>Not found.</Empty>;
  const items = d.items.filter((i) => i.providerId === p.id);
  const r = rating(d, items.map((i) => i.id));
  const following = d.follows.some((f) => f.userId === c.meId && f.providerId === p.id);
  const followers = d.follows.filter((f) => f.providerId === p.id).length;
  return (
    <div>
      <Back />
      <div className="flex items-center gap-5 rounded-2xl border border-zinc-200 bg-white p-6 mb-6">
        <Img k={`user.${p.id}`} word="portrait" n={3} round className="w-24 h-24" editable={false} />
        <div className="flex-1">
          <div className="text-sm text-zinc-500">{demo.roles.provider}</div>
          <h1 className="text-2xl font-extrabold">{p.name}</h1>
          {p.bio && <div className="text-zinc-600 mt-1">{p.bio}</div>}
          <div className="flex items-center gap-3 mt-2 text-sm">
            <Zone f="f.reviews" inline>{r ? <span className="flex items-center gap-1"><Stars value={r.avg} />{r.avg.toFixed(1)} · {r.n} reviews</span> : <span className="text-zinc-500">No reviews yet</span>}</Zone>
            <Zone f="f.follow" inline><span className="text-zinc-500">{followers} followers</span></Zone>
          </div>
        </div>
        {p.id !== c.meId && (
          <div className="flex gap-2">
            <Zone f="f.follow" inline><Btn kind={following ? "ghost" : "dark"} onClick={() => A.follow(p.id)}>{following ? <><UserCheck size={16} />Following</> : <><UserPlus size={16} />Follow</>}</Btn></Zone>
            <Zone f="f.messages" inline><Btn kind="ghost" onClick={() => { const t = A.openThread(c.meId, p.id, null); go("messages", t); }}><MessageCircle size={16} />Message</Btn></Zone>
          </div>
        )}
      </div>
      <div className="font-bold mb-3">{demo.names.items} by {p.name}</div>
      <div className="grid grid-cols-3 gap-5">{items.map((i) => <Card key={i.id} item={i} />)}</div>
    </div>
  );
}

/* ================================ PROVIDER ================================ */

function Dashboard() {
  const c = useDemo();
  const { data: d, A, go, demo, has } = c;
  const mine = d.items.filter((i) => i.providerId === c.meId);
  const ids = mine.map((i) => i.id);
  const bookings = d.bookings.filter((b) => ids.includes(b.itemId)).sort((a, b) => b.createdAt - a.createdAt);
  const requests = bookings.filter((b) => b.status === "requested");
  const upcoming = bookings.filter((b) => b.status === "confirmed");
  const earned = bookings.filter((b) => ["confirmed", "completed"].includes(b.status)).reduce((s, b) => s + b.amount, 0);
  const r = rating(d, ids);
  const row = (b, actions) => {
    const item = d.items.find((i) => i.id === b.itemId);
    const date = item?.dates.find((x) => x.id === b.dateId);
    return (
      <div key={b.id} className="flex items-center gap-4 p-4 border-b border-zinc-100 last:border-0">
        <div className="flex-1">
          <div className="font-semibold">{d.users.find((u) => u.id === b.customerId)?.name} · {b.qty} × {item?.title}</div>
          <div className="text-sm text-zinc-500">{date ? date.label + " · " : ""}{money(b.amount)}{b.paid ? " · paid" : ""}{b.note && has("f.note") ? <span className="ml-1 text-zinc-700">· Note: “{b.note}”</span> : ""}</div>
        </div>
        {actions}
      </div>
    );
  };
  return (
    <div>
      <H1><Text p="title.dashboard" d={`Hi ${d.users.find((u) => u.id === c.meId)?.name}`} /></H1>
      <Zone f="f.stats" className="mb-6">
        <div className="grid grid-cols-4 gap-4">
          {[["Earned", money(earned)], ["Bookings", bookings.length], ["Rating", r ? r.avg.toFixed(1) + " ★" : "—"], [demo.names.items, mine.length]].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-white border border-zinc-200 p-4"><div className="text-xs text-zinc-500">{l}</div><div className="text-2xl font-extrabold mt-1">{v}</div></div>
          ))}
        </div>
        <div className="rounded-2xl bg-white border border-zinc-200 p-4 mt-4">
          <div className="text-sm font-semibold mb-3">Bookings per {demo.names.item.toLowerCase()}</div>
          {mine.map((i) => { const n = bookings.filter((b) => b.itemId === i.id).length; const max = Math.max(1, ...mine.map((x) => bookings.filter((b) => b.itemId === x.id).length)); return (
            <div key={i.id} className="flex items-center gap-3 text-sm mb-1.5"><span className="w-48 truncate">{i.title}</span><span className="flex-1 h-3 bg-zinc-100 rounded-full"><span className="block h-3 bg-rose-500 rounded-full" style={{ width: `${(n / max) * 100}%` }} /></span><span className="w-6 text-right">{n}</span></div>); })}
        </div>
      </Zone>
      <div className="grid grid-cols-2 gap-6">
        <div>
          <div className="font-bold mb-2">Requests to approve</div>
          <div className="rounded-2xl border border-zinc-200 bg-white">{requests.length ? requests.map((b) => row(b, <div className="flex gap-2"><Btn onClick={() => A.decide(b, true)}><Check size={16} />Approve</Btn><Btn kind="ghost" onClick={() => A.decide(b, false)}><X size={16} />Decline</Btn></div>)) : <div className="p-4 text-sm text-zinc-500">No new requests.</div>}</div>
        </div>
        <div>
          <div className="font-bold mb-2">Confirmed</div>
          <div className="rounded-2xl border border-zinc-200 bg-white">{upcoming.length ? upcoming.map((b) => row(b, <Btn kind="ghost" onClick={() => A.complete(b)}>Mark done</Btn>)) : <div className="p-4 text-sm text-zinc-500">Nothing confirmed yet.</div>}</div>
        </div>
      </div>
      <Zone f="f.capacity" className="mt-6">
        {d.waitlist.some((w) => ids.includes(w.itemId)) && <div><div className="font-bold mb-2">Waitlists</div><div className="rounded-2xl border border-zinc-200 bg-white">{d.waitlist.filter((w) => ids.includes(w.itemId)).map((w) => {
          const item = d.items.find((i) => i.id === w.itemId);
          return <div key={w.id} className="p-3 border-b border-zinc-100 last:border-0 text-sm">{d.users.find((u) => u.id === w.userId)?.name} is waiting for {item?.title}{w.dateId ? ` · ${item?.dates.find((x) => x.id === w.dateId)?.label}` : ""}</div>;
        })}</div></div>}
      </Zone>
      <div className="mt-6"><Btn kind="dark" onClick={() => go("edit")}><Plus size={16} />New {demo.names.item.toLowerCase()}</Btn></div>
    </div>
  );
}

function MyListings() {
  const c = useDemo();
  const { data: d, go, A, demo } = c;
  const [confirm, setConfirm] = useState(null);
  const mine = d.items.filter((i) => i.providerId === c.meId);
  return (
    <div>
      <div className="flex items-center justify-between mb-4"><h1 className="text-2xl font-extrabold">My {demo.names.items.toLowerCase()}</h1><Btn kind="dark" onClick={() => go("edit")}><Plus size={16} />New {demo.names.item.toLowerCase()}</Btn></div>
      {mine.length ? <div className="space-y-3">{mine.map((i) => (
        <div key={i.id} className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-3">
          <Img k={`item.${i.id}`} word={demo.names.item} n={i.n} className="w-24 h-16 rounded-lg" />
          <button type="button" onClick={() => go("item", i.id)} className="flex-1 text-left"><div className="font-bold">{i.title}</div><div className="text-sm text-zinc-500">{i.category} · {money(i.price)} {i.unit}</div></button>
          <Btn kind="ghost" onClick={() => go("edit", i.id)}><Pencil size={16} />Edit</Btn>
          {confirm === i.id ? <><Btn kind="danger" onClick={() => { A.deleteItem(i.id); setConfirm(null); }}>Yes, delete</Btn><Btn kind="ghost" onClick={() => setConfirm(null)}>Keep</Btn></> : <Btn kind="ghost" onClick={() => setConfirm(i.id)}><Trash2 size={16} /></Btn>}
        </div>))}</div> : <Empty>You have no {demo.names.items.toLowerCase()} yet.</Empty>}
    </div>
  );
}

function EditListing({ id }) {
  const c = useDemo();
  const { data: d, A, go, demo, has } = c;
  const item = id ? d.items.find((i) => i.id === id) : null;
  const [f, setF] = useState(() => item ? { title: item.title, description: item.description, price: item.price, unit: item.unit, place: item.place, category: item.category, spots: item.spots, dates: item.dates.map((x) => ({ ...x })), bring: [...item.bring] }
    : { title: "", description: "", price: 0, unit: "", place: "", category: demo.categories[0], spots: 6, dates: [], bring: [] });
  const [pic, setPic] = useState(null);
  const [newDate, setNewDate] = useState("");
  const [newBring, setNewBring] = useState("");
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const input = "mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 font-normal";
  return (
    <div className="max-w-2xl">
      <Back to="listings" />
      <H1>{item ? `Edit ${demo.names.item.toLowerCase()}` : `New ${demo.names.item.toLowerCase()}`}</H1>
      <form className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6" onSubmit={(e) => {
        e.preventDefault();
        if (!f.title.trim()) { setErr("Give it a title"); return; }
        const nid = A.saveItem({ ...f, title: f.title.trim(), price: Number(f.price) || 0, spots: Math.max(1, Number(f.spots) || 1) }, item?.id);
        if (pic) c.setImage(`item.${nid}`, pic);
        go("item", nid);
      }}>
        <label className="block text-sm font-semibold">Title<input value={f.title} onChange={(e) => { setF({ ...f, title: e.target.value }); setErr(""); }} className={input} /></label>
        {err && <div className="text-sm text-rose-700">{err}</div>}
        <label className="block text-sm font-semibold">Description<textarea value={f.description} onChange={set("description")} className="mt-1 w-full h-24 rounded-xl border border-zinc-200 p-3 font-normal" /></label>
        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm font-semibold">Price<input value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(/[^\d]/g, "") })} className={input} /></label>
          <label className="block text-sm font-semibold">Per<input value={f.unit} onChange={set("unit")} placeholder="per person" className={input} /></label>
          <label className="block text-sm font-semibold">Category<select value={f.category} onChange={set("category")} className={input}>{demo.categories.map((x) => <option key={x}>{x}</option>)}</select></label>
        </div>
        <label className="block text-sm font-semibold">Place<input value={f.place} onChange={set("place")} className={input} /></label>
        <Zone f="f.images">
          <div className="text-sm font-semibold mb-1">Picture</div>
          <div className="flex items-center gap-3">
            {pic || (item && c.demo.images[`item.${item.id}`]) ? <img src={pic || c.demo.images[`item.${item.id}`]} alt="" className="w-24 h-16 object-cover rounded-lg" /> : <div className="w-24 h-16 rounded-lg bg-zinc-100" />}
            <Btn kind="ghost" onClick={async () => { const p = await pickPicture(); if (p) setPic(p); }}><ImagePlus size={16} />Upload</Btn>
          </div>
        </Zone>
        <Zone f="f.capacity"><label className="block text-sm font-semibold">Spots<input value={f.spots} onChange={(e) => setF({ ...f, spots: e.target.value.replace(/[^\d]/g, "") })} className={input + " w-32"} /></label></Zone>
        <Zone f="f.calendar">
          <div className="text-sm font-semibold mb-1">Dates</div>
          <div className="flex flex-wrap gap-2 mb-2">{f.dates.map((x) => <span key={x.id} className="flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1 text-sm">{x.label}<button type="button" aria-label={`Remove ${x.label}`} onClick={() => setF({ ...f, dates: f.dates.filter((y) => y.id !== x.id) })}><X size={12} /></button></span>)}</div>
          <div className="flex gap-2"><input value={newDate} onChange={(e) => setNewDate(e.target.value)} placeholder="e.g. Fri 20:00" className="h-10 rounded-xl border border-zinc-200 px-3 text-sm" /><Btn kind="ghost" onClick={() => { if (newDate.trim()) { setF({ ...f, dates: [...f.dates, { id: uid("d"), label: newDate.trim() }] }); setNewDate(""); } }}>Add date</Btn></div>
        </Zone>
        <Zone f="f.checklist">
          <div className="text-sm font-semibold mb-1">What to bring</div>
          <div className="flex flex-wrap gap-2 mb-2">{f.bring.map((x, i) => <span key={i} className="flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1 text-sm">{x}<button type="button" aria-label={`Remove ${x}`} onClick={() => setF({ ...f, bring: f.bring.filter((_, j) => j !== i) })}><X size={12} /></button></span>)}</div>
          <div className="flex gap-2"><input value={newBring} onChange={(e) => setNewBring(e.target.value)} placeholder="e.g. Comfortable shoes" className="h-10 rounded-xl border border-zinc-200 px-3 text-sm" /><Btn kind="ghost" onClick={() => { if (newBring.trim()) { setF({ ...f, bring: [...f.bring, newBring.trim()] }); setNewBring(""); } }}>Add</Btn></div>
        </Zone>
        <div className="flex gap-2 pt-2"><Btn type="submit">{item ? "Save changes" : "Publish"}</Btn><Btn kind="ghost" onClick={() => go("listings")}>Cancel</Btn></div>
      </form>
    </div>
  );
}

function CalendarScreen() {
  const c = useDemo();
  const { data: d, go, has } = c;
  const mine = d.items.filter((i) => i.providerId === c.meId);
  const rows = mine.flatMap((i) => i.dates.map((x) => ({ item: i, date: x, booked: d.bookings.filter((b) => b.itemId === i.id && b.dateId === x.id && LIVE.includes(b.status)).reduce((s, b) => s + b.qty, 0) })));
  return (
    <div>
      <H1><Text p="title.calendar" d="Calendar" /></H1>
      {rows.length ? <div className="rounded-2xl border border-zinc-200 bg-white">{rows.map(({ item, date, booked }) => (
        <button key={date.id} type="button" onClick={() => go("item", item.id)} className="w-full flex items-center gap-4 p-4 border-b border-zinc-100 last:border-0 text-left hover:bg-zinc-50">
          <span className="w-28 font-bold">{date.label}</span><span className="flex-1">{item.title}</span>
          <span className="text-sm text-zinc-600">{booked} booked{has("f.capacity") ? ` of ${item.spots}` : ""}</span>
        </button>))}</div> : <Empty>Add dates to your listings to see them here.</Empty>}
    </div>
  );
}
