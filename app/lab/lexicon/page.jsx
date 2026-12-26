"use client";
// ============================================================
// FILE DESTINATION: app/lab/lexicon/page.jsx  (NEW file)
// Created: 2026-12-26
//
// The owner's test of the lexicon with the real Gemini (stage 2 of the plan in the project doc).
// One Gemini call per idea, with the new prompt (phrases + one more content block when needed). From the SAME answer the page
// builds three demos and checks how many of the real product's 6 core capabilities each one shows:
//   today    the template only (as before 26.12)
//   stage 1  the template fitted to the idea by the engine alone (the phrases and extra blocks from Gemini are ignored)
//   stage 2  with what Gemini now adds
// Each call goes through the normal lab route, so it is written to ai_call_log (variant "lexicon") and its cost is shown.
// "Download results" saves everything (with Gemini's answers) to a file you can send back for checking.
// ============================================================
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { buildBlueprintPromptText } from "@/engine/interpret/prompt.js";
import { parseJsonAnswer } from "@/engine/interpret/interpret.js";
import { validateBlueprint } from "@/engine/compose/blueprint.js";
import { adaptBlueprint } from "@/engine/compose/adapt.js";
import { newDemo, pagesFor, sidesOf } from "@/engine/app/runtime.js";
import { streamLLM } from "../streamLLM";
import { CASES } from "./cases";

const EXTRA = ["data", "api", "program", "automation", "widget", "publication"];
const BASE_KEY = { "base.data": "data", "base.devtool": "api", "base.program": "program", "base.automation": "automation", "base.widget": "widget", "base.publication": "publication" };

/** What a demo shows: its screens on every side and its features (a record in a list opens its full page). */
function shown(bp) {
  const d = newDemo({ blueprint: bp, log: [], idea: "" });
  const s = new Set(d.parts);
  const tabs = new Set();
  for (const side of sidesOf(bp)) for (const p of pagesFor(d, side)) { tabs.add(p.name); for (const x of p.sections) s.add(x.type === "feature" ? x.feature : x.type); }
  if (s.has("collection") || s.has("board")) s.add("detail");
  return { s, tabs: [...tabs] };
}

function score(raw, c) {
  const copy = () => JSON.parse(JSON.stringify(raw));
  const today = validateBlueprint(copy()).blueprint;
  const plain = copy(); delete plain.phrases;
  for (const k of EXTRA) if (BASE_KEY[today.base] !== k) delete plain[k];
  const s1 = adaptBlueprint(plain, { idea: c.idea }).blueprint;
  const s2 = adaptBlueprint(copy(), { idea: c.idea }).blueprint;
  const out = {};
  for (const [k, bp] of [["today", today], ["s1", s1], ["s2", s2]]) {
    const { s, tabs } = shown(bp);
    out[k] = { n: c.caps.filter(([, part]) => part !== "GAP" && s.has(part)).length, tabs };
  }
  out.base = today.base.replace("base.", "");
  out.app = today.names.app;
  out.phrases = (s2.adapt && s2.adapt.phrases) || [];
  out.extra = EXTRA.filter((k) => BASE_KEY[today.base] !== k && raw[k] && typeof raw[k] === "object" && Object.keys(raw[k]).length);
  out.added = (s2.adapt && s2.adapt.added) || [];
  out.missed = c.caps.filter(([, part]) => !(part !== "GAP" && shown(s2).s.has(part))).map(([cap]) => cap);
  return out;
}

const usd = (n) => "$" + Number(n || 0).toFixed(4);

