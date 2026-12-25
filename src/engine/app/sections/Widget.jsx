"use client";
// StartZig Language - Widget sections v0.1
// Created: 2026-12-25
// Target path in the project: src/engine/app/sections/Widget.jsx
//
// A widget only makes sense on someone's site, so the demo shows it running on a sample site:
//   Live preview  a sample store, blog, SaaS or news site with the widget working on it (popup, chat bubble, bar,
//                 sidebar, inline block, or a browser extension with its popup); the settings beside it change it at once
//   Install       the snippet to paste (HTML, Shopify, WordPress) or the steps to add the extension
// The Analytics tab is the Data dashboard section.

import { useEffect, useState } from "react";
import { X, MessageCircle, Puzzle, Copy, Check } from "lucide-react";
import { useDemo } from "../kit";
import { Btn } from "./ui";

const card = "rounded-2xl bg-white border border-zinc-200";
const HOSTNAME = { store: "Northwind Goods", blog: "The Slow Kitchen", saas: "Flowdesk", news: "Morning Ledger" };

function useSettings(c) {
  const W = c.bp.widget;
  const saved = c.data.widgetSettings || {};
  const get = (id) => (saved[id] !== undefined ? saved[id] : (W.settings.find((x) => x.id === id) || {}).value);
  const color = get((W.settings.find((x) => x.type === "color") || {}).id) || "#4f46e5";
  const off = W.settings.some((x) => x.type === "toggle" && get(x.id) === false && /show|on|enable|active/i.test(x.name));
  return { get, color, off };
}

function HostPage({ host, children }) {
  const blocks = host === "store" ? [0, 1, 2, 3, 4, 5] : [0, 1, 2];
  return (
    <div className="relative rounded-2xl border border-zinc-200 bg-[#fafaf9] text-zinc-800 overflow-hidden min-h-[520px]" data-host={host} style={{ colorScheme: "light" }}>
      <div className="h-12 px-5 flex items-center gap-6 border-b border-zinc-200 bg-white"><span className="font-extrabold">{HOSTNAME[host]}</span>
        {["Home", host === "store" ? "Shop" : host === "saas" ? "Product" : "Articles", "About"].map((x) => <span key={x} className="text-sm text-zinc-500">{x}</span>)}<span className="ml-auto text-sm text-zinc-400">{host === "store" ? "Cart (2)" : "Sign in"}</span></div>
      <div className="p-6">
        <div className="h-28 rounded-xl bg-zinc-200/70 mb-5 flex items-center px-6"><div><div className="h-4 w-56 rounded bg-zinc-300 mb-2" /><div className="h-3 w-80 rounded bg-zinc-300/70" /></div></div>
        <div className={host === "store" ? "grid grid-cols-3 gap-4" : "space-y-4"}>{blocks.map((i) => (
          <div key={i} className={host === "store" ? "rounded-xl bg-white border border-zinc-200 p-3" : "rounded-xl bg-white border border-zinc-200 p-4 flex gap-4"}>
            <div className={host === "store" ? "h-24 rounded-lg bg-zinc-100 mb-2" : "w-24 h-16 rounded-lg bg-zinc-100 shrink-0"} /><div className="flex-1"><div className="h-3 w-3/4 rounded bg-zinc-200 mb-2" /><div className="h-3 w-1/2 rounded bg-zinc-100" /></div></div>))}
        </div>
      </div>
      {children}
    </div>
  );
}

