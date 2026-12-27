"use client";
// StartZig Language - Heatmap and Recordings sections v1 (27.12)
// Target path in the project: src/engine/app/sections/Behavior.jsx
//
// How visitors use a site (101-idea test: Hotjar). Both draw the same sample page of the app (header, banner, buttons,
// cards) so it reads as "your site".
//   Heatmap     clicks, moves or scroll depth drawn as heat over the page, a page picker, the top clicked parts.
//   Recordings  a list of visits (where from, device, length, pages, rage clicks); play one to watch the cursor move and click
//               over the page, with pause, speed and a timeline.
// The visits are made up from a fixed seed, so every viewer sees the same demo.

import { useEffect, useMemo, useRef, useState } from "react";
import { MousePointerClick, Play, Pause, Monitor, Smartphone } from "lucide-react";
import { useDemo } from "../kit";
import { entityOf, mainEntity, titleOf } from "../runtime.js";

const rnd = (seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
const W = 640, H = 420;
// parts of the sample page: [name, x, y, w, h, weight]
const PARTS = [["Logo", 20, 16, 90, 26, 1], ["Menu", 420, 18, 200, 22, 3], ["Banner", 20, 64, 600, 120, 2], ["Main button", 250, 150, 140, 30, 9],
  ["Card 1", 20, 210, 190, 130, 4], ["Card 2", 225, 210, 190, 130, 5], ["Card 3", 430, 210, 190, 130, 2], ["Sign up", 250, 365, 140, 30, 6]];

function SamplePage({ brand, pages }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full">
      <rect width={W} height={H} fill="#fafafa" />
      <rect x="20" y="16" width="90" height="26" rx="6" fill="#18181b" /><text x="65" y="34" fontSize="12" fill="#fff" textAnchor="middle" fontWeight="700">{brand.slice(0, 12)}</text>
      {pages.slice(0, 3).map((p, i) => <text key={p} x={440 + i * 62} y="34" fontSize="11" fill="#52525b">{p.slice(0, 9)}</text>)}
      <rect x="20" y="64" width="600" height="120" rx="12" fill="#e4e4e7" />
      <rect x="250" y="150" width="140" height="30" rx="15" fill="#18181b" /><text x="320" y="170" fontSize="12" fill="#fff" textAnchor="middle">Get started</text>
      {[0, 1, 2].map((i) => <g key={i}><rect x={20 + i * 205} y="210" width="190" height="130" rx="10" fill="#fff" stroke="#e4e4e7" /><rect x={32 + i * 205} y="222" width="166" height="70" rx="6" fill="#f4f4f5" /><rect x={32 + i * 205} y="302" width="110" height="9" rx="4" fill="#d4d4d8" /><rect x={32 + i * 205} y="318" width="70" height="8" rx="4" fill="#e4e4e7" /></g>)}
      <rect x="250" y="365" width="140" height="30" rx="15" fill="#fff" stroke="#18181b" /><text x="320" y="385" fontSize="12" fill="#18181b" textAnchor="middle">Sign up</text>
    </svg>
  );
}

function usePages(c) {
  const main = mainEntity(c.bp);
  const named = (c.data.records[main.id] || []).slice(0, 3).map((r) => titleOf(main, r));
  return ["Home", "Pricing", ...named.map((n) => n.slice(0, 18))].slice(0, 5);
}

