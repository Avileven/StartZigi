"use client";
// StartZig Language - Player section v1 (27.12)
// Target path in the project: src/engine/app/sections/Player.jsx
//
// Play and mix sounds or music, made in the browser (no files): each record of the entity is a track. Sleep and calm sounds
// (rain, ocean, wind, noise, fire, birds) are shaped noise; a track with a BPM plays a beat at that tempo; anything else a soft
// tone. Every track has its own volume, so several play together as a mix; a timer stops it. A breathing guide (in 4 · hold 4 ·
// out 6) runs with it. Built for sleep/focus sound apps and DJ sets (101-idea test: PureSound, Blendline).

import { useEffect, useRef, useState } from "react";
import { Play, Pause, Wind, Timer } from "lucide-react";
import { useDemo } from "../kit";
import { Btn } from "./ui";
import { entityOf, mainEntity, titleOf } from "../runtime.js";

const DEFAULT_TRACKS = ["Rain", "Ocean waves", "Forest birds", "Brown noise"];
const kindOf = (name, bpm) => {
  const n = name.toLowerCase();
  if (bpm) return "beat";
  if (/rain|storm|shower/.test(n)) return "rain";
  if (/ocean|wave|sea|surf/.test(n)) return "ocean";
  if (/wind|air|breeze/.test(n)) return "wind";
  if (/fire|crackl|camp/.test(n)) return "fire";
  if (/bird|forest|nature/.test(n)) return "birds";
  if (/noise|white|pink|brown|fan/.test(n)) return "noise";
  return "tone";
};

function makeTrack(ac, kind, bpm, seed) {
  const out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  const stops = [];
  const noise = (color) => {
    const len = ac.sampleRate * 2; const buf = ac.createBuffer(1, len, ac.sampleRate); const ch = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = color === "brown" ? (last + 0.02 * w) / 1.02 : w; ch[i] = color === "brown" ? last * 3.5 : w; }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.start(); stops.push(() => src.stop()); return src;
  };
  if (kind === "beat") {
    const g = ac.createGain(); g.connect(out); const every = 60 / bpm; let next = ac.currentTime + 0.05; let beat = 0;
    const tick = setInterval(() => {
      while (next < ac.currentTime + 0.2) {
        const o = ac.createOscillator(); const e = ac.createGain(); o.frequency.value = beat % 4 === 0 ? 60 : 180; o.type = beat % 4 === 0 ? "sine" : "triangle";
        e.gain.setValueAtTime(0.9, next); e.gain.exponentialRampToValueAtTime(0.001, next + 0.18); o.connect(e); e.connect(g); o.start(next); o.stop(next + 0.2);
        next += every; beat++;
      }
    }, 50);
    stops.push(() => clearInterval(tick));
  } else if (kind === "tone") {
    const f = [196, 220, 247, 262, 294][seed % 5];
    for (const m of [1, 1.5]) { const o = ac.createOscillator(); o.frequency.value = f * m; const g = ac.createGain(); g.gain.value = m === 1 ? 0.25 : 0.1; o.connect(g); g.connect(out); o.start(); stops.push(() => o.stop()); }
  } else {
    const src = noise(kind === "noise" || kind === "ocean" ? "brown" : "white");
    const filt = ac.createBiquadFilter(); filt.type = kind === "rain" || kind === "fire" ? "highpass" : "lowpass";
    filt.frequency.value = { rain: 900, fire: 1800, wind: 500, ocean: 600, noise: 900, birds: 3000 }[kind] || 800;
    const g = ac.createGain(); g.gain.value = kind === "fire" ? 0.25 : 0.6; src.connect(filt); filt.connect(g); g.connect(out);
    if (kind === "ocean" || kind === "wind") { const lfo = ac.createOscillator(); lfo.frequency.value = kind === "ocean" ? 0.12 : 0.2; const lg = ac.createGain(); lg.gain.value = 0.4; lfo.connect(lg); lg.connect(g.gain); lfo.start(); stops.push(() => lfo.stop()); }
    if (kind === "birds") {
      const t = setInterval(() => { const o = ac.createOscillator(); const e = ac.createGain(); const s = ac.currentTime; o.frequency.setValueAtTime(2200 + Math.random() * 1500, s); o.frequency.exponentialRampToValueAtTime(3800, s + 0.12); e.gain.setValueAtTime(0.15, s); e.gain.exponentialRampToValueAtTime(0.001, s + 0.15); o.connect(e); e.connect(out); o.start(s); o.stop(s + 0.16); }, 700 + seed * 90);
      stops.push(() => clearInterval(t));
    }
  }
  return { out, stop: () => { stops.forEach((s) => { try { s(); } catch { /* already stopped */ } }); try { out.disconnect(); } catch { /* gone */ } } };
}

