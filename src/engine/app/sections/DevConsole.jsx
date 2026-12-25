"use client";
// StartZig Language - Developer console sections v0.1
// Created: 2026-12-25
// Target path in the project: src/engine/app/sections/DevConsole.jsx
//
// The screens of the Developer console template, modelled on what Stripe's developer tools show:
//   Playground  pick an endpoint, fill the parameters, Send: status, time, the JSON response and the code (cURL, JavaScript, Python)
//   Logs        every request (also the ones sent from the Playground), filter Succeeded / Failed, open one to see request and response
//   API keys    create, reveal once, copy, revoke
//   Webhooks    add an endpoint, choose events, send a test event, see each delivery
//   Docs        the reference of the endpoints, with "Try it"
// Nothing leaves the browser: the responses are the examples of the Blueprint.

import { useState } from "react";
import { useDemo } from "../kit";
import { Btn } from "./ui";

const card = "rounded-2xl bg-white border border-zinc-200";
const mono = "font-mono text-[13px]";
const MC = { GET: "bg-sky-50 text-sky-800", POST: "bg-emerald-50 text-emerald-700", PUT: "bg-amber-50 text-amber-800", PATCH: "bg-amber-50 text-amber-800", DELETE: "bg-rose-50 text-rose-600" };
const Method = ({ m }) => <span className={"inline-block w-16 text-center rounded-md text-[11px] font-bold py-0.5 " + (MC[m] || MC.GET)}>{m}</span>;
const ok = (st) => st < 400;
const when = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`; };
const fill = (path, params) => path.replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent((params[k] ?? k)));

function codeOf(lang, api, ep, params, key) {
  const url = api.baseUrl + fill(ep.path, params);
  const body = Object.fromEntries(Object.entries(params).filter(([k]) => !ep.path.includes(`{${k}}`)));
  const hasBody = ep.method !== "GET" && ep.method !== "DELETE" && Object.keys(body).length;
  const q = !hasBody && Object.keys(body).length && ep.method === "GET" ? `?${new URLSearchParams(body)}` : "";
  if (lang === "curl") return `curl -X ${ep.method} "${url}${q}" \\\n  -H "Authorization: Bearer ${key}"${hasBody ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(body)}'` : ""}`;
  if (lang === "js") return `const res = await fetch("${url}${q}", {\n  method: "${ep.method}",\n  headers: { Authorization: "Bearer ${key}"${hasBody ? ', "Content-Type": "application/json"' : ""} },${hasBody ? `\n  body: JSON.stringify(${JSON.stringify(body)}),` : ""}\n});\nconst data = await res.json();`;
  return `import requests\n\nres = requests.${ep.method.toLowerCase()}(\n    "${url}${q}",\n    headers={"Authorization": "Bearer ${key}"},${hasBody ? `\n    json=${JSON.stringify(body)},` : ""}\n)\nprint(res.json())`;
}

/** The response of the example, with the values the person typed put in where the example had them. */
function responseFor(ep, params) {
  let text = JSON.stringify(ep.response, null, 2);
  for (const p of ep.params) if (p.example && params[p.name] && params[p.name] !== p.example) text = text.split(JSON.stringify(p.example)).join(JSON.stringify(params[p.name]));
  return text;
}

const testKey = (d) => (d.apiKeys || []).find((k) => !k.revoked) || { secret: "sk_test_…" };

