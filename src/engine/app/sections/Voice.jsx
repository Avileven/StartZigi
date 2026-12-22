"use client";
// StartZig Language - Voice section v0.3 (phase 5)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Voice.jsx
//
// Talk and listen with the browser's own speech: the microphone writes what the person says
// (Chrome and Edge), and "Read aloud" speaks text. Where the browser cannot listen, the person types.
// With the AI tool on, what was said is answered by the AI and read aloud.

import { useEffect, useRef, useState } from "react";
import { Mic, Square as Stop, Volume2, Sparkles } from "lucide-react";
import { useDemo } from "../kit";
import { Btn } from "./ui";
import { L } from "../runtime.js";
import { uid } from "../../library/content.js";

const speak = (text) => { try { const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); return true; } catch { return false; } };

export default function Voice({ page }) {
  const c = useDemo();
  const [text, setText] = useState("");
  const [live, setLive] = useState("");
  const [on, setOn] = useState(false);
  const [can, setCan] = useState(true);
  const [busy, setBusy] = useState(false);
  const rec = useRef(null);
  const notes = L(c.data, "voice").filter((v) => v.page === page.id && v.userId === c.meId);
  useEffect(() => { const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition); setCan(!!SR); }, []);
  const start = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setCan(false); return; }
    const r = new SR(); r.lang = "en-US"; r.interimResults = true; r.continuous = true;
    r.onresult = (e) => { let fin = "", tmp = ""; for (let i = e.resultIndex; i < e.results.length; i += 1) { if (e.results[i].isFinal) fin += e.results[i][0].transcript; else tmp += e.results[i][0].transcript; } if (fin) setText((t) => (t ? t + " " : "") + fin.trim()); setLive(tmp); };
    r.onerror = () => { setOn(false); }; r.onend = () => { setOn(false); setLive(""); };
    rec.current = r; r.start(); setOn(true);
  };
  const stop = () => { if (rec.current) rec.current.stop(); setOn(false); };
  const keep = (t, answer) => c.act((d, tt) => { L(d, "voice").unshift({ id: uid("vc"), page: page.id, userId: tt.me, text: t, answer: answer || "", at: Date.now() }); });
  const askAI = async () => {
    if (!text.trim() || !c.ask) return;
    setBusy(true);
    try { const a = String((await c.ask(`${c.bp.ai?.task || "Answer the user briefly and kindly."}\nThe user said: "${text.trim()}"\nAnswer in 2 to 4 short sentences.`)) || ""); keep(text.trim(), a); speak(a); setText(""); }
    finally { setBusy(false); }
  };
  return (
    <div className="mb-6 max-w-2xl" data-voice>
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center">
        <button type="button" aria-label={on ? "Stop listening" : "Start listening"} onClick={on ? stop : start} disabled={!can}
          className={"w-20 h-20 rounded-full mx-auto flex items-center justify-center text-white " + (on ? "bg-rose-600 animate-pulse" : can ? "bg-zinc-900" : "bg-zinc-300")}>{on ? <Stop size={28} /> : <Mic size={28} />}</button>
        <div className="text-sm text-zinc-500 mt-3">{!can ? "This browser cannot listen. Type below instead." : on ? "Listening… speak now" : "Press to talk"}</div>
        <textarea aria-label="What was said" value={text + (live ? " " + live : "")} onChange={(e) => setText(e.target.value)} placeholder="What you say appears here" className="w-full h-24 mt-4 rounded-xl border border-zinc-200 p-3 text-sm" />
        <div className="flex justify-center gap-2 mt-3">
          <Btn kind="ghost" onClick={() => speak(text || "Nothing to read yet")}><Volume2 size={16} />Read aloud</Btn>
          {c.has("f.generate") && <Btn onClick={askAI} disabled={busy || !text.trim()}><Sparkles size={16} />{busy ? "Thinking…" : "Answer me"}</Btn>}
          <Btn kind="dark" disabled={!text.trim()} onClick={() => { keep(text.trim()); setText(""); }}>Save</Btn>
        </div>
      </div>
      {notes.length > 0 && <div className="mt-4 space-y-2">{notes.map((n) => (
        <div key={n.id} className="rounded-xl border border-zinc-200 bg-white p-3 text-sm">
          <div><b>You:</b> {n.text}</div>{n.answer && <div className="mt-1 text-zinc-700"><b>{c.bp.names.app}:</b> {n.answer}</div>}
          <button type="button" className="text-xs text-rose-600 font-semibold mt-1" onClick={() => speak(n.answer || n.text)}>Play</button>
        </div>))}</div>}
    </div>
  );
}
