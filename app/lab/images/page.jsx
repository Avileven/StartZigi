"use client";
// ============================================================
// FILE DESTINATION: app/lab/images/page.jsx  (NEW file)
// Created: 2026-12-28
//
// Owner page: the demo's photo library (src/engine/library/images.js).
//  - "Import to our storage": copies every photo, in two sizes, into our Supabase storage (app/api/lab-images).
//    After that the demos load the photos from us, fast and without depending on anyone.
//  - Every photo by topic, with "Hide": a hidden photo is no longer picked for demos or offered in the picker.
// ============================================================

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { LIBRARY, ourUrl, unsplashUrl } from "@/engine/library/images.js";

async function authHeader() { try { const { data } = await supabase.auth.getSession(); const t = data && data.session && data.session.access_token; return t ? { Authorization: `Bearer ${t}` } : {}; } catch { return {}; } }
async function api(method, body) {
  const res = await fetch("/api/lab-images", { method, headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok, ...j };
}

function Photo({ id, alt, hidden, toggle }) {
  const [stage, setStage] = useState(0);
  const from = stage === 0 ? ourUrl : unsplashUrl;
  return (
    <div className={"rounded-xl overflow-hidden border bg-white " + (hidden ? "opacity-40" : "")} data-photo={id}>
      <div className="aspect-[4/3] bg-zinc-100">
        {stage < 2 ? <img src={from(id, 480)} alt={alt} loading="lazy" className="w-full h-full object-cover" onError={() => setStage((s) => s + 1)} />
          : <div className="w-full h-full flex items-center justify-center text-xs text-rose-600 p-2 text-center">Does not load</div>}
      </div>
      <div className="p-2 flex items-center gap-2">
        <div className="text-xs text-zinc-600 flex-1 truncate" title={alt}>{alt}</div>
        <span className="text-[10px] text-zinc-400">{stage === 0 ? "ours" : stage === 1 ? "Unsplash" : ""}</span>
        <button type="button" onClick={toggle} className="text-xs font-semibold px-2 py-1 rounded-lg border">{hidden ? "Show" : "Hide"}</button>
      </div>
    </div>
  );
}

export default function Images() {
  const [me, setMe] = useState(null);
  const [st, setSt] = useState(null);
  const [hidden, setHidden] = useState(new Set());
  const [busy, setBusy] = useState("");
  const [log, setLog] = useState([]);
  const load = async () => { const r = await api("GET"); if (r.ok) { setSt(r); setHidden(new Set(r.hidden || [])); } else setSt({ error: r.error || "Could not read" }); };
  useEffect(() => { (async () => { const h = await authHeader(); if (!h.Authorization) { setMe(false); return; } const r = await fetch("/api/ai-usage", { headers: h, cache: "no-store" }); setMe(r.ok); if (r.ok) load(); })(); }, []);

  const runImport = async () => {
    setLog([]);
    let from = 0, total = 1, failed = [];
    while (from < total) {
      setBusy(`Copying photos ${from + 1}–${Math.min(from + 6, total || from + 6)}…`);
      const r = await api("POST", { action: "import", from, count: 6 });
      if (!r.ok) { setLog((l) => [...l, `Stopped: ${r.error || "error"}`]); break; }
      total = r.total; from = r.next; failed = failed.concat(r.failed || []);
    }
    setBusy("");
    if (failed.length) setLog((l) => [...l, `${failed.length} photos could not be copied (they still show from Unsplash, or not at all): ${failed.join(", ")}`]);
    load();
  };
  const toggle = async (id) => {
    const want = !hidden.has(id);
    setHidden((h) => { const n = new Set(h); if (want) n.add(id); else n.delete(id); return n; });
    const r = await api("POST", { action: "hide", id, hidden: want });
    if (r.ok) setHidden(new Set(r.hidden));
  };

  if (me === null) return <div className="p-8">Loading…</div>;
  if (!me) return <div className="p-8">Owner only. Sign in with the owner account.</div>;
  const topics = Object.keys(LIBRARY);
  return (
    <div className="p-6 max-w-6xl mx-auto" dir="ltr">
      <h1 className="text-3xl font-extrabold">Photo library</h1>
      <div className="text-sm text-zinc-500 mt-1">{Object.values(LIBRARY).flat().length} photos in {topics.length} topics. Demos pick them by the idea's topic; in Edit mode people can swap any picture for another from here.</div>
      <div className="mt-4 rounded-2xl border bg-white p-4 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[240px]">
          {st && st.error ? <span className="text-rose-600 text-sm">{st.error}</span>
            : st ? <span className="text-sm"><b>{st.stored}</b> of <b>{st.total}</b> photos are in our storage. {hidden.size ? `${hidden.size} hidden.` : ""}</span> : "…"}
          {busy && <div className="text-sm text-sky-700 mt-1">{busy}</div>}
          {log.map((x, i) => <div key={i} className="text-xs text-zinc-600 mt-1">{x}</div>)}
        </div>
        <button type="button" disabled={!!busy} onClick={runImport} className="h-10 px-5 rounded-xl bg-zinc-900 text-white font-semibold disabled:opacity-40" data-import>Import to our storage</button>
      </div>
      {topics.map((t) => (
        <section key={t} className="mt-8">
          <h2 className="text-lg font-bold capitalize mb-2">{t}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {LIBRARY[t].map(([id, alt]) => <Photo key={t + id} id={id} alt={alt} hidden={hidden.has(id)} toggle={() => toggle(id)} />)}
          </div>
        </section>
      ))}
      <div className="text-xs text-zinc-400 mt-10">Photos from Unsplash, under the Unsplash License (free to use, also commercially).</div>
    </div>
  );
}
