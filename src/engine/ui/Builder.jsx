"use client";
// StartZig Language - Builder screen v0.1
// Created: 2026-12-21
// Target path in the project: src/engine/ui/Builder.jsx
//
// Idea -> one AI call (server) -> words -> composer -> demo.
// Every change after that (drag a feature in, remove it, edit text, switch user) uses no AI.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DndContext, DragOverlay, PointerSensor, KeyboardSensor, useDraggable, useSensor, useSensors } from "@dnd-kit/core";
import { supabase } from "@/lib/supabase";
import { compose, addCapability, removeCapability, editText, recommend, validateModel, CONTRACTS, getContract, getEntry } from "../index.js";
import { DemoRuntime, saveModelLocal, loadModelLocal } from "../runtime/runtime.js";
import { IMPLS } from "./capabilities";
import DemoPhone from "./DemoPhone";
import { EXAMPLE_IDEA, EXAMPLE_OUTPUT } from "../interpret/example.js";
import { validateInterpretation } from "../validate/validate.js";

const DEFAULT_IDEA = EXAMPLE_IDEA;

function useRuntime(rt) {
  return useSyncExternalStore(
    (fn) => (rt ? rt.subscribe(fn) : () => {}),
    () => (rt ? rt.version : 0),
    () => 0
  );
}

function LibraryCard({ id, reason, installed, core, onAdd, onRemove }) {
  const c = getContract(id);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: "cap:" + id, data: { capId: id }, disabled: installed });
  return (
    <div ref={setNodeRef} {...(installed ? {} : { ...listeners, ...attributes })}
      className={"rounded-xl border bg-white px-3 py-2 mb-2 " + (installed ? "border-emerald-300" : "border-slate-200 cursor-grab hover:border-slate-400") + (isDragging ? " opacity-40" : "")}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{c.labels.en}</span>
        {installed
          ? (core ? <span className="text-[11px] text-slate-400">Core</span>
              : <button className="text-xs text-rose-600" onPointerDown={(e) => e.stopPropagation()} onClick={() => onRemove(id)}>Remove</button>)
          : <button className="text-xs rounded border border-slate-300 px-1.5" aria-label={"Add " + c.labels.en} onPointerDown={(e) => e.stopPropagation()} onClick={() => onAdd(id)}>+</button>}
      </div>
      <div className="text-[11px] text-slate-500 mt-0.5">
        {reason ? <span className="text-emerald-700">Fits: {reason}</span> : c.kind === "module" ? "Module" : "Feature"}
        {c.slots.length ? ` · shows in ${c.slots.map((s) => s.split(".")[0]).filter((v, i, a) => a.indexOf(v) === i).join(", ")}` : ""}
      </div>
    </div>
  );
}

