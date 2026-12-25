"use client";
// StartZig Language - Alerts section v0.1 (Data dashboard)
// Created: 2026-12-25
// Target path in the project: src/engine/app/sections/Alerts.jsx
//
// "When a number goes above or below a limit, tell me": each rule shows the number now and whether it is
// triggered. A triggered rule sends a notification (bell, and email or SMS when those modules are on),
// so it lands in the demo's Inbox like every other message.

import { useState } from "react";
import { useDemo } from "../kit";
import { period, fmt } from "../series.js";
import { Btn } from "./ui";

const card = "rounded-2xl bg-white border border-zinc-200";
const CH = { email: "Email", sms: "SMS", bell: "Bell only" };

export default function Alerts() {
  const c = useDemo();
  const D = c.bp.data;
  const [form, setForm] = useState({ metric: 0, op: "above", value: "", channel: "email" });
  const [err, setErr] = useState("");
  if (!D) return null;
  const app = c.bp.names.app;
  const name = (i) => (c.demo.texts && c.demo.texts[`data.m${i}`]) || D.metrics[i].name;
  const now = (i) => { const m = D.metrics[i]; const p = period(m, app, 1); return p.value; };
  const hit = (a) => (a.op === "above" ? now(a.metric) > a.value : now(a.metric) < a.value);
  const alerts = c.data.alerts || [];
  const send = (a, d, t) => t.notify(t.me, "alert", `${name(a.metric)} is ${a.op} ${fmt(a.value, D.metrics[a.metric].unit)} (now ${fmt(now(a.metric), D.metrics[a.metric].unit)})`, { page: "overview" }, `Alert: ${name(a.metric)} ${a.op} ${fmt(a.value, D.metrics[a.metric].unit)}`);

  function add(e) {
    e.preventDefault();
    const v = Number(String(form.value).replace(/[^0-9.]/g, ""));
    if (!form.value || !(v >= 0)) { setErr("Enter a number for the limit"); return; }
    setErr("");
    c.act((d, t) => {
      const a = { id: `al${Date.now()}`, metric: Number(form.metric), op: form.op, value: v, channel: form.channel, on: true };
      d.alerts = [...(d.alerts || []), a];
      if (hit(a)) send(a, d, t);
    });
    setForm({ ...form, value: "" });
  }

  return (
    <div data-section="alerts" className="max-w-4xl">
      <div className="space-y-3 mb-6">
        {!alerts.length && <div className={card + " p-6 text-center text-zinc-500"}>No alerts yet. Add one below.</div>}
        {alerts.map((a) => {
          const m = D.metrics[a.metric] || D.metrics[0];
          const on = a.on !== false;
          const h = on && hit(a);
          return (
            <div key={a.id} data-alert={a.id} className={card + " p-4 flex items-center gap-4"}>
              <span className={"w-2.5 h-2.5 rounded-full " + (h ? "bg-rose-500" : on ? "bg-emerald-500" : "bg-zinc-300")} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold">When {name(a.metric)} goes {a.op} {fmt(a.value, m.unit)}</div>
                <div className="text-xs text-zinc-500 mt-0.5">Now {fmt(now(a.metric), m.unit)} · {CH[a.channel] || "Email"}</div>
              </div>
              <span className={"text-xs font-bold rounded-full px-2.5 py-1 " + (h ? "bg-rose-50 text-rose-600" : on ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500")}>{h ? "Triggered" : on ? "OK" : "Paused"}</span>
              <button type="button" onClick={() => c.act((d, t) => send(a, d, t))} className="text-sm font-semibold text-zinc-600 hover:text-zinc-900">Test</button>
              <button type="button" aria-pressed={on} onClick={() => c.act((d) => { const x = d.alerts.find((y) => y.id === a.id); x.on = !on; })} className="text-sm font-semibold text-zinc-600 hover:text-zinc-900">{on ? "Pause" : "Resume"}</button>
              <button type="button" aria-label="Delete alert" onClick={() => c.act((d) => { d.alerts = d.alerts.filter((y) => y.id !== a.id); })} className="text-zinc-400 hover:text-rose-600 text-lg leading-none">×</button>
            </div>
          );
        })}
      </div>
      <form onSubmit={add} className={card + " p-4"} data-alert-form>
        <div className="text-sm font-semibold mb-3">New alert</div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-zinc-500">Number<select value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} className="block mt-1 h-10 rounded-xl border border-zinc-200 px-2 text-sm text-zinc-900">{D.metrics.map((m, i) => <option key={i} value={i}>{name(i)}</option>)}</select></label>
          <label className="text-xs text-zinc-500">Goes<select value={form.op} onChange={(e) => setForm({ ...form, op: e.target.value })} className="block mt-1 h-10 rounded-xl border border-zinc-200 px-2 text-sm text-zinc-900"><option value="above">above</option><option value="below">below</option></select></label>
          <label className="text-xs text-zinc-500">Limit<input value={form.value} onChange={(e) => { setForm({ ...form, value: e.target.value }); setErr(""); }} inputMode="decimal" aria-describedby="alert-err" className="block mt-1 h-10 w-32 rounded-xl border border-zinc-200 px-3 text-sm text-zinc-900" /></label>
          <label className="text-xs text-zinc-500">Tell me by<select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="block mt-1 h-10 rounded-xl border border-zinc-200 px-2 text-sm text-zinc-900">{Object.entries(CH).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <Btn type="submit">Add alert</Btn>
        </div>
        <div id="alert-err" aria-live="polite" className="text-sm text-rose-600 mt-2 min-h-[1.25rem]">{err}</div>
      </form>
    </div>
  );
}
