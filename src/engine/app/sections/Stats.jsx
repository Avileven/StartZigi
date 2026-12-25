"use client";
// StartZig Language - Stats section v0.3 (numbers)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Stats.jsx
//
// Marketplace provider: earnings, bookings, rating, bookings per listing (when "Dashboard & stats" is on).
// Any other app: how many records, the totals of money and number fields, and a bar per choice
// (the bars come with "Dashboard & stats"). scope mine = only my records.

import { Zone, money, useDemo } from "../kit";
import { roles, val, titleOf, ratingOf, entityOf, mainEntity } from "../runtime.js";

const Tile = ({ label, value }) => <div className="rounded-2xl bg-white border border-zinc-200 p-4"><div className="text-xs text-zinc-500">{label}</div><div className="text-2xl font-extrabold mt-1">{value}</div></div>;
const Bars = ({ title, rows }) => {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="rounded-2xl bg-white border border-zinc-200 p-4 mt-4">
      <div className="text-sm font-semibold mb-3">{title}</div>
      {rows.map(([label, n]) => (
        <div key={label} className="flex items-center gap-3 text-sm mb-1.5"><span className="w-48 truncate">{label}</span><span className="flex-1 h-3 bg-zinc-100 rounded-full"><span className="block h-3 bg-rose-500 rounded-full" style={{ width: `${(n / max) * 100}%` }} /></span><span className="w-8 text-right">{n}</span></div>
      ))}
    </div>
  );
};

export default function Stats({ section }) {
  const c = useDemo();
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  if (c.bp.base === "base.marketplace" && !entity.custom) return c.side === "provider" ? <ProviderStats entity={entity} /> : null;
  return <PlainStats entity={entity} mine={section.scope !== "all"} by={section.by} />;
}

function ProviderStats({ entity }) {
  const c = useDemo();
  const d = c.data;
  const mine = (d.records[entity.id] || []).filter((i) => i.ownerId === c.meId);
  const ids = mine.map((i) => i.id);
  const bookings = d.bookings.filter((b) => ids.includes(b.itemId));
  const earned = bookings.filter((b) => ["confirmed", "completed"].includes(b.status)).reduce((s, b) => s + b.amount, 0);
  const r = ratingOf(d, ids);
  return (
    <Zone f="f.stats" className="mb-6">
      <div className="grid grid-cols-4 gap-4">
        <Tile label="Earned" value={money(earned)} /><Tile label="Bookings" value={bookings.length} />
        <Tile label="Rating" value={r ? r.avg.toFixed(1) + " ★" : "—"} /><Tile label={entity.plural} value={mine.length} />
      </div>
      <Bars title={`Bookings per ${entity.name.toLowerCase()}`} rows={mine.map((i) => [titleOf(entity, i), bookings.filter((b) => b.itemId === i.id).length])} />
    </Zone>
  );
}

function PlainStats({ entity, mine, by }) {
  const c = useDemo();
  const d = c.data;
  const R = roles(entity);
  const me = d.users.find((u) => u.id === c.meId);
  let list = d.records[entity.id] || [];
  if (mine && c.bp.base !== "base.personal" && c.bp.base !== "base.ai") list = list.filter((r) => r.ownerId === c.meId || (R.person && val(r, R.person) === me?.name));
  const sums = entity.fields.filter((f) => f.type === "money" || f.type === "number").slice(0, 2);
  const choice = R.status || R.cat;
  const isStatus = R.status && /status|stage|state|progress/i.test(R.status.name);
  const tiles = [[mine ? `My ${entity.plural.toLowerCase()}` : entity.plural, list.length],
    ...sums.map((f) => [`Total ${f.name.toLowerCase()}`, f.type === "money" ? money(list.reduce((s, r) => s + (Number(val(r, f)) || 0), 0)) : list.reduce((s, r) => s + (Number(val(r, f)) || 0), 0)])];
  if (isStatus) tiles.push([choice.options[choice.options.length - 1], list.filter((r) => val(r, choice) === choice.options[choice.options.length - 1]).length]);
  return (
    <div className="mb-6">
      <div className={"grid gap-4 " + (tiles.length >= 4 ? "grid-cols-4" : tiles.length === 3 ? "grid-cols-3" : "grid-cols-2")}>{tiles.slice(0, 4).map(([l, v]) => <Tile key={l} label={l} value={v} />)}</div>
      {by === "person" && R.person && sums[0] && <Bars title={`${sums[0].name} by ${R.person.name.toLowerCase()}`} rows={[...new Set(list.map((r) => val(r, R.person)).filter(Boolean))].map((p) => [p, list.filter((r) => val(r, R.person) === p).reduce((s, r) => s + (Number(val(r, sums[0])) || 0), 0)])} />}
      {choice && entity.custom && by !== "person" && <Bars title={`By ${choice.name.toLowerCase()}`} rows={choice.options.map((o) => [o, list.filter((r) => val(r, choice) === o).length])} />}
      {choice && !entity.custom && <Zone f="f.stats"><Bars title={`By ${choice.name.toLowerCase()}`} rows={choice.options.map((o) => [o, list.filter((r) => val(r, choice) === o).length])} /></Zone>}
    </div>
  );
}
