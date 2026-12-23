"use client";
// StartZig Language - Inbox v0.4 (the Email and SMS modules)
// Created: 2026-12-23
// Target path in the project: src/engine/app/sections/Inbox.jsx
//
// Founder 23.12: email and SMS are shown inside the demo, as if they really arrived. Each person in the demo
// has an inbox with the emails and the text messages the app sent them. Switch person to see theirs.

import { useState } from "react";
import { Mail, MessageSquare, ArrowRight } from "lucide-react";
import { Img, Zone, ago, useDemo } from "../kit";
import { Empty } from "./ui";

export default function Inbox({ tab }) {
  const c = useDemo();
  const { data: d, go, has } = c;
  const [t, setT] = useState(tab || (has("mod.email") ? "email" : "sms"));
  const [open, setOpen] = useState(null);
  const app = c.demo.texts["app.name"] || c.bp.names.app;
  const domain = app.toLowerCase().replace(/[^a-z0-9]/g, "") || "app";
  const mine = (d.outbox || []).filter((o) => o.userId === c.meId);
  const emails = mine.filter((o) => o.channel === "email");
  const texts = mine.filter((o) => o.channel === "sms");
  const me = d.users.find((u) => u.id === c.meId);
  const read = (o) => { if (!o.read) c.act((dd) => { const x = (dd.outbox || []).find((y) => y.id === o.id); if (x) x.read = true; }); };
  const cur = emails.find((e) => e.id === open) || null;
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <h1 className="text-3xl tracking-tight mr-4">Inbox</h1>
        {has("mod.email") && <button type="button" onClick={() => setT("email")} className={"rounded-full px-4 h-9 text-sm font-semibold border flex items-center gap-1.5 " + (t === "email" ? "bg-zinc-900 text-white border-zinc-900" : "bg-white border-zinc-200")}><Mail size={14} />Email {emails.filter((e) => !e.read).length ? `(${emails.filter((e) => !e.read).length})` : ""}</button>}
        {has("mod.sms") && <button type="button" onClick={() => setT("sms")} className={"rounded-full px-4 h-9 text-sm font-semibold border flex items-center gap-1.5 " + (t === "sms" ? "bg-zinc-900 text-white border-zinc-900" : "bg-white border-zinc-200")}><MessageSquare size={14} />SMS {texts.filter((e) => !e.read).length ? `(${texts.filter((e) => !e.read).length})` : ""}</button>}
        <span className="ml-auto text-sm text-zinc-500">{me?.name} · {(me?.name || "").toLowerCase().replace(/\W/g, "")}@example.com</span>
      </div>

      {t === "email" && (
        <Zone f="mod.email">
          {!emails.length ? <Empty>No emails yet. When something happens in {app} for {me?.name}, the email lands here.</Empty> : (
            <div className="grid grid-cols-[320px_1fr] rounded-2xl border border-zinc-200 bg-white overflow-hidden min-h-[380px]">
              <div className="border-r border-zinc-100">
                {emails.map((e) => (
                  <button key={e.id} type="button" onClick={() => { setOpen(e.id); read(e); }} className={"w-full text-left p-3 border-b border-zinc-100 " + (open === e.id ? "bg-zinc-100" : "hover:bg-zinc-50")}>
                    <div className="flex justify-between text-sm"><b className={e.read ? "font-semibold" : "font-extrabold"}>{app}</b><span className="text-xs text-zinc-400">{ago(e.createdAt)}</span></div>
                    <div className={"text-sm truncate " + (e.read ? "" : "font-bold")}>{e.subject}</div>
                    <div className="text-xs text-zinc-500 truncate">{e.body.replace(/\n+/g, " ")}</div>
                  </button>
                ))}
              </div>
              <div className="p-6">
                {cur ? (
                  <div>
                    <div className="text-xl font-bold">{cur.subject}</div>
                    <div className="text-sm text-zinc-500 mt-1">From <b>{app}</b> &lt;hello@{domain}.com&gt; · to {cur.to}</div>
                    <div className="mt-6 rounded-2xl border border-zinc-200 overflow-hidden max-w-lg">
                      <div className="px-6 py-4 flex items-center gap-2 border-b border-zinc-100"><span className="sz-logo w-7 h-7 rounded-full bg-rose-600" /><b className="sz-name">{app}</b></div>
                      <div className="px-6 py-5 whitespace-pre-line text-zinc-700 leading-relaxed">{cur.body}</div>
                      {cur.link && <div className="px-6 pb-6"><button type="button" onClick={() => go(cur.link)} className="sz-btn inline-flex items-center gap-2 rounded-xl bg-rose-600 text-white px-5 h-10 text-sm font-semibold">Open in {app}<ArrowRight size={15} /></button></div>}
                      <div className="px-6 py-3 bg-zinc-50 text-xs text-zinc-400">You get this email because you have an account on {app}.</div>
                    </div>
                  </div>
                ) : <div className="h-full flex items-center justify-center text-sm text-zinc-500">Pick an email</div>}
              </div>
            </div>
          )}
        </Zone>
      )}

      {t === "sms" && (
        <Zone f="mod.sms">
          {!texts.length ? <Empty>No text messages yet. When something happens in {app} for {me?.name}, the SMS lands here.</Empty> : (
            <div className="max-w-md rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 mb-3"><Img k="sms" word="logo" n={1} round className="w-8 h-8" editable={false} /><b>{app}</b></div>
              <div className="space-y-2">{[...texts].reverse().map((m) => (
                <div key={m.id} onMouseEnter={() => read(m)} className="max-w-[85%] rounded-2xl rounded-bl-sm bg-zinc-100 px-3 py-2 text-sm">
                  {m.body}{m.link && <button type="button" onClick={() => { read(m); go(m.link); }} className="block text-rose-600 font-semibold mt-1 text-xs">{domain}.app/open</button>}
                  <div className="text-[10px] text-zinc-400 mt-0.5">{ago(m.createdAt)}</div>
                </div>
              ))}</div>
            </div>
          )}
        </Zone>
      )}
    </div>
  );
}
