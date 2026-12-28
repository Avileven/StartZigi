// ============================================================
// FILE DESTINATION: app/lab/compare/page.jsx  (NEW file)
// Created: 2026-12-27. Changed 2026-12-27 evening: "Same app" – the AI gets exactly what our engine built (screens, data, features,
// Changed 2026-12-28: 'Lite: our whole way' button (build, request and screens on Lite 3.1).
// Changed 2026-12-28: 'Lite 3.1 on 20 ideas' button (ideas with stories written beforehand).
// Changed 2026-12-28: 'Cheap model' button: our build with 3 models side by side (cost, time, what it understood).
// Changed 2026-12-28: a screen request also sends the demo records, like the Studio does (screens are now plans of our blocks).
// working editing, two roles, orders between them, saving) and builds the same; cost and time are measured.
//
// Owner page: our way against building with the AI directly, on 5 fresh ideas (founder, 27.12: "show that our app reaches results
// no worse than the AI directly, much faster and much cheaper – also for a second request").
// Same model (gemini-3.8-flash) both ways. For each idea:
//   ours    one Blueprint call → the engine builds the demo; then one feature request (+ a screen call if the AI must build one)
//   direct  the AI writes the whole demo as one HTML file – twice, to see if it comes out the same; then it gets that file and
//           the same feature request and answers only the changes (SEARCH/REPLACE blocks, like code tools do)
// Cost and time of every call are measured (and written to ai_call_log). "Download results" gives a file with everything,
// including the direct demos, for the story check (stories written before: story100/holdout_stories.locked.json).
// ============================================================
"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { buildBlueprintPromptText } from "@/engine/interpret/prompt.js";
import { parseJsonAnswer, readBlueprint } from "@/engine/interpret/interpret.js";
import { newDemo, pagesFor, offered } from "@/engine/app/runtime.js";
import { demoSummary } from "@/engine/compose/recipe.js";
import { screenData } from "@/engine/compose/screen.js";
import { FEATURES, levelOf, blurbOf, getPart } from "@/engine/library/library.js";
import { getSection } from "@/engine/library/sections.js";
import { sidesOf, roleName, titleOf } from "@/engine/app/runtime.js";
import { streamLLM } from "../streamLLM";

const IDEAS = [
  { name: "Upvoty", idea: "A SaaS for gathering and managing user feedback with an upvoting and comment system.", ask: "Add a public roadmap page my customers can see" },
  { name: "Jour Cards", idea: "Buy and exchange digital gift cards with crypto.", ask: "Add seller ratings and a ranking of the best sellers" },
  { name: "Fimvory", idea: "An app that turns daily tasks into quests with XP, streaks and rewards.", ask: "Add a leaderboard with my friends" },
  { name: "Inframail LLC", idea: "Send high volume cold emails at scale with many mailboxes.", ask: "Add a warm-up calendar for each mailbox" },
  { name: "KAE KING Studio", idea: "Turns a short phone vocal into a song and a music video.", ask: "Add a player to listen to my song and a share button" },
];

const DIRECT = (idea) => `Build a clickable demo of a web app for this startup idea:
"${idea}"

Answer with ONE complete HTML document and nothing else (no markdown fences).
- Plain HTML, CSS and JavaScript in that one file. No external files, libraries, fonts, images or web addresses.
- Several screens with a menu to move between them, realistic sample data for THIS idea, and buttons that really work
  (add, edit, filter, buy, book – whatever the idea needs). If the idea has two kinds of users, show both sides.
- English. Modern, clean design. At most 40,000 characters.`;

const EDIT = (html, ask) => `Here is a demo web app (one HTML file):

${html}

The person asked: "${ask}"

Change the file to add exactly that. Answer ONLY with the changes, as one or more blocks in this form (nothing else):
<<<<<<< SEARCH
(exact lines from the current file)
=======
(the new lines)
>>>>>>> REPLACE
Keep everything that works as it is.`;

