"use client";
// StartZig Language - Guided program sections v0.1
// Created: 2026-12-25
// Changed 2026-12-30: the pictures of steps and chapters are drawings in the demo's colours (founder: fewer ordinary photos).
// Changed 2026-12-28: a step of the path never sticks out past the screen (its width takes off its step-in).
// Target path in the project: src/engine/app/sections/Program.jsx
//
// The screens of the Guided program template, on what Duolingo and coaching apps share:
//   Path          the units and steps as a path; done, current and locked steps; a "Continue" card; open a step,
//                 read it, do its task, mark it done (streak, progress and badges move)
//   Progress      streak, percent done, steps per day of the last two weeks, badges earned and locked
//   Check-in      the weekly questions; the coach answers a moment later (a notification and a reply under it)
//   Challenges    challenges or missions to join (when the Blueprint has them)
//   Program       the coach's builder: rename units and steps, edit what a step says, add a step
//   Participants  the coach's list: each member's progress, streak and last check-in, with a reply box

import { useState } from "react";
import { Flame, Lock, Check, Trophy, Play } from "lucide-react";
import { Text, Img, useDemo } from "../kit";
import { Btn } from "./ui";

const card = "rounded-2xl bg-white border border-zinc-200";
const DAY = 86400e3;
const dayOf = (t) => Math.floor((t - new Date().getTimezoneOffset() * 60e3) / DAY);

/** All steps in order, the Blueprint's and the ones the coach added. */
export function stepsOf(c) {
  const P = c.bp.program;
  const added = c.data.addedSteps || {};
  return P.units.map((u) => ({ ...u, steps: [...u.steps, ...(added[u.id] || [])] }));
}
const flat = (units) => units.flatMap((u) => u.steps.map((s) => ({ ...s, unit: u })));
export function streakOf(days = []) {
  const set = new Set(days.map(dayOf));
  let n = 0, d = dayOf(Date.now());
  if (!set.has(d)) d -= 1; // today not done yet: the streak is still alive from yesterday
  while (set.has(d)) { n++; d--; }
  return n;
}
const tx = (c, p, d) => (c.demo.texts && c.demo.texts[p]) || d;

