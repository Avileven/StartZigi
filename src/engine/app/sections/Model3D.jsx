"use client";
// StartZig Language - 3D model section v0.3 (phase 5)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Model3D.jsx
//
// A 3D shape the person turns by dragging: box, ball, cylinder or ring, with size and color.
// Drawn on a canvas with simple light, no extra library. With an entity, each record keeps its own shape.

import { useEffect, useRef, useState } from "react";
import { useDemo } from "../kit";
import { titleOf, entityOf } from "../runtime.js";

const COLORS = ["#e11d48", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed", "#71717a"];

/** Triangles of a shape, each [a, b, c] of [x, y, z]. */
function mesh(kind, w, h, dd) {
  const t = [];
  const quad = (a, b, c, e) => { t.push([a, b, c], [a, c, e]); };
  if (kind === "box") {
    const x = w / 2, y = h / 2, z = dd / 2;
    const P = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
    [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]].forEach(([a, b, c, e]) => quad(P[a], P[b], P[c], P[e]));
    return t;
  }
  const N = 24, M = 14;
  for (let i = 0; i < N; i += 1) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    if (kind === "cylinder") {
      const r = w / 2, y = h / 2;
      const p = (a, yy) => [r * Math.cos(a), yy, r * Math.sin(a)];
      quad(p(a0, -y), p(a1, -y), p(a1, y), p(a0, y));
      t.push([[0, y, 0], p(a1, y), p(a0, y)], [[0, -y, 0], p(a0, -y), p(a1, -y)]);
      continue;
    }
    for (let j = 0; j < M; j += 1) {
      const b0 = (j / M) * Math.PI * 2, b1 = ((j + 1) / M) * Math.PI * 2;
      if (kind === "ring") {
        const R = w / 2.6, r = Math.max(8, dd / 4);
        const p = (a, b) => [(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b) * (h / w), (R + r * Math.cos(b)) * Math.sin(a)];
        quad(p(a0, b0), p(a1, b0), p(a1, b1), p(a0, b1));
      } else {
        const c0 = (j / M) * Math.PI - Math.PI / 2, c1 = ((j + 1) / M) * Math.PI - Math.PI / 2;
        const p = (a, c) => [(w / 2) * Math.cos(c) * Math.cos(a), (h / 2) * Math.sin(c), (dd / 2) * Math.cos(c) * Math.sin(a)];
        quad(p(a0, c0), p(a1, c0), p(a1, c1), p(a0, c1));
      }
    }
  }
  return t;
}