export function Heatmap() {
  const c = useDemo();
  const brand = (c.texts && c.texts["app.name"]) || c.bp.names.app;
  const pages = usePages(c);
  const [page, setPage] = useState(pages[0]);
  const [mode, setMode] = useState("Clicks");
  const canvas = useRef(null);
  const points = useMemo(() => {
    const r = rnd(pages.indexOf(page) * 31 + (mode === "Moves" ? 7 : 1));
    const pts = [];
    for (const [, x, y, w, h, wt] of PARTS) for (let i = 0; i < wt * (mode === "Moves" ? 9 : 6); i++) pts.push([x + r() * w, y + r() * h]);
    for (let i = 0; i < 40; i++) pts.push([r() * W, r() * H]);
    return pts;
  }, [page, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const cv = canvas.current; if (!cv) return; const g = cv.getContext("2d"); if (!g) return;
    g.clearRect(0, 0, W, H);
    if (mode === "Scroll") {
      const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, "rgba(239,68,68,0.55)"); grad.addColorStop(0.45, "rgba(250,204,21,0.45)"); grad.addColorStop(1, "rgba(59,130,246,0.35)");
      g.fillStyle = grad; g.fillRect(0, 0, W, H); return;
    }
    const heat = document.createElement("canvas"); heat.width = W; heat.height = H; const h = heat.getContext("2d");
    for (const [x, y] of points) { const rg = h.createRadialGradient(x, y, 0, x, y, 26); rg.addColorStop(0, "rgba(0,0,0,0.18)"); rg.addColorStop(1, "rgba(0,0,0,0)"); h.fillStyle = rg; h.fillRect(x - 26, y - 26, 52, 52); }
    const img = h.getImageData(0, 0, W, H); const px = img.data;
    for (let i = 0; i < px.length; i += 4) { const a = px[i + 3] / 255; if (!a) continue; const t = Math.min(1, a * 1.6);
      px[i] = Math.round(255 * Math.min(1, t * 2)); px[i + 1] = Math.round(255 * (t < 0.5 ? t * 2 : 2 - t * 2)); px[i + 2] = Math.round(255 * Math.max(0, 1 - t * 2.5)); px[i + 3] = Math.round(200 * Math.min(1, t * 1.4)); }
    g.putImageData(img, 0, 0);
  }, [points, mode]);
  const top = PARTS.map(([name, , , , , wt], i) => ({ name, n: Math.round(wt * (37 + ((pages.indexOf(page) + i) % 5) * 9)) })).sort((a, b) => b.n - a.n).slice(0, 4);
  const sum = top.reduce((n, x) => n + x.n, 0);
  return (
    <div className="mb-6 grid md:grid-cols-[1fr_240px] gap-5" data-heatmap>
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap gap-2 mb-3">
          <select value={page} onChange={(e) => setPage(e.target.value)} className="h-9 rounded-lg border border-zinc-200 px-2 text-sm" aria-label="Page">{pages.map((p) => <option key={p}>{p}</option>)}</select>
          {["Clicks", "Moves", "Scroll"].map((m) => <button key={m} type="button" onClick={() => setMode(m)} data-heat-mode={m} className={"rounded-full px-4 h-9 text-sm font-semibold border " + (mode === m ? "bg-zinc-900 text-white border-zinc-900" : "border-zinc-200")}>{m}</button>)}
        </div>
        <div className="relative w-full rounded-xl overflow-hidden border border-zinc-200" style={{ aspectRatio: `${W}/${H}` }}>
          <SamplePage brand={brand} pages={pages} />
          <canvas ref={canvas} width={W} height={H} className="absolute inset-0 w-full h-full" data-heat-canvas />
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-500 mt-2"><span>Less</span><span className="h-2 w-32 rounded-full" style={{ background: "linear-gradient(90deg,#3b82f6,#facc15,#ef4444)" }} /><span>More</span><span className="ml-auto">{mode === "Scroll" ? "How far down people scroll" : `${points.length * 4} ${mode.toLowerCase()} this week`}</span></div>
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="font-bold flex items-center gap-2 mb-3"><MousePointerClick size={16} />Most clicked on {page}</div>
        {top.map((t) => <div key={t.name} className="mb-3"><div className="flex justify-between text-sm"><span>{t.name}</span><b>{Math.round((t.n / sum) * 100)}%</b></div><div className="h-2 rounded-full bg-zinc-100 mt-1"><div className="h-2 rounded-full" style={{ width: `${(t.n / sum) * 100}%`, background: "var(--primary)" }} /></div></div>)}
      </div>
    </div>
  );
}

