"use client";
// StartZig Language - Studio (the user screen) v0.2
// Created: 2026-12-21
// Target path in the project: src/engine/ui/Studio.jsx
//
// 1 Idea -> 2 Pick a template -> 3 Edit / Try it.
// AI runs once, in step 1 (interpretIdea). Everything after it is code only.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { compose, addCapability, removeCapability, editText, CONTRACTS, getContract, PATTERNS } from "../index.js";
import { interpretIdea } from "../interpret/interpret.js";
import { DemoRuntime, saveModelLocal, loadModelLocal } from "../runtime/runtime.js";
import { IMPLS } from "./capabilities";
import DemoSite from "./DemoSite";

const ICONS = {
  "cap.identity": "👤", "cap.session_listing": "📋", "cap.browse": "🗂️", "cap.booking": "🎟️", "cap.payment": "💳",
  "cap.rating": "⭐", "cap.waitlist": "⏳", "cap.checklist": "✅", "cap.booking_note": "📝", "cap.messaging": "💬",
  "cap.notify": "🔔", "cap.save": "❤️", "cap.search": "🔍",
};

function useRuntime(rt) {
  return useSyncExternalStore((fn) => (rt ? rt.subscribe(fn) : () => {}), () => (rt ? rt.version : 0), () => 0);
}

