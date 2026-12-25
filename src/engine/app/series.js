// @ts-check
// StartZig Language - Numbers for the Data dashboard v0.1
// Created: 2026-12-25
// Target path in the project: src/engine/app/series.js
//
// Units: number and money are added up over a period; percent, time (seconds) and level (a measured value such as
// response time, followers or a price) are averaged.
// The AI gives only names and a normal day's value for each metric (blueprint "data"). The numbers of the
// demo are made here: 90 days per metric, with a trend, a weekly rhythm and small noise. They come out the
// same on every load (seeded by the metric name), so the demo never jumps.

export const DAYS = 90;

/** @param {string} s */
function seedOf(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** @param {number} a */
function rng(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * 90 daily values of one metric, oldest first.
 * @param {{ name: string, unit: string, good: string, typical: number }} m
 * @param {string} app the app name (two apps with the same metric get different numbers)
 */
export function daily(m, app = '') {
  const r = rng(seedOf(`${app}|${m.name}`));
  const growth = 0.15 + r() * 0.25;                       // 15-40% over the 90 days
  const dir = m.good === 'down' ? -0.6 : 1;               // a "lower is better" metric drifts down a little
  const weekly = m.unit === 'percent' || m.unit === 'time' || m.unit === 'level' ? 0.04 : 0.16;
  const out = [];
  let drift = 0;
  for (let i = 0; i < DAYS; i++) {
    const t = i / (DAYS - 1);
    drift = drift * 0.8 + (r() - 0.5) * 0.06;
    const day = (i + 3) % 7;                               // 5, 6 = weekend
    const wk = day >= 5 ? 1 - weekly : 1 + weekly * 0.3;
    const noise = 1 + (r() - 0.5) * 0.12 + drift;
    let v = m.typical * (1 + dir * growth * (t - 0.6)) * wk * noise;
    if (m.unit === 'percent' && m.typical > 90) {
      // a rate near 100% (uptime, delivery) moves in its small gap to 100, not by percents of itself
      const gap = (100 - m.typical) * (1 + (noise - 1) * 4 - dir * growth * (t - 0.6));
      v = 100 - Math.max(0.01, gap);
    }
    if (m.unit === 'percent') v = Math.min(99.99, Math.max(0.5, v));
    out.push(Math.max(0, v));
  }
  return out;
}

/** Sum for counts and money, average for rates and durations. @param {string} unit @param {number[]} vals */
export function total(unit, vals) {
  if (!vals.length) return 0;
  const s = vals.reduce((a, b) => a + b, 0);
  return unit === 'percent' || unit === 'time' || unit === 'level' ? s / vals.length : s;
}

/**
 * The value of a metric over the last `days` days and the period before it.
 * @param {any} m @param {string} app @param {number} days @param {number} [share] 0-1 when a breakdown item filters the page
 */
export function period(m, app, days, share = 1) {
  const d = daily(m, app);
  const scale = m.unit === 'percent' || m.unit === 'time' || m.unit === 'level' ? 1 : share;
  const cur = d.slice(DAYS - days).map((v) => v * scale);
  const prev = d.slice(Math.max(0, DAYS - 2 * days), DAYS - days).map((v) => v * scale);
  const a = total(m.unit, cur), b = total(m.unit, prev);
  const change = m.unit === 'percent' ? a - b : b ? ((a - b) / b) * 100 : 0;
  return { cur, prev, value: a, before: b, change };
}

/** Shares of the items of a breakdown, largest first, adding up to 1. @param {string[]} items @param {string} key */
export function shares(items, key) {
  const r = rng(seedOf(key));
  const w = items.map((_, i) => 1 / Math.pow(i + 1, 0.9 + r() * 0.5)).sort((a, b) => b - a);
  const s = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / s);
}

/** @param {number} v @param {string} unit @param {boolean} [short] */
export function fmt(v, unit, short = false) {
  if (unit === 'percent') return v > 99 ? `${v.toFixed(2)}%` : `${v.toFixed(1)}%`;
  if (unit === 'time') { const s = Math.round(v); return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`; }
  const k = (x) => (x >= 1e6 ? `${(x / 1e6).toFixed(1)}M` : x >= 1e4 ? `${(x / 1e3).toFixed(1)}K` : Math.round(x).toLocaleString('en-US'));
  if (unit === 'money') return short ? `$${k(v)}` : `$${Math.round(v).toLocaleString('en-US')}`;
  return short ? k(v) : Math.round(v).toLocaleString('en-US');
}

/** The change as people read it. @param {number} ch @param {string} unit */
export function fmtChange(ch, unit) {
  const sign = ch > 0 ? '+' : ch < 0 ? '−' : '';
  return unit === 'percent' ? `${sign}${Math.abs(ch).toFixed(1)} pts` : `${sign}${Math.abs(ch).toFixed(1)}%`;
}

/** A normal day's value when the AI gave none. @param {string} unit */
export const typicalFor = (unit) => ({ money: 1200, percent: 35, time: 110 }[unit] || 400);
