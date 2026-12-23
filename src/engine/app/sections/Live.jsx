"use client";
// StartZig Language - Live room section v0.3 (phase 5)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Live.jsx
//
// A live room: the person's own camera (the browser asks first), the other people as tiles,
// a chat where the sample people also write, and reactions. For video chat, streams and live events.

import { useEffect, useRef, useState } from "react";
import { Video, VideoOff, Mic, MicOff, PhoneOff, Send } from "lucide-react";
import { Img, useDemo } from "../kit";
import { Btn, nameOfUser } from "./ui";
import { L } from "../runtime.js";
import { uid } from "../../library/content.js";

const LINES = ["Hi everyone!", "Can you hear me?", "Great point", "This is fun", "Thanks for having me", "👏"];

export default function Live({ page }) {
  const c = useDemo();
  const { data: d } = c;
  const room = `live.${page.id}`;
  const [inRoom, setIn] = useState(false);
  const [cam, setCam] = useState(true);
  const [mic, setMic] = useState(true);
  const [camErr, setCamErr] = useState("");
  const [text, setText] = useState("");
  const video = useRef(null);
  const stream = useRef(null);
  const others = d.users.filter((u) => u.id !== c.meId).slice(0, 5);
  const chat = L(d, "live").filter((m) => m.room === room);
  const say = (fromId, t) => c.act((dd) => { L(dd, "live").push({ id: uid("lv"), room, fromId, text: t, at: Date.now() }); });

  useEffect(() => {
    if (!inRoom || !cam) return undefined;
    let stop = false;
    (async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("no camera");
        const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (stop) { s.getTracks().forEach((t) => t.stop()); return; }
        stream.current = s; if (video.current) video.current.srcObject = s; setCamErr("");
      } catch { setCamErr("Camera is off or not allowed"); }
    })();
    return () => { stop = true; if (stream.current) { stream.current.getTracks().forEach((t) => t.stop()); stream.current = null; } };
  }, [inRoom, cam]);

  useEffect(() => {
    if (!inRoom || !others.length) return undefined;
    let i = 0;
    const t = setInterval(() => { const u = others[i % others.length]; say(u.id, LINES[i % LINES.length]); i += 1; if (i >= 4) clearInterval(t); }, 2500);
    return () => clearInterval(t);
  }, [inRoom]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!inRoom) {
    return (
      <div className="mb-6 rounded-2xl bg-[#16181d] text-white p-10 text-center" data-live>
        <div className="text-2xl font-extrabold">Live room</div>
        <div className="text-zinc-400 mt-1">{others.length} people are here: {others.map((u) => u.name).join(", ")}</div>
        <Btn className="mt-5" onClick={() => setIn(true)}><Video size={16} />Join</Btn>
      </div>
    );
  }
  return (
    <div className="mb-6 grid grid-cols-[1fr_300px] gap-4" data-live>
      <div className="rounded-2xl bg-[#16181d] p-3">
        <div className="grid grid-cols-3 gap-3">
          <div className="relative aspect-video rounded-xl bg-zinc-800 overflow-hidden">
            {cam && !camErr ? <video ref={video} autoPlay muted playsInline className="w-full h-full object-cover -scale-x-100" /> : <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs text-center p-2">{camErr || "Camera off"}</div>}
            <span className="absolute bottom-1 left-2 text-white text-xs font-semibold">You{mic ? "" : " · muted"}</span>
          </div>
          {others.map((u, i) => (
            <div key={u.id} className="relative aspect-video rounded-xl overflow-hidden">
              <Img k={`user.${u.id}`} word="portrait" n={i + 3} className="w-full h-full" editable={false} />
              <span className="absolute bottom-1 left-2 text-white text-xs font-semibold drop-shadow">{u.name}</span>
            </div>
          ))}
        </div>
        <div className="flex justify-center gap-2 mt-3">
          <Btn kind="ghost" label={mic ? "Mute" : "Unmute"} onClick={() => setMic(!mic)}>{mic ? <Mic size={16} /> : <MicOff size={16} />}</Btn>
          <Btn kind="ghost" label={cam ? "Camera off" : "Camera on"} onClick={() => setCam(!cam)}>{cam ? <Video size={16} /> : <VideoOff size={16} />}</Btn>
          <Btn label="Leave" onClick={() => setIn(false)}><PhoneOff size={16} />Leave</Btn>
        </div>
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white flex flex-col">
        <div className="p-3 border-b border-zinc-100 font-bold text-sm">Chat</div>
        <div className="flex-1 p-3 space-y-1.5 text-sm overflow-y-auto max-h-72">{chat.map((m) => <div key={m.id}><b>{m.fromId === c.meId ? "You" : nameOfUser(d, m.fromId)}:</b> {m.text}</div>)}</div>
        <form className="flex gap-2 p-2 border-t border-zinc-100" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { say(c.meId, text.trim()); setText(""); } }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something" className="flex-1 h-9 rounded-lg border border-zinc-200 px-2 text-sm" />
          <Btn type="submit" label="Send" className="h-9 px-3"><Send size={14} /></Btn>
        </form>
      </div>
    </div>
  );
}
