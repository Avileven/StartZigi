"use client";
// StartZig Language - Demo app v0.3
// Created: 2026-12-22
// Target path in the project: src/engine/app/DemoApp.jsx
//
// One app for every base. The Blueprint says which pages there are and which sections each page has;
// features add their pages (Saved, Calendar, Messages) and their parts inside sections.
// Every screen is real and every button works. No AI here, except the AI tool section (ctx.ask).

import { useEffect, useMemo, useState } from "react";
import { Bell } from "lucide-react";
import { DemoCtx, Text, Img, Zone, useDemo } from "./kit";
import { makeActions, pagesFor } from "./runtime.js";
import { SECTION_VIEWS } from "./sections/index.js";
import { RecordView } from "./sections/Detail";
import { RecordForm } from "./sections/Form";
import { Checkout, Done } from "./sections/Action";
import { PersonPage } from "./sections/Profile";
import Notifications from "./sections/Notifications";
import { DashboardBlocks } from "./sections/Features";

/** Links saved by v0.2 demos ({ screen: 'dashboard' }) are read as v0.3 links. */
const OLD = { dashboard: "dashboard", bookings: "my_bookings", explore: "explore", profile: "profile", messages: "messages", listings: "listings", saved: "saved", calendar: "calendar" };
function readLink(t) {
  if (!t) return { page: "" };
  if (t.page !== undefined || ["record", "checkout", "done", "edit", "person", "notifications"].includes(t.screen)) return t;
  if (t.screen === "item") return { screen: "record", id: t.id };
  if (t.screen === "provider") return { screen: "person", id: t.id };
  return { page: OLD[t.screen] || t.screen, id: t.id };
}

export default function DemoApp({ ctx }) {
  const [stack, setStack] = useState([{ page: "" }]);
  const [lastSide, setLastSide] = useState(ctx.side);
  if (lastSide !== ctx.side) { setLastSide(ctx.side); setStack([{ page: "" }]); }
  const A = useMemo(() => makeActions(ctx), [ctx]);
  const nav = stack[stack.length - 1];
  // the Studio moves the demo to a feature that was just added (ctx.focus = { link, n })
  const fn = ctx.focus && ctx.focus.n;
  useEffect(() => { if (ctx.focus && ctx.focus.link) setStack((s) => [...s.slice(-20), readLink(ctx.focus.link)]); }, [fn]); // eslint-disable-line react-hooks/exhaustive-deps
  const full = {
    ...ctx, bp: ctx.demo.blueprint, A, nav,
    go: (target, replace) => setStack((s) => { const t = readLink(target); return replace ? [...s.slice(0, -1), t] : [...s.slice(-20), t]; }),
    back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : [{ page: "" }])),
  };
  return <DemoCtx.Provider value={full}><Shell /></DemoCtx.Provider>;
}

function Shell() {
  const c = useDemo();
  const { data: d, side, nav, go, bp, demo } = c;
  const pages = pagesFor(demo, side);
  const me = d.users.find((u) => u.id === c.meId) || d.users[0];
  const unreadNotes = d.notes.filter((n) => n.userId === c.meId && !n.read).length;
  const unreadMsgs = d.messages.filter((m) => !m.readBy.includes(c.meId) && d.threads.some((t) => t.id === m.threadId && (t.customerId === c.meId || t.providerId === c.meId))).length;
  const page = nav.screen ? null : (pages.find((p) => p.id === nav.page) || pages.find((p) => p.id === "listings" && nav.page === "listings") || pages[0]);
  const current = page ? page.id : null;

  let body;
  switch (nav.screen) {
    case "record": body = <RecordView id={nav.id} key={nav.id} />; break;
    case "checkout": body = <Checkout id={nav.id} draft={nav.draft} />; break;
    case "done": body = <Done id={nav.id} />; break;
    case "edit": body = <RecordForm entityId={nav.entity} id={nav.id} key={`${nav.entity}.${nav.id || "new"}`} />; break;
    case "person": body = <PersonPage id={nav.id} />; break;
    case "notifications": body = <Notifications />; break;
    default: body = page ? <Page page={page} key={`${side}.${page.id}`} /> : null;
  }

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden min-h-[640px] flex flex-col" dir="ltr">
      <header className="flex items-center gap-6 px-6 h-16 border-b border-zinc-100">
        <button type="button" onClick={() => go({ page: pages[0]?.id })} className="text-xl font-extrabold text-rose-600 whitespace-nowrap">
          <Text p="app.name" d={bp.names.app} dbl />
        </button>
        <nav className="flex items-center gap-1 flex-1 overflow-x-auto">
          {pages.map((p) => {
            const badge = p.sections.some((s) => s.type === "conversation") ? unreadMsgs : 0;
            return (
              <button key={p.id} type="button" onClick={() => go({ page: p.id })}
                className={"flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap " + (current === p.id && !nav.screen ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:text-zinc-900") + (p.feature && c.flash === p.feature ? " ring-4 ring-amber-400" : "")}>
                <Text p={`nav.${side}.${p.id}`} d={p.name} dbl />
                {badge ? <span className="ml-0.5 rounded-full bg-rose-600 text-white text-[10px] px-1.5">{badge}</span> : null}
              </button>
            );
          })}
        </nav>
        <Zone f="f.notifications" inline>
          <button type="button" aria-label="Notifications" onClick={() => go({ screen: "notifications" })} className={"relative p-2 rounded-lg " + (nav.screen === "notifications" ? "bg-zinc-100" : "")}>
            <Bell size={18} />
            {unreadNotes > 0 && <span className="absolute -top-0.5 -right-0.5 rounded-full bg-rose-600 text-white text-[10px] px-1.5">{unreadNotes}</span>}
          </button>
        </Zone>
        <button type="button" onClick={() => { const p = pages.find((x) => x.sections.some((s) => s.type === "profile")); if (p) go({ page: p.id }); }} className="flex items-center gap-2 text-sm">
          <Img k={`user.${me?.id}`} word="portrait" n={2} round className="w-8 h-8" editable={false} />
          <span className="font-semibold">{me?.name}</span>
        </button>
      </header>
      <main className="flex-1 p-6 bg-zinc-50/50">{body}</main>
    </div>
  );
}

function Page({ page }) {
  const c = useDemo();
  const me = c.data.users.find((u) => u.id === c.meId);
  const first = page.sections[0]?.type;
  const title = page.id === "dashboard" ? `Hi ${me?.name || ""}` : page.name;
  return (
    <div>
      {first !== "hero" && first !== "profile" && <h1 className="text-2xl font-extrabold tracking-tight mb-4"><Text p={`title.${c.side}.${page.id}`} d={title} /></h1>}
      {page.sections.map((s, i) => {
        const View = SECTION_VIEWS[s.type];
        return View ? <View key={`${s.type}.${i}`} section={s} page={page} /> : null;
      })}
      {page.id === "dashboard" && <DashboardBlocks />}
    </div>
  );
}
