"use client";
// StartZig Language - Sources section v0.1 (Data dashboard)
// Created: 2026-12-25
// Target path in the project: src/engine/app/sections/Sources.jsx
//
// Where the numbers come from: each source with its state and last sync, Sync now, connect or disconnect,
// and adding another source. Nothing is really connected: it shows how the product would feel.

import { useEffect, useState } from "react";
import { useDemo } from "../kit";
import { Btn } from "./ui";

const card = "rounded-2xl bg-white border border-zinc-200";
const ago = (ms) => { const s = (Date.now() - ms) / 1000; return s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`; };

export default function Sources() {
  const c = useDemo();
  const [name, setName] = useState("");
  const [syncing, setSyncing] = useState(null);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const list = c.data.sources || [];
  const sync = (i) => { setSyncing(i); setTimeout(() => { c.act((d) => { d.sources[i].synced = Date.now(); d.sources[i].connected = true; }); setSyncing(null); }, 900); };
  return (
    <div data-section="sources" className="max-w-4xl">
      <div className="grid sm:grid-cols-2 gap-3 mb-6">
        {list.map((s, i) => (
          <div key={s.name + i} data-source={s.name} className={card + " p-4"}>
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center font-extrabold text-zinc-600">{s.name.slice(0, 1).toUpperCase()}</span>
              <div className="flex-1 min-w-0"><div className="font-semibold truncate">{s.name}</div>
                <div className="text-xs text-zinc-500">{s.connected ? `Last sync ${ago(s.synced)}` : "Not connected"}</div></div>
              <span className={"text-xs font-bold rounded-full px-2.5 py-1 " + (s.connected ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500")}>{s.connected ? "Connected" : "Off"}</span>
            </div>
            <div className="flex gap-2 mt-3">
              <Btn kind="ghost" onClick={() => sync(i)} disabled={syncing === i}>{syncing === i ? "Syncing…" : s.connected ? "Sync now" : "Connect"}</Btn>
              {s.connected && <Btn kind="ghost" onClick={() => c.act((d) => { d.sources[i].connected = false; })}>Disconnect</Btn>}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); const n = name.trim(); if (!n) return; c.act((d) => { d.sources = [...(d.sources || []), { name: n.slice(0, 30), connected: true, synced: Date.now() }]; }); setName(""); }} className={card + " p-4 flex gap-2 items-end"}>
        <label className="flex-1 text-xs text-zinc-500">Add a source<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Stripe" className="block mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 text-sm text-zinc-900" /></label>
        <Btn type="submit">Connect</Btn>
      </form>
    </div>
  );
}