export default function Builder() {
  const [idea, setIdea] = useState(DEFAULT_IDEA);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [model, setModel] = useState(null);
  const [words, setWords] = useState(null);
  const [issues, setIssues] = useState([]);
  const [rt, setRt] = useState(null);
  const [stats, setStats] = useState({ aiCalls: 0, tokens: 0, changes: 0 });
  const [log, setLog] = useState([]);
  const [dragging, setDragging] = useState(null);
  const [nav, setNav] = useState({ view: "home" });
  const [filter, setFilter] = useState("");
  const [toast, setToast] = useState("");
  const form = useRef({ note: "" });
  useRuntime(rt);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

  // Reopen the last demo on this browser.
  useEffect(() => {
    (async () => {
      const saved = await loadModelLocal();
      if (saved && saved.model) await start(saved.model, saved.words || null, false);
      if (saved && saved.stats) setStats(saved.stats);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function start(m, w, fresh) {
    const r = new DemoRuntime(m, IMPLS);
    if (fresh) await r.reset(); else await r.open();
    setRt(r); setModel(m); setWords(w); setNav({ view: "home" });
    setIssues(validateModel(m).issues);
  }

  async function persist(m, s, w) {
    await saveModelLocal({ model: m, stats: s, words: w });
  }

  function flash(msg) { setToast(msg); setTimeout(() => setToast(""), 2600); }
  function addLog(text) { setLog((l) => [{ at: Date.now(), text }, ...l].slice(0, 40)); }

  async function build() {
    if (!idea.trim()) { setError("Write an idea first"); return; }
    setBusy(true); setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data && data.session ? data.session.access_token : "";
      if (!token) throw new Error("Sign in to StartZig first");
      const res = await fetch("/api/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ idea }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "The interpreter failed (" + res.status + ")");
      const s = { aiCalls: stats.aiCalls + 1, tokens: stats.tokens + (json.usage ? json.usage.totalTokenCount || 0 : 0), changes: 0 };
      const result = compose(json.output, idea);
      setStats(s);
      setLog([{ at: Date.now(), text: `AI: 1 call, ${json.usage ? json.usage.totalTokenCount || 0 : "?"} tokens` }]);
      if (!result.ok) {
        setWords(json.output); setModel(null); setRt(null);
        setError(result.reason === "NO_SCREENS" ? "This idea has no app screens (API or human service). No demo for it."
          : result.reason === "NO_PATTERN" ? `Recognized as ${getEntry(json.output.structure || "")?.name || "unknown structure"}. Its template arrives in the next version.`
          : "The model did not pass validation.");
        return;
      }
      await start(result.model, json.output, true);
      await persist(result.model, s, json.output);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function loadExample() {
    setError("");
    const { output } = validateInterpretation(EXAMPLE_OUTPUT);
    const result = compose(output, EXAMPLE_IDEA);
    if (!result.ok) { setError("The saved example did not compose"); return; }
    setIdea(EXAMPLE_IDEA);
    const s = { aiCalls: 0, tokens: 0, changes: 0 };
    setStats(s);
    setLog([{ at: Date.now(), text: "Saved AI answer loaded · 0 calls" }]);
    await start(result.model, output, true);
    await persist(result.model, s, output);
  }

  async function applyModel(next, text) {
    const s = { ...stats, changes: stats.changes + 1 };
    setModel(next); setStats(s); rt.setModel(next);
    setIssues(validateModel(next).issues);
    addLog(text + " · no AI");
    await persist(next, s, words);
  }

  async function add(id) {
    if (!model || model.capabilities[id]) return;
    const r = addCapability(model, id, "user");
    if (r.issues.some((i) => i.level === "error")) { flash(r.issues[0].message); return; }
    const extra = r.added.filter((x) => x !== id);
    await applyModel(r.model, `+ ${getContract(id).labels.en}${extra.length ? " (also added: " + extra.map((x) => getContract(x).labels.en).join(", ") + ")" : ""}`);
  }

  async function remove(id) {
    const r = removeCapability(model, id);
    if (!r.removed) { flash(`Needed by: ${r.blockedBy.map((x) => getContract(x).labels.en).join(", ")}`); return; }
    await applyModel(r.model, `− ${getContract(id).labels.en}`);
  }

  async function edit(path, value) {
    await applyModel(editText(model, path, value), `Text: "${value}"`);
  }

  async function run(capId, action, args) {
    const r = await rt.act(capId, action, args);
    if (!r.ok) flash(r.error);
    else { form.current = { note: "" }; addLog(`${rt.me()?.name}: ${action}`); }
    return r;
  }

  const ctx = model && rt ? {
    rt, model, nav, setNav, filter, setFilter, form, dragging, run, editText: edit,
    names: (words && words.names) || {},
  } : null;

  const lists = useMemo(() => {
    if (!model) return null;
    const rec = recommend(model);
    const recIds = rec.map((r) => r.id);
    return {
      installed: Object.keys(model.capabilities),
      recommended: rec,
      other: CONTRACTS.map((c) => c.id).filter((id) => !model.capabilities[id] && !recIds.includes(id)),
    };
  }, [model]);

  const meaning = model ? model.meaning : words;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900" dir="ltr">
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="flex items-baseline justify-between gap-4 flex-wrap">
          <h1 className="text-2xl font-bold">StartZig Lab <span className="text-sm font-normal text-slate-500">language prototype v0.1</span></h1>
          <div className="flex gap-2 text-sm">
            <span className="rounded-full bg-rose-50 text-rose-700 px-3 py-1">AI calls <b>{stats.aiCalls}</b></span>
            <span className="rounded-full bg-slate-100 px-3 py-1">Tokens <b>{stats.tokens}</b></span>
            <span className="rounded-full bg-emerald-50 text-emerald-700 px-3 py-1">Changes without AI <b>{stats.changes}</b></span>
          </div>
        </div>
        <div className="flex gap-3 mt-3">
          <textarea className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm min-h-[64px]" value={idea} onChange={(e) => { setIdea(e.target.value); setError(""); }} aria-label="Idea" />
          <button className="rounded-xl bg-rose-600 text-white px-6 font-medium disabled:opacity-50" disabled={busy} onClick={build}>{busy ? "Reading…" : "Build demo"}</button>
        </div>
        <div className="flex items-center gap-4 mt-2 text-sm">
          <button className="text-slate-500 underline" onClick={loadExample}>Use the saved AI answer for the cooking idea (no call)</button>
          {error && <span className="text-rose-700">{error}</span>}
        </div>
      </header>

      <DndContext sensors={sensors}
        onDragStart={(e) => setDragging(e.active.data.current?.capId || null)}
        onDragCancel={() => setDragging(null)}
        onDragEnd={async (e) => {
          const id = e.active.data.current?.capId;
          setDragging(null);
          if (id && e.over) await add(id);
        }}>
        <main className="grid gap-4 p-4" style={{ gridTemplateColumns: "280px minmax(380px,1fr) 320px" }}>
          <aside>
            <h2 className="font-semibold mb-2">Library</h2>
            {!lists && <p className="text-sm text-slate-500">Build a demo to see the features that fit it.</p>}
            {lists && (
              <>
                <div className="text-xs font-semibold text-slate-500 mt-2 mb-1">Recommended for this idea · drag into the phone</div>
                {lists.recommended.map((r) => <LibraryCard key={r.id} id={r.id} reason={r.reason} onAdd={add} />)}
                {!lists.recommended.length && <p className="text-xs text-slate-500 mb-2">Nothing else recommended.</p>}
                <div className="text-xs font-semibold text-slate-500 mt-3 mb-1">Also available</div>
                {lists.other.map((id) => <LibraryCard key={id} id={id} onAdd={add} />)}
                <div className="text-xs font-semibold text-slate-500 mt-3 mb-1">In the app</div>
                {lists.installed.map((id) => <LibraryCard key={id} id={id} installed core={model.capabilities[id].addedBy === "pattern"} onRemove={remove} />)}
              </>
            )}
          </aside>

          <section className="flex flex-col items-center gap-3">
            {ctx ? <DemoPhone ctx={ctx} /> : <div className="w-[360px] h-[720px] rounded-[40px] border-[10px] border-slate-300 flex items-center justify-center text-slate-400 text-sm text-center px-8">Write an idea and press Build demo.</div>}
            {rt && (
              <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                <span className="text-slate-500">Acting as</span>
                {rt.all("user").map((u) => (
                  <button key={u.id} className={"rounded-full px-3 py-1 border " + (u.id === rt.currentUserId ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-300")}
                    onClick={() => { rt.setUser(u.id); setNav({ view: "home" }); }}>
                    {u.name} · {model.roles[u.role]?.label || u.role}
                  </button>
                ))}
                <button className="text-xs text-slate-500 underline" onClick={async () => { await rt.reset(); addLog("Demo data reset"); }}>Reset data</button>
              </div>
            )}
            {toast && <div className="rounded-lg bg-slate-900 text-white text-sm px-3 py-2">{toast}</div>}
          </section>

          <aside className="space-y-4">
            <div>
              <h2 className="font-semibold mb-1">What the AI understood</h2>
              {!meaning && <p className="text-sm text-slate-500">Nothing yet.</p>}
              {meaning && (
                <div className="text-sm space-y-1">
                  <Row k="Structure" v={meaning.structure ? getEntry(meaning.structure)?.name : null} ev={words?.evidence?.structure} />
                  <Row k="Jobs" v={(meaning.jobs || []).map((x) => getEntry(x)?.name).join(", ")} ev={words?.evidence?.jobs} />
                  <Row k="Objects" v={(meaning.objects || []).map((x) => getEntry(x)?.name).join(", ")} ev={words?.evidence?.objects} />
                  <Row k="Traits" v={(meaning.traits || []).map((x) => getEntry(x)?.name).join(", ")} ev={words?.evidence?.traits} />
                  <Row k="Not stated" v={(meaning.missing || []).map((x) => getEntry(x)?.name || x).join(", ") || "—"} />
                </div>
              )}
            </div>
            {model && (
              <div>
                <h2 className="font-semibold mb-1">The model</h2>
                <pre className="text-[11px] leading-5 bg-white rounded-xl border border-slate-200 p-2 overflow-x-auto whitespace-pre-wrap">{[
                  `pattern ${model.application.pattern}`,
                  `entities ${Object.keys(model.entities).join(", ")}`,
                  ...Object.entries(model.capabilities).map(([id, c]) => `+ ${id}  (${c.addedBy})`),
                  ...Object.entries(model.content.overrides).map(([k, v]) => `text ${k} = "${v}"`),
                ].join("\n")}</pre>
                <div className={"text-xs mt-1 " + (issues.some((i) => i.level === "error") ? "text-rose-700" : "text-emerald-700")}>
                  {issues.filter((i) => i.level === "error").length ? issues.filter((i) => i.level === "error").map((i) => `${i.rule} ${i.path}: ${i.message}`).join(" · ") : "Validator: no errors"}
                </div>
              </div>
            )}
            {log.length > 0 && (
              <div>
                <h2 className="font-semibold mb-1">Activity</h2>
                <ul className="text-xs space-y-0.5">{log.slice(0, 14).map((l, i) => <li key={i}>{l.text}</li>)}</ul>
              </div>
            )}
          </aside>
        </main>
        <DragOverlay>{dragging ? <div className="rounded-xl border border-sky-400 bg-white px-3 py-2 text-sm shadow-lg">{getContract(dragging)?.labels.en}</div> : null}</DragOverlay>
      </DndContext>
    </div>
  );
}

function Row({ k, v, ev }) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-200 py-1">
      <span className="text-slate-500">{k}</span>
      <span className="text-right">{v || <span className="text-slate-400 border border-dashed border-slate-300 rounded px-1">not stated</span>}{ev ? <span className="block text-[11px] text-slate-400">"{ev}"</span> : null}</span>
    </div>
  );
}