export function Path() {
  const c = useDemo();
  const units = stepsOf(c);
  const all = flat(units);
  const pr = c.data.progress || { done: [], days: [] };
  const next = all.find((s) => !pr.done.includes(s.id));
  const [open, setOpen] = useState(null);
  const step = all.find((s) => s.id === open);
  if (step) return <StepPage step={step} back={() => setOpen(null)} onNext={(id) => setOpen(id)} all={all} />;
  const pct = Math.round((pr.done.length / Math.max(1, all.length)) * 100);
  return (
    <div data-section="path" className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
      <div>
        {units.map((u, ui) => (
          <div key={u.id} className="mb-6" data-unit={u.id}>
            <div className={card + " px-4 py-3 mb-3 flex items-center gap-3"}><span className="text-xs font-bold text-zinc-500">UNIT {ui + 1}</span><span className="font-semibold"><Text p={`prog.unit.${u.id}`} d={u.name} /></span>
              <span className="ml-auto text-xs text-zinc-500">{u.steps.filter((s) => pr.done.includes(s.id)).length}/{u.steps.length}</span></div>
            <div className="space-y-2 pl-2">
              {u.steps.map((s, si) => {
                const done = pr.done.includes(s.id), cur = next && next.id === s.id;
                const locked = !done && !cur;
                return (
                  <button key={s.id} type="button" data-step={s.id} data-state={done ? "done" : cur ? "current" : "locked"} onClick={() => !locked && setOpen(s.id)}
                    style={{ marginLeft: `${[0, 28, 56, 28][si % 4]}px`, width: `min(420px, calc(100% - ${[0, 28, 56, 28][si % 4]}px))` }}
                    className={"flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-left " + (cur ? "border-zinc-900 bg-white shadow-sm" : done ? "border-zinc-200 bg-white" : "border-dashed border-zinc-300 text-zinc-400 cursor-default")}>
                    <span className={"w-10 h-10 rounded-full flex items-center justify-center shrink-0 " + (done ? "bg-emerald-500 text-white" : cur ? "bg-zinc-900 text-white" : "bg-zinc-100")}>{done ? <Check size={18} /> : locked ? <Lock size={16} /> : <Play size={16} />}</span>
                    <span className="min-w-0"><span className="block font-semibold truncate">{tx(c, `prog.step.${s.id}`, s.title)}</span><span className="block text-xs text-zinc-500">{s.minutes} min</span></span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <aside className="space-y-4 lg:sticky lg:top-4">
        <div className={card + " p-4 flex items-center gap-4"} data-streak>
          <Flame className="text-orange-500" size={32} /><div><div className="text-2xl font-extrabold">{streakOf(pr.days)} days</div><div className="text-xs text-zinc-500">streak</div></div>
          <div className="ml-auto text-right"><div className="text-2xl font-extrabold">{pct}%</div><div className="text-xs text-zinc-500">done</div></div>
        </div>
        {next ? (
          <div className={card + " p-4"} data-next>
            <div className="text-xs font-bold text-zinc-500 mb-1">NEXT · {tx(c, `prog.unit.${next.unit.id}`, next.unit.name)}</div>
            <div className="font-semibold text-lg leading-snug">{tx(c, `prog.step.${next.id}`, next.title)}</div>
            <div className="text-sm text-zinc-500 mt-1">{next.minutes} min</div>
            <Btn className="mt-3 w-full" onClick={() => setOpen(next.id)}>Continue</Btn>
          </div>
        ) : <div className={card + " p-4 text-center"}><Trophy className="mx-auto text-amber-500" size={32} /><div className="font-semibold mt-2">Program finished</div></div>}
      </aside>
    </div>
  );
}

function StepPage({ step, back, onNext, all }) {
  const c = useDemo();
  const pr = c.data.progress || { done: [], days: [] };
  const done = pr.done.includes(step.id);
  const [did, setDid] = useState(done);
  const i = all.findIndex((s) => s.id === step.id);
  const nextStep = all[i + 1];
  function finish() {
    c.act((d, t) => {
      const p = d.progress || (d.progress = { done: [], days: [], badges: [] });
      if (!p.done.includes(step.id)) p.done.push(step.id);
      p.days = [...(p.days || []), Date.now()];
      const B = c.bp.program.badges;
      const earn = (k) => { if (B[k] && !(p.badges || []).includes(B[k])) { p.badges = [...(p.badges || []), B[k]]; t.notify(t.me, "badge", `You earned the badge "${B[k]}"`, { page: "progress" }, `New badge: ${B[k]}`); } };
      earn(0);
      if (streakOf(p.days) >= 3) earn(1);
      if (step.unit.steps.every((s) => p.done.includes(s.id))) earn(2);
      if (p.done.length >= Math.ceil(all.length / 2)) earn(3);
      if (p.done.length >= all.length) earn(4);
    });
    c.saved && c.saved();
  }
  return (
    <div data-step-page={step.id} className="max-w-3xl">
      <button type="button" onClick={back} className="text-sm font-semibold text-zinc-500 mb-3">← Back to the path</button>
      <div className={card + " overflow-hidden"}>
        <Img k={`prog.img.${step.id}`} word={step.title} n={i} plain className="h-44 w-full" />
        <div className="p-6">
          <div className="text-xs font-bold text-zinc-500">{tx(c, `prog.unit.${step.unit.id}`, step.unit.name)} · {step.minutes} min</div>
          <h2 className="text-2xl font-extrabold mt-1"><Text p={`prog.step.${step.id}`} d={step.title} /></h2>
          <p className="mt-3 text-zinc-700 leading-relaxed"><Text p={`prog.content.${step.id}`} d={step.content || "What this step is about."} /></p>
          {step.task && (
            <label className="mt-5 flex items-start gap-3 rounded-xl border border-zinc-200 p-4 cursor-pointer" data-task>
              <input type="checkbox" checked={did} onChange={(e) => setDid(e.target.checked)} className="mt-1 w-5 h-5" />
              <span><span className="block text-xs font-bold text-zinc-500">YOUR TASK</span><Text p={`prog.task.${step.id}`} d={step.task} /></span>
            </label>
          )}
          <div className="mt-5 flex gap-2">
            {done ? <span className="h-10 px-4 rounded-xl bg-emerald-50 text-emerald-700 font-semibold inline-flex items-center gap-2"><Check size={16} />Done</span>
              : <Btn onClick={finish} disabled={!!step.task && !did}>{step.task && !did ? "Do the task first" : "Mark as done"}</Btn>}
            {done && nextStep && <Btn kind="ghost" onClick={() => onNext(nextStep.id)}>Next step →</Btn>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Progress() {
  const c = useDemo();
  const all = flat(stepsOf(c));
  const pr = c.data.progress || { done: [], days: [], badges: [] };
  const today = dayOf(Date.now());
  const per = Array.from({ length: 14 }, (_, k) => (pr.days || []).filter((t) => dayOf(t) === today - 13 + k).length);
  const max = Math.max(1, ...per);
  const pct = Math.round((pr.done.length / Math.max(1, all.length)) * 100);
  return (
    <div data-section="progress" className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <div className={card + " p-4"}><div className="text-xs text-zinc-500">Streak</div><div className="text-3xl font-extrabold flex items-center gap-2"><Flame className="text-orange-500" />{streakOf(pr.days)} days</div></div>
        <div className={card + " p-4"}><div className="text-xs text-zinc-500">Program done</div><div className="text-3xl font-extrabold">{pct}%</div><div className="h-2 rounded-full bg-zinc-100 mt-2"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div></div>
        <div className={card + " p-4"}><div className="text-xs text-zinc-500">Steps done</div><div className="text-3xl font-extrabold">{pr.done.length} of {all.length}</div></div>
      </div>
      <div className={card + " p-4"}>
        <div className="text-sm font-semibold mb-3">Steps per day, last two weeks</div>
        <div className="flex items-end gap-2 h-32">{per.map((n, k) => <div key={k} className="flex-1 h-full flex flex-col items-center justify-end gap-1"><div className="w-full rounded-t-md bg-emerald-500" style={{ height: `${(n / max) * 85}%`, minHeight: n ? 6 : 2, opacity: n ? 1 : 0.2 }} /><span className="text-[10px] text-zinc-400">{k === 13 ? "Today" : ""}</span></div>)}</div>
      </div>
      <div className={card + " p-4"}>
        <div className="text-sm font-semibold mb-3">Badges</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">{c.bp.program.badges.map((b) => { const on = (pr.badges || []).includes(b); return <div key={b} data-badge={b} data-earned={on ? "1" : "0"} className={"rounded-2xl border p-3 text-center " + (on ? "border-amber-300 bg-amber-50" : "border-dashed border-zinc-300 text-zinc-400")}><Trophy className={"mx-auto " + (on ? "text-amber-500" : "")} /><div className="text-xs font-semibold mt-1">{b}</div></div>; })}</div>
      </div>
    </div>
  );
}

export function Checkin() {
  const c = useDemo();
  const P = c.bp.program;
  const [ans, setAns] = useState({});
  const [err, setErr] = useState("");
  const list = c.data.checkins || [];
  const me = c.meId;
  function submit(e) {
    e.preventDefault();
    if (P.checkin.some((q, i) => !String(ans[i] ?? "").trim())) { setErr("Answer every question"); return; }
    setErr("");
    const id = `ci${Date.now()}`;
    c.act((d) => { d.checkins = [{ id, userId: me, at: Date.now(), answers: P.checkin.map((q, i) => ({ q: q.q, a: String(ans[i]) })), reply: null }, ...(d.checkins || [])]; });
    setAns({});
    setTimeout(() => c.act((d, t) => {
      const x = (d.checkins || []).find((y) => y.id === id); if (!x || x.reply) return;
      x.reply = { by: P.coach, text: "Thanks for the check-in. Good work this week. Keep the same pace and try the next step tomorrow morning.", at: Date.now() };
      t.notify(t.me, "coach", `${P.coach} replied to your check-in`, { page: "check_in" }, `${P.coach} replied`);
    }), 2500);
  }
  return (
    <div data-section="checkin" className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 items-start">
      <form onSubmit={submit} className={card + " p-5"} data-checkin-form>
        <div className="font-semibold mb-4">This week's check-in</div>
        {P.checkin.map((q, i) => (
          <div key={i} className="mb-4">
            <div className="text-sm font-medium mb-1.5">{q.q}</div>
            {q.type === "scale" ? <div className="flex gap-1.5">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={ans[i] === n} onClick={() => { setAns({ ...ans, [i]: n }); setErr(""); }} className={"w-10 h-10 rounded-xl border font-semibold " + (ans[i] === n ? "bg-zinc-900 text-white border-zinc-900" : "border-zinc-200")}>{n}</button>)}</div>
              : <input value={ans[i] ?? ""} inputMode={q.type === "number" ? "decimal" : undefined} onChange={(e) => { setAns({ ...ans, [i]: e.target.value }); setErr(""); }} className="w-full h-10 rounded-xl border border-zinc-200 px-3 text-sm" aria-describedby="ci-err" />}
          </div>
        ))}
        <div className="flex items-center gap-3"><Btn type="submit">Send to {P.coach}</Btn><span id="ci-err" aria-live="polite" className="text-sm text-rose-600">{err}</span></div>
      </form>
      <div className="space-y-3">
        {list.filter((x) => x.userId === me).map((x) => (
          <div key={x.id} data-checkin={x.id} className={card + " p-4"}>
            <div className="text-xs text-zinc-500 mb-2">{new Date(x.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</div>
            {x.answers.map((a, k) => <div key={k} className="text-sm mb-1"><span className="text-zinc-500">{a.q}</span> <span className="font-semibold">{a.a}</span></div>)}
            <div className="mt-3 rounded-xl bg-zinc-50 p-3 text-sm" data-reply>{x.reply ? <><span className="font-semibold">{x.reply.by}:</span> {x.reply.text}</> : <span className="text-zinc-500">{P.coach} will reply soon…</span>}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Challenges() {
  const c = useDemo();
  const P = c.bp.program;
  const joined = c.data.joined || [];
  return (
    <div data-section="challenges" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {P.challenges.map((ch, i) => {
        const on = joined.includes(ch.id);
        return (
          <div key={ch.id} data-challenge={ch.id} className={card + " overflow-hidden"}>
            <Img k={`prog.chimg.${ch.id}`} word={ch.name} n={i + 2} plain className="h-32 w-full" />
            <div className="p-4">
              <div className="font-semibold text-lg"><Text p={`prog.ch.${ch.id}`} d={ch.name} /></div>
              <div className="text-xs text-zinc-500 mt-0.5">{ch.days === 1 ? "1 day" : `${ch.days} days`} · {12 + i * 7 + (on ? 1 : 0)} joined</div>
              {ch.about && <div className="text-sm text-zinc-600 mt-2">{ch.about}</div>}
              <Btn className="mt-3" kind={on ? "ghost" : "primary"} onClick={() => c.act((d, t) => { d.joined = on ? (d.joined || []).filter((x) => x !== ch.id) : [...(d.joined || []), ch.id]; if (!on) t.notify(t.me, "challenge", `You joined "${ch.name}". Day 1 starts today.`, { page: "challenges" }, `Joined: ${ch.name}`); })}>{on ? "Joined ✓" : "Join"}</Btn>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Builder() {
  const c = useDemo();
  const units = stepsOf(c);
  const [title, setTitle] = useState({});
  return (
    <div data-section="builder" className="max-w-4xl space-y-4">
      {units.map((u, ui) => (
        <div key={u.id} className={card + " p-4"} data-builder-unit={u.id}>
          <div className="flex items-center gap-2 mb-3"><span className="text-xs font-bold text-zinc-500">UNIT {ui + 1}</span><span className="font-semibold text-lg"><Text p={`prog.unit.${u.id}`} d={u.name} /></span></div>
          {u.steps.map((s, si) => (
            <div key={s.id} className="flex items-start gap-3 py-2 border-t border-zinc-100">
              <span className="w-6 text-sm text-zinc-400 pt-0.5">{si + 1}</span>
              <div className="flex-1 min-w-0"><div className="font-semibold"><Text p={`prog.step.${s.id}`} d={s.title} /></div>
                <div className="text-sm text-zinc-500"><Text p={`prog.content.${s.id}`} d={s.content || "What this step is about."} /></div></div>
              <span className="text-xs text-zinc-500 pt-1">{s.minutes} min</span>
            </div>
          ))}
          <form onSubmit={(e) => { e.preventDefault(); const t = (title[u.id] || "").trim(); if (!t) return; c.act((d) => { const a = d.addedSteps || (d.addedSteps = {}); a[u.id] = [...(a[u.id] || []), { id: `x${Date.now()}`, title: t.slice(0, 60), minutes: 10, content: "", task: "" }]; }); setTitle({ ...title, [u.id]: "" }); }} className="flex gap-2 mt-2">
            <input value={title[u.id] || ""} onChange={(e) => setTitle({ ...title, [u.id]: e.target.value })} placeholder="New step title" aria-label={`New step in unit ${ui + 1}`} className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
            <Btn type="submit" kind="ghost">Add step</Btn>
          </form>
        </div>
      ))}
    </div>
  );
}

export function Participants() {
  const c = useDemo();
  const all = flat(stepsOf(c));
  const members = c.data.members || [];
  const [reply, setReply] = useState({});
  const [sent, setSent] = useState({});
  return (
    <div data-section="participants" className={card + " overflow-hidden"}>
      {members.map((m) => {
        const pct = Math.round((m.done / Math.max(1, all.length)) * 100);
        return (
          <div key={m.userId} data-member={m.userId} className="px-4 py-3 border-b border-zinc-100 last:border-0">
            <div className="flex items-center gap-4">
              <span className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center font-bold text-zinc-600">{m.name.slice(0, 1)}</span>
              <div className="w-40 min-w-0"><div className="font-semibold truncate">{m.name}</div><div className="text-xs text-zinc-500 flex items-center gap-1"><Flame size={12} className="text-orange-500" />{m.streak} days</div></div>
              <div className="flex-1"><div className="h-2 rounded-full bg-zinc-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div><div className="text-xs text-zinc-500 mt-1">{pct}% · {m.done} of {all.length} steps</div></div>
              <div className="w-64 text-sm text-zinc-600 truncate" title={m.last}>“{m.last}”</div>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); const t = (reply[m.userId] || "").trim(); if (!t) return; c.act((d) => { d.memberReplies = [...(d.memberReplies || []), { to: m.userId, text: t.slice(0, 400), at: Date.now() }]; }); setSent({ ...sent, [m.userId]: true }); setReply({ ...reply, [m.userId]: "" }); }} className="flex gap-2 mt-2 pl-[52px]">
              <input value={reply[m.userId] || ""} onChange={(e) => setReply({ ...reply, [m.userId]: e.target.value })} placeholder={`Reply to ${m.name.split(" ")[0]}`} className="flex-1 h-9 rounded-xl border border-zinc-200 px-3 text-sm" />
              <Btn type="submit" kind="ghost">{sent[m.userId] ? "Sent ✓" : "Reply"}</Btn>
            </form>
          </div>
        );
      })}
    </div>
  );
}