// ---- same app (27.12 evening, founder: "tomato against tomato"): the AI gets exactly what our engine built and builds the same ----
function specOf(d) {
  const bp = d.blueprint; const L = [];
  L.push(`App name: ${bp.names.app}. Idea: ${d.idea}`);
  L.push(`Roles: ${sidesOf(bp).map((s) => roleName(bp, s)).join(" and ")}.`);
  for (const side of sidesOf(bp)) {
    L.push(`\nScreens of the ${roleName(bp, side)}:`);
    for (const p of pagesFor(d, side)) L.push(`- ${p.name}: ${p.sections.map((x) => x.type === "feature" ? (getPart(x.feature) || {}).name || x.feature : ((getSection(x.type) || {}).name || x.type) + (x.entity ? ` (${(bp.entities.find((e) => e.id === x.entity) || {}).plural || ""})` : "")).join("; ")}`);
  }
  L.push("\nData (with these sample records):");
  for (const e of bp.entities.filter((x) => x.id !== "run")) {
    L.push(`- ${e.plural}: fields ${e.fields.map((f) => `${f.name} (${f.type}${f.options ? ": " + f.options.join("/") : ""})`).join(", ")}`);
    for (const r of (d.data.records[e.id] || []).slice(0, 4)) L.push(`    • ${e.fields.slice(0, 5).map((f) => `${f.name}: ${r.v[f.id] ?? ""}`).join(" | ")}`);
  }
  L.push(`\nFeatures that work: ${d.parts.map((id) => (getPart(id) || {}).name).filter(Boolean).join(", ")}.`);
  return L.join("\n");
}
const SAME = (spec) => `Build this web app demo exactly as described. Same screens, same data, same features.

${spec}

It must really work, like a product:
- Every text on screen (titles, labels, button words) can be edited in place (double-click, type, Enter).
- Records can be added, edited and deleted with a form; lists can be searched and filtered.
- A switch at the top moves between the roles; each role sees its own screens.
- What one role does reaches the other (an order, booking or request shows on the other side, with approve or decline, and a
  notification).
- Everything is kept after a page reload (localStorage).

Answer with ONE complete HTML document and nothing else (no markdown fences). Plain HTML, CSS and JavaScript in that file.
No external files, libraries, fonts, images or web addresses. English. Modern, clean design.`;
const SAME_IDEAS = ["Upvoty", "Fimvory", "KAE KING Studio"];

const strip = (t) => String(t || "").replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/, "").trim();
function applyEdits(html, text) {
  const blocks = [...String(text).matchAll(/<<<<<<< SEARCH\n([\s\S]*?)\n=======\n([\s\S]*?)\n>>>>>>> REPLACE/g)];
  let out = html, ok = 0, miss = 0;
  for (const [, a, b] of blocks) { if (out.includes(a)) { out = out.replace(a, b); ok++; } else miss++; }
  return { html: out, blocks: blocks.length, ok, miss };
}
const usd = (n) => "$" + Number(n || 0).toFixed(4);
async function authHeader() { try { const { data } = await supabase.auth.getSession(); const t = data && data.session && data.session.access_token; return t ? { Authorization: `Bearer ${t}` } : {}; } catch { return {}; } }
async function call(prompt, variant, plain) {
  let text = ""; const t0 = Date.now();
  const end = await streamLLM({ prompt, creditType: "sys" }, (t) => { text += t; }, plain ? { variant, model: "gemini-3.8-flash", thinking: "low", json: false } : { variant });
  return { text, cost: end.cost || 0, seconds: (end.ms || Date.now() - t0) / 1000 };
}
async function post(url, body) {
  const t0 = Date.now();
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  return { ...j, seconds: (Date.now() - t0) / 1000, ok: res.ok };
}

