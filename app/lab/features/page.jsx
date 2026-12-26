"use client";
// ============================================================
// FILE DESTINATION: app/lab/features/page.jsx  (NEW file)
// Changed: 2026-12-26: requests answered with a new AI screen are shown as such (no approve: decided later).
// Created: 2026-12-24
//
// The founder's page: every feature people asked for in the lab ("Missing something?"), what was built,
// and the decision. An approved feature goes into the library at once: from then on it is offered to the
// demos it fits. Only the owner's emails see this page.
// ============================================================
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import RecipePreview from "@/engine/app/RecipePreview";

const TYPE = { text: "Text", longtext: "Long text", number: "Number", money: "Money", date: "Date", time: "Time", choice: "Choice", person: "Person", place: "Place", bool: "Yes / no", rating: "Rating", link: "Link", image: "Picture" };
const VIEW = { list: "List", grid: "Cards", table: "Table", board: "Board", calendar: "Calendar", map: "Map", feed: "Feed" };
const SUM = { none: "", totals: "Totals on top", by_person: "Total per person on top" };
const STATUS = { new: ["Waiting", "bg-amber-100 text-amber-800"], approved: ["In the library", "bg-emerald-100 text-emerald-800"], rejected: ["Rejected", "bg-zinc-200 text-zinc-600"], ready: ["Used a ready feature", "bg-sky-100 text-sky-800"] };
const when = (t) => new Date(t).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const key = (r) => String((r.recipe && r.recipe.name) || r.use_feature || "").toLowerCase().trim();

