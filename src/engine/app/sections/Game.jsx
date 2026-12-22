"use client";
// StartZig Language - Game section v0.3 (phase 5)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Game.jsx
//
// Four simple games made from the demo's own records:
//   quiz  = which record does this description belong to (4 choices)
//   guess = guess a number of a record (its price or another number), higher / lower
//   wheel = spin a wheel of the records and pick one
//   cards = find the pairs of record names
// Scores are kept per person, with a best-score list.

import { useMemo, useState } from "react";
import { RotateCw, Trophy } from "lucide-react";
import { money, useDemo } from "../kit";
import { Btn, Empty, nameOfUser } from "./ui";
import { roles, val, titleOf, entityOf, mainEntity, L } from "../runtime.js";

export default function Game({ section, page }) {
  const c = useDemo();
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  const recs = c.data.records[entity.id] || [];
  const kind = section.kind || "quiz";
  const key = `${page.id}.${kind}`;
  const scores = L(c.data, "scores").filter((s) => s.game === key).sort((a, b) => b.score - a.score).slice(0, 5);
  const record = (score) => c.act((d, t) => { L(d, "scores").push({ game: key, userId: t.me, score, at: Date.now() }); });
  if (recs.length < 2) return <Empty>Add at least two {entity.plural.toLowerCase()} to play.</Empty>;
  const View = { quiz: Quiz, guess: Guess, wheel: Wheel, cards: Cards }[kind] || Quiz;
  return (
    <div className="mb-6 grid grid-cols-[1fr_260px] gap-6" data-game={kind}>
      <View entity={entity} recs={recs} record={record} />
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 self-start">
        <div className="font-bold mb-2 flex items-center gap-2"><Trophy size={16} />Best scores</div>
        {scores.length ? scores.map((s, i) => <div key={i} className="flex justify-between text-sm py-1"><span>{i + 1}. {nameOfUser(c.data, s.userId)}</span><b>{s.score}</b></div>) : <div className="text-sm text-zinc-500">No scores yet.</div>}
      </div>
    </div>
  );
}

const shuffle = (a, seed) => { const x = [...a]; let s = seed; for (let i = x.length - 1; i > 0; i -= 1) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

function Quiz({ entity, recs, record }) {
  const R = roles(entity);
  const clueField = R.desc || entity.fields.find((f) => f !== R.title && ["text", "choice", "place"].includes(f.type));
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState(null);
  const total = Math.min(5, recs.length);
  const order = useMemo(() => shuffle(recs, 7), [recs.length]); // eslint-disable-line react-hooks/exhaustive-deps
  if (round >= total) return <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center"><div className="text-3xl font-extrabold">{score} / {total}</div><Btn className="mt-4" onClick={() => { setRound(0); setScore(0); setPicked(null); }}>Play again</Btn></div>;
  const q = order[round];
  const choices = shuffle([q, ...shuffle(recs.filter((r) => r.id !== q.id), round + 3).slice(0, 3)], round + 11);
  const clue = clueField ? val(q, clueField) : "";
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6">
      <div className="text-xs text-zinc-500 mb-2">Question {round + 1} of {total} · score {score}</div>
      <div className="text-lg font-bold mb-4">Which {entity.name.toLowerCase()} is this? <span className="font-normal text-zinc-600">“{String(clue || "No clue")}”</span></div>
      <div className="grid grid-cols-2 gap-2">{choices.map((r) => (
        <button key={r.id} type="button" disabled={!!picked} onClick={() => { setPicked(r.id); if (r.id === q.id) setScore(score + 1); }}
          className={"rounded-xl border p-3 text-left font-semibold " + (picked ? (r.id === q.id ? "border-emerald-500 bg-emerald-50" : r.id === picked ? "border-rose-500 bg-rose-50" : "border-zinc-200") : "border-zinc-200 hover:border-zinc-900")}>{titleOf(entity, r)}</button>
      ))}</div>
      {picked && <Btn className="mt-4" onClick={() => { const last = round + 1 >= total; if (last) record(score); setRound(round + 1); setPicked(null); }}>{round + 1 >= total ? "See score" : "Next"}</Btn>}
    </div>
  );
}

