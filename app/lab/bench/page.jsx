"use client";
// ============================================================
// FILE DESTINATION: app/lab/bench/page.jsx  (NEW file)
// Created: 2026-12-24
//
// The owner's test page for the demo-building call: the same 10 ideas (from the founder's list of 843),
// run with each way of calling Gemini, to compare seconds, cost and quality side by side.
// Only the owner's emails can run it (the server refuses other models to anyone else).
// Each call is also written to ai_call_log with the name of its variant.
// Quality, from the engine's own check of the answer (no AI):
//   fixes   how many things the engine had to drop, change or add (fewer is better)
//   things / fields / samples / features / plans / FAQ   how much of the demo the answer filled
// ============================================================
import { useState } from "react";
import { buildBlueprintPromptText } from "@/engine/interpret/prompt.js";
import { parseJsonAnswer, readBlueprint } from "@/engine/interpret/interpret.js";
import { streamLLM } from "../streamLLM";

const IDEAS = [
  "A tool that lets users automate workflows between different apps.",
  "A SaaS platform offering HR solutions for small and medium businesses.",
  "An online travel platform that doesn't charge convenience fees.",
  "A marketplace that connects small publishers with advertisers to automate ad sales.",
  "A SaaS marketplace that allows experts to create and sell online courses.",
  "An online design tool that makes it easy to create and collaborate.",
  "An AI-powered resume builder that optimizes resumes for job applications.",
  "An email marketing tool tailored to help creators to grow their audiences.",
  "A subscription-based design service for technology companies and agencies.",
  "A daily deals website that curates discounts on software and digital goods.",
];

const VARIANTS = [
  { id: "A old", label: "A · before 24.12 (3.6 Flash, thinking)", extra: { model: "gemini-3.6-flash" } },
  { id: "B 3.8", label: "B · 3.8 Flash", extra: { model: "gemini-3.8-flash" } },
  { id: "C 3.8 low", label: "C · 3.8 Flash, thinking low", extra: { model: "gemini-3.8-flash", thinking: "low" } },
  { id: "D 3.8 low json", label: "D · today: 3.8 Flash, thinking low, JSON only", extra: { model: "gemini-3.8-flash", thinking: "low", json: true } },
  { id: "E 3.5 lite", label: "E · 3.5 Flash-Lite", extra: { model: "gemini-3.5-flash-lite" } },
  { id: "F 3.1 lite", label: "F · 3.1 Flash-Lite (Google closes it on 7.5.2027)", extra: { model: "gemini-3.1-flash-lite" } },
];

function quality(text) {
  const raw = parseJsonAnswer(text);
  if (!raw) return { read: false };
  const { blueprint: b, log } = readBlueprint(raw);
  const samples = Object.values(b.content || {}).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
  return {
    read: true,
    base: (b.base || "").replace("base.", ""),
    app: b.names && b.names.app,
    fixes: log.length,
    things: (b.entities || []).length,
    fields: (b.entities || []).reduce((n, e) => n + (e.fields || []).length, 0),
    samples,
    features: ((b.features || []).length) + "/" + ((b.offer || []).length),
    plans: ((b.pricing && b.pricing.plans) || []).length,
    faq: ((b.site && b.site.faq) || []).length,
  };
}

const sec = (ms) => (ms == null ? "" : (ms / 1000).toFixed(1));
const usd = (n) => (n == null ? "" : "$" + Number(n).toFixed(4));

