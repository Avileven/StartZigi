"use client";
// StartZig Language - Demo app v0.3
// Created: 2026-12-22
// Changed: 2026-12-28: fits phones: a ☰ menu opens all tabs from the side, smaller titles, one-column grids;
// the top menu hides its scrollbar and shows an arrow when more tabs are hidden.
// Changed: 2026-12-29 (later): more room in the strip under the hero on a phone; ?debug=img (kit.jsx ImgDebug).
// Changed: 2026-12-29: every demo opens on a home page (sections/Home.jsx); the logo goes there (no "Home" tab: founder, 29.12).
// Changed: 2026-12-27: a "Viewing as <role> | <role>" switch on top replaces the hidden "Admin" link; viewing as the other
// side of a marketplace, the top menu is theirs; in a marketplace that side gets a clear "Add a <thing>" bar on its first page.
// Target path in the project: src/engine/app/DemoApp.jsx
//
// One app for every base. The Blueprint says which pages there are and which sections each page has;
// features add their pages (Saved, Calendar, Messages) and their parts inside sections.
// Every screen is real and every button works. No AI here, except the AI tool section (ctx.ask).

import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Sparkles, LayoutGrid, Users, Wand2, Home, Mail, Flame, BookOpen, Menu, X, ChevronRight } from "lucide-react";
import { DemoCtx, Text, Img, Zone, useDemo, ImgDebug } from "./kit";
import { makeActions, pagesFor, sidesOf, roleName, mainEntity } from "./runtime.js";
import { SECTION_VIEWS } from "./sections/index.js";
import { RecordView } from "./sections/Detail";
import { RecordForm } from "./sections/Form";
import { Checkout, Done } from "./sections/Action";
import { PersonPage } from "./sections/Profile";
import Notifications from "./sections/Notifications";
import { DashboardBlocks } from "./sections/Features";
import Inbox from "./sections/Inbox";
import { FaqPage, ContactPage, Footer } from "./sections/Site.jsx";
import HomePage from "./sections/Home.jsx";
import { skinCss, loadFonts, PAGE_EYEBROW } from "./skin.js";
import { getDesign } from "../library/designs.js";

/** Links saved by v0.2 demos ({ screen: 'dashboard' }) are read as v0.3 links. */
const OLD = { dashboard: "dashboard", bookings: "my_bookings", explore: "explore", profile: "profile", messages: "messages", listings: "listings", saved: "saved", calendar: "calendar" };
function readLink(t) {
  if (!t) return { page: "" };
  if (t.page !== undefined || ["record", "checkout", "done", "edit", "person", "notifications", "inbox", "faq", "contact", "home"].includes(t.screen)) return t;
  if (t.screen === "item") return { screen: "record", id: t.id };
  if (t.screen === "provider") return { screen: "person", id: t.id };
  return { page: OLD[t.screen] || t.screen, id: t.id };
}

export default function DemoApp({ ctx }) {
  // 29.12: the demo opens on its home page (the product's website); the other side opens on its own first page
  const [stack, setStack] = useState([ctx.side === "provider" ? { page: "" } : { screen: "home" }]);
  const [lastSide, setLastSide] = useState(ctx.side);
  const pending = useRef(null);
  if (lastSide !== ctx.side) { setLastSide(ctx.side); setStack([pending.current || { page: "" }]); pending.current = null; }
  const A = useMemo(() => makeActions(ctx), [ctx]);
  useEffect(() => { loadFonts(); }, []);
  const nav = stack[stack.length - 1];
  // the Studio moves the demo to a feature that was just added (ctx.focus = { link, n })
  const fn = ctx.focus && ctx.focus.n;
  useEffect(() => { if (ctx.focus && ctx.focus.link) setStack((s) => [...s.slice(-20), readLink(ctx.focus.link)]); }, [fn]); // eslint-disable-line react-hooks/exhaustive-deps
  const full = {
    ...ctx, bp: ctx.demo.blueprint, A, nav,
    go: (target, replace) => setStack((s) => { const t = readLink(target); return replace ? [...s.slice(0, -1), t] : [...s.slice(-20), t]; }),
    back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : [{ page: "" }])),
    // the demo has one user; the second side of the idea (the providers) is the Admin area
    switchTo: (side, target) => {
      if (side === ctx.side || !ctx.setSide) { setStack((s) => [...s.slice(-20), readLink(target)]); return; }
      pending.current = readLink(target); ctx.setSide(side);
    },
  };
  return <DemoCtx.Provider value={full}><Shell /></DemoCtx.Provider>;
}

