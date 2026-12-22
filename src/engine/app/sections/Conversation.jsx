"use client";
// StartZig Language - Conversation section v0.3 (chats between people)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Conversation.jsx

import { useState } from "react";
import { Send, Plus } from "lucide-react";
import { useDemo } from "../kit";
import { Btn } from "./ui";

export default function Conversation() {
  const c = useDemo();
  const { data: d, A, go, nav } = c;
  const [text, setText] = useState("");
  const [start, setStart] = useState(false);
  const threads = d.threads.filter((t) => t.customerId === c.meId || t.providerId === c.meId);
  const open = threads.find((t) => t.id === nav.id) || null;
  const other = (t) => d.users.find((u) => u.id === (t.customerId === c.meId ? t.providerId : t.customerId));
  const msgs = open ? d.messages.filter((m) => m.threadId === open.id) : [];
  const unread = (t) => d.messages.filter((m) => m.threadId === t.id && !m.readBy.includes(c.meId)).length;
  if (open && unread(open)) setTimeout(() => A.readThread(open.id), 0);
  const people = d.users.filter((u) => u.id !== c.meId && !threads.some((t) => other(t)?.id === u.id));
  return (
    <div className="grid grid-cols-[260px_1fr] gap-4 min-h-[420px]">
      <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
        {threads.length ? threads.map((t) => {
          const last = d.messages.filter((m) => m.threadId === t.id).slice(-1)[0];
          return <button key={t.id} type="button" onClick={() => go({ page: nav.page, id: t.id })} className={"w-full text-left p-3 border-b border-zinc-100 " + (open?.id === t.id ? "bg-zinc-100" : "hover:bg-zinc-50")}>
            <div className="flex justify-between"><b className="text-sm">{other(t)?.name}</b>{unread(t) > 0 && <span className="rounded-full bg-rose-600 text-white text-[10px] px-1.5">{unread(t)}</span>}</div>
            <div className="text-xs text-zinc-500 truncate">{last ? last.text : "No messages yet"}</div></button>;
        }) : <div className="p-4 text-sm text-zinc-500">No conversations yet.</div>}
        {c.bp.base !== "base.marketplace" && people.length > 0 && (
          start ? <div className="p-2">{people.map((u) => <button key={u.id} type="button" onClick={() => { const t = A.openThread(c.meId, u.id, null); setStart(false); go({ page: nav.page, id: t }); }} className="block w-full text-left text-sm rounded-lg px-2 py-1.5 hover:bg-zinc-100">{u.name}</button>)}</div>
            : <button type="button" onClick={() => setStart(true)} className="w-full p-3 text-sm text-rose-600 font-semibold flex items-center gap-1"><Plus size={14} />New chat</button>
        )}
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white flex flex-col">
        {open ? (
          <>
            <div className="p-3 border-b border-zinc-100 font-bold">{other(open)?.name}</div>
            <div className="flex-1 p-4 space-y-2 overflow-y-auto">
              {msgs.map((m) => <div key={m.id} className={"max-w-[70%] rounded-2xl px-3 py-2 text-sm " + (m.fromId === c.meId ? "ml-auto bg-rose-600 text-white" : "bg-zinc-100")}>{m.text}</div>)}
              {!msgs.length && <div className="text-sm text-zinc-400">Say hello.</div>}
            </div>
            <form className="flex gap-2 p-3 border-t border-zinc-100" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { A.send(open.id, text.trim()); setText(""); } }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
              <Btn type="submit"><Send size={16} />Send</Btn>
            </form>
          </>
        ) : <div className="m-auto text-sm text-zinc-500">Pick a conversation</div>}
      </div>
    </div>
  );
}
