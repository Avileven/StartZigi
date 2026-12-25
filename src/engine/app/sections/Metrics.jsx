"use client";
// StartZig Language - Numbers dashboard section v0.1 (Data dashboard)
// Created: 2026-12-25
// Target path in the project: src/engine/app/sections/Metrics.jsx
//
// The Overview of a Data dashboard, built on what the leading analytics products share:
// one line with the date range, the comparison and the filters; 4 headline numbers, each with its change against
// the previous period in words; a big chart with the previous period as a lighter line; breakdown lists where a
// click filters the whole page; a live counter and a live activity feed.
// The numbers come from app/series.js (made in the demo, the same on every load).

import { useEffect, useMemo, useState } from "react";
import { Text, useDemo } from "../kit";
import { DAYS, period, shares, fmt, fmtChange } from "../series.js";

const RANGES = [[7, "7 days"], [30, "30 days"], [90, "90 days"]];
const card = "rounded-2xl bg-white border border-zinc-200";
const ago = (s) => (s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`);

export default function Metrics() {
  const c = useDemo();
  const D = c.bp.data;
  const app = c.bp.names.app;
  const [days, setDays] = useState(30);
  const [compare, setCompare] = useState(true);
  const [sel, setSel] = useState(0);
  const [filter, setFilter] = useState(null); // { b, item, share }
  if (!D) return null;
  const share = filter ? filter.share : 1;
  const P = D.metrics.map((m) => period(m, app, days, share));
  const m = D.metrics[sel] || D.metrics[0];
  const p = P[sel] || P[0];
  const good = (mm, ch) => (mm.good === "down" ? ch < 0 : ch > 0);
  // the breakdowns count the first count or money metric
  const ci = Math.max(0, D.metrics.findIndex((x) => x.unit === "number" || x.unit === "money"));
  const countM = D.metrics[ci];
  const countAll = period(countM, app, days, 1).value;

  return (
    <div data-section="metrics">
      <div className="flex flex-wrap items-center gap-2 mb-4" data-range-bar>
        <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-0.5">
          {RANGES.map(([n, l]) => (
            <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)} className={"h-8 px-3 rounded-lg text-sm font-semibold " + (days === n ? "bg-zinc-900 text-white" : "text-zinc-600")}>{l}</button>
          ))}
        </div>
        <button type="button" aria-pressed={compare} onClick={() => setCompare(!compare)} className={"h-9 px-3 rounded-xl border text-sm font-semibold " + (compare ? "border-zinc-900" : "border-zinc-200 text-zinc-500")}>
          Compare: previous {days} days
        </button>
        {filter && (
          <span data-filter className="h-9 pl-3 pr-1 rounded-xl bg-sky-50 text-sky-800 text-sm font-semibold inline-flex items-center gap-1">
            {D.breakdowns[filter.b].name.replace(/^top\s+/i, "")}: {filter.item}
            <button type="button" aria-label="Clear filter" onClick={() => setFilter(null)} className="w-7 h-7 rounded-lg hover:bg-sky-100">×</button>
          </span>
        )}
        <div className="flex-1" />
        <LiveCount label={D.live} base={Math.max(3, Math.round((D.metrics[0].unit === "number" ? D.metrics[0].typical : 400) / 40))} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {D.metrics.map((mm, i) => {
          const pp = P[i];
          return (
            <button key={i} type="button" data-kpi={i} aria-pressed={sel === i} onClick={() => setSel(i)}
              className={card + " p-4 text-left transition " + (sel === i ? "ring-2 ring-sky-500 border-transparent" : "hover:border-zinc-400")}>
              <div className="text-xs text-zinc-500"><Text p={`data.m${i}`} d={mm.name} dbl /></div>
              <div className="text-2xl font-extrabold mt-1">{fmt(pp.value, mm.unit)}</div>
              {compare && <div className={"text-xs mt-1 font-semibold " + (good(mm, pp.change) ? "text-emerald-600" : pp.change === 0 ? "text-zinc-500" : "text-rose-600")}>
                {fmtChange(pp.change, mm.unit)} <span className="font-normal text-zinc-500">vs previous {days} days</span></div>}
            </button>
          );
        })}
      </div>

      <div className={card + " p-4 mb-4"} data-chart>
        <div className="flex items-center gap-3 mb-2">
          <div className="text-sm font-semibold">{(c.demo.texts && c.demo.texts[`data.m${sel}`]) || m.name} per day</div>
          {compare && <div className="text-xs text-zinc-500 flex items-center gap-1"><span className="inline-block w-5 border-t-2 border-dashed border-zinc-300" />previous {days} days</div>}
        </div>
        <LineChart cur={p.cur} prev={compare ? p.prev : []} unit={m.unit} days={days} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {D.breakdowns.map((b, bi) => {
          const sh = shares(b.items, `${app}|${b.name}`);
          return (
            <div key={bi} className={card + " p-4"} data-breakdown={bi}>
              <div className="text-sm font-semibold mb-3"><Text p={`data.b${bi}`} d={b.name} dbl /></div>
              {b.items.map((it, j) => {
                const on = filter && filter.b === bi && filter.item === it;
                return (
                  <button key={it} type="button" aria-pressed={!!on} onClick={() => setFilter(on ? null : { b: bi, item: it, share: sh[j] })}
                    className={"relative w-full flex items-center justify-between text-sm px-2 h-8 rounded-lg mb-1 overflow-hidden " + (on ? "ring-2 ring-sky-500" : "hover:bg-zinc-50")}>
                    <span className={"absolute inset-y-0 left-0 rounded-lg " + (on ? "bg-sky-100" : "bg-zinc-100")} style={{ width: `${(sh[j] / sh[0]) * 100}%` }} />
                    <span className="relative truncate">{it}</span>
                    <span className="relative font-semibold">{countM.unit === "number" || countM.unit === "money" ? fmt(countAll * sh[j], countM.unit, true) : `${Math.round(sh[j] * 100)}%`}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
        <LiveFeed events={D.events} items={D.breakdowns.flatMap((b) => b.items)} />
      </div>
    </div>
  );
}

function LiveCount({ label, base }) {
  const c = useDemo();
  const [n, setN] = useState(base);
  useEffect(() => {
    if (c.mode !== "try") return undefined;
    const t = setInterval(() => setN((x) => Math.max(1, x + Math.round((Math.random() - 0.48) * 3))), 3000);
    return () => clearInterval(t);
  }, [c.mode]);
  return <span data-live className="text-sm font-semibold text-emerald-700 inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />{n} <Text p="data.live" d={label || "active now"} dbl /></span>;
}

function LiveFeed({ events, items }) {
  const c = useDemo();
  const make = (k) => ({ id: `${Date.now()}-${k}-${Math.random()}`, text: events[k % events.length].replace(/\{item\}/g, items[(k * 7 + 3) % items.length]), at: Date.now() - k * 97e3 });
  const first = useMemo(() => [0, 1, 2, 3, 4].map(make), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [list, setList] = useState(first);
  const [, tick] = useState(0);
  useEffect(() => {
    if (c.mode !== "try") return undefined;
    let k = 5;
    const t = setInterval(() => { setList((l) => [{ ...make(k++), at: Date.now() }, ...l].slice(0, 7)); }, 6000);
    const r = setInterval(() => tick((x) => x + 1), 20000);
    return () => { clearInterval(t); clearInterval(r); };
  }, [c.mode]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={card + " p-4"} data-feed>
      <div className="text-sm font-semibold mb-3 flex items-center gap-2">Live activity <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /></div>
      {list.map((e) => (
        <div key={e.id} className="flex items-start justify-between gap-3 text-sm py-1.5 border-b border-zinc-100 last:border-0">
          <span className="text-zinc-700">{e.text}</span><span className="text-xs text-zinc-400 shrink-0">{ago((Date.now() - e.at) / 1000)}</span>
        </div>
      ))}
    </div>
  );
}

export function LineChart({ cur, prev = [], unit, days, height = 260 }) {
  const W = 1200, H = height, padL = 56, padB = 26, padT = 12;
  const all = [...cur, ...prev];
  const hi = Math.max(1, ...all), lo = Math.min(...all);
  // values that sit high and close together (uptime 99.6%) get an axis that starts near them, others start at 0
  const base = lo / hi > 0.7 ? Math.max(0, lo - (hi - lo) * 1.5) : 0;
  const max = base + (hi - base) * 1.1;
  const x = (i, n) => padL + (i / Math.max(1, n - 1)) * (W - padL - 8);
  const y = (v) => padT + (1 - (v - base) / (max - base)) * (H - padT - padB);
  const line = (arr) => arr.map((v, i) => `${x(i, arr.length).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const date = (back) => new Date(Date.now() - back * 86400e3).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Chart of the last ${days} days`}>
      {[0, 0.5, 1].map((f) => { const v = base + (hi - base) * f; return <g key={f}><line x1={padL} x2={W - 8} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity="0.1" /><text x={padL - 8} y={y(v) + 4} textAnchor="end" fontSize="13" fill="currentColor" fillOpacity="0.5">{fmt(v, unit, true)}</text></g>; })}
      {prev.length > 1 && <polyline fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="6 6" points={line(prev)} />}
      <polyline fill="none" stroke="#0ea5e9" strokeWidth="2.5" points={line(cur)} />
      {cur.map((v, i) => <circle key={i} cx={x(i, cur.length)} cy={y(v)} r={cur.length <= 31 ? 3 : 0} fill="#0ea5e9"><title>{`${date(cur.length - 1 - i)}: ${fmt(v, unit)}`}</title></circle>)}
      <text x={padL} y={H - 6} fontSize="13" fill="currentColor" fillOpacity="0.5">{date(cur.length - 1)}</text>
      <text x={W - 8} y={H - 6} fontSize="13" fill="currentColor" fillOpacity="0.5" textAnchor="end">Today</text>
    </svg>
  );
}

/** A small chart on the page of one record of a Data dashboard. */
export function RecordTrend({ index = 0 }) {
  const c = useDemo();
  const D = c.bp.data;
  if (!D) return null;
  const m = D.metrics.find((x) => x.unit === "number" || x.unit === "money") || D.metrics[0];
  const sh = [0.32, 0.21, 0.15, 0.11, 0.08, 0.06, 0.04][index % 7];
  const p = period(m, `${c.bp.names.app}|${index}`, 30, sh);
  return (
    <div className={card + " p-4 mb-4"} data-record-trend>
      <div className="flex items-baseline gap-3 mb-1"><span className="text-sm font-semibold">{m.name}, last 30 days</span><span className="text-lg font-extrabold">{fmt(p.value, m.unit)}</span>
        <span className={"text-xs font-semibold " + ((m.good === "down" ? p.change < 0 : p.change > 0) ? "text-emerald-600" : "text-rose-600")}>{fmtChange(p.change, m.unit)}</span></div>
      <LineChart cur={p.cur} prev={p.prev} unit={m.unit} days={30} height={160} />
    </div>
  );
}

export { DAYS };
