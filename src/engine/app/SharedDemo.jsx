"use client";
// StartZig Language - a shared demo (startzig.com/d/<code>)
// Created: 2026-12-25 (approved 25.12)
// Changed: 2026-12-29 (later): on a phone the feedback button is a round icon, so it doesn't hide the demo;
//   ?debug=img shows how each picture loaded.
// Changed: 2026-12-29: one more, optional question: "What feature would you consider adding?".
// Target path in the project: src/engine/app/SharedDemo.jsx
//
// What a person who opened a shared link sees: the demo as in Preview (no editor, nothing is saved),
// and a "Give feedback" button with two questions on a 1-10 scale and one general note:
//   1. our question (always), 2. the owner's own question (when the owner wrote one), 3. "Anything else...".
// Under 6 a short "What's missing?" opens. "Not enough information to answer" is not counted in the average.
// Looking needs no account. Sending does: the person answers first, then signs in, comes back here,
// and the answers are sent by themselves (they wait in this browser meanwhile).
// The owner opening their own link sees the demo without the feedback button.
// Props:
//   code                     the link code
//   load()                   -> GET /api/lab-demo?code=   { off } | { demo, app, owner, ourQuestion, question, isOwner, signedIn, mine }
//   send(answers, pendingAt) -> POST /api/lab-feedback   { ok, owner } | { error }
//   loginHref, registerHref  the site's sign-in and sign-up pages, with ?next= back to this page
//   google                   the site's "Continue with Google" button (a React element), optional
//   ask(prompt)              for the AI tool section of the demo, optional
//   labHref                  where "Build my demo" goes (default /lab)

import { useEffect, useMemo, useRef, useState } from "react";
import { MessageSquareHeart, X, Check, Lock } from "lucide-react";
import DemoApp from "./DemoApp";
import { migrateDemo, tools } from "./runtime.js";
import { levelOf } from "../library/library.js";
import { loadFonts } from "./skin.js";

const KEY = (code) => `sz_fb_${code}`;
const NUDGE = (code) => `sz_nudge_${code}`;
const WEEK = 7 * 86400000;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const empty = () => ({ score: undefined, missing: "" }); // undefined = not answered, null = not enough information
const fromRow = (sc, missing) => ({ score: sc === null || sc === undefined ? null : sc, missing: missing || "" });