/** Pages both sides have, whose provider view is about running the business: they show in Admin too. */
const ADMIN_TOO = ["orders", "applications"];

function Shell() {
  const c = useDemo();
  const { data: d, side, nav, go, bp, demo, switchTo } = c;
  const pages = pagesFor(demo, side);
  const userPages = pagesFor(demo, "customer");
  const userIds = new Set(userPages.map((p) => p.id));
  const adminPages = sidesOf(bp).length > 1 ? pagesFor(demo, "provider").filter((p) => (!userIds.has(p.id) || ADMIN_TOO.includes(p.id)) && !p.sections.some((s) => s.type === "profile")) : [];
  const admin = side === "provider" && adminPages.length > 0;
  // what the other side sees in its menu: its own pages first, then the pages both sides share (not the profile)
  // (not the person's own pages: profile, saved items, messages – those are the user's)
  const personal = (p) => p.sections.some((s) => ["profile", "conversation"].includes(s.type) || ["f.favorites", "f.messages"].includes(s.feature)) || ["f.favorites", "f.messages"].includes(p.feature);
  // only in a marketplace: there the other side is a different business (the maker); in a team or program it is the manager
  // of the same pages, who keeps the shared menu with their own pages under it
  const swapMenu = admin && bp.base === "base.marketplace";
  // (by id: pagesFor makes new page objects each time, so the same page could come twice and leave a dead tab behind)
  const provPages = swapMenu ? [...adminPages, ...pagesFor(demo, "provider").filter((p) => !adminPages.some((a) => a.id === p.id) && !personal(p))] : [];
  const me = d.users.find((u) => u.id === d.me.customer) || d.users[0];
  const unreadNotes = d.notes.filter((n) => n.userId === c.meId && !n.read).length;
  const unreadMsgs = d.messages.filter((m) => !m.readBy.includes(c.meId) && d.threads.some((t) => t.id === m.threadId && (t.customerId === c.meId || t.providerId === c.meId))).length;
  const page = nav.screen ? null : (pages.find((p) => p.id === nav.page) || (admin ? adminPages[0] : pages[0]));
  const current = page ? page.id : null;

  // 28.12: the phone menu panel, and the arrow that shows when the top menu has more tabs than fit
  const [drawer, setDrawer] = useState(false);
  const navRef = useRef(null);
  const [more, setMore] = useState(false);
  const measure = () => { const n = navRef.current; if (n) setMore(n.scrollWidth - n.clientWidth - n.scrollLeft > 8); };
  // 28.12: one list of menu items: the top menu on wide screens, a bar at the bottom on phones (before: the top menu
  // squeezed to nothing on a phone and the tabs could not be reached)
  const menu = swapMenu
    ? provPages.map((p) => ({ key: p.id, feature: p.feature, on: current === p.id && !nav.screen, go: () => go({ page: p.id }), label: <Text p={`nav.provider.${p.id}`} d={p.name} dbl /> }))
    : userPages.map((p) => ({ key: p.id, feature: p.feature, on: !admin && current === p.id && !nav.screen, go: () => switchTo("customer", { page: p.id }),
        badge: !admin && p.sections.some((s) => s.type === "conversation") ? unreadMsgs : 0, label: <Text p={`nav.customer.${p.id}`} d={p.name} dbl /> }));

  useEffect(() => {
    measure();
    const n = navRef.current; if (!n || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure); ro.observe(n); return () => ro.disconnect();
  }, [menu.length, admin]); // eslint-disable-line react-hooks/exhaustive-deps

  let body;
  switch (nav.screen) {
    case "record": body = <RecordView id={nav.id} key={nav.id} />; break;
    case "checkout": body = <Checkout id={nav.id} draft={nav.draft} />; break;
    case "done": body = <Done id={nav.id} />; break;
    case "edit": body = <RecordForm entityId={nav.entity} id={nav.id} key={`${nav.entity}.${nav.id || "new"}`} />; break;
    case "person": body = <PersonPage id={nav.id} />; break;
    case "notifications": body = <Notifications />; break;
    case "inbox": body = <Inbox tab={nav.tab} key={nav.tab || "email"} />; break;
    case "home": body = <HomePage />; break;
    case "faq": body = <FaqPage />; break;
    case "contact": body = <ContactPage />; break;
    default: body = page ? <Page page={page} key={`${side}.${page.id}`} /> : null;
  }

  const design = getDesign(bp.design);
  const Logo = { "base.marketplace": Home, "base.team": LayoutGrid, "base.community": Users, "base.ai": Wand2, "base.program": Flame, "base.publication": BookOpen }[bp.base] || Sparkles;
  return (
    <div data-skin={design.id} className="sz bg-white rounded-2xl border border-zinc-200 overflow-hidden min-h-[640px] flex flex-col" dir="ltr">
      <style>{skinCss(design.id) + NARROW_CSS}</style>
      {c.mode !== "edit" && <ImgDebug />}
      {adminPages.length > 0 && (
        // 27.12: the demo shows both sides of the idea; say so, with the roles' own names (before: a hidden "Admin" link)
        <div className="flex items-center gap-2 px-4 md:px-6 py-2 bg-zinc-900 text-white text-xs whitespace-nowrap overflow-x-auto" data-view-as>
          <span className="opacity-70 hidden sm:inline">Viewing as</span>
          {[["customer", userPages[0]?.id], ["provider", adminPages[0].id]].map(([sd, pg]) => (
            <button key={sd} type="button" data-side-btn={sd} onClick={() => switchTo(sd, { page: pg })}
              className={"rounded-full px-2.5 sm:px-3 h-6 sm:h-7 font-semibold " + ((sd === "provider") === admin ? "bg-white text-zinc-900" : "text-white/80 hover:text-white")}>
              {sd === "provider" ? <Text p="nav.admin" d={roleName(bp, "provider")} dbl /> : <Text p="nav.user" d={roleName(bp, "customer")} dbl />}
            </button>
          ))}
          <span className="opacity-50 ml-1 hidden md:inline">· the demo shows both sides; switch any time</span>
        </div>
      )}
      <header className="sz-head flex items-center gap-3 md:gap-6 px-4 md:px-6 h-16 border-b border-zinc-100">
        {menu.length > 1 && <button type="button" aria-label="Menu" onClick={() => setDrawer(true)} className="md:hidden -ml-1 w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/5" data-menu-btn><Menu size={22} /></button>}
        <button type="button" onClick={() => switchTo("customer", { screen: "home" })} className="group flex items-center gap-2 whitespace-nowrap min-w-0 shrink" data-logo>
          <span className="sz-logo w-8 h-8 rounded-full flex items-center justify-center"><Logo size={16} /></span>
          <span className="sz-name text-xl font-extrabold truncate"><Text p="app.name" d={bp.names.app} dbl /></span>
        </button>
        <div className="relative hidden md:flex flex-1 min-w-0 items-center">
        <nav ref={navRef} onScroll={measure} className="sz-menu flex items-center gap-1 flex-1 min-w-0 overflow-x-auto" data-admin-tabs={swapMenu ? "" : undefined}>
          {menu.map((m) => (
            <button key={m.key} type="button" data-feature={m.feature || undefined} onClick={m.go}
              className={"group flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap " + (m.on ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:text-zinc-900") + (m.feature && c.flash === m.feature ? " ring-4 ring-amber-400" : "")}>
              {m.label}
              {m.badge ? <span className="ml-0.5 rounded-full bg-rose-600 text-white text-[10px] px-1.5">{m.badge}</span> : null}
            </button>
          ))}
        </nav>
        {more && <button type="button" aria-label="More tabs" onClick={() => navRef.current && navRef.current.scrollBy({ left: 220, behavior: "smooth" })}
          className="absolute right-0 w-8 h-8 rounded-full bg-white border border-zinc-200 shadow-sm flex items-center justify-center text-zinc-700" data-menu-more><ChevronRight size={16} /></button>}
        </div>
        <div className="flex-1 md:hidden" />
        {(c.has("mod.email") || c.has("mod.sms")) && (
          <Zone f={c.has("mod.email") ? "mod.email" : "mod.sms"} inline>
            <button type="button" aria-label="Inbox" onClick={() => go({ screen: "inbox" })} className={"relative p-2 rounded-lg " + (nav.screen === "inbox" ? "bg-zinc-100" : "")}>
              <Mail size={18} />
              {(() => { const n = (d.outbox || []).filter((o) => o.userId === c.meId && !o.read).length; return n ? <span className="absolute -top-0.5 -right-0.5 rounded-full bg-rose-600 text-white text-[10px] px-1.5">{n}</span> : null; })()}
            </button>
          </Zone>
        )}
        <Zone f="f.notifications" inline>
          <button type="button" aria-label="Notifications" onClick={() => go({ screen: "notifications" })} className={"relative p-2 rounded-lg " + (nav.screen === "notifications" ? "bg-zinc-100" : "")}>
            <Bell size={18} />
            {unreadNotes > 0 && <span className="absolute -top-0.5 -right-0.5 rounded-full bg-rose-600 text-white text-[10px] px-1.5">{unreadNotes}</span>}
          </button>
        </Zone>
        <button type="button" onClick={() => { const p = userPages.find((x) => x.sections.some((s) => s.type === "profile")); if (p) switchTo("customer", { page: p.id }); }} className="flex items-center gap-2 text-sm">
          <Img k={`user.${me?.id}`} word="portrait" n={2} round className="w-8 h-8" editable={false} />
          <span className="font-semibold hidden lg:inline">{me?.name}</span>
        </button>
      </header>
      <main className="sz-main flex-1 p-4 md:p-6 bg-zinc-50/50">
        {admin && bp.base === "base.marketplace" && !nav.screen && current === adminPages[0].id && (() => {
          const e = mainEntity(bp);
          return (
            <div className="mb-5 rounded-2xl border border-zinc-200 bg-white p-4 flex items-center gap-4" data-add-main>
              <div className="flex-1"><div className="font-bold">Add your {e.plural.toLowerCase()}</div><div className="text-sm text-zinc-500">They show to every {roleName(bp, "customer").toLowerCase()} in Explore.</div></div>
              <button type="button" onClick={() => go({ screen: "edit", entity: e.id })} className="h-10 px-5 rounded-xl font-semibold" style={{ background: "var(--primary)", color: "var(--primaryInk)" }}>+ Add a {e.name.toLowerCase()}</button>
            </div>
          );
        })()}
        {admin && !swapMenu && (
          <div className="flex items-center gap-1 mb-5 pb-3 border-b border-zinc-200 overflow-x-auto" data-admin-tabs>
            {adminPages.map((p) => (
              <button key={p.id} type="button" data-feature={p.feature || undefined} onClick={() => go({ page: p.id })}
                className={"group px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap " + (current === p.id && !nav.screen ? "bg-zinc-900 text-white" : "text-zinc-500 hover:text-zinc-900") + (p.feature && c.flash === p.feature ? " ring-4 ring-amber-400" : "")}>
                <Text p={`nav.provider.${p.id}`} d={p.name} dbl />
              </button>
            ))}
          </div>
        )}
        {body}
      </main>
      <Footer />
      {drawer && <PhoneDrawer items={menu} name={<Text p="app.name" d={bp.names.app} />} close={() => setDrawer(false)} />}
    </div>
  );
}

/** 28.12 (founder: "a hamburger menu"): on a phone the ☰ in the header opens all the tabs in a panel from the side. */
function PhoneDrawer({ items, name, close }) {
  return (
    <div className="md:hidden fixed inset-0 z-[60]" data-phone-menu>
      <div className="absolute inset-0 bg-black/40" onClick={close} />
      <nav className="absolute inset-y-0 left-0 w-[78%] max-w-xs bg-white shadow-2xl flex flex-col">
        <div className="flex items-center justify-between h-16 px-4 border-b border-zinc-100">
          <span className="text-lg font-extrabold truncate">{name}</span>
          <button type="button" aria-label="Close menu" onClick={close} className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/5"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {items.map((m) => (
            <button key={m.key} type="button" data-feature={m.feature || undefined} onClick={() => { close(); m.go(); }}
              className={"w-full flex items-center gap-2 text-left px-4 py-3 rounded-xl text-base font-semibold " + (m.on ? "bg-zinc-100 text-zinc-900" : "text-zinc-600")}
              style={m.on ? { boxShadow: "inset 3px 0 0 var(--primary)" } : undefined}>
              <span className="flex-1 min-w-0 truncate">{m.label}</span>
              {m.badge ? <span className="rounded-full bg-rose-600 text-white text-[11px] px-1.5">{m.badge}</span> : null}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

// 28.12: narrow screens (a phone, or the Phone view in the Studio). Fixed grids become one or two columns, very big titles
// get smaller, the hero picture goes under the text. Media queries, so they work the same in a real phone and in the
// Studio's phone frame (which is a page of that width).
const NARROW_CSS = `
.sz .sz-menu { scrollbar-width: none; }
.sz .sz-menu::-webkit-scrollbar { display: none; }
@media (max-width: 1279px) { .sz .sz-menu { padding-right: 2.25rem; } }
@media (max-width: 767px) {
  .sz .sz-main .-mx-6 { margin-left: -1rem; margin-right: -1rem; }
  .sz .sz-main .-mt-6 { margin-top: -1rem; }
  .sz .sz-main .px-10 { padding-left: 1.25rem; padding-right: 1.25rem; }
  .sz .sz-main .py-14, .sz .sz-main .py-16 { padding-top: 2.25rem; padding-bottom: 2.25rem; }
  .sz .text-8xl { font-size: 3rem; line-height: 1.05; }
  .sz .text-7xl, .sz .text-6xl { font-size: 2.6rem; line-height: 1.05; }
  .sz .text-5xl { font-size: 2.25rem; line-height: 1.08; }
  .sz .text-4xl { font-size: 1.9rem; }
  .sz [data-hero] .grid { grid-template-columns: minmax(0, 1fr) !important; gap: 1.5rem; }
  .sz [data-hero-img] { position: relative !important; inset: auto !important; width: 100% !important; height: 220px; }
  .sz [data-hero] .w-72.h-72 { width: 12rem; height: 12rem; }
  .sz [data-hero] .justify-between { flex-wrap: wrap; }
  .sz [data-strip] { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
  .sz [data-strip] > div { justify-content: flex-start; padding: 0.75rem 1.25rem; line-height: 1.25; }
}
@media (max-width: 639px) {
  .sz .sz-main .grid.grid-cols-2:not([data-keep]), .sz .sz-main .grid.grid-cols-3, .sz .sz-main .grid[class*="grid-cols-["] { grid-template-columns: minmax(0, 1fr) !important; }
  .sz .sz-main .grid.grid-cols-4, .sz .sz-main .grid.grid-cols-5, .sz .sz-main .grid.grid-cols-6 { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
  .sz .sz-main form.flex { flex-wrap: wrap; }
  .sz .sz-main form.flex > input { min-width: 0; flex: 1 1 140px; }
}`;

function Page({ page }) {
  const c = useDemo();
  const me = c.data.users.find((u) => u.id === c.meId);
  const first = page.sections[0]?.type;
  const title = page.id === "dashboard" && c.side !== "provider" ? `Hi ${me?.name || ""}` : page.name;
  return (
    <div>
      {first !== "hero" && first !== "profile" && (
        <div className="mb-5">
          <div className="sz-eyebrow flex items-center gap-2 text-xs font-semibold mb-1"><span className="inline-block w-6 h-px" style={{ background: "currentColor" }} />{PAGE_EYEBROW[page.id] || c.bp.names.app}</div>
          <h1 className="text-4xl tracking-tight"><Text p={`title.${c.side}.${page.id}`} d={title} /></h1>
        </div>
      )}
      {page.sections.map((s, i) => {
        const View = SECTION_VIEWS[s.type];
        return View ? <View key={`${s.type}.${i}`} section={s} page={page} /> : null;
      })}
      {page.id === "dashboard" && <DashboardBlocks />}
    </div>
  );
}
