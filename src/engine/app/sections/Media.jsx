"use client";
// StartZig Language - Media player v0.3 (phase 5): the "media" field type
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Media.jsx
//
// Approved 22.12: a video or audio field plays. An uploaded file plays as itself. A sample value
// (just a name) plays a short sample made in the browser: a tune for audio, a moving picture for video.

import { useEffect, useRef, useState } from "react";
import { Play, Pause, Upload } from "lucide-react";

const isVideo = (field, value) => /video|clip|trailer|film|movie|reel/i.test(field.name) || /^data:video|\.(mp4|webm|mov)$/i.test(String(value || ""));

export function MediaPlayer({ field, value, compact = false }) {
  const v = String(value || "");
  if (v.startsWith("data:") && compact) return <span className="inline-flex items-center gap-1 text-sm"><Play size={14} />{field.name}</span>;
  if (v.startsWith("data:")) {
    return v.startsWith("data:video") ? <video src={v} controls className="w-full max-w-md rounded-xl" onClick={(e) => e.stopPropagation()} />
      : <audio src={v} controls className="w-full max-w-md" onClick={(e) => e.stopPropagation()} />;
  }
  return <Sample video={isVideo(field, value)} label={v || field.name} compact={compact} />;
}

function Sample({ video, label, compact }) {
  const [on, setOn] = useState(false);
  const [t, setT] = useState(0);
  const ac = useRef(null);
  const cv = useRef(null);
  const LEN = 8;
  useEffect(() => {
    if (!on) return undefined;
    let raf; const t0 = performance.now();
    try {
      const A = new (window.AudioContext || window.webkitAudioContext)(); ac.current = A;
      const notes = [262, 330, 392, 523, 392, 330, 294, 349, 440, 349, 294, 262];
      notes.forEach((f, i) => { const o = A.createOscillator(); const g = A.createGain(); o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, A.currentTime + i * 0.66); g.gain.exponentialRampToValueAtTime(0.12, A.currentTime + i * 0.66 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + i * 0.66 + 0.6); o.connect(g).connect(A.destination); o.start(A.currentTime + i * 0.66); o.stop(A.currentTime + i * 0.66 + 0.65); });
    } catch { /* no sound in this browser */ }
    const loop = (now) => {
      const s = (now - t0) / 1000; setT(Math.min(LEN, s));
      const el = cv.current;
      if (el) { const g = el.getContext("2d"); const w = el.width, h = el.height; const k = s / LEN;
        const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, `hsl(${(k * 360) % 360},70%,45%)`); grd.addColorStop(1, `hsl(${(k * 360 + 120) % 360},70%,35%)`); g.fillStyle = grd; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 6; i += 1) { g.beginPath(); g.fillStyle = "rgba(255,255,255,0.25)"; g.arc((w / 6) * i + Math.sin(s * 2 + i) * 30 + 30, h / 2 + Math.cos(s * 1.5 + i) * 40, 18 + 10 * Math.sin(s + i), 0, Math.PI * 2); g.fill(); }
        g.fillStyle = "#fff"; g.font = "bold 18px sans-serif"; g.fillText(label.slice(0, 32), 16, h - 18); }
      if (s < LEN) raf = requestAnimationFrame(loop); else setOn(false);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); try { ac.current && ac.current.close(); } catch { /* closed */ } };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  const bar = <div className="h-1.5 bg-white/30 rounded-full flex-1"><div className="h-1.5 bg-white rounded-full" style={{ width: `${(t / LEN) * 100}%` }} /></div>;
  const btn = <button type="button" aria-label={on ? "Pause sample" : "Play sample"} onClick={(e) => { e.stopPropagation(); setT(0); setOn(!on); }} className="w-9 h-9 rounded-full bg-white text-zinc-900 flex items-center justify-center shrink-0">{on ? <Pause size={16} /> : <Play size={16} />}</button>;
  if (video && !compact) {
    return (
      <div className="relative w-full max-w-md aspect-video rounded-xl overflow-hidden bg-[#16181d]" onClick={(e) => e.stopPropagation()} data-media="video">
        <canvas ref={cv} width={448} height={252} className="w-full h-full" />
        {!on && t === 0 && <div className="absolute inset-0 flex items-center justify-center text-white/80 text-sm">{label}</div>}
        <div className="absolute bottom-0 inset-x-0 p-2 flex items-center gap-2 bg-gradient-to-t from-black/60">{btn}{bar}<span className="text-white text-xs">0:0{Math.floor(t)} / 0:0{LEN}</span></div>
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-[#16181d] text-white pl-1 pr-3 py-1 w-64 max-w-full" onClick={(e) => e.stopPropagation()} data-media="audio">
      {btn}<span className="text-xs truncate w-20">{label}</span>{bar}
    </div>
  );
}

/** Upload a real audio or video file for a media field (kept small). */
export function MediaInput({ value, onChange }) {
  const [err, setErr] = useState("");
  return (
    <span className="flex items-center gap-2 mt-1">
      <input value={String(value || "").startsWith("data:") ? "Uploaded file" : value || ""} onChange={(e) => onChange(e.target.value)} placeholder="Name of the clip" className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 font-normal" />
      <label className="h-10 px-3 rounded-xl border border-zinc-300 flex items-center gap-1 text-sm font-semibold cursor-pointer"><Upload size={14} />Upload
        <input type="file" accept="audio/*,video/*" className="hidden" onChange={(e) => {
          const f = e.target.files && e.target.files[0]; e.target.value = "";
          if (!f) return; if (f.size > 4e6) { setErr("Up to 4 MB in a demo"); return; }
          const r = new FileReader(); r.onload = () => { setErr(""); onChange(r.result); }; r.readAsDataURL(f);
        }} /></label>
      {err && <span className="text-xs text-rose-700">{err}</span>}
    </span>
  );
}
