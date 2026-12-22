"use client";
// StartZig Language - Desktop section v0.3 (phase 5)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Desktop.jsx
//
// A computer window inside the demo that shows what a desktop or browser tool does: the apps or
// things it acts on (switch each on or off), a session with a timer, and a log of what it did.
// Opening an app that the tool controls shows what the person would see. Nothing touches the real computer.

import { useEffect, useState } from "react";
import { Play, Square as Stop, Monitor, Lock } from "lucide-react";
import { useDemo } from "../kit";
import { Btn } from "./ui";
import { titleOf, entityOf } from "../runtime.js";

const APPS = ["Browser", "Mail", "Chat", "Video", "Social", "Notes", "Music", "Files"];
const TINT = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#db2777", "#4b5563"];

export default function Desktop({ section, page }) {
  const c = useDemo();
  const entity = section.entity ? entityOf(c.bp, section.entity) : null;
  const names = entity ? (c.data.records[entity.id] || []).slice(0, 8).map((r) => titleOf(entity, r)) : APPS;
  const key = `desk.${page.id}`;
  const st = (c.data.desktop || {})[key] || { on: names.slice(0, 3), minutes: 25, log: [] };
  const save = (patch) => c.act((d) => { d.desktop = d.desktop || {}; d.desktop[key] = { ...st, ...patch }; });
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(0);
  const [open, setOpen] = useState(null);
  const app = c.demo.texts["app.name"] || c.bp.names.app;
  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => setLeft((s) => { if (s <= 1) { setRunning(false); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
  }, [running]);
  const now = () => new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  const begin = () => { setLeft(st.minutes * 60); setRunning(true); save({ log: [`${now()} · ${app} started for ${st.minutes} min · ${st.on.join(", ") || "nothing"}`, ...st.log].slice(0, 20) }); };
  const end = () => { setRunning(false); save({ log: [`${now()} · ${app} stopped`, ...st.log].slice(0, 20) }); };
  const openApp = (n) => { setOpen(n); if (running && st.on.includes(n)) save({ log: [`${now()} · ${app} acted on ${n}`, ...st.log].slice(0, 20) }); };
  const mm = String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
  return (
    <div className="mb-6 rounded-2xl overflow-hidden border border-zinc-300 shadow-sm" data-desktop>
      <div className="h-8 bg-zinc-800 text-zinc-200 text-xs flex items-center px-3 gap-3">
        <span className="flex gap-1.5"><i className="w-3 h-3 rounded-full bg-rose-500 inline-block" /><i className="w-3 h-3 rounded-full bg-amber-400 inline-block" /><i className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /></span>
        <Monitor size={13} /><span className="font-semibold">{app}</span><span className="ml-auto">{running ? `● Running · ${mm}` : "Idle"}</span>
      </div>
      <div className="grid grid-cols-[1fr_300px] bg-gradient-to-br from-sky-100 to-indigo-100 min-h-[380px]">
        <div className="p-5 relative">
          <div className="grid grid-cols-4 gap-4">
            {names.map((n, i) => (
              <button key={n} type="button" onClick={() => openApp(n)} className="flex flex-col items-center gap-1 text-xs font-semibold">
                <span className="w-14 h-14 rounded-2xl text-white text-lg font-extrabold flex items-center justify-center shadow relative" style={{ background: TINT[i % TINT.length] }}>{n[0]}{running && st.on.includes(n) && <Lock size={14} className="absolute -top-1 -right-1 bg-white text-zinc-900 rounded-full p-0.5" />}</span>{n}
              </button>
            ))}
          </div>
          {open && (
            <div className="absolute inset-5 top-28 rounded-xl bg-white shadow-xl border border-zinc-200 p-6 text-center">
              <div className="flex justify-between text-sm font-bold mb-4"><span>{open}</span><button type="button" aria-label="Close window" onClick={() => setOpen(null)}>✕</button></div>
              {running && st.on.includes(open)
                ? <div><Lock size={32} className="mx-auto text-rose-600" /><div className="text-xl font-extrabold mt-2">{app} is handling {open}</div><div className="text-sm text-zinc-500 mt-1">{mm} left in this session</div></div>
                : <div className="text-zinc-500">{open} is open as usual.</div>}
            </div>
          )}
        </div>
        <div className="bg-white/80 border-l border-zinc-200 p-4 text-sm">
          <div className="font-bold mb-2">{app} works on</div>
          {names.map((n) => <label key={n} className="flex items-center justify-between py-1"><span>{n}</span><input type="checkbox" checked={st.on.includes(n)} onChange={(e) => save({ on: e.target.checked ? [...st.on, n] : st.on.filter((x) => x !== n) })} /></label>)}
          <label className="flex items-center justify-between mt-3">Session<select aria-label="Session minutes" value={st.minutes} onChange={(e) => save({ minutes: Number(e.target.value) })} className="h-8 rounded-lg border border-zinc-200 px-1">{[5, 15, 25, 50].map((m) => <option key={m} value={m}>{m} min</option>)}</select></label>
          {running ? <Btn kind="dark" className="w-full mt-3" onClick={end}><Stop size={14} />Stop</Btn> : <Btn className="w-full mt-3" onClick={begin}><Play size={14} />Start</Btn>}
          <div className="font-bold mt-4 mb-1">Activity</div>
          <div className="space-y-1 max-h-36 overflow-y-auto text-xs text-zinc-600">{st.log.length ? st.log.map((l, i) => <div key={i}>{l}</div>) : <div className="text-zinc-400">Nothing yet.</div>}</div>
        </div>
      </div>
    </div>
  );
}