const PLACES = ["Berlin", "Austin", "London", "Tel Aviv", "Toronto", "Madrid", "Sydney"];
export function Recordings() {
  const c = useDemo();
  const brand = (c.texts && c.texts["app.name"]) || c.bp.names.app;
  const pages = usePages(c);
  const visits = useMemo(() => {
    const r = rnd(42);
    return Array.from({ length: 6 }, (_, i) => {
      const n = 2 + Math.floor(r() * 3);
      const path = Array.from({ length: 7 }, () => { const p = PARTS[Math.floor(r() * PARTS.length)]; return [p[1] + p[3] / 2, p[2] + p[4] / 2, p[0]]; });
      return { id: i, place: PLACES[i % PLACES.length], device: r() > 0.55 ? "Phone" : "Desktop", secs: 40 + Math.floor(r() * 260), pages: pages.slice(0, n), rage: i === 2 ? 3 : 0, path, when: ["2 min ago", "18 min ago", "1 h ago", "3 h ago", "Yesterday", "Yesterday"][i] };
    });
  }, [pages.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState(null);
  const [t, setT] = useState(0); // 0..1
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  useEffect(() => {
    if (!playing) return undefined;
    const iv = setInterval(() => setT((x) => { const nx = x + 0.008 * speed; if (nx >= 1) { setPlaying(false); return 1; } return nx; }), 50);
    return () => clearInterval(iv);
  }, [playing, speed]);
  const v = open != null ? visits[open] : null;
  let cur = [W / 2, H / 2], clicks = [];
  if (v) {
    const seg = t * (v.path.length - 1); const i = Math.min(v.path.length - 2, Math.floor(seg)); const f = seg - i;
    cur = [v.path[i][0] + (v.path[i + 1][0] - v.path[i][0]) * f, v.path[i][1] + (v.path[i + 1][1] - v.path[i][1]) * f];
    clicks = v.path.slice(1, Math.floor(seg) + 1);
  }
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  return (
    <div className="mb-6 grid md:grid-cols-[300px_1fr] gap-5" data-recordings>
      <div className="rounded-2xl border border-zinc-200 bg-white divide-y divide-zinc-100">
        {visits.map((x, i) => (
          <button key={x.id} type="button" onClick={() => { setOpen(i); setT(0); setPlaying(true); }} data-visit className={"w-full text-left p-3 flex items-center gap-3 hover:bg-zinc-50 " + (open === i ? "bg-zinc-50" : "")}>
            {x.device === "Phone" ? <Smartphone size={18} className="text-zinc-400" /> : <Monitor size={18} className="text-zinc-400" />}
            <div className="flex-1 min-w-0"><div className="text-sm font-semibold">{x.place} · {fmt(x.secs)}</div><div className="text-xs text-zinc-500 truncate">{x.pages.join(" → ")}</div></div>
            <div className="text-right text-xs text-zinc-400">{x.when}{x.rage ? <div className="text-rose-600 font-semibold">{x.rage} rage clicks</div> : null}</div>
          </button>
        ))}
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        {!v ? <div className="h-full min-h-[300px] flex items-center justify-center text-zinc-500 text-sm">Pick a visit to watch it</div> : (
          <>
            <div className="relative w-full rounded-xl overflow-hidden border border-zinc-200" style={{ aspectRatio: `${W}/${H}` }}>
              <SamplePage brand={brand} pages={pages} />
              <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full">
                {clicks.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="12" fill="rgba(239,68,68,0.25)" stroke="#ef4444" />)}
                <path d={`M${cur[0]},${cur[1]} l0,18 l5,-5 l4,9 l3,-1 l-4,-9 l7,0 z`} fill="#18181b" stroke="#fff" strokeWidth="1.5" data-cursor />
              </svg>
            </div>
            <div className="flex items-center gap-3 mt-3">
              <button type="button" onClick={() => { if (t >= 1) setT(0); setPlaying(!playing); }} className="w-10 h-10 rounded-full text-white flex items-center justify-center" style={{ background: "var(--primary)" }} data-rec-play>{playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}</button>
              <input type="range" min="0" max="1" step="0.01" value={t} onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }} className="flex-1" aria-label="Timeline" />
              <span className="text-xs text-zinc-500 w-20 text-right">{fmt(Math.round(t * v.secs))} / {fmt(v.secs)}</span>
              <button type="button" onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 4 : 1)} className="rounded-full px-3 h-8 border border-zinc-200 text-xs font-semibold">{speed}×</button>
            </div>
            <div className="text-xs text-zinc-500 mt-2">{v.device} · {v.place} · clicked {clicks.map((p) => p[2]).slice(-3).join(", ") || "nothing yet"}</div>
          </>
        )}
      </div>
    </div>
  );
}
