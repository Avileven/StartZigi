"use client";
// StartZig Language - Notifications section v0.3
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Notifications.jsx

import { Text, ago, useDemo } from "../kit";
import { Btn, Empty } from "./ui";

export default function Notifications() {
  const c = useDemo();
  const { data: d, A, go, has, bp } = c;
  const list = d.notes.filter((n) => n.userId === c.meId).sort((a, b) => b.createdAt - a.createdAt);
  const s = d.settings[c.meId] || {};
  const kinds = bp.base === "base.marketplace"
    ? [["booking", "Bookings"], ["message", "Messages and questions"], ["review", "Reviews"], ["follow", "Followers and new listings"]]
    : [["task", "Things given to me"], ["message", "Messages and comments"], ["follow", "Likes and followers"], ["ai", "AI results"]];
  return (
    <div className="grid grid-cols-[1fr_280px] gap-6">
      <div>
        <div className="flex items-center justify-between mb-4"><h1 className="text-2xl font-extrabold"><Text p="title.notifications" d="Notifications" /></h1>{list.some((n) => !n.read) && <Btn kind="ghost" onClick={() => A.readNotes()}>Mark all as read</Btn>}</div>
        {list.length ? <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">{list.map((n) => (
          <button key={n.id} type="button" onClick={() => go(n.link)} className={"w-full text-left flex items-start gap-3 p-4 border-b border-zinc-100 hover:bg-zinc-50 " + (n.read ? "" : "bg-rose-50/40")}>
            <span className={"mt-1.5 w-2 h-2 rounded-full " + (n.read ? "bg-transparent" : "bg-rose-600")} />
            <span className="flex-1 text-sm">{n.text}<span className="block text-xs text-zinc-400 mt-0.5">{ago(n.createdAt)}</span></span>
          </button>))}</div> : <Empty>Nothing yet. Notifications appear here when something happens.</Empty>}
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 self-start">
        <div className="font-bold mb-3">Notify me about</div>
        {kinds.map(([k, l]) => <label key={k} className="flex items-center justify-between py-2 text-sm"><span>{l}</span><input type="checkbox" checked={s[k] !== false} onChange={(e) => A.setNoteSetting(k, e.target.checked)} /></label>)}
        <div className="text-xs text-zinc-500 mt-2">{[has("mod.email") && "Email", has("mod.sms") && "SMS"].filter(Boolean).join(" and ") || "In the app only"}{has("mod.email") || has("mod.sms") ? " too · see the Outbox" : " · add the Email or SMS module to send them out"}</div>
      </div>
    </div>
  );
}
