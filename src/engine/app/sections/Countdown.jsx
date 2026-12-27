"use client";
// StartZig Language - Countdown section v1 (27.12)
// Target path in the project: src/engine/app/sections/Countdown.jsx
//
// A big live countdown to a date, over an animated scene (snow, stars, confetti or bubbles, picked by the words of the
// record), with a picker when there are several dates and a share button that copies the text. The dates are the next
// dates of the entity; without any, the next 25 December. Built for countdown and event apps (101-idea test: Days Till Xmas).

import { useEffect, useMemo, useState } from "react";
import { Share2, Check } from "lucide-react";
import { useDemo } from "../kit";
import { entityOf, mainEntity, roles, titleOf, val } from "../runtime.js";

const sceneOf = (text) => (/xmas|christmas|winter|snow|holiday|ski/i.test(text) ? "snow" : /birthday|party|wedding|launch|new year/i.test(text) ? "confetti" : /trip|travel|beach|sea|summer/i.test(text) ? "bubbles" : "stars");
const nextXmas = () => { const n = new Date(); const y = n.getMonth() === 11 && n.getDate() > 25 ? n.getFullYear() + 1 : n.getFullYear(); return `${y}-12-25`; };

export default function Countdown({ section }) {
  const c = useDemo();
  const entity = section.entity ? entityOf(c.bp, section.entity) : mainEntity(c.bp);
  const dateF = entity && roles(entity).date;
  const items = useMemo(() => {
    const list = (entity && dateF ? c.data.records[entity.id] || [] : []).map((r) => ({ id: r.id, name: titleOf(entity, r), date: String(val(r, dateF) || "") })).filter((x) => /^\d{4}-\d{2}-\d{2}/.test(x.date));
    const future = list.filter((x) => new Date(`${x.date}T00:00:00`) > new Date()).sort((a, b) => (a.date < b.date ? -1 : 1));
    return future.length ? future.slice(0, 6) : [{ id: "xmas", name: "Christmas", date: nextXmas() }];
  }, [c.data.records, entity && entity.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pick, setPick] = useState(0);
  const it = items[Math.min(pick, items.length - 1)];
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ms = Math.max(0, new Date(`${it.date}T00:00:00`).getTime() - now);
  const parts = [["days", Math.floor(ms / 864e5)], ["hours", Math.floor(ms / 36e5) % 24], ["minutes", Math.floor(ms / 6e4) % 60], ["seconds", Math.floor(ms / 1e3) % 60]];
  const scene = sceneOf(`${it.name} ${c.bp.names.app}`);
  const flakes = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ left: (i * 37) % 100, delay: (i * 0.37) % 6, dur: 5 + (i % 5), size: 4 + (i % 4) * 2 })), []);
  const [copied, setCopied] = useState(false);
  const share = () => { const text = `${parts[0][1]} days until ${it.name}!`; try { navigator.clipboard && navigator.clipboard.writeText(text); } catch { /* not allowed here */ } setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const color = { snow: "#ffffff", confetti: null, bubbles: "rgba(255,255,255,0.5)", stars: "#fde68a" }[scene];
  return (
    <div className="mb-6" data-countdown data-scene={scene}>
      <style>{`@keyframes szFall{0%{transform:translateY(-20px)}100%{transform:translateY(420px)}}@keyframes szRise{0%{transform:translateY(420px)}100%{transform:translateY(-20px)}}@keyframes szTwinkle{0%,100%{opacity:.2}50%{opacity:1}}`}</style>
      <div className="relative overflow-hidden rounded-3xl text-center px-6 py-14" style={{ background: scene === "snow" ? "linear-gradient(180deg,#0f2a4a,#1e4a7a)" : scene === "confetti" ? "linear-gradient(180deg,#4c1d95,#be185d)" : scene === "bubbles" ? "linear-gradient(180deg,#0e7490,#22d3ee)" : "linear-gradient(180deg,#0b1026,#2b2f77)", minHeight: 360 }}>
        {flakes.map((f, i) => (
          <span key={i} className="absolute top-0 rounded-full pointer-events-none" style={{ left: `${f.left}%`, width: f.size, height: f.size,
            background: color || ["#f43f5e", "#facc15", "#22c55e", "#38bdf8"][i % 4], borderRadius: scene === "confetti" ? 2 : 9999,
            animation: scene === "stars" ? `szTwinkle ${f.dur / 2}s ${f.delay}s infinite` : `${scene === "bubbles" ? "szRise" : "szFall"} ${f.dur}s ${f.delay}s linear infinite`,
            top: scene === "stars" ? `${(i * 53) % 90}%` : undefined }} />
        ))}
        <div className="relative text-white">
          <div className="text-sm uppercase tracking-widest opacity-80">Counting down to</div>
          <div className="text-3xl md:text-4xl font-extrabold mt-1" data-countdown-name>{it.name}</div>
          <div className="flex justify-center gap-3 md:gap-5 mt-8">
            {parts.map(([k, n]) => (
              <div key={k} className="rounded-2xl bg-white/15 backdrop-blur px-3 md:px-5 py-4 min-w-[72px]" data-unit={k}>
                <div className="text-4xl md:text-6xl font-extrabold tabular-nums">{String(n).padStart(2, "0")}</div>
                <div className="text-xs uppercase tracking-wider opacity-80 mt-1">{k}</div>
              </div>
            ))}
          </div>
          <div className="opacity-80 mt-6 text-sm">{new Date(`${it.date}T00:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</div>
          <button type="button" onClick={share} className="mt-5 inline-flex items-center gap-2 rounded-full bg-white text-zinc-900 px-5 h-10 font-semibold" data-countdown-share>{copied ? <><Check size={16} />Copied</> : <><Share2 size={16} />Share</>}</button>
        </div>
      </div>
      {items.length > 1 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {items.map((x, i) => <button key={x.id} type="button" onClick={() => setPick(i)} className={"rounded-full px-4 h-9 text-sm font-semibold border " + (i === pick ? "bg-zinc-900 text-white border-zinc-900" : "bg-white border-zinc-200")}>{x.name}</button>)}
        </div>
      )}
    </div>
  );
}
