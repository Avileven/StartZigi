"use client";
// StartZig Language - Device section v0.3 (phase 5)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Device.jsx
//
// Readings from a device, simulated: connect it, watch the numbers move every second on a live chart,
// set a limit, and get a notification when a reading goes over it. The readings are the number fields
// of the entity when there are any, otherwise heart rate, temperature and battery.

import { useEffect, useRef, useState } from "react";
import { Bluetooth, BellRing } from "lucide-react";
import { useDemo } from "../kit";
import { Btn } from "./ui";
import { entityOf } from "../runtime.js";

const DEFAULT = [{ name: "Heart rate", unit: "bpm", base: 72, spread: 9 }, { name: "Temperature", unit: "°C", base: 36.7, spread: 0.4 }, { name: "Battery", unit: "%", base: 86, spread: 1 }];

export default function Device({ section, page }) {
  const c = useDemo();
  const entity = section.entity ? entityOf(c.bp, section.entity) : null;
  const metrics = (entity && entity.fields.filter((f) => f.type === "number").slice(0, 3).map((f) => ({ name: f.name, unit: "", base: 50, spread: 8 }))) || [];
  const list = metrics.length ? metrics : DEFAULT;
  const key = `dev.${page.id}`;
  const st = (c.data.devices || {})[key] || { connected: false, limits: {} };
  const save = (patch) => c.act((d) => { d.devices = d.devices || {}; d.devices[key] = { ...st, ...patch }; });
  const [series, setSeries] = useState(() => list.map((m) => Array.from({ length: 30 }, (_, i) => +(m.base + Math.sin(i / 3) * m.spread * 0.4).toFixed(1))));
  const [alerts, setAlerts] = useState([]);
  const told = useRef({});
  const [pairing, setPairing] = useState(false);

  useEffect(() => {
    if (!st.connected) return undefined;
    const t = setInterval(() => {
      setSeries((s) => s.map((arr, k) => {
        const m = list[k]; const last = arr[arr.length - 1];
        const next = +(Math.max(0, last + (Math.random() - 0.5) * m.spread * 0.6 + (m.base - last) * 0.15)).toFixed(1);
        const lim = st.limits[m.name];
        if (lim !== undefined && lim !== "" && next > Number(lim) && !told.current[m.name]) {
          told.current[m.name] = true;
          setAlerts((a) => [`${m.name} went over ${lim}${m.unit ? " " + m.unit : ""}: ${next}`, ...a].slice(0, 5));
          c.act((d, tt) => tt.notify(tt.me, "task", `${m.name} is ${next}${m.unit ? " " + m.unit : ""}, over your limit`, { page: page.id }, `${m.name} alert`, undefined, true));
        }
        return [...arr.slice(1), next];
      }));
    }, 1000);
    return () => clearInterval(t);
  }, [st.connected, JSON.stringify(st.limits)]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!st.connected) {
    return (
      <div className="mb-6 rounded-2xl border border-zinc-200 bg-white p-10 text-center" data-device>
        <Bluetooth size={36} className="mx-auto text-sky-600" />
        <div className="text-xl font-extrabold mt-3">{pairing ? "Looking for your device…" : "Connect your device"}</div>
        <div className="text-sm text-zinc-500 mt-1">A demo device sends readings every second.</div>
        <Btn className="mt-5" disabled={pairing} onClick={() => { setPairing(true); setTimeout(() => { setPairing(false); save({ connected: true }); }, 1200); }}>{pairing ? "Connecting…" : "Connect"}</Btn>
      </div>
    );
  }
  return (
    <div className="mb-6" data-device>
      <div className="flex items-center justify-between mb-3"><span className="text-sm text-emerald-700 font-semibold flex items-center gap-1"><Bluetooth size={14} />Connected · live</span><Btn kind="ghost" onClick={() => save({ connected: false })}>Disconnect</Btn></div>
      <div className="grid grid-cols-3 gap-4">
        {list.map((m, k) => {
          const arr = series[k]; const last = arr[arr.length - 1]; const min = Math.min(...arr), max = Math.max(...arr); const span = max - min || 1;
          const pts = arr.map((v, i) => `${(i / (arr.length - 1)) * 200},${60 - ((v - min) / span) * 56 - 2}`).join(" ");
          return (
            <div key={m.name} className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="text-xs text-zinc-500">{m.name}</div>
              <div className="text-3xl font-extrabold" data-reading={m.name}>{last}<span className="text-sm font-normal text-zinc-500"> {m.unit}</span></div>
              <svg viewBox="0 0 200 60" className="w-full h-14 mt-2"><polyline points={pts} fill="none" stroke="#e11d48" strokeWidth="2" /></svg>
              <label className="flex items-center gap-2 text-xs text-zinc-500 mt-2"><BellRing size={12} />Alert over<input aria-label={`Limit for ${m.name}`} value={st.limits[m.name] ?? ""} onChange={(e) => { told.current[m.name] = false; save({ limits: { ...st.limits, [m.name]: e.target.value.replace(/[^\d.]/g, "") } }); }} className="w-16 h-7 rounded border border-zinc-200 px-1" /></label>
            </div>
          );
        })}
      </div>
      {alerts.length > 0 && <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 space-y-1" data-alerts>{alerts.map((a, i) => <div key={i}>⚠ {a}</div>)}</div>}
    </div>
  );
}
