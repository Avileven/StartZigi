"use client";
// ============================================================
// FILE DESTINATION: app/lab/usage/page.jsx  (NEW file)
// Created: 2026-12-24
//
// The founder's page: how many Gemini calls the site made and what they cost (from the table ai_call_log).
// Only the owner's emails see numbers; anyone else gets "Not allowed".
// ============================================================
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const usd = (n) => "$" + Number(n || 0).toFixed(n >= 1 ? 2 : 4);
const num = (n) => Number(n || 0).toLocaleString("en-US");

export default function UsagePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const token = async () => { const { data: s } = await supabase.auth.getSession(); return (s && s.session && s.session.access_token) || ""; };
  async function show(id) {
    setOpen({ id, loading: true });
    const res = await fetch(`/api/ai-usage?id=${id}`, { headers: { Authorization: `Bearer ${await token()}` }, cache: "no-store" });
    const out = await res.json().catch(() => ({}));
    setOpen(res.ok ? out : { id, error: out.error || "Could not load." });
  }

  async function load() {
    setError("");
    try {
      const { data: s } = await supabase.auth.getSession();
      const token = (s && s.session && s.session.access_token) || "";
      if (!token) { setError("Sign in with your owner account to see this page."); return; }
      const res = await fetch("/api/ai-usage", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) { setError(out.error || "Could not load."); return; }
      setData(out);
    } catch {
      setError("Could not load.");
    }
  }
  useEffect(() => { load(); }, []);

  const box = "rounded-2xl border border-zinc-200 bg-white p-5";
  return (
    <div className="min-h-screen bg-zinc-50 p-8 text-zinc-900">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold tracking-tight">AI usage</h1>
          <button type="button" onClick={load} className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold">Refresh</button>
        </div>
        {error && <div className={box + " text-rose-700"}>{error}</div>}
        {!error && !data && <div className={box + " text-zinc-500"}>Loading…</div>}
        {data && (
          <>
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[["Today", data.today], ["Last 7 days", data.week], ["Last 30 days", data.month]].map(([label, x]) => (
                <div key={label} className={box}>
                  <div className="text-sm text-zinc-500">{label}</div>
                  <div className="text-3xl font-bold mt-1">{usd(x.usd)}</div>
                  <div className="text-sm text-zinc-500 mt-1">{num(x.calls)} calls</div>
                </div>
              ))}
            </div>

            <div className={box + " mb-6"}>
              <div className="font-bold mb-3">By kind (last 30 days)</div>
              <table className="w-full text-sm">
                <thead className="text-left text-zinc-500"><tr><th className="py-2">Kind</th><th>Calls</th><th>Total</th><th>Average per call</th><th>Avg seconds</th><th>Avg tokens in / out / thinking</th></tr></thead>
                <tbody>
                  {data.kinds.map((k) => (
                    <tr key={k.kind} className="border-t border-zinc-100">
                      <td className="py-2 font-semibold">{k.kind}</td>
                      <td>{num(k.calls)}</td>
                      <td>{usd(k.usd)}</td>
                      <td>{usd(k.usd / k.calls)}</td>
                      <td>{k.timed ? (k.ms / k.timed / 1000).toFixed(1) : "—"}</td>
                      <td>{num(Math.round(k.tokens_in / k.calls))} / {num(Math.round(k.tokens_out / k.calls))} / {num(Math.round(k.tokens_thinking / k.calls))}</td>
                    </tr>
                  ))}
                  {!data.kinds.length && <tr><td colSpan={6} className="py-3 text-zinc-500">No calls yet. They appear here from the first call after this update.</td></tr>}
                </tbody>
              </table>
            </div>

            <div className={box + " mb-6"} data-share-box>
              <div className="font-bold mb-1">Shared demos</div>
              <div className="text-xs text-zinc-500 mb-3">Links people made from their demos, how many times they were opened, the feedback sent, and how many people joined StartZig through a link.</div>
              {data.sharing ? (
                <div className="flex flex-wrap gap-2 text-sm">
                  {[["Links", data.sharing.links], ["Links on", data.sharing.on], ["Views", data.sharing.views], ["Answers", data.sharing.answers], ["Answers (30 days)", data.sharing.answers30], ["Joined through a link", data.sharing.joined]].map(([l, v]) => (
                    <span key={l} className="rounded-full px-3 py-1 font-semibold bg-zinc-100 text-zinc-700">{l}: {num(v)}</span>
                  ))}
                </div>
              ) : <div className="text-sm text-zinc-500">Nothing yet. The numbers appear after sql/lab_sharing.sql is run.</div>}
            </div>

            <div className={box} data-fit-box>
              <div className="font-bold mb-1">Template fit of demo builds (30 days)</div>
              <div className="text-xs text-zinc-500 mb-3">Which template the engine chose for each build. "No matching template" = no template does what the person mainly does: the demo used the nearest one.</div>
              <div className="flex flex-wrap gap-2 mb-4 text-sm">
                {[["template", "Template fits", "bg-emerald-50 text-emerald-800"], ["template+additions", "Template + additions", "bg-sky-50 text-sky-800"], ["nearest", "No matching template", "bg-amber-50 text-amber-900"], ["unknown", "Not known", "bg-zinc-100 text-zinc-600"]].map(([k, l, cl]) => (
                  <span key={k} className={"rounded-full px-3 py-1 font-semibold " + cl}>{l}: {(data.fits && data.fits[k]) || 0}</span>
                ))}
              </div>
              {data.nofit && data.nofit.length > 0 ? (
                <table className="w-full text-sm" data-nofit>
                  <thead className="text-left text-zinc-500"><tr><th className="py-2">When</th><th>App</th><th>What the person does</th><th>Template used</th></tr></thead>
                  <tbody>{data.nofit.map((r) => (
                    <tr key={r.id} onClick={() => show(r.id)} className="border-t border-zinc-100 cursor-pointer hover:bg-zinc-50">
                      <td className="py-2 whitespace-nowrap">{new Date(r.created_at).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</td>
                      <td>{r.fit.app}</td><td>{(r.fit.actions || []).join(", ").replace(/_/g, " ")}</td><td>{String(r.fit.base || "").replace("base.", "")}</td>
                    </tr>))}</tbody>
                </table>
              ) : <div className="text-sm text-zinc-500">No builds without a matching template yet.</div>}
            </div>

            <div className={box}>
              <div className="font-bold mb-1">Last 50 calls</div>
              <div className="text-xs text-zinc-500 mb-3">Click a call to read what was sent to Gemini and what it answered.</div>
              <table className="w-full text-sm">
                <thead className="text-left text-zinc-500"><tr><th className="py-2">When</th><th>Who</th><th>Kind</th><th>Model</th><th>Seconds</th><th>Tokens in / out / thinking</th><th>Cost</th></tr></thead>
                <tbody>
                  {data.recent.map((r, i) => (
                    <tr key={i} onClick={() => show(r.id)} title="Open the text sent and the answer" className={"border-t border-zinc-100 cursor-pointer hover:bg-zinc-50 " + (r.ok ? "" : "text-rose-700")}>
                      <td className="py-2 whitespace-nowrap">{new Date(r.created_at).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</td>
                      <td>{r.email || "guest"}</td>
                      <td>{r.kind}{r.search ? " + search" : ""}{r.ok ? "" : " (failed)"}</td>
                      <td>{r.model}{r.variant ? ` (${r.variant})` : ""}</td>
                      <td>{r.duration_ms ? (r.duration_ms / 1000).toFixed(1) : "—"}</td>
                      <td>{num(r.tokens_in)} / {num(r.tokens_out)} / {num(r.tokens_thinking)}</td>
                      <td>{usd(r.cost_usd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {open && (
              <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-6 z-50" onClick={() => setOpen(null)}>
                <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-200">
                    <div className="font-bold">{open.kind || "Call"} {open.created_at ? "· " + new Date(open.created_at).toLocaleString("en-GB") : ""}</div>
                    <button type="button" onClick={() => setOpen(null)} className="text-sm font-semibold">Close</button>
                  </div>
                  {open.loading && <div className="p-5 text-zinc-500">Loading…</div>}
                  {open.error && <div className="p-5 text-rose-700">{open.error}</div>}
                  {!open.loading && !open.error && (
                    <div className="grid grid-cols-2 gap-4 p-5 overflow-hidden min-h-0">
                      {[["Sent to Gemini", open.prompt], ["Gemini answered", open.answer]].map(([label, text]) => (
                        <div key={label} className="flex flex-col min-h-0">
                          <div className="flex items-center justify-between mb-2">
                            <div className="text-sm font-semibold text-zinc-600">{label}</div>
                            {text && <button type="button" onClick={() => navigator.clipboard && navigator.clipboard.writeText(text)} className="text-xs font-semibold underline">Copy</button>}
                          </div>
                          <pre className="flex-1 overflow-auto whitespace-pre-wrap text-xs bg-zinc-50 rounded-xl p-3 border border-zinc-200">{text || "(not kept for this call)"}</pre>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="text-xs text-zinc-500 mt-4">Costs are worked out from Google's list prices (in app/api/gemini/route.js) and the tokens Google reports for each call. Google's own bill is the final word.</div>
          </>
        )}
      </div>
    </div>
  );
}