function Guess({ entity, recs, record }) {
  const R = roles(entity);
  const f = R.price || R.number || entity.fields.find((x) => x.type === "rating");
  const [i, setI] = useState(0);
  const [g, setG] = useState("");
  const [tries, setTries] = useState([]);
  const [total, setTotal] = useState(0);
  if (!f) return <Empty>This game needs a number on each {entity.name.toLowerCase()}.</Empty>;
  const r = recs[i % recs.length];
  const answer = Number(val(r, f)) || 0;
  const done = tries.some((t) => Math.abs(t - answer) <= Math.max(0.5, answer * 0.05)) || tries.length >= 5;
  const show = (n) => (f.type === "money" ? money(n) : n);
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6">
      <div className="text-xs text-zinc-500 mb-2">Round {i + 1} · total {total} points · 5 tries</div>
      <div className="text-2xl font-extrabold mb-1">{titleOf(entity, r)}</div>
      <div className="text-zinc-600 mb-4">Guess the {f.name.toLowerCase()}</div>
      {!done && <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = Number(g); if (!Number.isNaN(n) && g !== "") { setTries([...tries, n]); setG(""); } }}><input aria-label="Your guess" value={g} onChange={(e) => setG(e.target.value.replace(/[^\d.]/g, ""))} className="h-11 w-40 rounded-xl border border-zinc-200 px-3" /><Btn type="submit">Guess</Btn></form>}
      <div className="mt-3 space-y-1 text-sm">{tries.map((t, k) => <div key={k}>{show(t)} · <b>{Math.abs(t - answer) <= Math.max(0.5, answer * 0.05) ? "Right!" : t < answer ? "Higher" : "Lower"}</b></div>)}</div>
      {done && (
        <div className="mt-4">
          <div className="font-semibold">The answer: {show(answer)}</div>
          <Btn className="mt-3" onClick={() => { const pts = tries.some((t) => Math.abs(t - answer) <= Math.max(0.5, answer * 0.05)) ? 6 - tries.length : 0; const sum = total + pts; setTotal(sum); record(sum); setI(i + 1); setTries([]); }}>Next round</Btn>
        </div>
      )}
    </div>
  );
}

function Wheel({ entity, recs, record }) {
  const list = recs.slice(0, 10);
  const [deg, setDeg] = useState(0);
  const [win, setWin] = useState(null);
  const [spins, setSpins] = useState(0);
  const step = 360 / list.length;
  const spin = () => {
    const pick = (spins * 7 + 3) % list.length;
    const target = deg + 1440 + (360 - (pick * step + step / 2)) - (deg % 360);
    setDeg(target); setWin(null); setSpins(spins + 1);
    setTimeout(() => { setWin(list[pick]); record(spins + 1); }, 2100);
  };
  const colors = ["#e11d48", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#db2777", "#4b5563", "#ea580c", "#0d9488"];
  const grad = list.map((_, k) => `${colors[k % colors.length]} ${k * step}deg ${(k + 1) * step}deg`).join(", ");
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-col items-center">
      <div className="relative w-72 h-72">
        <div className="absolute left-1/2 -top-2 -translate-x-1/2 z-10 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-zinc-900" />
        <div className="w-72 h-72 rounded-full transition-transform duration-[2000ms] ease-out relative" style={{ background: `conic-gradient(${grad})`, transform: `rotate(${deg}deg)` }}>
          {list.map((r, k) => <span key={r.id} className="absolute left-1/2 top-1/2 text-white text-[11px] font-bold origin-left whitespace-nowrap" style={{ transform: `rotate(${k * step + step / 2 - 90}deg) translateX(40px)` }}>{titleOf(entity, r).slice(0, 16)}</span>)}
        </div>
      </div>
      <Btn className="mt-5" onClick={spin}><RotateCw size={16} />Spin</Btn>
      {win && <div className="mt-3 text-lg font-extrabold" data-winner>{titleOf(entity, win)}</div>}
    </div>
  );
}

function Cards({ entity, recs, record }) {
  const names = recs.slice(0, 6).map((r) => titleOf(entity, r));
  const [seed, setSeed] = useState(1);
  const deck = useMemo(() => shuffle([...names, ...names].map((n, k) => ({ k, n })), seed), [seed, names.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState([]);
  const [found, setFound] = useState([]);
  const [moves, setMoves] = useState(0);
  const flip = (k) => {
    if (open.length === 2 || open.includes(k) || found.includes(deck[k].n)) return;
    const next = [...open, k];
    setOpen(next);
    if (next.length === 2) {
      setMoves(moves + 1);
      if (deck[next[0]].n === deck[next[1]].n) { const f = [...found, deck[k].n]; setFound(f); setOpen([]); if (f.length === names.length) record(Math.max(1, 30 - moves)); }
      else setTimeout(() => setOpen([]), 800);
    }
  };
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6">
      <div className="text-xs text-zinc-500 mb-3">Moves {moves} · pairs {found.length} of {names.length}</div>
      <div className="grid grid-cols-4 gap-2">{deck.map((card, k) => {
        const up = open.includes(k) || found.includes(card.n);
        return <button key={k} type="button" aria-label={up ? card.n : "Hidden card"} onClick={() => flip(k)} className={"h-20 rounded-xl text-xs font-bold p-2 " + (up ? "bg-white border-2 border-zinc-900" : "bg-zinc-900 text-white")}>{up ? card.n : "?"}</button>;
      })}</div>
      {found.length === names.length && <div className="mt-4 flex items-center gap-3"><b>All pairs in {moves} moves!</b><Btn onClick={() => { setSeed(seed + 1); setOpen([]); setFound([]); setMoves(0); }}>Play again</Btn></div>}
    </div>
  );
}