export default function FeaturesPage() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("new");
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState("");
  const token = async () => { const { data: s } = await supabase.auth.getSession(); return (s && s.session && s.session.access_token) || ""; };

  async function load() {
    setError("");
    const t = await token();
    if (!t) { setError("Sign in with your owner account to see this page."); return; }
    const res = await fetch("/api/feature-request?list=all", { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) { setError(out.error || "Could not load."); return; }
    setRows(out.list || []);
  }
  async function decide(r, status) {
    setBusy(r.id);
    const res = await fetch("/api/feature-request", { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` }, body: JSON.stringify({ id: r.id, status }) });
    setBusy("");
    if (res.ok) setRows((all) => all.map((x) => (x.id === r.id ? { ...x, status, decided_at: new Date().toISOString() } : x)));
    else setError("Could not save. Try again.");
  }
  useEffect(() => { load(); }, []);

  const all = rows || [];
  const same = (r) => all.filter((x) => key(x) && key(x) === key(r)).length;
  const shown = all.filter((r) => filter === "all" || r.status === filter);
  const count = (s) => all.filter((r) => s === "all" || r.status === s).length;
  const box = "rounded-2xl border border-zinc-200 bg-white p-5";

  return (
    <div className="min-h-screen bg-zinc-50 p-8 text-zinc-900">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold tracking-tight">Feature requests</h1>
          <button type="button" onClick={load} className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold">Refresh</button>
        </div>
        <p className="text-sm text-zinc-500 mb-6">What people asked to add in the lab and the tab that was built. Approve to put it in the library: it is then offered to every demo it fits.</p>
        {error && <div className={box + " text-rose-700 mb-4"}>{error}</div>}
        {!error && !rows && <div className={box + " text-zinc-500"}>Loading…</div>}
        {rows && (
          <>
            <div className="flex gap-2 mb-4">
              {[["new", "Waiting"], ["approved", "In the library"], ["rejected", "Rejected"], ["ready", "Ready feature"], ["all", "All"]].map(([k, l]) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={"rounded-full px-4 h-9 text-sm font-semibold border " + (filter === k ? "bg-zinc-900 text-white border-zinc-900" : "bg-white border-zinc-200")}>{l} · {count(k)}</button>
              ))}
            </div>
            {!shown.length && <div className={box + " text-zinc-500"}>Nothing here.</div>}
            <div className="space-y-3">
              {shown.map((r) => {
                const rc = r.recipe;
                const [label, cls] = STATUS[r.status] || STATUS.new;
                const n = same(r);
                return (
                  <div key={r.id} data-request-row={r.id} className={box}>
                    <div className="flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-lg">{rc ? rc.name : r.use_feature}</span>
                          <span className={"text-xs font-semibold rounded-full px-2 py-0.5 " + cls}>{label}</span>
                          {n > 1 && <span className="text-xs font-semibold rounded-full px-2 py-0.5 bg-violet-100 text-violet-800">Asked {n} times</span>}
                          {r.source === "local" && <span className="text-xs text-zinc-500">built without AI</span>}
                        </div>
                        <div className="text-sm mt-1">“{r.request}”</div>
                        <div className="text-xs text-zinc-500 mt-1">{r.app || "App"} · {r.base} · {r.email || "guest"} · {when(r.created_at)}</div>
                        {r.idea && <div className="text-xs text-zinc-500 mt-1 line-clamp-2">Idea: {r.idea}</div>}
                        {rc && rc.kind === "screen" && (
                          <div className="mt-3 text-sm">
                            <span className="rounded-lg bg-violet-100 text-violet-800 px-2 py-1 text-xs font-semibold">New screen built by the AI</span>
                            <div className="text-zinc-600 mt-2">{rc.blurb}</div>
                            <div className="text-xs text-zinc-500 mt-1">{rc.what}</div>
                          </div>
                        )}
                        {rc && rc.kind !== "screen" && (
                          <div className="mt-3 text-sm">
                            <div className="text-zinc-600">{rc.blurb}</div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <span className="rounded-lg bg-zinc-100 px-2 py-1 text-xs font-semibold">{VIEW[rc.view] || rc.view}</span>
                              {SUM[rc.summary] && <span className="rounded-lg bg-zinc-100 px-2 py-1 text-xs font-semibold">{SUM[rc.summary]}</span>}
                              {rc.entity.fields.map((f) => <span key={f.id} className="rounded-lg border border-zinc-200 px-2 py-1 text-xs">{f.name} · {TYPE[f.type] || f.type}{f.options ? ` (${f.options.join(", ")})` : ""}</span>)}
                            </div>
                            {rc.fits && rc.fits.length > 0 && <div className="text-xs text-zinc-500 mt-2">Offered to apps about: {rc.fits.join(", ")}</div>}
                          </div>
                        )}
                      </div>
                      {rc && rc.kind !== "screen" && (
                        <div className="flex flex-col gap-2 shrink-0 w-36">
                          <button type="button" onClick={() => setOpen(r)} className="h-9 rounded-xl border border-zinc-300 bg-white text-sm font-semibold">Open the tab</button>
                          {r.status !== "approved" && <button type="button" disabled={busy === r.id} onClick={() => decide(r, "approved")} className="h-9 rounded-xl bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50">Approve</button>}
                          {r.status !== "rejected" && <button type="button" disabled={busy === r.id} onClick={() => decide(r, "rejected")} className="h-9 rounded-xl border border-zinc-300 bg-white text-sm font-semibold text-rose-700 disabled:opacity-50">{r.status === "approved" ? "Take out" : "Reject"}</button>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
      {open && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-6" onClick={() => setOpen(null)}>
          <div className="bg-zinc-100 rounded-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="h-14 shrink-0 bg-white border-b border-zinc-200 flex items-center px-5 gap-3">
              <span className="font-bold">{open.recipe.name}</span><span className="text-sm text-zinc-500">a working preview · changes here are not saved</span>
              <div className="flex-1" /><button type="button" onClick={() => setOpen(null)} className="h-9 px-4 rounded-xl border border-zinc-300 bg-white text-sm font-semibold">Close</button>
            </div>
            <div data-preview className="flex-1 overflow-y-auto p-5"><RecipePreview recipe={open.recipe} app={open.app} base={open.base} /></div>
          </div>
        </div>
      )}
    </div>
  );
}