export default function SharedDemo({ code, load, send, loginHref, registerHref, google = null, ask = null, labHref = "/lab" }) {
  const [info, setInfo] = useState(null); // null = loading
  const [demo, setDemo] = useState(null);
  const demoRef = useRef(null);
  const [side, setSide] = useState("customer");
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState("form"); // form | login | sending | thanks
  const [q1, setQ1] = useState(empty());
  const [q2, setQ2] = useState(empty());
  const [note, setNote] = useState("");
  const [feature, setFeature] = useState(""); // 29.12: "What feature would you consider adding?"
  const [error, setError] = useState("");
  const [owner, setOwner] = useState("the founder");
  const [nudge, setNudge] = useState(false);
  const clicks = useRef(0);
  const auto = useRef(false);

  useEffect(() => {
    loadFonts();
    (async () => {
      let r = null;
      try { r = await load(); } catch { r = null; }
      if (!r || r.off || !r.demo) { setInfo({ off: true }); return; }
      const d = migrateDemo(r.demo);
      demoRef.current = d; setDemo(d); setInfo(r); setOwner(r.owner || "the founder");
      if (r.mine) { setQ1(fromRow(r.mine.q1_score, r.mine.q1_missing)); setQ2(fromRow(r.mine.q2_score, r.mine.q2_missing)); setNote(r.mine.note || ""); setFeature(r.mine.feature || ""); }
      // answers written before signing in: send them now
      const p = store.get(KEY(code));
      if (p && (r.isOwner || Date.now() - (p.at || 0) > WEEK)) store.del(KEY(code));
      else if (p && r.signedIn && !auto.current) {
        auto.current = true;
        const a = p.answers || {};
        setQ1(a.q1 || empty()); setQ2(a.q2 || empty()); setNote(a.note || ""); setFeature(a.feature || "");
        setOpen(true); await submit(a, p.at);
      }
    })();
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(a, pendingAt) {
    setStep("sending"); setError("");
    let out = null;
    try { out = await send(a, pendingAt || 0); } catch { out = null; }
    if (out && out.ok) {
      store.del(KEY(code)); store.set(NUDGE(code), 1);
      if (out.owner) setOwner(out.owner);
      setInfo((x) => (x ? { ...x, mine: { q1_score: a.q1.score, q2_score: a.q2 ? a.q2.score : null, updated_at: new Date().toISOString() } } : x));
      setStep("thanks"); return;
    }
    if (out && out.error === "SIGN_IN") { store.set(KEY(code), { answers: a, at: pendingAt || Date.now() }); setStep("login"); return; }
    setError(out && out.error === "OFF" ? "This demo isn't shared anymore." : out && out.error === "OWN_DEMO" ? "This is your own demo." : "We couldn't send it. Please try again.");
    setStep("form");
  }

  const answers = () => ({ q1, q2: info && info.question ? q2 : null, feature: feature.trim(), note: note.trim() });
  const ready = q1.score !== undefined && (!(info && info.question) || q2.score !== undefined);
  function onSend() {
    if (!ready) return;
    const a = answers();
    if (info && info.signedIn) { submit(a, 0); return; }
    store.set(KEY(code), { answers: a, at: Date.now() });
    setStep("login");
  }

  // a gentle invitation, once, after the person clicked around the demo
  function onDemoClick(e) {
    if (!info || info.isOwner || open || info.mine || nudge) return;
    if (!(e.target && e.target.closest && e.target.closest("button,a,input,textarea,select"))) return;
    clicks.current += 1;
    if (clicks.current >= 4 && !store.get(NUDGE(code))) { store.set(NUDGE(code), 1); setNudge(true); }
  }

  const ctx = useMemo(() => {
    if (!demo) return null;
    const d = demo.data;
    const keep = (next) => { demoRef.current = next; setDemo(next); };
    const mutate = (fn) => {
      const next = typeof structuredClone === "function" ? structuredClone(demoRef.current) : JSON.parse(JSON.stringify(demoRef.current));
      const out = fn(next); keep(next); return out;
    };
    const none = () => {};
    // clicks change only this person's copy in this tab; nothing is saved and the owner's demo never changes
    return {
      demo, data: d, mode: "try", side, meId: d.me[side], has: (id) => demo.parts.includes(id), levelOf: (id) => levelOf(id, demo.base),
      act: (fn) => mutate((x) => fn(x.data, tools(x, side))), ask, focus: null, flash: null,
      saved: none, setText: none, setImage: none, setOptions: none, removePart: none, setSide,
    };
  }, [demo, side]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!info) return <div className="min-h-screen bg-zinc-100 flex items-center justify-center" dir="ltr"><span className="w-8 h-8 rounded-full border-[3px] border-zinc-300 border-t-zinc-900 animate-spin" /></div>;
  if (info.off) {
    return (
      <div className="min-h-screen bg-zinc-100 flex items-center justify-center px-6" dir="ltr" data-off>
        <div className="max-w-md w-full rounded-2xl bg-white border border-zinc-200 p-8 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500"><Lock size={22} /></div>
          <h1 className="text-2xl font-extrabold mt-4">This demo isn't shared right now</h1>
          <p className="text-zinc-500 mt-2">The person who shared it turned the link off, or made a new one.</p>
          <a href={labHref} className="mt-6 inline-flex h-11 px-6 rounded-xl bg-zinc-900 text-white font-semibold items-center">Build a demo of your own idea</a>
        </div>
      </div>
    );
  }

  const asked = !!info.question;
  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900" dir="ltr">
      {info.isOwner && (
        <div data-owner-note className="bg-amber-50 border-b border-amber-200 text-amber-900 text-sm px-6 py-2.5 text-center">
          This is your demo, as others see it. They also see a <b>Give feedback</b> button here; their answers show in <b>Share</b> in your editor.
        </div>
      )}
      <main className="max-w-[1400px] mx-auto px-4 md:px-16 py-6" onClickCapture={onDemoClick}>
        {ctx && <DemoApp ctx={ctx} />}
      </main>

      {!info.isOwner && !open && (
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2">
          {nudge && (
            <div data-nudge role="status" className="relative max-w-[260px] rounded-2xl bg-white border border-zinc-200 shadow-lg px-4 py-3 text-sm">
              <button type="button" aria-label="Close" onClick={() => setNudge(false)} className="absolute top-1.5 right-1.5 text-zinc-400 hover:text-zinc-900"><X size={14} /></button>
              <div className="font-semibold pr-4">Done looking around?</div>
              <div className="text-zinc-500 mt-0.5">Tell {owner} what you think. Two quick questions.</div>
            </div>
          )}
          <button type="button" data-give onClick={() => { setOpen(true); setNudge(false); if (step !== "login") setStep("form"); }}
            aria-label={info.mine ? "Update feedback" : "Give feedback"}
            className="h-12 w-12 sm:w-auto sm:px-5 justify-center rounded-full bg-zinc-900 text-white font-bold shadow-lg flex items-center gap-2 hover:bg-zinc-800">
            <MessageSquareHeart size={18} /><span className="hidden sm:inline">{info.mine ? "Update feedback" : "Give feedback"}</span>
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 bg-black/30 flex justify-end" onClick={() => setOpen(false)}>
          <div data-panel className="w-full max-w-[440px] h-full bg-white overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 pt-5 pb-3 sticky top-0 bg-white z-10 border-b border-zinc-100">
              <h2 className="text-lg font-extrabold">{step === "thanks" ? "Thank you!" : `Your feedback for ${owner}`}</h2>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="text-zinc-500 hover:text-zinc-900"><X size={20} /></button>
            </div>

            {(step === "form" || step === "sending") && (
              <div className="px-6 py-5 space-y-6">
                {info.mine && <div className="text-xs text-zinc-500">You answered before. You can change your answer.</div>}
                <Question n={1} text={info.ourQuestion} hi="Very likely" value={q1} onChange={setQ1} />
                {asked && <Question n={2} text={info.question} hi="Completely" value={q2} onChange={setQ2} />}
                <div>
                  <label htmlFor="sz-feature" className="block font-semibold text-sm mb-2">{info.featureQuestion || "What feature would you consider adding?"}</label>
                  <textarea id="sz-feature" data-feature-q value={feature} onChange={(e) => setFeature(e.target.value.slice(0, 300))} rows={2} placeholder="Optional"
                    className="w-full rounded-xl border border-zinc-200 p-3 text-sm outline-none focus:border-zinc-900 resize-none" />
                </div>
                <div>
                  <label htmlFor="sz-note" className="block font-semibold text-sm mb-2">Anything else you'd like to tell the founder?</label>
                  <textarea id="sz-note" value={note} onChange={(e) => setNote(e.target.value.slice(0, 1500))} rows={4} placeholder="Optional"
                    className="w-full rounded-xl border border-zinc-200 p-3 text-sm outline-none focus:border-zinc-900 resize-none" />
                </div>
                {error && <div className="text-sm text-rose-700">{error}</div>}
                <button type="button" onClick={onSend} disabled={!ready || step === "sending"}
                  className="w-full h-12 rounded-xl bg-zinc-900 text-white font-bold disabled:opacity-40 flex items-center justify-center gap-2">
                  {step === "sending" ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Sending…</> : info.mine ? "Update feedback" : "Send feedback"}
                </button>
                {!ready && <div className="text-xs text-zinc-400 text-center -mt-3">Answer {asked ? "both questions" : "the question"} to send.</div>}
              </div>
            )}

            {step === "login" && (
              <div className="px-6 py-6" data-login>
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm px-4 py-3 flex gap-2"><Check size={16} className="mt-0.5 shrink-0" />Your answers are saved. Sign in to send them.</div>
                <h3 className="text-xl font-extrabold mt-5">Almost done</h3>
                <p className="text-sm text-zinc-500 mt-1">So {owner} knows who answered, feedback is sent from a free StartZig account. We'll bring you right back here and send it.</p>
                <div className="mt-5 space-y-3">
                  {google}
                  <a href={loginHref} className="h-11 w-full rounded-xl border border-zinc-300 font-semibold text-sm flex items-center justify-center hover:border-zinc-900">Sign in with email</a>
                  <a href={registerHref} className="h-11 w-full rounded-xl bg-zinc-900 text-white font-semibold text-sm flex items-center justify-center">Create a free account</a>
                </div>
                <button type="button" onClick={() => setStep("form")} className="mt-5 text-sm text-zinc-500 hover:text-zinc-900">← Back to my answers</button>
              </div>
            )}

            {step === "thanks" && (
              <div className="px-6 py-8 text-center" data-thanks>
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check size={28} strokeWidth={3} /></div>
                <div className="text-lg font-bold mt-4">Your feedback was sent to {owner}.</div>
                <p className="text-sm text-zinc-500 mt-1">You can keep clicking around the demo.</p>
                <div className="mt-8 rounded-2xl border border-zinc-200 p-5 text-left">
                  <div className="font-bold">Thanks! Want to build a demo of your own idea?</div>
                  <div className="text-sm text-zinc-500 mt-1">Write it in your own words and get a clickable demo in minutes.</div>
                  <a href={labHref} className="mt-4 inline-flex h-10 px-5 rounded-xl bg-zinc-900 text-white font-semibold text-sm items-center">Build my demo →</a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** One question: 1..10, "Not enough information", and "What's missing?" under 6. */
function Question({ n, text, hi, value, onChange }) {
  const sc = value.score;
  return (
    <div data-question={n}>
      <div className="font-semibold text-sm mb-3">{text}</div>
      <div className="grid grid-cols-10 gap-1" role="radiogroup" aria-label={text}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={sc === k} aria-label={`${k}`} onClick={() => onChange({ ...value, score: k })}
            className={"h-10 rounded-lg text-sm font-bold border " + (sc === k ? "bg-zinc-900 text-white border-zinc-900" : "bg-white border-zinc-200 hover:border-zinc-900")}>{k}</button>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-zinc-400 mt-1"><span>Not at all</span><span>{hi}</span></div>
      <button type="button" aria-pressed={sc === null} onClick={() => onChange({ score: sc === null ? undefined : null, missing: "" })}
        className={"mt-2 text-xs rounded-full px-3 py-1 border " + (sc === null ? "bg-zinc-900 text-white border-zinc-900" : "border-zinc-200 text-zinc-500 hover:text-zinc-900")}>Not enough information to answer</button>
      {typeof sc === "number" && sc < 6 && (
        <textarea aria-label={`What's missing? (question ${n})`} value={value.missing} onChange={(e) => onChange({ ...value, missing: e.target.value.slice(0, 600) })} rows={2}
          placeholder="What's missing? (optional)" className="mt-3 w-full rounded-xl border border-zinc-200 p-3 text-sm outline-none focus:border-zinc-900 resize-none" />
      )}
    </div>
  );
}