export default function Player({ section }) {
  const c = useDemo();
  const entity = section.entity ? entityOf(c.bp, section.entity) : mainEntity(c.bp);
  const bpmF = entity && entity.fields.find((f) => /bpm|tempo/i.test(f.name) && f.type === "number");
  const recs = entity ? (c.data.records[entity.id] || []).slice(0, 8) : [];
  const tracks = recs.length ? recs.map((r, i) => ({ id: r.id, name: titleOf(entity, r), bpm: bpmF ? Number(r.v[bpmF.id]) || 0 : 0, i })) : DEFAULT_TRACKS.map((n, i) => ({ id: `d${i}`, name: n, bpm: 0, i }));
  const [vol, setVol] = useState(() => Object.fromEntries(tracks.map((t, i) => [t.id, i === 0 ? 0.6 : 0])));
  const [playing, setPlaying] = useState(false);
  const [timer, setTimer] = useState(0); // minutes, 0 = no timer
  const [left, setLeft] = useState(0);
  const [breath, setBreath] = useState(false);
  const [phase, setPhase] = useState({ name: "In", n: 4 });
  const ac = useRef(null); const live = useRef({});

  const stopAll = () => { Object.values(live.current).forEach((t) => t.stop()); live.current = {}; setPlaying(false); };
  const start = () => {
    try {
      const A = ac.current || new (window.AudioContext || window.webkitAudioContext)(); ac.current = A; A.resume && A.resume();
      for (const t of tracks) { const k = makeTrack(A, kindOf(t.name, t.bpm), t.bpm, t.i); k.out.gain.value = (vol[t.id] || 0) * 0.5; live.current[t.id] = k; }
    } catch { /* no sound here (tests, old browsers): the player still shows its state */ }
    setPlaying(true); if (timer) setLeft(timer * 60);
  };
  useEffect(() => () => stopAll(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { for (const t of tracks) { const k = live.current[t.id]; if (k) k.out.gain.value = (vol[t.id] || 0) * 0.5; } }, [vol]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing || !left) return undefined;
    const t = setInterval(() => setLeft((s) => { if (s <= 1) { stopAll(); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
  }, [playing, left > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!breath) return undefined;
    const steps = [{ name: "In", n: 4 }, { name: "Hold", n: 4 }, { name: "Out", n: 6 }]; let i = 0; let s = steps[0].n; setPhase({ ...steps[0] });
    const t = setInterval(() => { s--; if (s <= 0) { i = (i + 1) % 3; s = steps[i].n; } setPhase({ name: steps[i].name, n: s }); }, 1000);
    return () => clearInterval(t);
  }, [breath]);

  const mixOn = tracks.filter((t) => (vol[t.id] || 0) > 0);
  const scale = phase.name === "In" ? 1.25 : phase.name === "Hold" ? 1.25 : 0.8;
  return (
    <div className="mb-6 grid md:grid-cols-[1fr_280px] gap-5" data-player>
      <div className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-xl font-extrabold">{playing ? "Playing your mix" : "Make your mix"}</div>
            <div className="text-sm text-zinc-500">{mixOn.length ? mixOn.map((t) => t.name).join(" + ") : "Turn up a track to add it"}</div>
          </div>
          <button type="button" onClick={() => (playing ? stopAll() : start())} disabled={!mixOn.length} data-player-play
            className="w-14 h-14 rounded-full flex items-center justify-center text-white disabled:opacity-40" style={{ background: "var(--primary)" }}>
            {playing ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
          </button>
        </div>
        <div className="space-y-3">
          {tracks.map((t) => (
            <label key={t.id} className="flex items-center gap-3" data-track>
              <span className={"w-2 h-2 rounded-full " + ((vol[t.id] || 0) > 0 && playing ? "animate-pulse" : "")} style={{ background: (vol[t.id] || 0) > 0 ? "var(--primary)" : "#d4d4d8" }} />
              <span className="w-40 text-sm font-semibold truncate">{t.name}{t.bpm ? <span className="text-zinc-400 font-normal"> · {t.bpm} BPM</span> : null}</span>
              <input type="range" min="0" max="1" step="0.05" value={vol[t.id] || 0} onChange={(e) => setVol({ ...vol, [t.id]: Number(e.target.value) })} className="flex-1" aria-label={`${t.name} volume`} />
            </label>
          ))}
        </div>
        <div className="flex items-center gap-2 mt-5 text-sm">
          <Timer size={16} className="text-zinc-500" />Stop after
          {[0, 15, 30, 60].map((m) => <button key={m} type="button" onClick={() => setTimer(m)} className={"rounded-full px-3 h-8 border " + (timer === m ? "bg-zinc-900 text-white border-zinc-900" : "border-zinc-200")}>{m ? `${m} min` : "Never"}</button>)}
          {playing && left > 0 && <span className="ml-auto text-zinc-500" data-player-left>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} left</span>}
        </div>
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-col items-center text-center" data-breath>
        <div className="font-bold flex items-center gap-2"><Wind size={16} />Breathing</div>
        <div className="my-6 w-40 h-40 rounded-full flex items-center justify-center text-white font-extrabold text-xl"
          style={{ background: "var(--primary)", transform: `scale(${breath ? scale : 1})`, transition: `transform ${phase.name === "Out" ? 6 : 4}s ease-in-out`, opacity: 0.9 }} data-breath-phase={breath ? phase.name : ""}>
          {breath ? <span>{phase.name}<br /><span className="text-3xl">{phase.n}</span></span> : "Ready"}
        </div>
        <Btn kind={breath ? "ghost" : "dark"} onClick={() => setBreath(!breath)}>{breath ? "Stop" : "Start breathing"}</Btn>
        <div className="text-xs text-zinc-500 mt-3">In 4 · hold 4 · out 6</div>
      </div>
    </div>
  );
}