function TheWidget({ W, s, i, setI, open, setOpen }) {
  const it = W.items[i % W.items.length];
  const title = s.get((W.settings.find((x) => /title|headline|name/i.test(x.name) && x.type === "text") || {}).id) || it.title;
  const btn = W.cta || "See more";
  if (s.off) return null;
  const pos = /left/i.test(String(s.get((W.settings.find((x) => /position|corner|place/i.test(x.name)) || {}).id) || "")) ? "left-5" : "right-5";
  if (W.kind === "bar") return <div data-widget="bar" className="absolute top-12 inset-x-0 px-5 py-2.5 text-white text-sm flex items-center gap-3" style={{ background: s.color }}><span className="font-semibold">{title}</span><span className="opacity-90">{it.text}</span>{W.cta && <button type="button" className="ml-auto rounded-lg bg-white/20 px-3 py-1 font-semibold">{btn}</button>}</div>;
  if (W.kind === "sidebar") return <div data-widget="sidebar" className="absolute top-12 right-0 bottom-0 w-72 bg-white border-l border-zinc-200 p-4 shadow-xl"><div className="font-bold mb-3" style={{ color: s.color }}>{title}</div>{W.items.map((x, k) => <div key={k} className="rounded-xl border border-zinc-200 p-3 mb-2 text-sm"><div className="font-semibold">{x.title}</div><div className="text-zinc-500">{x.text}</div></div>)}</div>;
  if (W.kind === "inline") return <div data-widget="inline" className="absolute left-6 right-6 bottom-6 rounded-xl border-2 p-4 bg-white flex items-center gap-4" style={{ borderColor: s.color }}><div className="flex-1"><div className="font-bold" style={{ color: s.color }}>{title}</div><div className="text-sm text-zinc-600">{it.text}</div></div><button type="button" onClick={() => setI(i + 1)} className="rounded-lg px-3 py-2 text-white text-sm font-semibold" style={{ background: s.color }}>{btn}</button></div>;
  if (W.kind === "bubble") return (
    <div className={"absolute bottom-5 " + pos} data-widget="bubble">
      {open && <div className="mb-3 w-80 rounded-2xl bg-white border border-zinc-200 shadow-2xl overflow-hidden" data-widget-panel>
        <div className="px-4 py-3 text-white font-semibold flex items-center" style={{ background: s.color }}>{title}<button type="button" aria-label="Close" onClick={() => setOpen(false)} className="ml-auto"><X size={16} /></button></div>
        <div className="p-3 space-y-2 max-h-64 overflow-y-auto">{W.items.slice(0, Math.min(W.items.length, (i % W.items.length) + 1)).map((x, k) => <div key={k} className="rounded-2xl rounded-bl-sm bg-zinc-100 px-3 py-2 text-sm w-fit max-w-[90%]">{x.text}</div>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); setI(i + 1); e.currentTarget.reset(); }} className="p-3 border-t border-zinc-100 flex gap-2"><input name="m" placeholder="Write a message" className="flex-1 h-9 rounded-xl border border-zinc-200 px-3 text-sm" /><button type="submit" className="rounded-xl px-3 text-white text-sm font-semibold" style={{ background: s.color }}>Send</button></form>
      </div>}
      <button type="button" aria-label="Open the chat" onClick={() => setOpen(!open)} className={"w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center " + (pos === "left-5" ? "" : "ml-auto")} style={{ background: s.color }}><MessageCircle /></button>
    </div>
  );
  // popup (and the extension's popup): a toast that changes every few seconds
  return (
    <div data-widget="popup" className={"absolute bottom-5 " + pos + " w-80 rounded-2xl bg-white border border-zinc-200 shadow-2xl p-4 flex gap-3 items-start"}>
      <span className="w-10 h-10 rounded-xl shrink-0" style={{ background: s.color, opacity: 0.85 }} />
      <div className="flex-1 min-w-0"><div className="font-semibold text-sm">{it.title || title}</div><div className="text-sm text-zinc-600">{it.text}</div>{W.cta && <button type="button" className="mt-2 text-sm font-semibold" style={{ color: s.color }}>{btn} →</button>}</div>
      <button type="button" aria-label="Close" onClick={() => setI(i + 1)} className="text-zinc-400"><X size={14} /></button>
    </div>
  );
}