export default function Model3D({ section, page }) {
  const c = useDemo();
  const entity = section.entity ? entityOf(c.bp, section.entity) : null;
  const recs = entity ? c.data.records[entity.id] || [] : [];
  const [pick, setPick] = useState(recs[0]?.id || "");
  const key = entity ? `rec.${pick || recs[0]?.id}` : `page.${page.id}`;
  const m = (c.data.models || {})[key] || { kind: "box", w: 160, h: 110, d: 120, color: "#2563eb" };
  const save = (patch) => c.act((d) => { d.models = d.models || {}; d.models[key] = { ...m, ...patch }; });
  const cv = useRef(null);
  const rot = useRef({ x: 0.45, y: 0.7, zoom: 1 });
  const dragging = useRef(null);
  const [, tick] = useState(0);

  useEffect(() => {
    const el = cv.current; if (!el) return;
    const g = el.getContext("2d"); const W = el.width, H = el.height;
    g.clearRect(0, 0, W, H);
    const { x: rx, y: ry, zoom } = rot.current;
    const rotP = ([x, y, z]) => { const x1 = x * Math.cos(ry) + z * Math.sin(ry); const z1 = -x * Math.sin(ry) + z * Math.cos(ry); const y2 = y * Math.cos(rx) - z1 * Math.sin(rx); const z2 = y * Math.sin(rx) + z1 * Math.cos(rx); return [x1, y2, z2]; };
    const tris = mesh(m.kind, m.w, m.h, m.d).map((tr) => tr.map(rotP));
    const L = [0.4, -0.7, -0.6]; const ln = Math.hypot(...L);
    const col = m.color; const r0 = parseInt(col.slice(1, 3), 16), g0 = parseInt(col.slice(3, 5), 16), b0 = parseInt(col.slice(5, 7), 16);
    tris.map((tr) => {
      const [a, b, cc] = tr; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const v = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const nl = Math.hypot(...n) || 1;
      const light = Math.abs((n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl / ln);
      return { tr, z: (a[2] + b[2] + cc[2]) / 3, k: 0.35 + 0.65 * light };
    }).sort((p, q) => q.z - p.z).forEach(({ tr, k }) => {
      const s = 1.05 * zoom; g.beginPath();
      tr.forEach(([x, y, z], i) => { const f = 600 / (600 + z); const px = W / 2 + x * s * f, py = H / 2 + y * s * f; if (i) g.lineTo(px, py); else g.moveTo(px, py); });
      g.closePath(); const fill = `rgb(${Math.round(r0 * k)},${Math.round(g0 * k)},${Math.round(b0 * k)})`; g.fillStyle = fill; g.strokeStyle = fill; g.fill(); g.stroke();
    });
  });

  const down = (e) => { dragging.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const move = (e) => { const D = dragging.current; if (!D) return; rot.current.y += (e.clientX - D.x) * 0.01; rot.current.x += (e.clientY - D.y) * 0.01; dragging.current = { x: e.clientX, y: e.clientY }; tick((n) => n + 1); };
  const slider = (label, k, min, max) => <label className="block text-sm">{label}<input type="range" min={min} max={max} value={m[k]} onChange={(e) => save({ [k]: Number(e.target.value) })} className="w-full" aria-label={label} /></label>;
  return (
    <div className="mb-6 grid grid-cols-[1fr_260px] gap-4" data-model>
      <div className="rounded-2xl border border-zinc-200 bg-gradient-to-b from-white to-zinc-100">
        {entity && recs.length > 0 && <select aria-label={`Choose a ${entity.name.toLowerCase()}`} value={pick || recs[0].id} onChange={(e) => setPick(e.target.value)} className="m-3 h-9 rounded-lg border border-zinc-200 px-2 text-sm">{recs.map((r) => <option key={r.id} value={r.id}>{titleOf(entity, r)}</option>)}</select>}
        <canvas ref={cv} width={640} height={400} className="w-full cursor-grab touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={() => { dragging.current = null; }}
          onWheel={(e) => { rot.current.zoom = Math.max(0.4, Math.min(2.5, rot.current.zoom - e.deltaY * 0.001)); tick((n) => n + 1); }} />
        <div className="text-xs text-zinc-500 text-center pb-2">Drag to turn · scroll to zoom</div>
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3 self-start">
        <div className="grid grid-cols-2 gap-1">{[["box", "Box"], ["sphere", "Ball"], ["cylinder", "Cylinder"], ["ring", "Ring"]].map(([k, l]) => <button key={k} type="button" onClick={() => save({ kind: k })} className={"rounded-lg border py-1.5 text-sm font-semibold " + (m.kind === k ? "bg-zinc-900 text-white border-zinc-900" : "border-zinc-200")}>{l}</button>)}</div>
        {slider("Width", "w", 40, 240)}{slider("Height", "h", 40, 240)}{slider("Depth", "d", 40, 240)}
        <div className="flex gap-1.5">{COLORS.map((col) => <button key={col} type="button" aria-label={`Color ${col}`} onClick={() => save({ color: col })} className={"w-7 h-7 rounded-full " + (m.color === col ? "ring-2 ring-offset-1 ring-zinc-900" : "")} style={{ background: col }} />)}</div>
      </div>
    </div>
  );
}
