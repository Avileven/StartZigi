"use client";
// StartZig Language - Automation builder sections v0.1
// Created: 2026-12-25
// Target path in the project: src/engine/app/sections/Automation.jsx
//
// The screens of the Automation builder template, on Zapier's linear editor and its run history:
//   Automations  the list (on/off, runs, last run) and the editor: a trigger, then steps; Test run lights each step in turn
//   Run history  every run with its status, filter by status, open a run to see what each step got and sent, Replay a failed one
//   Templates    ready automations; "Use" makes a copy and opens it in the editor
//   Connections  the apps; a step of an app that is not connected fails, so the history shows why

import { useState } from "react";
import { Zap, Check, X, Plus, Trash2, ArrowDown } from "lucide-react";
import { Text, useDemo } from "../kit";
import { Btn } from "./ui";

const card = "rounded-2xl bg-white border border-zinc-200";
const when = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`; };
const Badge = ({ name }) => <span className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center text-xs font-extrabold text-zinc-600 shrink-0">{(name || "?").slice(0, 2)}</span>;
const ST = { success: ["Success", "bg-emerald-50 text-emerald-700"], errored: ["Errored", "bg-rose-50 text-rose-600"], replayed: ["Replayed", "bg-sky-50 text-sky-800"] };

/** Runs one automation now: a step of a disconnected app fails. Returns the run. */
export function runOf(c, d, a, source = "Test") {
  const conn = d.connections || {};
  let failed = -1;
  a.steps.forEach((s, i) => { if (failed < 0 && conn[s.app] === false) failed = i; });
  const steps = a.steps.map((s, i) => ({ ...s, status: failed < 0 || i < failed ? "success" : i === failed ? "errored" : "skipped" }));
  return { id: `run_${Date.now()}_${Math.floor(Math.random() * 999)}`, autoId: a.id, name: a.name, at: Date.now(), status: failed < 0 ? "success" : "errored", source, trigger: a.trigger, steps,
    error: failed < 0 ? "" : `${a.steps[failed].app} is not connected` };
}

export function Automations() {
  const c = useDemo();
  const d = c.data;
  const list = d.automations || [];
  const editing = list.find((a) => a.id === d.editing);
  if (editing) return <Editor a={editing} />;
  return (
    <div data-section="automations" className="max-w-5xl">
      <div className="flex justify-end mb-3"><Btn onClick={() => c.act((x) => { const A = c.bp.automation; const ta = A.apps.find((p) => p.triggers.length) || A.apps[0]; const sa = A.apps.find((p) => p.actions.length) || A.apps[0]; const id = `a${Date.now()}`; x.automations = [...(x.automations || []), { id, name: "New automation", on: false, runs: 0, last: 0, trigger: { app: ta.name, event: ta.triggers[0] || "" }, steps: sa.actions.length ? [{ app: sa.name, action: sa.actions[0] }] : [] }]; x.editing = id; })}><Plus size={16} className="inline -mt-0.5 mr-1" />Create automation</Btn></div>
      <div className={card + " overflow-hidden"}>
        {list.map((a) => (
          <div key={a.id} data-auto={a.id} className="flex items-center gap-4 px-4 py-3 border-b border-zinc-100 last:border-0">
            <div className="flex items-center gap-1">{[a.trigger.app, ...a.steps.map((s) => s.app)].slice(0, 4).map((n, i) => <Badge key={i} name={n} />)}</div>
            <button type="button" onClick={() => c.act((x) => { x.editing = a.id; })} className="flex-1 min-w-0 text-left"><div className="font-semibold truncate">{a.name}</div><div className="text-xs text-zinc-500 truncate">When {a.trigger.event} in {a.trigger.app} · {a.steps.length} step{a.steps.length === 1 ? "" : "s"}</div></button>
            <div className="text-xs text-zinc-500 w-28 text-right">{a.runs} runs{a.last ? ` · ${when(a.last)}` : ""}</div>
            <button type="button" role="switch" aria-checked={!!a.on} aria-label={`Turn ${a.name} ${a.on ? "off" : "on"}`} onClick={() => c.act((x) => { const y = x.automations.find((z) => z.id === a.id); y.on = !y.on; })}
              className={"w-11 h-6 rounded-full relative transition " + (a.on ? "bg-emerald-500" : "bg-zinc-300")}><span className={"absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all " + (a.on ? "left-[22px]" : "left-0.5")} /></button>
          </div>
        ))}
        {!list.length && <div className="p-8 text-center text-zinc-500">No automations yet.</div>}
      </div>
    </div>
  );
}

function Editor({ a }) {
  const c = useDemo();
  const A = c.bp.automation;
  const [lit, setLit] = useState(null); // { i, run } while a test runs: steps up to i are lit
  const upd = (fn) => c.act((x) => { const y = x.automations.find((z) => z.id === a.id); fn(y); });
  const appOf = (n) => A.apps.find((p) => p.name === n) || A.apps[0];
  const trigApps = A.apps.filter((p) => p.triggers.length);
  const actApps = A.apps.filter((p) => p.actions.length);
  function test() {
    const r = { current: null };
    c.act((x) => { r.current = runOf(c, x, x.automations.find((z) => z.id === a.id)); });
    const run = r.current;
    let i = -1;
    const tick = () => {
      i++;
      if (i > run.steps.length) { setLit(null); c.act((x) => { x.runs = [run, ...(x.runs || [])].slice(0, 60); const y = x.automations.find((z) => z.id === a.id); y.runs++; y.last = Date.now(); }); return; }
      setLit({ i, run });
      setTimeout(tick, 450);
    };
    tick();
  }
  const RING = { success: "ring-2 ring-emerald-500", errored: "ring-2 ring-rose-500", skipped: "opacity-50" };
  const stepClass = (k) => (!lit || k > lit.i ? "" : k === 0 ? RING.success : RING[lit.run.steps[k - 1].status] || "");
  return (
    <div data-editor={a.id} className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start"><div>
      <button type="button" onClick={() => c.act((x) => { x.editing = null; })} className="text-sm font-semibold text-zinc-500 mb-3">← All automations</button>
      <input aria-label="Automation name" value={a.name} onChange={(e) => upd((y) => { y.name = e.target.value.slice(0, 60); })} className="w-full text-2xl font-extrabold bg-transparent outline-none mb-4" />
      <div className={card + " p-4 " + stepClass(0)} data-trigger>
        <div className="text-xs font-bold text-zinc-500 mb-2 flex items-center gap-1"><Zap size={14} />TRIGGER</div>
        <div className="flex gap-2">
          <select aria-label="Trigger app" value={a.trigger.app} onChange={(e) => upd((y) => { const p = appOf(e.target.value); y.trigger = { app: p.name, event: p.triggers[0] || "" }; })} className="h-10 rounded-xl border border-zinc-200 px-2 text-sm">{trigApps.map((p) => <option key={p.name}>{p.name}</option>)}</select>
          <select aria-label="Trigger event" value={a.trigger.event} onChange={(e) => upd((y) => { y.trigger.event = e.target.value; })} className="flex-1 h-10 rounded-xl border border-zinc-200 px-2 text-sm">{appOf(a.trigger.app).triggers.map((t) => <option key={t}>{t}</option>)}</select>
        </div>
      </div>
      {a.steps.map((s, i) => (
        <div key={i}>
          <div className="flex justify-center py-1 text-zinc-300"><ArrowDown size={18} /></div>
          <div className={card + " p-4 " + stepClass(i + 1)} data-step-card={i}>
            <div className="text-xs font-bold text-zinc-500 mb-2 flex items-center gap-2">STEP {i + 1}
              {lit && lit.i >= i + 1 && lit.run.steps[i].status === "errored" && <span className="text-rose-600">{s.app} is not connected</span>}
              <button type="button" aria-label={`Remove step ${i + 1}`} onClick={() => upd((y) => { y.steps.splice(i, 1); })} className="ml-auto text-zinc-400 hover:text-rose-600"><Trash2 size={14} /></button></div>
            <div className="flex gap-2">
              <select aria-label={`Step ${i + 1} app`} value={s.app} onChange={(e) => upd((y) => { const p = appOf(e.target.value); y.steps[i] = { app: p.name, action: p.actions[0] }; })} className="h-10 rounded-xl border border-zinc-200 px-2 text-sm">{actApps.map((p) => <option key={p.name}>{p.name}</option>)}</select>
              <select aria-label={`Step ${i + 1} action`} value={s.action} onChange={(e) => upd((y) => { y.steps[i].action = e.target.value; })} className="flex-1 h-10 rounded-xl border border-zinc-200 px-2 text-sm">{appOf(s.app).actions.map((t) => <option key={t}>{t}</option>)}</select>
            </div>
          </div>
        </div>
      ))}
      <div className="flex justify-center py-2"><button type="button" onClick={() => upd((y) => { const p = actApps[0]; if (p) y.steps.push({ app: p.name, action: p.actions[0] }); })} className="h-9 px-3 rounded-xl border border-dashed border-zinc-300 text-sm font-semibold text-zinc-600"><Plus size={14} className="inline -mt-0.5" /> Add step</button></div>
      <div className="flex gap-2 mt-2">
        <Btn onClick={test} disabled={!!lit || !a.steps.length}>{lit ? "Running…" : "Test run"}</Btn>
        <Btn kind="ghost" onClick={() => upd((y) => { y.on = !y.on; })}>{a.on ? "Turn off" : "Turn on"}</Btn>
      </div>
    </div>
    <aside className={card + " p-4 lg:sticky lg:top-4"} data-editor-runs>
      <div className="text-sm font-semibold mb-2">Recent runs</div>
      {(c.data.runs || []).filter((r) => r.autoId === a.id).slice(0, 6).map((r) => { const [l, cl] = ST[r.status] || ST.success; return <div key={r.id} className="flex items-center gap-2 py-1.5 text-sm border-b border-zinc-100 last:border-0"><span className={"text-[11px] font-bold rounded-full px-2 py-0.5 " + cl}>{l}</span><span className="flex-1 text-zinc-500">{r.source}</span><span className="text-xs text-zinc-400">{when(r.at)}</span></div>; })}
      {!(c.data.runs || []).some((r) => r.autoId === a.id) && <div className="text-sm text-zinc-500">No runs yet. Try Test run.</div>}
      <div className="mt-3 text-xs text-zinc-500">{a.on ? "On: it runs by itself every time the trigger happens." : "Off: turn it on to run by itself."}</div>
    </aside>
    </div>
  );
}

export function Runs() {
  const c = useDemo();
  const [f, setF] = useState("all");
  const [open, setOpen] = useState(null);
  const all = c.data.runs || [];
  const runs = all.filter((r) => f === "all" || r.status === f);
  const sel = all.find((r) => r.id === open);
  return (
    <div data-section="runs" className="grid lg:grid-cols-[minmax(0,1fr)_400px] gap-4 items-start">
      <div className={card + " overflow-hidden"}>
        <div className="flex gap-1 p-3 border-b border-zinc-100">{[["all", "All"], ["success", "Success"], ["errored", "Errored"]].map(([k, l]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={"h-8 px-3 rounded-lg text-sm font-semibold " + (f === k ? "bg-zinc-900 text-white" : "text-zinc-500")}>{l}</button>)}</div>
        {runs.map((r) => {
          const [l, cl] = ST[r.status] || ST.success;
          return (
            <button key={r.id} type="button" data-run={r.id} data-status={r.status} onClick={() => setOpen(r.id)} className={"w-full flex items-center gap-3 px-3 py-2.5 text-left border-b border-zinc-100 last:border-0 hover:bg-zinc-50 " + (open === r.id ? "bg-zinc-50" : "")}>
              <span className={"text-xs font-bold rounded-full px-2.5 py-1 w-20 text-center " + cl}>{l}</span>
              <span className="flex-1 truncate font-medium">{r.name}</span><span className="text-xs text-zinc-500">{r.source}</span><span className="text-xs text-zinc-400 w-20 text-right">{when(r.at)}</span>
            </button>
          );
        })}
        {!runs.length && <div className="p-8 text-center text-zinc-500 text-sm">No runs here.</div>}
      </div>
      <div className={card + " p-4"} data-run-detail>
        {sel ? (<>
          <div className="font-semibold">{sel.name}</div>
          <div className="text-xs text-zinc-500 mb-3">{when(sel.at)} · {sel.source}</div>
          <div className="flex items-center gap-2 text-sm py-1.5"><span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check size={12} /></span><span className="text-zinc-500">Trigger</span> {sel.trigger.event} <span className="text-zinc-400">· {sel.trigger.app}</span></div>
          {sel.steps.map((s, i) => (
            <div key={i} className="flex items-center gap-2 text-sm py-1.5"><span className={"w-5 h-5 rounded-full flex items-center justify-center text-white " + (s.status === "success" ? "bg-emerald-500" : s.status === "errored" ? "bg-rose-500" : "bg-zinc-300")}>{s.status === "errored" ? <X size={12} /> : <Check size={12} />}</span><span className="text-zinc-500">Step {i + 1}</span> {s.action} <span className="text-zinc-400">· {s.app}</span>{s.status === "skipped" && <span className="text-xs text-zinc-400">skipped</span>}</div>
          ))}
          {sel.error && <div className="mt-3 rounded-xl bg-rose-50 text-rose-600 text-sm p-3">{sel.error}. Connect it in Connections, then replay.</div>}
          {sel.status === "errored" && <Btn className="mt-3" onClick={() => c.act((x) => { const a = (x.automations || []).find((z) => z.id === sel.autoId); const base = a || { id: sel.autoId, name: sel.name, trigger: sel.trigger, steps: sel.steps.map(({ app, action }) => ({ app, action })) }; const r = runOf(c, x, base, "Replay"); if (r.status === "success") { const old = x.runs.find((z) => z.id === sel.id); old.status = "replayed"; } x.runs = [r, ...x.runs].slice(0, 60); })}>Replay</Btn>}
        </>) : <div className="text-sm text-zinc-500">Open a run to see what each step did.</div>}
      </div>
    </div>
  );
}

export function Templates() {
  const c = useDemo();
  const A = c.bp.automation;
  return (
    <div data-section="templates" className="grid sm:grid-cols-2 gap-4">
      {A.templates.map((t) => (
        <div key={t.id} data-template={t.id} className={card + " p-4"}>
          <div className="flex items-center gap-1 mb-3">{[t.trigger.app, ...t.steps.map((s) => s.app)].map((n, i) => <Badge key={i} name={n} />)}</div>
          <div className="font-semibold"><Text p={`auto.t.${t.id}`} d={t.name} /></div>
          {t.about && <div className="text-sm text-zinc-500 mt-1">{t.about}</div>}
          <div className="text-xs text-zinc-500 mt-2">When {t.trigger.event} → {t.steps.map((s) => s.action).join(" → ")}</div>
          <Btn className="mt-3" onClick={() => { c.act((x) => { const id = `a${Date.now()}`; x.automations = [...(x.automations || []), { id, name: t.name, on: false, runs: 0, last: 0, trigger: { ...t.trigger }, steps: t.steps.map((s) => ({ ...s })) }]; x.editing = id; }); c.go({ page: "automations" }); }}>Use template</Btn>
        </div>
      ))}
    </div>
  );
}

export function Connections() {
  const c = useDemo();
  const A = c.bp.automation;
  const conn = c.data.connections || {};
  return (
    <div data-section="connections" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {A.apps.map((p) => {
        const on = conn[p.name] !== false;
        return (
          <div key={p.name} data-app={p.name} className={card + " p-4 flex items-center gap-3"}>
            <Badge name={p.name} />
            <div className="flex-1 min-w-0"><div className="font-semibold truncate">{p.name}</div><div className="text-xs text-zinc-500">{p.triggers.length} triggers · {p.actions.length} actions</div></div>
            <Btn kind={on ? "ghost" : "primary"} onClick={() => c.act((x) => { x.connections = { ...(x.connections || {}), [p.name]: !on }; })}>{on ? "Disconnect" : "Connect"}</Btn>
          </div>
        );
      })}
    </div>
  );
}
