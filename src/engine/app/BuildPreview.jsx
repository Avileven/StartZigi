// StartZig Language - Live builder v0.1
// Created: 2026-12-26. Changed 2026-12-27: the second things the engine adds show in the last step too.
// Target path in the project: src/engine/app/BuildPreview.jsx
//
// While Gemini writes the Blueprint, the app is drawn as it is decided (founder, 26.12 "stage 3"):
// the template's tabs, then the design's colors, the name, the things' tabs, the sample titles, and at the end
// the screens the engine adds with the reason in the person's words. Nothing is invented: the tabs come from the
// engine itself (a quick sketch from what is written so far), the rest is copied from the answer.
"use client";
import { useMemo, useRef } from "react";
import { validateBlueprint } from "../compose/blueprint.js";
import { newDemo, pagesFor } from "./runtime.js";
import { getDesign } from "../library/designs.js";
import { getPart } from "../library/library.js";
import { SCREEN_NAMES } from "../lexicon/lexicon.js";

const GREY = { bg: "#f4f4f5", surface: "#ffffff", ink: "#18181b", muted: "#a1a1aa", line: "#e4e4e7", primary: "#d4d4d8", primaryInk: "#ffffff", head: "#ffffff", headInk: "#18181b", hero: "#e4e4e7", heroInk: "#18181b" };

/** The tabs the engine would show now, from what is written so far. [] when the template is not known yet. */
export function sketchTabs(live) {
  if (!live || !live.base) return [];
  try {
    const entities = (live.entities || []).map((e) => ({ name: e.name, plural: e.plural, fields: [{ name: "Title", type: "text" }] }));
    const { blueprint, log } = validateBlueprint({ base: live.base, names: { app: live.app || "App" }, entities, pages: "base", features: live.features || [] });
    return pagesFor(newDemo({ blueprint, log, idea: "" }), "customer").map((p) => p.name);
  } catch { return []; }
}

/** The parts the engine added after the answer, named as a person reads them, with the reason. */
export function addedLines(blueprint) {
  const added = (blueprint && blueprint.adapt && blueprint.adapt.added) || [];
  const plural = (blueprint && blueprint.entities && blueprint.entities[0] && blueprint.entities[0].plural) || "Items";
  const out = [];
  for (const a of added) {
    if (!a.why || a.why === "the screen needs it") continue;
    const name = a.part.startsWith("thing:") ? a.part.slice(6) : a.part.startsWith("f.") ? (getPart(a.part) || {}).name : (SCREEN_NAMES[a.part] || "").replace("$items", plural);
    if (name && !out.some((x) => x.name === name)) out.push({ name, why: a.why });
  }
  return out.slice(0, 6);
}

const Bar = ({ w, h = 10, c }) => <span className="inline-block rounded-full animate-pulse" style={{ width: w, height: h, background: c }} />;

export default function BuildPreview({ live, final }) {
  const l = live || {};
  const key = JSON.stringify([l.base, l.app, l.entities, l.features]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sketch = useMemo(() => sketchTabs(l), [key]);
  const seen = useRef([]);
  if (!final && sketch.length) seen.current = sketch;
  const tabs = final ? final.tabs : sketch;
  const isNew = (t) => final && seen.current.length && !seen.current.includes(t);

  const d = l.design ? getDesign(l.design) : null;
  const c = d ? d.c : GREY;
  const display = d ? d.fonts.display : "system-ui, sans-serif";
  const body = d ? d.fonts.body : "system-ui, sans-serif";
  const r = d ? d.r : { card: "14px", btn: "10px", chip: "9999px" };
  const thing = (l.entities && l.entities[0] && l.entities[0].plural) || "";
  const items = l.items || [];
  // when the demo is ready, only the cards that have a title (no empty ones left over)
  const slots = final && items.length ? items.length : thing || items.length ? 6 : 3;
  const feats = (l.features || []).map((id) => (getPart(id) || {}).name).filter(Boolean);

  return (
    <div data-live-build className="w-full rounded-2xl border border-zinc-200 overflow-hidden shadow-sm transition-colors duration-500" style={{ background: c.bg, fontFamily: body, color: c.ink }}>
      <div className="flex items-center gap-4 px-5 h-14 transition-colors duration-500 overflow-x-auto" style={{ background: c.head, color: c.headInk, borderBottom: `1px solid ${c.line}` }}>
        <span className="flex items-center gap-2 shrink-0">
          <span className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors duration-500" style={{ background: c.primary, color: c.primaryInk }}>{l.app ? l.app[0].toUpperCase() : ""}</span>
          {l.app ? <span key={l.app} data-live-name className="font-bold text-lg sz-fade whitespace-nowrap" style={{ fontFamily: display }}>{l.app}</span> : <Bar w={90} c={c.line} />}
        </span>
        <span className="flex items-center gap-4 text-sm" data-live-tabs>
          {tabs.length ? tabs.map((t, i) => (
            <span key={t} data-tab={t} data-new={isNew(t) ? "" : undefined} className={"whitespace-nowrap sz-fade px-2 py-1 rounded-lg " + (isNew(t) ? "font-semibold" : "")}
              style={isNew(t) ? { background: c.primary, color: c.primaryInk } : { opacity: i === 0 ? 1 : 0.75 }}>{t}</span>
          )) : [60, 70, 50].map((w, i) => <Bar key={i} w={w} c={c.line} h={8} />)}
        </span>
      </div>
      <div className="p-5 space-y-5">
        <div className="px-6 py-7 transition-colors duration-500" style={{ background: c.hero, color: c.heroInk, borderRadius: r.card }}>
          {l.headline ? <div key={l.headline} data-live-headline className="text-2xl md:text-3xl font-bold sz-fade" style={{ fontFamily: display }}>{l.headline}</div>
            : <div className="space-y-2"><Bar w="60%" h={18} c={c.line} /><Bar w="35%" h={12} c={c.line} /></div>}
        </div>
        <div>
          <div className="mb-3 font-semibold">{thing ? <span key={thing} className="sz-fade">{thing}</span> : <Bar w={80} c={c.line} />}</div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Array.from({ length: slots }).map((_, i) => (
              <div key={i} className="p-3 border transition-colors duration-500" style={{ background: c.surface, borderColor: c.line, borderRadius: r.card }}>
                <div className="h-14 mb-2 rounded-lg" style={{ background: c.bg }} />
                {items[i] ? <div key={items[i]} data-live-item className="text-sm font-semibold truncate sz-fade">{items[i]}</div> : <Bar w="70%" h={8} c={c.line} />}
              </div>
            ))}
          </div>
        </div>
        {feats.length > 0 && (
          <div className="flex flex-wrap gap-2" data-live-features>
            {feats.map((f) => <span key={f} className="text-xs px-2.5 py-1 border sz-fade" style={{ borderColor: c.line, background: c.surface, borderRadius: r.chip }}>{f}</span>)}
          </div>
        )}
        {final && final.added.length > 0 && (
          <div className="border-t pt-4 space-y-1.5" style={{ borderColor: c.line }} data-live-added>
            {final.added.map((a, i) => (
              <div key={a.name} className="text-sm sz-fade" style={{ animationDelay: `${i * 0.35}s`, animationFillMode: "both" }}>
                <span className="font-semibold">+ {a.name}</span><span style={{ color: c.muted }}> · {a.why}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