export function Playground() {
  const c = useDemo();
  const api = c.bp.api;
  const d = c.data;
  const start = Math.max(0, api.endpoints.findIndex((e) => e.path === d.tryPath));
  const [i, setI] = useState(start);
  const ep = api.endpoints[i] || api.endpoints[0];
  const [params, setParams] = useState(() => Object.fromEntries(ep.params.map((p) => [p.name, p.example])));
  const [lang, setLang] = useState("curl");
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const pick = (n) => { setI(n); const e = api.endpoints[n]; setParams(Object.fromEntries(e.params.map((p) => [p.name, p.example]))); setRes(null); };
  const missing = ep.params.filter((p) => !String(params[p.name] ?? "").trim());
  function send() {
    setBusy(true);
    const bad = missing.length > 0;
    const ms = 60 + Math.round(Math.random() * 220);
    setTimeout(() => {
      const r = bad ? { status: 400, ms, body: JSON.stringify({ error: { type: "invalid_request", message: `Missing parameter: ${missing[0].name}` } }, null, 2) }
        : { status: ep.method === "POST" ? 201 : 200, ms, body: responseFor(ep, params) };
      setRes(r); setBusy(false);
      c.act((x) => { x.apiLogs = [{ id: `req_${Date.now()}`, method: ep.method, path: fill(ep.path, params), status: r.status, ms, at: Date.now(), params: { ...params }, body: r.body, source: "Playground" }, ...(x.apiLogs || [])].slice(0, 80); });
    }, 350);
  }
  return (
    <div data-section="playground" className="grid lg:grid-cols-2 gap-4 items-start">
      <div className={card + " p-4"}>
        <label className="text-xs text-zinc-500">Endpoint
          <select data-endpoint value={i} onChange={(e) => pick(Number(e.target.value))} className={"block mt-1 w-full h-10 rounded-xl border border-zinc-200 px-2 text-zinc-900 " + mono}>
            {api.endpoints.map((e, n) => <option key={n} value={n}>{e.method} {e.path} · {e.name}</option>)}
          </select></label>
        {ep.about && <div className="text-sm text-zinc-500 mt-2">{ep.about}</div>}
        <div className="mt-4 space-y-2">
          {ep.params.map((p) => (
            <label key={p.name} className="block text-xs text-zinc-500">{p.name}
              <input value={params[p.name] ?? ""} onChange={(e) => setParams({ ...params, [p.name]: e.target.value })} className={"block mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 text-zinc-900 " + mono} /></label>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3"><Btn onClick={send} disabled={busy}>{busy ? "Sending…" : "Send request"}</Btn>
          {res && <span data-status className={"text-sm font-bold " + (ok(res.status) ? "text-emerald-600" : "text-rose-600")}>{res.status} · {res.ms} ms</span>}</div>
        <div className="mt-5">
          <div className="flex gap-1 mb-2">{[["curl", "cURL"], ["js", "JavaScript"], ["py", "Python"]].map(([k, l]) => <button key={k} type="button" aria-pressed={lang === k} onClick={() => setLang(k)} className={"h-8 px-3 rounded-lg text-sm font-semibold " + (lang === k ? "bg-zinc-900 text-white" : "text-zinc-500")}>{l}</button>)}</div>
          <pre data-code className={"rounded-xl bg-zinc-950 text-zinc-100 p-3 overflow-x-auto whitespace-pre " + mono}>{codeOf(lang, api, ep, params, testKey(d).secret)}</pre>
        </div>
      </div>
      <div className={card + " p-4 min-h-[320px]"}>
        <div className="text-sm font-semibold mb-2">Response</div>
        {res ? <pre data-response className={"rounded-xl bg-zinc-950 text-zinc-100 p-3 overflow-x-auto whitespace-pre-wrap " + mono}>{res.body}</pre>
          : <div className="h-64 rounded-xl border border-dashed border-zinc-300 flex items-center justify-center text-sm text-zinc-500">Send a request to see the response</div>}
      </div>
    </div>
  );
}

export function ApiLogs() {
  const c = useDemo();
  const [f, setF] = useState("all");
  const [open, setOpen] = useState(null);
  const logs = (c.data.apiLogs || []).filter((l) => f === "all" || (f === "ok" ? ok(l.status) : !ok(l.status)));
  const sel = (c.data.apiLogs || []).find((l) => l.id === open);
  return (
    <div data-section="apilogs" className="grid lg:grid-cols-[minmax(0,1fr)_420px] gap-4 items-start">
      <div className={card + " overflow-hidden"}>
        <div className="flex gap-1 p-3 border-b border-zinc-100">{[["all", "All"], ["ok", "Succeeded"], ["fail", "Failed"]].map(([k, l]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={"h-8 px-3 rounded-lg text-sm font-semibold " + (f === k ? "bg-zinc-900 text-white" : "text-zinc-500")}>{l}</button>)}</div>
        {logs.map((l) => (
          <button key={l.id} type="button" data-log={l.id} onClick={() => setOpen(l.id)} className={"w-full flex items-center gap-3 px-3 py-2 text-left border-b border-zinc-100 last:border-0 hover:bg-zinc-50 " + (open === l.id ? "bg-zinc-50" : "")}>
            <span className={"w-12 text-sm font-bold " + (ok(l.status) ? "text-emerald-600" : "text-rose-600")}>{l.status}</span>
            <Method m={l.method} /><span className={"flex-1 truncate " + mono}>{l.path}</span>
            <span className="text-xs text-zinc-500 w-16 text-right">{l.ms} ms</span><span className="text-xs text-zinc-400 w-20 text-right">{when(l.at)}</span>
          </button>
        ))}
        {!logs.length && <div className="p-8 text-center text-zinc-500 text-sm">No requests here.</div>}
      </div>
      <div className={card + " p-4"} data-log-detail>
        {sel ? (<>
          <div className="flex items-center gap-2 mb-3"><Method m={sel.method} /><span className={mono}>{sel.path}</span></div>
          <div className="text-xs text-zinc-500 mb-3">{sel.status} · {sel.ms} ms · {sel.source || "API"} · {when(sel.at)}</div>
          <div className="text-xs font-semibold text-zinc-500 mb-1">Request</div>
          <pre className={"rounded-xl bg-zinc-950 text-zinc-100 p-3 mb-3 overflow-x-auto " + mono}>{JSON.stringify(sel.params || {}, null, 2)}</pre>
          <div className="text-xs font-semibold text-zinc-500 mb-1">Response</div>
          <pre className={"rounded-xl bg-zinc-950 text-zinc-100 p-3 overflow-x-auto whitespace-pre-wrap " + mono}>{sel.body}</pre>
        </>) : <div className="text-sm text-zinc-500">Open a request to see what was sent and what came back.</div>}
      </div>
    </div>
  );
}

export function ApiKeys() {
  const c = useDemo();
  const [name, setName] = useState("");
  const [shown, setShown] = useState(null);
  const [copied, setCopied] = useState(null);
  const keys = c.data.apiKeys || [];
  const prefix = c.bp.api.keyPrefix || "sk";
  const make = (mode) => `${prefix}_${mode}_${Array.from({ length: 24 }, () => "abcdefghijkmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 35)]).join("")}`;
  const mask = (k) => `${k.slice(0, k.indexOf("_", k.indexOf("_") + 1) + 1)}••••${k.slice(-4)}`;
  return (
    <div data-section="apikeys" className="max-w-4xl">
      <div className={card + " overflow-hidden mb-4"}>
        {keys.map((k) => (
          <div key={k.id} data-key={k.id} className="flex items-center gap-3 px-4 py-3 border-b border-zinc-100 last:border-0">
            <div className="flex-1 min-w-0"><div className="font-semibold">{k.name} {k.revoked && <span className="text-xs font-bold text-rose-600 ml-1">Revoked</span>}</div>
              <div className={"text-zinc-500 truncate " + mono}>{shown === k.id ? k.secret : mask(k.secret)}</div>
              <div className="text-xs text-zinc-400">Created {when(k.created)} · {k.used ? `last used ${when(k.used)}` : "never used"}</div></div>
            {!k.revoked && <>
              <button type="button" onClick={() => setShown(shown === k.id ? null : k.id)} className="text-sm font-semibold text-zinc-600 hover:text-zinc-900">{shown === k.id ? "Hide" : "Reveal"}</button>
              <button type="button" onClick={() => { try { navigator.clipboard.writeText(k.secret); } catch {} setCopied(k.id); setTimeout(() => setCopied(null), 1500); }} className="text-sm font-semibold text-zinc-600 hover:text-zinc-900">{copied === k.id ? "Copied" : "Copy"}</button>
              <button type="button" onClick={() => c.act((d) => { d.apiKeys.find((x) => x.id === k.id).revoked = true; })} className="text-sm font-semibold text-rose-600">Revoke</button>
            </>}
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); const n = name.trim() || "New key"; const id = `key_${Date.now()}`; c.act((d) => { d.apiKeys = [...(d.apiKeys || []), { id, name: n.slice(0, 40), secret: make("live"), created: Date.now(), used: 0 }]; }); setShown(id); setName(""); }} className={card + " p-4 flex gap-2 items-end"}>
        <label className="flex-1 text-xs text-zinc-500">Key name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Production server" className="block mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 text-sm text-zinc-900" /></label>
        <Btn type="submit">Create key</Btn>
      </form>
    </div>
  );
}

export function Webhooks() {
  const c = useDemo();
  const api = c.bp.api;
  const hooks = c.data.webhooks || [];
  const [url, setUrl] = useState("");
  const [ev, setEv] = useState(api.events.slice(0, 2));
  const [err, setErr] = useState("");
  const test = (h) => c.act((d, t) => {
    const x = d.webhooks.find((y) => y.id === h.id);
    const e = x.events[Math.floor(Math.random() * x.events.length)] || api.events[0];
    const fail = Math.random() < 0.25;
    x.deliveries = [{ id: `evt_${Date.now()}`, event: e, status: fail ? 500 : 200, at: Date.now() }, ...(x.deliveries || [])].slice(0, 12);
    if (fail) t.notify(t.me, "webhook", `A test event "${e}" to ${x.url} failed with 500`, { page: "webhooks" }, `Webhook failed: ${e}`);
  });
  return (
    <div data-section="webhooks" className="max-w-5xl">
      <div className="space-y-3 mb-4">
        {hooks.map((h) => (
          <div key={h.id} data-hook={h.id} className={card + " p-4"}>
            <div className="flex items-center gap-3"><div className="flex-1 min-w-0"><div className={"font-semibold truncate " + mono}>{h.url}</div><div className="text-xs text-zinc-500">{h.events.join(", ")}</div></div>
              <Btn kind="ghost" onClick={() => test(h)}>Send test event</Btn>
              <button type="button" aria-label="Delete endpoint" onClick={() => c.act((d) => { d.webhooks = d.webhooks.filter((y) => y.id !== h.id); })} className="text-zinc-400 hover:text-rose-600 text-lg">×</button></div>
            <div className="mt-3 border-t border-zinc-100 pt-2">
              {(h.deliveries || []).slice(0, 5).map((x) => (
                <div key={x.id} data-delivery className="flex items-center gap-3 text-sm py-1"><span className={"w-10 font-bold " + (ok(x.status) ? "text-emerald-600" : "text-rose-600")}>{x.status}</span><span className={"flex-1 " + mono}>{x.event}</span><span className="text-xs text-zinc-400">{when(x.at)}</span></div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (!/^https?:\/\/\S+\.\S+/.test(url.trim())) { setErr("Enter the address that should get the events, like https://yourapp.com/webhooks"); return; } if (!ev.length) { setErr("Pick at least one event"); return; } setErr(""); c.act((d) => { d.webhooks = [...(d.webhooks || []), { id: `wh_${Date.now()}`, url: url.trim().slice(0, 120), events: ev, deliveries: [] }]; }); setUrl(""); }} className={card + " p-4"}>
        <div className="text-sm font-semibold mb-2">Add an endpoint</div>
        <input value={url} onChange={(e) => { setUrl(e.target.value); setErr(""); }} placeholder="https://yourapp.com/webhooks" aria-describedby="hook-err" className={"w-full h-10 rounded-xl border border-zinc-200 px-3 text-zinc-900 " + mono} />
        <div className="flex flex-wrap gap-2 mt-3">{api.events.map((e) => { const on = ev.includes(e); return <button key={e} type="button" aria-pressed={on} onClick={() => setEv(on ? ev.filter((x) => x !== e) : [...ev, e])} className={"h-8 px-3 rounded-lg border " + mono + " " + (on ? "border-zinc-900 font-semibold" : "border-zinc-200 text-zinc-500")}>{e}</button>; })}</div>
        <div className="flex items-center gap-3 mt-3"><Btn type="submit">Add endpoint</Btn><span id="hook-err" aria-live="polite" className="text-sm text-rose-600">{err}</span></div>
      </form>
    </div>
  );
}

export function ApiDocs() {
  const c = useDemo();
  const api = c.bp.api;
  return (
    <div data-section="apidocs" className="max-w-5xl space-y-4">
      <div className={card + " p-4"}><div className="text-sm text-zinc-500">Base address</div><div className={"mt-1 " + mono}>{api.baseUrl}</div>
        <div className="text-sm text-zinc-500 mt-3">Send your key in the header: <span className={mono}>Authorization: Bearer {testKey(c.data).secret.slice(0, 12)}…</span></div></div>
      {api.endpoints.map((e, n) => (
        <div key={n} data-doc={n} className={card + " p-4"}>
          <div className="flex items-center gap-3"><Method m={e.method} /><span className={"font-semibold " + mono}>{e.path}</span><span className="text-zinc-500 text-sm">{e.name}</span>
            <div className="flex-1" /><Btn kind="ghost" onClick={() => { c.act((d) => { d.tryPath = e.path; }); c.go({ page: "playground" }); }}>Try it</Btn></div>
          {e.about && <div className="text-sm text-zinc-600 mt-2">{e.about}</div>}
          {e.params.length > 0 && <table className="w-full text-sm mt-3"><thead><tr className="text-left text-xs text-zinc-500"><th className="py-1 font-semibold">Parameter</th><th className="py-1 font-semibold">Example</th></tr></thead>
            <tbody>{e.params.map((p) => <tr key={p.name} className="border-t border-zinc-100"><td className={"py-1.5 " + mono}>{p.name}</td><td className={"py-1.5 text-zinc-600 " + mono}>{p.example}</td></tr>)}</tbody></table>}
          <pre className={"rounded-xl bg-zinc-950 text-zinc-100 p-3 mt-3 overflow-x-auto " + mono}>{JSON.stringify(e.response, null, 2)}</pre>
        </div>
      ))}
    </div>
  );
}