export default function LexiconTest() {
  const [owner, setOwner] = useState(null);
  const [count, setCount] = useState(20);
  const [rows, setRows] = useState([]);
  const [running, setRunning] = useState("");
  const stop = useRef(false);

  useEffect(() => {
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      const token = (s && s.session && s.session.access_token) || "";
      if (!token) { setOwner(false); return; }
      const res = await fetch("/api/ai-usage", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      setOwner(res.ok);
    })();
  }, []);

  async function run() {
    stop.current = false;
    setRows([]);
    for (const c of CASES.slice(0, count)) {
      if (stop.current) break;
      setRunning(c.name);
      const row = { name: c.name, idea: c.idea, fresh: c.fresh };
      let text = "";
      try {
        const end = await streamLLM({ prompt: buildBlueprintPromptText(c.idea), creditType: "sys" }, (t) => { text += t; }, { variant: "lexicon" });
        Object.assign(row, { seconds: end.ms / 1000, cost: end.cost, answer: text });
        const raw = parseJsonAnswer(text);
        if (!raw) row.error = "The answer could not be read";
        else Object.assign(row, score(raw, c));
      } catch (e) { row.error = (e && e.message) || "failed"; row.answer = text; }
      setRows((r) => [...r, row]);
    }
    setRunning("");
  }

  function download() {
    const blob = new Blob([JSON.stringify({ when: new Date().toISOString(), rows }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `lexicon-test-${new Date().toISOString().slice(0, 16).replace(":", "-")}.json`; a.click();
  }

  const done = rows.filter((r) => !r.error);
  const pct = (k, list) => { const l = list.filter((r) => !r.error); return l.length ? Math.round((l.reduce((n, r) => n + r[k].n, 0) / (l.length * 6)) * 100) + "%" : "-"; };
  const cost = rows.reduce((n, r) => n + (r.cost || 0), 0);
  const box = "rounded-2xl border border-zinc-200 bg-white p-5";

  if (owner === null) return <div className="p-8">Loading…</div>;
  if (!owner) return <div className="p-8">Sign in with your owner account to see this page.</div>;
  return (
    <div className="min-h-screen bg-zinc-50 p-8 text-zinc-900 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Lexicon test with the real Gemini</h1>
        <p className="text-zinc-600 mt-1">One Gemini call per idea. Each demo is checked against 6 core capabilities of the real product. 12 of the 20 ideas were never seen when the lexicon was written.</p>
      </div>
      <div className={box + " flex items-center gap-3 flex-wrap"}>
        <label className="flex items-center gap-2">Ideas <input type="number" min={1} max={CASES.length} value={count} onChange={(e) => setCount(Math.max(1, Math.min(CASES.length, Number(e.target.value) || 1)))} className="w-20 rounded border px-2 py-1" /></label>
        <button type="button" disabled={!!running} onClick={run} className="rounded-xl bg-zinc-900 text-white px-4 py-2 font-semibold disabled:opacity-50">Run</button>
        {running && <button type="button" onClick={() => { stop.current = true; }} className="rounded-xl border px-4 py-2">Stop after this one</button>}
        {rows.length > 0 && !running && <button type="button" onClick={download} className="rounded-xl border px-4 py-2">Download results</button>}
        <span className="text-zinc-600">{running ? `Running: ${running} (${rows.length + 1} of ${count})` : rows.length ? `${rows.length} done` : ""}</span>
      </div>
      {rows.length > 0 && (
        <div className={box + " grid grid-cols-2 md:grid-cols-5 gap-4"}>
          <div><div className="text-sm text-zinc-500">Today</div><div className="text-2xl font-bold">{pct("today", rows)}</div></div>
          <div><div className="text-sm text-zinc-500">Stage 1 (engine only)</div><div className="text-2xl font-bold">{pct("s1", rows)}</div></div>
          <div><div className="text-sm text-zinc-500">Stage 2 (with Gemini)</div><div className="text-2xl font-bold">{pct("s2", rows)}</div></div>
          <div><div className="text-sm text-zinc-500">New ideas only: today → stage 2</div><div className="text-2xl font-bold">{pct("today", rows.filter((r) => r.fresh))} → {pct("s2", rows.filter((r) => r.fresh))}</div></div>
          <div><div className="text-sm text-zinc-500">Cost so far</div><div className="text-2xl font-bold">{usd(cost)}</div></div>
        </div>
      )}
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={i} className={box}>
            <div className="flex flex-wrap items-baseline gap-3">
              <div className="font-bold">{r.name}</div>{r.fresh && <span className="text-xs rounded-full bg-amber-100 px-2 py-0.5">new</span>}
              <div className="text-sm text-zinc-500">{r.idea}</div>
            </div>
            {r.error ? <div className="text-rose-700 mt-2">{r.error}</div> : (
              <div className="mt-2 text-sm space-y-1">
                <div><b>{r.app}</b> · template {r.base} · today {r.today.n}/6 · stage 1 {r.s1.n}/6 · <b>stage 2 {r.s2.n}/6</b> · {r.seconds.toFixed(1)} s · {usd(r.cost)}</div>
                <div>Phrases: {r.phrases.map((p) => `${p.id}${p.words ? ` ("${p.words}")` : ""}`).join(", ") || "none"}{r.extra.length ? ` · extra content: ${r.extra.join(", ")}` : ""}</div>
                <div>Tabs: {r.s2.tabs.join(" · ")}</div>
                <div className="text-zinc-500">Added: {r.added.map((a) => `${a.part} (${a.why})`).join("; ") || "nothing"}</div>
                {r.missed.length > 0 && <div className="text-zinc-500">Still missing: {r.missed.join("; ")}</div>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
