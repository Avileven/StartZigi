"use client";
// StartZig Language - Studio v0.2 (the user screen)
// Created: 2026-12-21
// Target path in the project: src/engine/app/Studio.jsx
//
// My demos -> Idea -> What we understood + template -> Editor (Edit / Try it, View as Customer / Provider).
// AI runs once: in "Build my demo" (props.interpret). Everything after it is code only.
// Props:
//   interpret(idea) -> Promise<{ words, content }>   the one AI call (the site passes one that uses InvokeLLM)
//   examples        optional [{ label, idea, answer }] ready answers, used in the preview where no AI is connected
//   preview         true in the preview: free text is not sent to any AI

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Plus, Trash2, GripVertical, Lock, Sparkles, Mail, MessageSquare, Check, X, Inbox, Puzzle, LayoutTemplate, Boxes } from "lucide-react";
import { FEATURES, MODULES, TEMPLATES, getPart, levelOf, startSet, addPart, removePart, matchTemplates, validateParts } from "../library/library.js";
import { seedData, uid } from "../library/content.js";
import { getEntry } from "../dictionary/dictionary.js";
import MarketplaceApp from "./MarketplaceApp";

/* ---------------- storage (this browser) ---------------- */
let dbp = null;
function db() {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (!dbp) dbp = import("dexie").then(({ default: Dexie }) => { const x = new Dexie("startzig_demos"); x.version(1).stores({ demos: "id, updatedAt" }); return x; }).catch(() => null);
  return dbp;
}
const loadDemos = async () => { const x = await db(); return x ? (await x.table("demos").orderBy("updatedAt").reverse().toArray()) : []; };
const saveDemo = async (demo) => { const x = await db(); if (x) await x.table("demos").put(demo); };
const deleteDemo = async (id) => { const x = await db(); if (x) await x.table("demos").delete(id); };

const nameOf = (id) => (getEntry(id) && getEntry(id).name) || id;