export function WidgetPreview() {
  const c = useDemo();
  const W = c.bp.widget;
  const s = useSettings(c);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(W.kind === "bubble");
  const [ext, setExt] = useState(false);
  useEffect(() => { if (W.kind !== "popup" && W.kind !== "inline" && W.kind !== "extension") return undefined; const t = setInterval(() => setI((x) => x + 1), 4000); return () => clearInterval(t); }, [W.kind]);
  const set = (id, v) => c.act((d) => { d.widgetSettings = { ...(d.widgetSettings || {}), [id]: v }; });
  return (
    <div data-section="widgetpreview" className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-5 items-start">
      <div>
        {W.kind === "extension" ? (
          <div className="rounded-2xl border border-zinc-300 overflow-hidden" data-browser>
            <div className="h-10 bg-zinc-100 border-b border-zinc-200 flex items-center gap-2 px-3"><span className="w-3 h-3 rounded-full bg-rose-300" /><span className="w-3 h-3 rounded-full bg-amber-300" /><span className="w-3 h-3 rounded-full bg-emerald-300" />
              <span className="flex-1 mx-3 h-6 rounded-md bg-white text-xs text-zinc-500 flex items-center px-3">{HOSTNAME[W.host].toLowerCase().replace(/\s+/g, "")}.com</span>
              <button type="button" aria-label={`Open ${c.bp.names.app}`} onClick={() => setExt(!ext)} className="w-7 h-7 rounded-md text-white flex items-center justify-center" style={{ background: s.color }}><Puzzle size={15} /></button></div>
            <HostPage host={W.host}>{ext && <div data-widget="extension" className="absolute top-2 right-3 w-80 rounded-2xl bg-white border border-zinc-200 shadow-2xl p-4"><div className="font-bold mb-2" style={{ color: s.color }}>{c.bp.names.app}</div>{W.items.slice(0, 3).map((x, k) => <div key={k} className="rounded-xl bg-zinc-50 p-3 mb-2 text-sm"><div className="font-semibold">{x.title}</div><div className="text-zinc-600">{x.text}</div></div>)}</div>}</HostPage>
          </div>
        ) : <HostPage host={W.host}><TheWidget W={W} s={s} i={i} setI={setI} open={open} setOpen={setOpen} /></HostPage>}
        <div className="text-xs text-zinc-500 mt-2">A sample site: this is how visitors see {c.bp.names.app} on yours.</div>
      </div>
      <div className={card + " p-4 lg:sticky lg:top-4"} data-widget-settings>
        <div className="text-sm font-semibold mb-3">Settings</div>
        {W.settings.map((x) => (
          <label key={x.id} className="block text-xs text-zinc-500 mb-3">{x.name}
            {x.type === "color" ? <input type="color" value={s.get(x.id)} onChange={(e) => set(x.id, e.target.value)} className="block mt-1 w-full h-10 rounded-xl border border-zinc-200" />
              : x.type === "toggle" ? <span className="flex items-center gap-2 mt-1"><input type="checkbox" checked={!!s.get(x.id)} onChange={(e) => set(x.id, e.target.checked)} className="w-5 h-5" /><span className="text-sm text-zinc-800">{s.get(x.id) ? "On" : "Off"}</span></span>
              : x.type === "choice" ? <select value={s.get(x.id)} onChange={(e) => set(x.id, e.target.value)} className="block mt-1 w-full h-10 rounded-xl border border-zinc-200 px-2 text-sm text-zinc-900">{x.options.map((o) => <option key={o}>{o}</option>)}</select>
              : <input value={s.get(x.id) || ""} onChange={(e) => set(x.id, e.target.value.slice(0, 80))} className="block mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 text-sm text-zinc-900" />}
          </label>
        ))}
        {W.kind !== "extension" && W.kind !== "bubble" && W.kind !== "sidebar" && <Btn kind="ghost" onClick={() => setI(i + 1)}>Show the next message</Btn>}
      </div>
    </div>
  );
}

export function Install() {
  const c = useDemo();
  const W = c.bp.widget;
  const host = c.bp.names.app.toLowerCase().replace(/[^a-z0-9]+/g, "") || "widget";
  const key = c.data.widgetKey || "pk_live_4f9a21c7";
  const [tab, setTab] = useState("html");
  const [copied, setCopied] = useState(false);
  const snippet = `<script src="https://cdn.${host}.dev/widget.js" data-key="${key}" async></script>`;
  if (W.kind === "extension") return (
    <div data-section="install" className="max-w-2xl"><div className={card + " p-6"}>
      <div className="font-semibold text-lg mb-1">Add {c.bp.names.app} to your browser</div><div className="text-sm text-zinc-500 mb-4">Works in Chrome, Edge and Brave.</div>
      <Btn onClick={() => c.act((d, t) => t.notify(t.me, "install", `${c.bp.names.app} was added to your browser`, { page: "live_preview" }, "Extension added"))}>Add to Chrome</Btn>
      <ol className="mt-5 space-y-2 text-sm list-decimal pl-5 text-zinc-700"><li>Click "Add to Chrome" and confirm.</li><li>Pin {c.bp.names.app} from the puzzle icon in the toolbar.</li><li>Open any site and click the icon.</li></ol>
    </div></div>
  );
  const steps = { html: [`Paste this line before </body> on every page.`, "Save and refresh your site: the widget shows within a minute."],
    shopify: ["Open Online Store → Themes → Edit code.", "Open theme.liquid and paste the line before </body>.", "Save."],
    wordpress: ["Go to Appearance → Theme file editor (or a header and footer plugin).", "Paste the line in the footer and save."] };
  return (
    <div data-section="install" className="max-w-3xl">
      <div className={card + " p-5"}>
        <div className="flex gap-1 mb-4">{[["html", "HTML"], ["shopify", "Shopify"], ["wordpress", "WordPress"]].map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={"h-8 px-3 rounded-lg text-sm font-semibold " + (tab === k ? "bg-zinc-900 text-white" : "text-zinc-500")}>{l}</button>)}</div>
        <div className="relative"><pre data-snippet className="rounded-xl bg-zinc-950 text-zinc-100 p-4 pr-28 font-mono text-[13px] overflow-x-auto">{snippet}</pre>
          <button type="button" onClick={() => { try { navigator.clipboard.writeText(snippet); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="absolute top-2 right-2 h-8 px-3 rounded-lg bg-white/10 text-white text-xs font-semibold flex items-center gap-1">{copied ? <><Check size={14} />Copied</> : <><Copy size={14} />Copy</>}</button></div>
        <ol className="mt-4 space-y-2 text-sm list-decimal pl-5 text-zinc-700">{steps[tab].map((x) => <li key={x}>{x}</li>)}</ol>
      </div>
    </div>
  );
}