export default function Studio() {
  const [step, setStep] = useState("idea");
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [words, setWords] = useState(null);
  const [model, setModel] = useState(null);
  const [rt, setRt] = useState(null);
  const [mode, setMode] = useState("edit");
  const [tab, setTab] = useState("features");
  const [dragging, setDragging] = useState(null);
  const [toast, setToast] = useState("");
  const [filter, setFilter] = useState("");
  const form = useRef({ note: "" });
  useRuntime(rt);

  useEffect(() => {
    (async () => {
      const saved = await loadModelLocal();
      if (saved && saved.model) {
        setIdea(saved.idea || ""); setWords(saved.words || null);
        await open(saved.model, false);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function flash(m) { setToast(m); setTimeout(() => setToast(""), 2800); }

  async function open(m, fresh) {
    const r = new DemoRuntime(m, IMPLS);
    if (fresh) await r.reset(); else await r.open();
    const guest = r.all("user").find((u) => u.role === "consumer");
    if (guest) r.setUser(guest.id);
    setRt(r); setModel(m); setStep("build"); setMode("edit");
  }

  async function build() {
    if (!idea.trim()) { setError("Write your idea first"); return; }
    setBusy(true); setError("");
    try {
      const { output } = await interpretIdea(idea.trim());
      setWords(output);
      const fits = PATTERNS.filter((p) => p.matches(output));
      if (!fits.length) {
        setError("We don't have a template for this kind of idea yet.");
        return;
      }
      setStep("pick");
    } catch (e) {
      setError(e && e.message === "NO_CREDITS" ? "You have no credits left." : (e && e.message) || "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function pick() {
    const r = compose(words, idea.trim());
    if (!r.ok) { setError("This template could not be built for your idea."); setStep("idea"); return; }
    await open(r.model, true);
    await saveModelLocal({ model: r.model, words, idea: idea.trim() });
  }

  async function apply(next) {
    setModel(next); rt.setModel(next);
    await saveModelLocal({ model: next, words, idea });
  }
  async function addCap(id) {
    if (!model || model.capabilities[id]) return;
    const r = addCapability(model, id, "user");
    if (r.issues.some((i) => i.level === "error")) { flash(r.issues[0].message); return; }
    await apply(r.model);
    flash(`${getContract(id).labels.en} added`);
  }
  async function removeCap(id) {
    const r = removeCapability(model, id);
    if (!r.removed) { flash(`${getContract(id).labels.en} is needed by ${r.blockedBy.map((x) => getContract(x).labels.en).join(", ")}`); return; }
    await apply(r.model);
    flash(`${getContract(id).labels.en} removed`);
  }
  async function edit(path, value) { await apply(editText(model, path, value)); }
  async function run(capId, action, args) {
    const r = await rt.act(capId, action, args);
    if (!r.ok) flash(r.error); else form.current = { note: "" };
    return r;
  }
  function startOver() { setStep("idea"); setModel(null); setRt(null); setError(""); }

  /* ---------- Step 1: idea ---------- */
  if (step === "idea") {
    return (
      <Shell>
        <div className="flex flex-col items-center pt-40 px-6">
          <h1 className="text-5xl font-extrabold tracking-tight">What's your idea?</h1>
          <p className="text-lg text-zinc-500 mt-3">Write it in your own words. We'll build a demo you can click.</p>
          <textarea value={idea} onChange={(e) => { setIdea(e.target.value); setError(""); }} aria-label="Your idea"
            placeholder="For example: home chefs host cooking dinners, guests pay for a seat and cook together"
            className="w-full max-w-3xl h-40 mt-9 rounded-2xl border-2 border-zinc-900 p-5 text-lg outline-none resize-none" />
          {error && <div className="text-rose-700 mt-3">{error}</div>}
          <button type="button" onClick={build} disabled={busy}
            className="mt-6 h-14 px-9 rounded-2xl bg-zinc-900 text-white text-lg font-bold disabled:opacity-60">
            {busy ? "Reading your idea…" : "Build my demo →"}
          </button>
        </div>
      </Shell>
    );
  }

  /* ---------- Step 2: pick a template ---------- */
  if (step === "pick") {
    const fits = PATTERNS.filter((p) => p.matches(words));
    return (
      <Shell>
        <div className="text-center pt-16">
          <h1 className="text-4xl font-extrabold tracking-tight">Pick a starting point</h1>
          <p className="text-zinc-500 mt-2 text-lg">{fits.length > 1 ? "These fit your idea." : "This fits your idea."} You can change features later.</p>
        </div>
        <div className="flex gap-7 justify-center mt-11">
          {fits.map((p, i) => (
            <div key={p.id} className={"w-96 bg-white rounded-2xl p-4 relative " + (i === 0 ? "border-[3px] border-rose-600" : "border border-zinc-200")}>
              {i === 0 && <div className="absolute -top-3.5 left-5 bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-lg">Best match</div>}
              <TemplatePreview />
              <div className="text-xl font-extrabold mt-4">{p.name}</div>
              <div className="text-zinc-500 mt-1">{p.description || "People list things, others find and book them"}</div>
              <button type="button" onClick={pick} className="mt-4 w-full h-11 rounded-xl bg-zinc-900 text-white font-bold">Use this</button>
            </div>
          ))}
        </div>
        <div className="text-center mt-8"><button type="button" className="text-zinc-500 underline" onClick={() => setStep("idea")}>← Back to my idea</button></div>
      </Shell>
    );
  }

  /* ---------- Step 3: edit / try it ---------- */
  if (!model || !rt) return <Shell />;
  const ctx = {
    rt, model, mode, run, editText: edit, removeCap, filter, setFilter, form,
    names: (words && words.names) || {}, labelOf: (id) => getContract(id)?.labels.en || id,
  };
  const list = CONTRACTS.filter((c) => (tab === "modules" ? c.kind === "module" : c.kind !== "module"));

  return (
    <div className="h-screen flex flex-col bg-zinc-100 text-zinc-900" dir="ltr">
      <header className="h-16 shrink-0 bg-white border-b border-zinc-200 flex items-center px-7 gap-4">
        <button type="button" className="font-extrabold text-lg" onClick={startOver} title="Start a new idea">Start<span className="text-rose-600">Zig</span></button>
        <div className="flex-1" />
        <div className="flex bg-zinc-100 rounded-xl p-1">
          {["edit", "try"].map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
              className={"px-6 py-2 rounded-lg font-bold text-[15px] " + (mode === m ? "bg-white shadow-sm" : "text-zinc-500")}>
              {m === "edit" ? "Edit" : "Try it"}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <button type="button" onClick={() => flash("Sharing is coming soon")} className="h-10 px-4 rounded-xl border border-zinc-300 bg-white font-semibold flex items-center gap-2">
          Share <span className="text-[10px] font-bold bg-zinc-100 text-zinc-500 px-1.5 py-0.5 rounded">SOON</span>
        </button>
        <button type="button" onClick={() => flash("Adding design is coming soon")} className="h-10 px-4 rounded-xl bg-zinc-900 text-white font-semibold flex items-center gap-2">
          Add design <span className="text-[10px] font-bold bg-zinc-700 text-zinc-300 px-1.5 py-0.5 rounded">SOON</span>
        </button>
      </header>

      <div className="flex-1 flex min-h-0">
        {mode === "edit" && (
          <aside className="w-72 shrink-0 bg-white border-r border-zinc-200 p-5 overflow-y-auto">
            <div className="flex gap-1 bg-zinc-100 rounded-xl p-1 mb-4">
              {[["templates", "Templates"], ["features", "Features"], ["modules", "Modules"]].map(([k, l]) => (
                <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}
                  className={"flex-1 py-2 rounded-lg text-sm font-bold " + (tab === k ? "bg-white shadow-sm" : "text-zinc-500")}>{l}</button>
              ))}
            </div>
            {tab === "templates" ? (
              <div className="space-y-3">
                {PATTERNS.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
                    <TemplatePreview small />
                    <div className="font-bold mt-2">{p.name}</div>
                    <div className="text-xs text-emerald-700 font-semibold">In use</div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="text-sm text-zinc-500 mb-3">Drag into your demo, or click</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {list.map((c) => {
                    const on = !!model.capabilities[c.id];
                    return (
                      <div key={c.id} draggable={!on} role="button" tabIndex={0} aria-label={(on ? "" : "Add ") + c.labels.en}
                        onDragStart={(e) => { e.dataTransfer.setData("text/plain", c.id); e.dataTransfer.effectAllowed = "copy"; setDragging(c.id); }}
                        onDragEnd={() => setDragging(null)}
                        onClick={() => (on ? flash(`${c.labels.en} is already in your demo`) : addCap(c.id))}
                        onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !on) { e.preventDefault(); addCap(c.id); } }}
                        className={"rounded-2xl p-3 text-center text-sm font-bold select-none " + (on ? "border border-emerald-200 bg-emerald-50" : "border border-zinc-200 bg-white cursor-grab hover:border-zinc-400")}>
                        <div className="text-2xl mb-1">{ICONS[c.id] || "•"}</div>
                        {c.labels.en}
                        {on && <div className="text-[11px] text-emerald-700 mt-0.5">In demo</div>}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </aside>
        )}

        <main className={"flex-1 overflow-y-auto p-6 " + (mode === "try" ? "px-24" : "")}
          onDragOver={(e) => { if (dragging) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } }}
          onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain") || dragging; setDragging(null); if (id) addCap(id); }}>
          <div className={"rounded-2xl " + (dragging ? "outline outline-[3px] outline-dashed outline-rose-500 outline-offset-4" : "")}>
            <DemoSite ctx={ctx} />
          </div>
        </main>
      </div>

      {toast && <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-zinc-900 text-white px-4 py-2.5 text-sm z-50">{toast}</div>}
    </div>
  );
}

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900" dir="ltr">
      <header className="h-16 bg-white border-b border-zinc-200 flex items-center px-7"><span className="font-extrabold text-lg">Start<span className="text-rose-600">Zig</span></span></header>
      {children}
    </div>
  );
}

/* A generic picture of the template: no content of any specific idea. */
function TemplatePreview({ small }) {
  return (
    <div className={"bg-zinc-100 rounded-xl p-3 " + (small ? "h-24" : "h-52")}>
      <div className={"rounded-lg bg-zinc-300 " + (small ? "h-6" : "h-16")} />
      <div className="grid grid-cols-3 gap-2 mt-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-white rounded-lg p-1.5">
            <div className={"rounded bg-zinc-200 " + (small ? "h-5" : "h-12")} />
            {!small && <><div className="h-2 bg-zinc-200 rounded mt-2 w-4/5" /><div className="h-2 bg-zinc-200 rounded mt-1 w-1/2" /><div className="h-4 bg-zinc-800 rounded mt-2" /></>}
          </div>
        ))}
      </div>
    </div>
  );
}