export default function BenchPage() {
  const [pick, setPick] = useState(() => new Set(VARIANTS.map((v) => v.id)));
  const [count, setCount] = useState(3);
  const [rows, setRows] = useState([]);
  const [running, setRunning] = useState("");

  async function run() {
    const list = VARIANTS.filter((v) => pick.has(v.id));
    const ideas = IDEAS.slice(0, count);
    setRows([]);
    for (const idea of ideas) {
      for (const v of list) {
        setRunning(`${v.label} — ${idea}`);
        const row = { idea, variant: v.id };
        let text = "";
        try {
          const end = await streamLLM({ prompt: buildBlueprintPromptText(idea), creditType: "sys" }, (t) => { text += t; }, { ...v.extra, variant: v.id });
          Object.assign(row, { model: end.model, seconds: end.ms, first: end.firstMs, tin: end.usage.in, tout: end.usage.out, think: end.usage.thinking, cost: end.cost }, quality(text));
        } catch (e) {
          row.error = (e && e.message) || "failed";
        }
        setRows((r) => [...r, row]);
      }
    }
    setRunning("");
  }

  const byVariant = VARIANTS.filter((v) => rows.some((r) => r.variant === v.id)).map((v) => {
    const ok = rows.filter((r) => r.variant === v.id && !r.error && r.read);
    const all = rows.filter((r) => r.variant === v.id);
    const avg = (k) => (ok.length ? ok.reduce((n, r) => n + Number(r[k] || 0), 0) / ok.length : null);
    return { v, n: all.length, ok: ok.length, seconds: avg("seconds"), first: avg("first"), cost: avg("cost"), think: avg("think"), tout: avg("tout"), fixes: avg("fixes"), samples: avg("samples") };
  });

  const copy = () => {
    const head = ["variant", "idea", "model", "seconds", "first", "tin", "tout", "think", "cost", "read", "base", "app", "fixes", "things", "fields", "samples", "features", "plans", "faq", "error"];
    const tsv = [head.join("\t"), ...rows.map((r) => head.map((h) => (r[h] == null ? "" : String(r[h]).replace(/\s+/g, " "))).join("\t"))].join("\n");
    if (navigator.clipboard) navigator.clipboard.writeText(tsv);
  };

  const box = "rounded-2xl border border-zinc-200 bg-white p-5";
  return (
    <div className="min-h-screen bg-zinc-50 p-8 text-zinc-900">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight mb-1">Gemini test</h1>
        <p className="text-zinc-500 mb-6">The same ideas, built with each way of calling Gemini. Every call costs real money (a few cents).</p>

        <div className={box + " mb-6"}>
          <div className="font-bold mb-3">Ways to call Gemini</div>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {VARIANTS.map((v) => (
              <label key={v.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={pick.has(v.id)} onChange={() => setPick((p) => { const n = new Set(p); n.has(v.id) ? n.delete(v.id) : n.add(v.id); return n; })} />
                {v.label}
              </label>
            ))}
          </div>
          <label className="text-sm flex items-center gap-2">How many ideas
            <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="border border-zinc-300 rounded-lg px-2 py-1">
              {[1, 3, 5, 10].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <span className="text-zinc-500">= {count * pick.size} calls</span>
          </label>
          <div className="flex items-center gap-3 mt-4">
            <button type="button" disabled={!!running || !pick.size} onClick={run} className="rounded-xl bg-zinc-900 text-white font-semibold px-5 h-11 disabled:opacity-50">{running ? "Running…" : "Run"}</button>
            {rows.length > 0 && !running && <button type="button" onClick={copy} className="rounded-xl border border-zinc-300 bg-white font-semibold px-4 h-11">Copy results</button>}
            {running && <span className="text-sm text-zinc-500 truncate">{running}</span>}
          </div>
        </div>

        {byVariant.length > 0 && (
          <div className={box + " mb-6"}>
            <div className="font-bold mb-3">Averages</div>
            <table className="w-full text-sm">
              <thead className="text-left text-zinc-500"><tr><th className="py-2">Way</th><th>Read OK</th><th>Seconds</th><th>First text after</th><th>Thinking tokens</th><th>Answer tokens</th><th>Cost</th><th>Fixes</th><th>Samples</th></tr></thead>
              <tbody>
                {byVariant.map((x) => (
                  <tr key={x.v.id} className="border-t border-zinc-100">
                    <td className="py-2 font-semibold">{x.v.label}</td>
                    <td>{x.ok}/{x.n}</td>
                    <td>{sec(x.seconds)}</td>
                    <td>{sec(x.first)}</td>
                    <td>{x.think == null ? "" : Math.round(x.think)}</td>
                    <td>{x.tout == null ? "" : Math.round(x.tout)}</td>
                    <td>{usd(x.cost)}</td>
                    <td>{x.fixes == null ? "" : x.fixes.toFixed(1)}</td>
                    <td>{x.samples == null ? "" : x.samples.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {rows.length > 0 && (
          <div className={box}>
            <div className="font-bold mb-3">Every call</div>
            <table className="w-full text-xs">
              <thead className="text-left text-zinc-500"><tr><th className="py-2">Way</th><th>Idea</th><th>Seconds</th><th>Cost</th><th>Template</th><th>App</th><th>Fixes</th><th>Things/fields</th><th>Samples</th><th>Features</th><th>Plans</th><th>FAQ</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={"border-t border-zinc-100 " + (r.error || r.read === false ? "text-rose-700" : "")}>
                    <td className="py-1.5 whitespace-nowrap">{r.variant}</td>
                    <td className="max-w-[220px] truncate">{r.idea}</td>
                    {r.error ? <td colSpan={10}>{r.error}</td> : r.read === false ? <td colSpan={10}>The answer could not be read</td> : (
                      <>
                        <td>{sec(r.seconds)}</td><td>{usd(r.cost)}</td><td>{r.base}</td><td>{r.app}</td><td>{r.fixes}</td>
                        <td>{r.things}/{r.fields}</td><td>{r.samples}</td><td>{r.features}</td><td>{r.plans}</td><td>{r.faq}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