export default function Compare() {
  const [me, setMe] = useState(null);
  const [rows, setRows] = useState([]);
  const [running, setRunning] = useState(false);
  const [now, setNow] = useState("");
  // the owner only (same check as the lexicon test page)
  useEffect(() => { (async () => { const h = await authHeader(); if (!h.Authorization) { setMe(false); return; } const r = await fetch("/api/ai-usage", { headers: h, cache: "no-store" }); setMe(r.ok); })(); }, []);
  const put = (i, part) => setRows((r) => { const n = [...r]; n[i] = { ...n[i], ...part }; return n; });

  async function run() {
    setRunning(true); setRows(IDEAS.map((x) => ({ name: x.name })));
    for (let i = 0; i < IDEAS.length; i++) {
      const x = IDEAS[i];
      try {
        // ---- ours ----
        setNow(`${x.name}: our build`);
        const b = await call(buildBlueprintPromptText(x.idea), "compare-ours");
        const raw = parseJsonAnswer(b.text);
        const built = readBlueprint(raw, x.idea);
        const d = newDemo({ ...built, idea: x.idea });
        const ready = FEATURES.filter((p) => levelOf(p.id, d.base) === "advanced" && offered(d, p.id) && !d.parts.includes(p.id)).map((p) => ({ id: p.id, name: p.name, blurb: blurbOf(p.id, d.base) }));
        setNow(`${x.name}: our feature request`);
        const rq = await post("/api/feature-request", { text: x.ask, summary: demoSummary(d, pagesFor(d, "customer")), ready });
        let screenCost = 0, screenSec = 0, screens = [];
        for (const p of (rq.parts || []).filter((q) => q.kind === "screen")) {
          setNow(`${x.name}: our new screen "${p.screen.name}"`);
          const sc = await post("/api/feature-screen", { spec: p.screen, summary: demoSummary(d, pagesFor(d, "customer")), data: screenData(d, {}) });
          screenCost += sc.cost || 0; screenSec += sc.seconds; screens.push({ name: p.screen.name, html: sc.html || "" });
        }
        put(i, { ours: { build: { cost: b.cost, seconds: b.seconds }, answer: b.text, request: { cost: rq.cost || 0, seconds: rq.seconds, parts: rq.parts || [] }, screens: { cost: screenCost, seconds: screenSec, list: screens } } });
        // ---- direct, twice ----
        setNow(`${x.name}: direct build 1`);
        const d1 = await call(DIRECT(x.idea), "compare-direct", true);
        setNow(`${x.name}: direct build 2`);
        const d2 = await call(DIRECT(x.idea), "compare-direct", true);
        const html1 = strip(d1.text);
        setNow(`${x.name}: direct feature request`);
        const e = await call(EDIT(html1, x.ask), "compare-direct-edit", true);
        const applied = applyEdits(html1, e.text);
        put(i, { direct: { build1: { cost: d1.cost, seconds: d1.seconds, chars: html1.length, html: html1 }, build2: { cost: d2.cost, seconds: d2.seconds, chars: strip(d2.text).length, html: strip(d2.text) },
          edit: { cost: e.cost, seconds: e.seconds, blocks: applied.blocks, applied: applied.ok, missed: applied.miss, answer: e.text, html: applied.html } } });
      } catch (err) { put(i, { error: String(err && err.message || err) }); }
    }
    setNow(""); setRunning(false);
  }
  // 28.12: the whole of our way on Lite 3.1: build, feature request and screens (same 5 ideas and requests as the comparison)
  async function runLiteAll() {
    const LITE = "gemini-3.1-flash-lite";
    setRunning(true); setRows(IDEAS.map((x) => ({ name: x.name, lite: true })));
    for (let i = 0; i < IDEAS.length; i++) {
      const x = IDEAS[i];
      try {
        setNow(`${x.name}: Lite build`);
        let text = ""; const t0 = Date.now();
        const end = await streamLLM({ prompt: buildBlueprintPromptText(x.idea), creditType: "sys" }, (t) => { text += t; }, { variant: "compare-lite-all", model: LITE });
        const b = { text, cost: end.cost || 0, seconds: (end.ms || Date.now() - t0) / 1000 };
        const d = newDemo({ ...readBlueprint(parseJsonAnswer(b.text), x.idea), idea: x.idea });
        const ready = FEATURES.filter((p) => levelOf(p.id, d.base) === "advanced" && offered(d, p.id) && !d.parts.includes(p.id)).map((p) => ({ id: p.id, name: p.name, blurb: blurbOf(p.id, d.base) }));
        setNow(`${x.name}: Lite feature request`);
        const rq = await post("/api/feature-request", { text: x.ask, summary: demoSummary(d, pagesFor(d, "customer")), ready, model: LITE });
        let screenCost = 0, screenSec = 0; const screens = [];
        for (const p of (rq.parts || []).filter((q) => q.kind === "screen" && q.screen)) {
          setNow(`${x.name}: Lite screen "${p.screen.name}"`);
          const sc = await post("/api/feature-screen", { spec: p.screen, summary: demoSummary(d, pagesFor(d, "customer")), data: screenData(d, {}), model: LITE });
          screenCost += sc.cost || 0; screenSec += sc.seconds; screens.push({ name: p.screen.name, html: sc.html || "", error: sc.error || "" });
        }
        put(i, { ours: { build: { cost: b.cost, seconds: b.seconds }, answer: b.text, app: d.blueprint.names.app, request: { cost: rq.cost || 0, seconds: rq.seconds, parts: rq.parts || [], use: rq.use || null }, screens: { cost: screenCost, seconds: screenSec, list: screens } } });
      } catch (err) { put(i, { error: String(err && err.message || err) }); }
    }
    setNow(""); setRunning(false);
  }
  async function runSame() {
    setRunning(true); const list = IDEAS.filter((x) => SAME_IDEAS.includes(x.name)); setRows(list.map((x) => ({ name: x.name, same: true })));
    for (let i = 0; i < list.length; i++) {
      const x = list[i];
      try {
        setNow(`${x.name}: our build`);
        const b = await call(buildBlueprintPromptText(x.idea), "same-ours");
        const d = newDemo({ ...readBlueprint(parseJsonAnswer(b.text), x.idea), idea: x.idea });
        const spec = specOf(d);
        put(i, { ours: { build: { cost: b.cost, seconds: b.seconds }, answer: b.text, request: { cost: 0, seconds: 0, parts: [] }, screens: { cost: 0, seconds: 0, list: [] } }, spec });
        setNow(`${x.name}: the AI builds the same app`);
        const s1 = await call(SAME(spec), "same-direct", true);
        const html1 = strip(s1.text);
        put(i, { direct: { build1: { cost: s1.cost, seconds: s1.seconds, chars: html1.length, html: html1 }, build2: { cost: 0, seconds: 0, chars: 0, html: "" }, edit: { cost: 0, seconds: 0, blocks: 0, applied: 0, missed: 0, answer: "", html: "" } } });
      } catch (err) { put(i, { error: String(err && err.message || err) }); }
    }
    setNow(""); setRunning(false);
  }
  // 28.12: can a cheaper model understand the idea as well? Our build only, 5 ideas x 3 models; answers kept for checking.
  const MODELS = [["gemini-3.8-flash", "today"], ["gemini-3.5-flash-lite", "lite 3.5"], ["gemini-3.1-flash-lite", "lite 3.1"]];
  async function runModels() {
    setRunning(true); setRows(IDEAS.map((x) => ({ name: x.name, models: {} })));
    for (let i = 0; i < IDEAS.length; i++) {
      const x = IDEAS[i]; const got = {};
      for (const [m, label] of MODELS) {
        setNow(`${x.name}: ${label}`);
        try {
          let text = ""; const t0 = Date.now();
          const end = await streamLLM({ prompt: buildBlueprintPromptText(x.idea), creditType: "sys" }, (t) => { text += t; }, m === "gemini-3.8-flash" ? { variant: "compare-model" } : { variant: "compare-model", model: m });
          let info = { ok: false };
          try {
            const built = readBlueprint(parseJsonAnswer(text), x.idea); const d = newDemo({ ...built, idea: x.idea }); const bp = d.blueprint;
            const recs = Object.values(d.data.records || {}).reduce((n, l) => n + (Array.isArray(l) ? l.length : 0), 0);
            info = { ok: true, app: bp.names.app, base: d.base, sides: sidesOf(bp).map((sd) => roleName(bp, sd)), things: bp.entities.map((e) => e.plural || e.name), records: recs };
          } catch (e) { info = { ok: false, error: String(e.message || e).slice(0, 120) }; }
          got[label] = { cost: end.cost || 0, seconds: (end.ms || Date.now() - t0) / 1000, chars: text.length, answer: text, ...info };
        } catch (e) { got[label] = { error: String(e.message || e).slice(0, 160) }; }
        put(i, { models: { ...got } });
      }
    }
    setNow(""); setRunning(false);
  }
  // 28.12: Lite 3.1 on 20 ideas whose story was written beforehand (the story check runs on the answers afterwards)
  const STORY20 = [{"name": "Hotjar", "idea": "An analytics tool that helps businesses understand user behavior."}, {"name": "Fomo", "idea": "A tool that boosts website conversions by showing visitors what other customers are buying."}, {"name": "ScrapeGraphAI", "idea": "AI Scraping all in one API"}, {"name": "Bluetick", "idea": "An email tool that automates the process of following up with recipients."}, {"name": "Userlist", "idea": "A SaaS tool that helps companies personalize customer messaging."}, {"name": "Edusign", "idea": "A platform for managing educational attendance sheets and document signatures."}, {"name": "Blender Market", "idea": "The indie market for Blender creators"}, {"name": "Examine.com", "idea": "A subscription-based website providing scientifically researched nutrition information."}, {"name": "Indexsy", "idea": "SEO services"}, {"name": "HeyGen", "idea": "A video-creation tool that lets users create talking avatars using AI."}, {"name": "Canny", "idea": "A tool for businesses to gather, organize, and act on user feedback."}, {"name": "Teachable", "idea": "A SaaS marketplace that allows experts to create and sell online courses."}, {"name": "Lunch Money", "idea": "A simple budgeting tool with multi-currency support."}, {"name": "Chili Piper", "idea": "A platform that helps sales teams qualify, route, and schedule meetings with leads"}, {"name": "ConvertKit", "idea": "An email marketing tool tailored to help creators to grow their audiences."}, {"name": "Starter Story", "idea": "A website showcasing interviews with entrepreneurs about their startup journeys."}, {"name": "Really Remote", "idea": "Directory of verified remote jobs"}, {"name": "Artificial Mind Engine", "idea": "Adds stateful memory to stateless LLMs"}, {"name": "/dev/null", "idea": "A social network for devs"}, {"name": "Upvoty", "idea": "A SaaS tool that streamlines gathering and managing user feedback."}];
  async function runLite20() {
    setRunning(true); setRows(STORY20.map((x) => ({ name: x.name, models: {} })));
    for (let i = 0; i < STORY20.length; i++) {
      const x = STORY20[i]; setNow(`${x.name}: lite 3.1 (${i + 1}/20)`);
      try {
        let text = ""; const t0 = Date.now();
        const end = await streamLLM({ prompt: buildBlueprintPromptText(x.idea), creditType: "sys" }, (t) => { text += t; }, { variant: "compare-lite20", model: "gemini-3.1-flash-lite" });
        let info = { ok: false };
        try { const built = readBlueprint(parseJsonAnswer(text), x.idea); const d = newDemo({ ...built, idea: x.idea }); const bp = d.blueprint;
          info = { ok: true, app: bp.names.app, base: d.base, sides: sidesOf(bp).map((sd) => roleName(bp, sd)), things: bp.entities.map((e) => e.plural || e.name), records: Object.values(d.data.records || {}).reduce((n, l) => n + (Array.isArray(l) ? l.length : 0), 0) };
        } catch (e) { info = { ok: false, error: String(e.message || e).slice(0, 120) }; }
        put(i, { idea: x.idea, models: { "lite 3.1": { cost: end.cost || 0, seconds: (end.ms || Date.now() - t0) / 1000, chars: text.length, answer: text, ...info } } });
      } catch (e) { put(i, { models: { "lite 3.1": { error: String(e.message || e).slice(0, 160) } } }); }
    }
    setNow(""); setRunning(false);
  }
  function download() {
    const blob = new Blob([JSON.stringify({ when: new Date().toISOString(), ideas: IDEAS, rows }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `compare-${new Date().toISOString().slice(0, 16).replace(":", "-")}.json`; a.click();
  }
  if (me === null) return <div className="p-10">Loading…</div>;
  if (!me) return <div className="p-10">Sign in as the owner to use this page.</div>;
  const sum = (f) => rows.reduce((n, r) => n + (f(r) || 0), 0);
  const oursCost = sum((r) => r.ours && r.ours.build.cost + r.ours.request.cost + r.ours.screens.cost);
  const directCost = sum((r) => r.direct && r.direct.build1.cost + r.direct.build2.cost + r.direct.edit.cost);
  return (
    <div className="max-w-6xl mx-auto p-8" dir="ltr">
      <h1 className="text-3xl font-extrabold">Our way vs. the AI directly</h1>
      <p className="text-zinc-600 mt-1">5 fresh ideas, same model. Ours: build + one feature request. Direct: two builds + the same request as changes. Takes about 15–20 minutes; keep this page open.</p>
      <div className="flex gap-3 mt-5">
        <button type="button" onClick={run} disabled={running} className="rounded-xl bg-zinc-900 text-white px-5 py-2 disabled:opacity-40">{running ? "Running…" : "Run the comparison"}</button>
        <button type="button" onClick={runSame} disabled={running} className="rounded-xl bg-emerald-700 text-white px-5 py-2 disabled:opacity-40" data-run-same>Same app: the AI builds exactly our demo (3 ideas)</button>
        <button type="button" onClick={runModels} disabled={running} className="rounded-xl bg-sky-700 text-white px-5 py-2 disabled:opacity-40" data-run-models>Cheap model: our build only (5 ideas × 3 models)</button>
        <button type="button" onClick={runLiteAll} disabled={running} className="rounded-xl bg-amber-600 text-white px-5 py-2 disabled:opacity-40" data-run-lite-all>Lite: our whole way (5 ideas)</button>
        <button type="button" onClick={runLite20} disabled={running} className="rounded-xl bg-violet-700 text-white px-5 py-2 disabled:opacity-40" data-run-lite20>Lite 3.1 on 20 ideas</button>
        {rows.length > 0 && !running && <button type="button" onClick={download} className="rounded-xl border px-4 py-2">Download results</button>}
        {now && <span className="self-center text-sm text-zinc-500">{now}</span>}
      </div>
      {rows.length > 0 && rows[0].models && (
        <table className="w-full mt-6 text-sm">
          <thead><tr className="text-left text-zinc-500"><th className="py-2">Idea</th>{MODELS.map(([, l]) => <th key={l}>{l}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={i} className="border-t align-top"><td className="py-2 font-semibold">{r.name}</td>
              {MODELS.map(([, l]) => { const v = (r.models || {})[l]; return <td key={l} className="py-2 pr-3">{!v ? "…" : v.ok ? <><b>{usd(v.cost)} · {v.seconds.toFixed(0)}s</b><div>{v.app} · {v.sides.join(" / ")}</div><div className="text-zinc-500">{v.things.join(", ")} · {v.records} records</div></> : <span className="text-rose-600">{v.error || "did not read"}</span>}</td>; })}
            </tr>))}</tbody>
        </table>
      )}
      {rows.length > 0 && !rows[0].models && (
        <>
          <div className="grid grid-cols-2 gap-4 mt-6">
            <div className="rounded-2xl border p-4"><div className="text-sm text-zinc-500">Ours, all ideas</div><div className="text-2xl font-bold">{usd(oursCost)}</div></div>
            <div className="rounded-2xl border p-4"><div className="text-sm text-zinc-500">Direct, all ideas (2 builds + change)</div><div className="text-2xl font-bold">{usd(directCost)}</div></div>
          </div>
          <table className="w-full mt-6 text-sm">
            <thead><tr className="text-left text-zinc-500"><th className="py-2">Idea</th><th>Ours: build</th><th>Ours: request</th><th>Direct: build</th><th>Direct: build again</th><th>Direct: request</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t align-top">
                  <td className="py-2 font-semibold">{r.name}{r.error && <div className="text-rose-600 font-normal">{r.error}</div>}</td>
                  <td>{r.ours ? `${usd(r.ours.build.cost)} · ${r.ours.build.seconds.toFixed(0)}s` : "…"}</td>
                  <td>{r.ours ? `${usd(r.ours.request.cost + r.ours.screens.cost)} · ${(r.ours.request.seconds + r.ours.screens.seconds).toFixed(0)}s · ${(r.ours.request.parts || []).map((p) => p.kind).join("+")}` : "…"}</td>
                  <td>{r.direct ? `${usd(r.direct.build1.cost)} · ${r.direct.build1.seconds.toFixed(0)}s · ${Math.round(r.direct.build1.chars / 1000)}K chars` : "…"}</td>
                  <td>{r.direct ? `${usd(r.direct.build2.cost)} · ${r.direct.build2.seconds.toFixed(0)}s` : "…"}</td>
                  <td>{r.direct ? `${usd(r.direct.edit.cost)} · ${r.direct.edit.seconds.toFixed(0)}s · ${r.direct.edit.applied}/${r.direct.edit.blocks} changes applied` : "…"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