export default function Studio({ interpret, examples = [], preview = false }) {
  const [screen, setScreen] = useState("loading");
  const [demos, setDemos] = useState([]);
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // { words, content, idea }
  const [demo, setDemoState] = useState(null);
  const demoRef = useRef(null);
  const saveTimer = useRef(null);
  const [mode, setMode] = useState("edit");
  const [side, setSide] = useState("customer");
  const [tab, setTab] = useState("features");
  const [dragging, setDragging] = useState(null);
  const [toast, setToast] = useState("");
  const [outbox, setOutbox] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);

  useEffect(() => { (async () => { const list = await loadDemos(); setDemos(list); setScreen(list.length ? "demos" : "idea"); })(); }, []);

  const flash = (m) => { setToast(m); clearTimeout(flash.t); flash.t = setTimeout(() => setToast(""), 3000); };
  const setDemo = (next) => {
    demoRef.current = next; setDemoState(next);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveDemo({ ...next, updatedAt: Date.now() }), 250);
  };
  const mutate = (fn) => {
    const next = typeof structuredClone === "function" ? structuredClone(demoRef.current) : JSON.parse(JSON.stringify(demoRef.current));
    const out = fn(next);
    setDemo(next);
    return out;
  };

  /* ---------------- idea -> understood ---------------- */
  async function read(text, answer) {
    if (!text.trim()) { setError("Write your idea first"); return; }
    setBusy(true); setError("");
    try {
      const r = answer ? answer() : await interpret(text.trim());
      setResult({ ...r, idea: text.trim() });
      setScreen("understood");
    } catch (e) {
      setError(e && e.message === "NO_CREDITS" ? "You have no credits left." : e && e.message === "AI_LIMIT" ? "The AI limit for this month was reached." : (e && e.message) || "Something went wrong. Try again.");
    } finally { setBusy(false); }
  }

  function create(tpl) {
    const { words, content } = result;
    const start = startSet(tpl, words);
    const d = {
      id: uid("demo"), tpl, idea: result.idea, words, names: content.names, roles: content.roles, categories: content.categories,
      parts: start.on, why: start.why, texts: {}, images: {}, data: seedData(content), createdAt: Date.now(), updatedAt: Date.now(), aiCalls: 1, changes: 0,
    };
    setDemo(d); setMode("edit"); setSide("customer"); setTab("features"); setScreen("editor");
  }

  async function openDemo(d) { demoRef.current = d; setDemoState(d); setMode("edit"); setSide("customer"); setScreen("editor"); }
  async function backToDemos() { if (demoRef.current) await saveDemo({ ...demoRef.current, updatedAt: Date.now() }); setDemos(await loadDemos()); setScreen("demos"); }

  /* ---------------- parts ---------------- */
  function add(id) {
    const d = demoRef.current;
    const r = addPart(d.parts, id, d.tpl);
    if (r.error) { flash(r.error); return; }
    if (!r.added.length) { flash(`${getPart(id).name} is already in your demo`); return; }
    mutate((x) => { x.parts = r.list; x.changes = (x.changes || 0) + 1; });
    const extra = r.added.filter((a) => a !== id).map((a) => getPart(a).name);
    flash(`${getPart(id).name} added${extra.length ? ` · also added ${extra.join(", ")} (needed)` : ""}`);
  }
  function remove(id) {
    const d = demoRef.current;
    const r = removePart(d.parts, id, d.tpl);
    if (r.error) { flash(`${getPart(id).name}: ${r.error}`); return; }
    mutate((x) => { x.parts = r.list; delete x.why[id]; x.changes = (x.changes || 0) + 1; });
    flash(`${getPart(id).name} removed · its data is kept if you add it back`);
  }

  /* ---------------- the context the demo app runs with ---------------- */
  const ctx = useMemo(() => {
    if (!demo) return null;
    const d = demo.data;
    const meId = d.me[side];
    const has = (id) => demo.parts.includes(id);
    const act = (fn) => mutate((x) => {
      const D = x.data;
      const hasX = (id) => x.parts.includes(id);
      const name = (id) => (D.users.find((u) => u.id === id) || {}).name || "Someone";
      const t = {
        me: x.data.me[side], name, has: hasX,
        notify(userId, type, text, link, subject, body) {
          if (!userId || userId === x.data.me[side]) return;
          const s = D.settings[userId] || {};
          if (s[type] === false) return;
          if (hasX("f.notifications")) D.notes.push({ id: uid("n"), userId, type, text, link: link || { screen: "explore" }, read: false, createdAt: Date.now() });
          const who = name(userId);
          if (hasX("mod.email")) D.outbox.unshift({ id: uid("o"), channel: "email", to: `${who.toLowerCase().replace(/\W/g, "")}@example.com`, subject: `${x.names.app}: ${subject || text}`, body: `Hi ${who},\n\n${body || text}\n\n— ${x.names.app}`, createdAt: Date.now() });
          if (hasX("mod.sms")) D.outbox.unshift({ id: uid("o"), channel: "sms", to: who, subject: "", body: `${x.names.app}: ${text}`, createdAt: Date.now() });
        },
        freeSpot(b) {
          if (!hasX("f.capacity")) return;
          const w = D.waitlist.filter((y) => y.itemId === b.itemId && (y.dateId || null) === (b.dateId || null)).sort((a, c) => a.createdAt - c.createdAt)[0];
          const item = D.items.find((i) => i.id === b.itemId);
          if (w && item) t.notify(w.userId, "booking", `A spot opened for "${item.title}". Book it now`, { screen: "item", id: item.id }, `A spot opened: ${item.title}`);
        },
      };
      const out = fn(D, t);
      return out;
    });
    return {
      demo, data: d, mode, side, meId, has, levelOf: (id) => levelOf(id, demo.tpl), act,
      setText: (p, v) => mutate((x) => { x.texts[p] = v; x.changes = (x.changes || 0) + 1; }),
      setImage: (k, v) => mutate((x) => { x.images[k] = v; x.changes = (x.changes || 0) + 1; }),
      removePart: remove,
    };
  }, [demo, mode, side]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ===================================== screens ===================================== */

  if (screen === "loading") return <Frame />;

  if (screen === "demos") {
    return (
      <Frame>
        <div className="max-w-4xl mx-auto pt-14 px-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-4xl font-extrabold tracking-tight">My demos</h1>
            <button type="button" onClick={() => { setIdea(""); setError(""); setScreen("idea"); }} className="h-12 px-6 rounded-2xl bg-zinc-900 text-white font-bold flex items-center gap-2"><Plus size={18} />New idea</button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {demos.map((d) => (
              <div key={d.id} className="rounded-2xl bg-white border border-zinc-200 p-5">
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => openDemo(d)} className="text-left flex-1">
                    <div className="text-xl font-extrabold">{(d.texts && d.texts["app.name"]) || d.names.app}</div>
                    <div className="text-sm text-zinc-500 mt-1 line-clamp-2">{d.idea}</div>
                    <div className="text-xs text-zinc-400 mt-2">{TEMPLATES.find((t) => t.id === d.tpl)?.name} · {d.parts.filter((p) => !p.startsWith("mod.")).length} features</div>
                  </button>
                  {confirmDel === d.id ? (
                    <span className="flex items-center gap-2 text-sm">
                      <button type="button" onClick={async () => { await deleteDemo(d.id); setConfirmDel(null); const l = await loadDemos(); setDemos(l); if (!l.length) setScreen("idea"); }} className="rounded-lg bg-rose-600 text-white px-3 py-1 font-semibold">Delete for good</button>
                      <button type="button" onClick={() => setConfirmDel(null)} className="rounded-lg border border-zinc-300 px-3 py-1">Keep</button>
                    </span>
                  ) : <button type="button" aria-label="Delete demo" onClick={() => setConfirmDel(d.id)} className="text-zinc-400 hover:text-rose-600"><Trash2 size={18} /></button>}
                </div>
                <button type="button" onClick={() => openDemo(d)} className="mt-4 h-10 px-4 rounded-xl border border-zinc-300 font-semibold text-sm">Continue</button>
              </div>
            ))}
          </div>
        </div>
      </Frame>
    );
  }

  if (screen === "idea") {
    return (
      <Frame>
        <div className="flex flex-col items-center pt-28 px-6">
          {demos.length > 0 && <button type="button" onClick={() => setScreen("demos")} className="self-start ml-10 -mt-16 mb-10 text-zinc-500 flex items-center gap-1"><ArrowLeft size={16} />My demos</button>}
          <h1 className="text-5xl font-extrabold tracking-tight">What's your idea?</h1>
          <p className="text-lg text-zinc-500 mt-3">Write it in your own words. We'll build a demo you can click.</p>
          <textarea value={idea} onChange={(e) => { setIdea(e.target.value); setError(""); }} aria-label="Your idea"
            placeholder="For example: people rent out their camping gear to others for a weekend"
            className="w-full max-w-3xl h-40 mt-9 rounded-2xl border-2 border-zinc-900 p-5 text-lg outline-none resize-none" />
          {examples.length > 0 && (
            <div className="w-full max-w-3xl mt-3">
              <div className="text-sm text-zinc-500 mb-2">{preview ? "In this preview the AI is not connected. Try one of these (their AI answer is saved):" : "Or try one of these:"}</div>
              <div className="flex flex-wrap gap-2">{examples.map((x) => <button key={x.label} type="button" onClick={() => { setIdea(x.idea); setError(""); }} className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm hover:border-zinc-900">{x.label}</button>)}</div>
            </div>
          )}
          {error && <div className="text-rose-700 mt-3">{error}</div>}
          <button type="button" disabled={busy} onClick={() => {
            const ex = examples.find((x) => x.idea === idea.trim());
            if (preview && !ex) { setError("In this preview only the examples work. On the site, any idea goes to the AI."); return; }
            read(idea, ex && ex.answer ? () => ex.answer : null);
          }} className="mt-6 h-14 px-9 rounded-2xl bg-zinc-900 text-white text-lg font-bold disabled:opacity-60">{busy ? "Reading your idea…" : "Build my demo →"}</button>
        </div>
      </Frame>
    );
  }

  if (screen === "understood" && result) {
    const { words } = result;
    const tpls = matchTemplates(words);
    const best = tpls[0];
    const start = best.fit && best.ready ? startSet(best.id, words) : null;
    const row = (k, v, ev) => (
      <div className="flex gap-4 py-3 border-b border-zinc-100 last:border-0">
        <span className="w-32 text-zinc-500 text-sm">{k}</span>
        <span className="flex-1">{v || <span className="text-zinc-400">Not stated</span>}{ev && <span className="block text-xs text-zinc-400 mt-0.5">from: “{ev}”</span>}</span>
      </div>
    );
    return (
      <Frame>
        <div className="max-w-5xl mx-auto pt-10 px-6 pb-16">
          <button type="button" onClick={() => setScreen("idea")} className="text-zinc-500 flex items-center gap-1 mb-6"><ArrowLeft size={16} />Change my idea</button>
          <h1 className="text-4xl font-extrabold tracking-tight">This is what we understood</h1>
          <p className="text-zinc-500 mt-2 mb-6 line-clamp-2">“{result.idea}”</p>
          <div className="grid grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-zinc-200 p-5">
              {row("Who is inside", words.structure ? nameOf(words.structure) : "", words.evidence?.structure)}
              {row("What it does", words.jobs.map(nameOf).join(", "), words.evidence?.jobs)}
              {row("About", words.objects.map(nameOf).join(", "), words.evidence?.objects)}
              {row("Facts", words.traits.map(nameOf).join(", "), words.evidence?.traits)}
              {words.missing.length > 0 && row("Not stated", words.missing.map(nameOf).join(", "))}
            </div>
            <div>
              {start ? (
                <div className="rounded-2xl bg-white border-[3px] border-rose-600 p-5 relative">
                  <span className="absolute -top-3.5 left-5 bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-lg">Best match</span>
                  <div className="text-2xl font-extrabold">{best.name}</div>
                  <div className="text-zinc-500">{best.blurb}</div>
                  <div className="text-sm font-semibold mt-4 mb-2">Your demo starts with</div>
                  <div className="flex flex-wrap gap-1.5">
                    {start.on.filter((p) => !p.startsWith("mod.")).map((p) => <span key={p} className={"rounded-full px-3 py-1 text-xs font-semibold " + (start.why[p] ? "bg-amber-50 text-amber-800" : "bg-zinc-100")}>{getPart(p).name}</span>)}
                  </div>
                  {Object.keys(start.why).length > 0 && <div className="text-xs text-zinc-500 mt-3 space-y-0.5">{Object.entries(start.why).map(([p, w]) => <div key={p}><b className="text-amber-800">{getPart(p).name}</b>: {w}</div>)}</div>}
                  <button type="button" onClick={() => create(best.id)} className="mt-5 w-full h-12 rounded-xl bg-rose-600 text-white font-bold">Open my demo →</button>
                </div>
              ) : (
                <div className="rounded-2xl bg-white border border-zinc-200 p-5">
                  <div className="text-xl font-extrabold">{best.fit ? `${best.name} is coming soon` : "We don't have a template for this idea yet"}</div>
                  <div className="text-zinc-500 mt-1">{best.fit ? "Right now only the Marketplace template is ready." : "Try describing who uses it and what they do."}</div>
                </div>
              )}
              <div className="text-sm font-semibold mt-6 mb-2 text-zinc-500">Other templates</div>
              <div className="space-y-2">{tpls.filter((t) => t.id !== best.id).map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-xl bg-white border border-zinc-200 px-4 py-3 text-sm"><span><b>{t.name}</b> · {t.blurb}</span><span className="text-xs text-zinc-400">{t.ready ? (t.fit ? "Fits" : "Doesn't fit") : "Coming soon"}</span></div>
              ))}</div>
            </div>
          </div>
        </div>
      </Frame>
    );
  }

  /* ---------------- editor ---------------- */
  if (!demo || !ctx) return <Frame />;
  const tpl = demo.tpl;
  const issues = validateParts(demo.parts, tpl);
  const outCount = demo.data.outbox.length;
  const panelFeature = (p) => {
    const on = demo.parts.includes(p.id);
    const lv = levelOf(p.id, tpl);
    const why = demo.why && demo.why[p.id];
    return (
      <div key={p.id} draggable={!on && lv === "advanced"}
        onDragStart={(e) => { e.dataTransfer.setData("text/plain", p.id); e.dataTransfer.effectAllowed = "copy"; setDragging(p.id); }}
        onDragEnd={() => setDragging(null)}
        className={"rounded-xl border p-3 mb-2 " + (on ? "border-emerald-200 bg-emerald-50/60" : lv === "later" ? "border-zinc-200 bg-zinc-50 opacity-60" : "border-zinc-200 bg-white hover:border-zinc-400 cursor-grab")}>
        <div className="flex items-center gap-2">
          {!on && lv === "advanced" && <GripVertical size={14} className="text-zinc-400 shrink-0" />}
          <span className="font-semibold text-sm flex-1">{p.name}</span>
          {on ? (lv === "core" ? <span className="flex items-center gap-1 text-[11px] text-zinc-500"><Lock size={11} />Basic</span>
            : <button type="button" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)} className="text-xs text-rose-600 font-semibold">Remove</button>)
            : lv === "advanced" ? <button type="button" aria-label={`Add ${p.name}`} onClick={() => add(p.id)} className="rounded-lg bg-zinc-900 text-white text-xs font-semibold px-2 py-1">Add</button>
            : <span className="text-[11px] text-zinc-400">Coming later</span>}
        </div>
        <div className="text-xs text-zinc-500 mt-1">{p.blurb}</div>
        {why && on && <div className="text-[11px] text-amber-800 mt-1 flex items-center gap-1"><Sparkles size={11} />Added because {why}</div>}
        {p.source === "proposal" && <div className="text-[10px] text-zinc-400 mt-1">Proposal, not in the project document</div>}
      </div>
    );
  };
  const listFor = (all) => {
    const tplParts = all.filter((p) => levelOf(p.id, tpl) !== "none");
    const on = tplParts.filter((p) => demo.parts.includes(p.id));
    const canAdd = tplParts.filter((p) => !demo.parts.includes(p.id) && levelOf(p.id, tpl) === "advanced");
    const later = tplParts.filter((p) => levelOf(p.id, tpl) === "later");
    return (
      <>
        {canAdd.length > 0 && <><div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">Add to your demo · drag or click</div>{canAdd.map(panelFeature)}</>}
        <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mt-5 mb-2">In your demo</div>{on.map(panelFeature)}
        {later.length > 0 && <><div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mt-5 mb-2">Coming later</div>{later.map(panelFeature)}</>}
      </>
    );
  };

  return (
    <div className="h-screen flex flex-col bg-zinc-100 text-zinc-900" dir="ltr">
      <header className="h-16 shrink-0 bg-white border-b border-zinc-200 flex items-center px-5 gap-3">
        <button type="button" onClick={backToDemos} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft size={16} />My demos</button>
        <span className="font-extrabold">Start<span className="text-rose-600">Zig</span></span>
        <div className="flex-1" />
        <Seg value={mode} onChange={setMode} options={[["edit", "Edit"], ["try", "Try it"]]} />
        <Seg value={side} onChange={setSide} options={[["customer", `As ${demo.roles.customer}`], ["provider", `As ${demo.roles.provider}`]]} />
        <div className="flex-1" />
        {(demo.parts.includes("mod.email") || demo.parts.includes("mod.sms")) && (
          <button type="button" onClick={() => setOutbox(true)} className="h-10 px-3 rounded-xl border border-zinc-300 bg-white text-sm font-semibold flex items-center gap-1.5"><Inbox size={16} />Outbox{outCount ? <span className="rounded-full bg-zinc-900 text-white text-[10px] px-1.5">{outCount}</span> : null}</button>
        )}
        <button type="button" onClick={() => flash("Sharing is coming soon")} className="h-10 px-4 rounded-xl border border-zinc-300 bg-white font-semibold text-sm flex items-center gap-2">Share <Soon /></button>
        <button type="button" onClick={() => flash("Adding design is coming soon")} className="h-10 px-4 rounded-xl bg-zinc-900 text-white font-semibold text-sm flex items-center gap-2">Add design <Soon dark /></button>
      </header>

      <div className="flex-1 flex min-h-0">
        {mode === "edit" && (
          <aside className="w-80 shrink-0 bg-white border-r border-zinc-200 p-4 overflow-y-auto">
            <div className="flex gap-1 bg-zinc-100 rounded-xl p-1 mb-4">
              {[["templates", "Templates", LayoutTemplate], ["features", "Features", Puzzle], ["modules", "Modules", Boxes]].map(([k, l, Icon]) => (
                <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={"flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 " + (tab === k ? "bg-white shadow-sm" : "text-zinc-500")}><Icon size={14} />{l}</button>
              ))}
            </div>
            {tab === "templates" && TEMPLATES.map((t) => (
              <div key={t.id} className={"rounded-xl border p-3 mb-2 " + (t.id === tpl ? "border-emerald-200 bg-emerald-50/60" : "border-zinc-200 bg-zinc-50")}>
                <div className="flex justify-between"><b className="text-sm">{t.name}</b><span className="text-[11px] text-zinc-500">{t.id === tpl ? "In use" : t.ready ? "" : "Coming soon"}</span></div>
                <div className="text-xs text-zinc-500 mt-1">{t.blurb}</div>
              </div>
            ))}
            {tab === "features" && listFor(FEATURES)}
            {tab === "modules" && (
              <>
                <div className="text-xs text-zinc-500 mb-3">Services that work behind the features. A feature that needs one adds it by itself.</div>
                {listFor(MODULES)}
              </>
            )}
            {issues.length > 0 && <div className="mt-4 text-xs text-rose-700">{issues.map((i) => i.message).join(" · ")}</div>}
          </aside>
        )}
        <main className={"flex-1 overflow-y-auto p-5 " + (mode === "try" ? "px-16" : "")}
          onDragOver={(e) => { if (dragging) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } }}
          onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain") || dragging; setDragging(null); if (id) add(id); }}>
          <div className={"rounded-2xl transition " + (dragging ? "outline outline-[3px] outline-dashed outline-rose-500 outline-offset-4" : "")}>
            {dragging && <div className="text-center text-sm font-semibold text-rose-600 mb-2">Drop here to add {getPart(dragging)?.name}</div>}
            <MarketplaceApp ctx={ctx} />
          </div>
        </main>
      </div>

      {outbox && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={() => setOutbox(false)}>
          <div className="w-[460px] h-full bg-white p-5 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-1"><h2 className="text-xl font-extrabold">Outbox</h2><button type="button" aria-label="Close" onClick={() => setOutbox(false)}><X size={20} /></button></div>
            <div className="text-xs text-zinc-500 mb-4">What the demo would have sent. Nothing is sent for real.</div>
            {demo.data.outbox.length ? demo.data.outbox.map((o) => (
              <div key={o.id} className="rounded-xl border border-zinc-200 p-3 mb-2 text-sm">
                <div className="flex items-center gap-2 text-xs text-zinc-500">{o.channel === "email" ? <Mail size={13} /> : <MessageSquare size={13} />}{o.channel === "email" ? "Email" : "SMS"} to {o.to}</div>
                {o.subject && <div className="font-semibold mt-1">{o.subject}</div>}
                <div className="whitespace-pre-line text-zinc-700 mt-1">{o.body}</div>
              </div>
            )) : <div className="text-sm text-zinc-500">Nothing sent yet. Book something or send a message in the demo.</div>}
          </div>
        </div>
      )}
      {toast && <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-zinc-900 text-white px-4 py-2.5 text-sm z-50 flex items-center gap-2"><Check size={14} />{toast}</div>}
    </div>
  );
}

function Frame({ children }) {
  return <div className="min-h-screen bg-zinc-100 text-zinc-900" dir="ltr"><header className="h-16 bg-white border-b border-zinc-200 flex items-center px-7"><span className="font-extrabold text-lg">Start<span className="text-rose-600">Zig</span></span></header>{children}</div>;
}
function Seg({ value, onChange, options }) {
  return <div className="flex bg-zinc-100 rounded-xl p-1">{options.map(([k, l]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={"px-4 py-1.5 rounded-lg font-bold text-sm whitespace-nowrap " + (value === k ? "bg-white shadow-sm" : "text-zinc-500")}>{l}</button>)}</div>;
}
function Soon({ dark }) { return <span className={"text-[10px] font-bold px-1.5 py-0.5 rounded " + (dark ? "bg-zinc-700 text-zinc-300" : "bg-zinc-100 text-zinc-500")}>SOON</span>; }
