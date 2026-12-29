"use client";
// StartZig Language - the Feedback tab in the editor
// Created: 2026-12-29 (approved 29.12)
// Target path in the project: src/engine/app/FeedbackPanel.jsx
//
// The feedback on a shared demo, next to Features and Modules (founder 29.12: reading the feedback belongs in the
// editor, not in the Share window). The averages, the features people suggested (each can go to the AI, through
// the "Missing something?" box; the owner presses Add feature), and every answer, which the owner can delete.
// Opening the tab marks the answers as seen, so the dot on Share and on this tab goes away.
// Props:
//   demo           the demo in the editor
//   api            the same sharing api as SharePanel: { get, set, remove, signInHref }
//   say(text)      a short message at the bottom of the screen
//   onSeen()       the Studio clears its dot
//   onAddFeature(text)  the Studio puts the text in the request box
//   openShare()    opens the Share window (a demo that is not shared yet)
import { useEffect, useState } from "react";
import { Trash2, MessageSquareHeart, UserPlus, Wand2, Share2, Lightbulb } from "lucide-react";

const avg = (xs) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
const when = (t) => { try { return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); } catch { return ""; } };

export default function FeedbackPanel({ demo, api, say, onSeen, onAddFeature, openShare }) {
  const [st, setSt] = useState({ loading: true });
  const [confirmDel, setConfirmDel] = useState(null);
  const [err, setErr] = useState("");

  async function refresh() {
    const r = await api.get(demo.id).catch(() => ({ error: "FAILED" }));
    if (r && r.error === "SIGN_IN") { setSt({ signedOut: true }); return; }
    if (!r || r.error) { setSt({ failed: true }); return; }
    setSt(r);
    if (r.share && r.unseen > 0) { api.set(demo.id, { seen: true }).catch(() => {}); }
    if (onSeen) onSeen();
  }
  useEffect(() => { refresh(); }, [demo.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function remove(id) {
    const r = await api.remove(id).catch(() => ({ error: "FAILED" }));
    setConfirmDel(null);
    if (r && r.ok) { setSt((x) => ({ ...x, feedback: x.feedback.filter((f) => f.id !== id) })); say("Answer deleted"); }
    else setErr("That answer wasn't deleted. Try again.");
  }

  if (st.loading) return <div className="py-10 flex justify-center"><span className="w-6 h-6 rounded-full border-[3px] border-zinc-200 border-t-zinc-900 animate-spin" /></div>;
  if (st.signedOut) return (
    <div data-feedback-signin className="text-sm text-zinc-600">
      Sign in to see the feedback on your demo.
      <a href={api.signInHref} className="mt-3 flex h-10 rounded-xl bg-zinc-900 text-white font-semibold items-center justify-center">Sign in</a>
    </div>
  );
  if (st.failed) return <div className="text-sm text-zinc-600">We couldn't load the feedback. <button type="button" className="underline" onClick={() => { setSt({ loading: true }); refresh(); }}>Try again</button></div>;

  const s = st.share;
  if (!s) return (
    <div data-feedback-none className="text-sm text-zinc-600">
      Share your demo and the feedback people send shows up here.
      <button type="button" onClick={openShare} className="mt-3 w-full h-10 rounded-xl bg-zinc-900 text-white font-semibold flex items-center justify-center gap-2"><Share2 size={15} />Share your demo</button>
    </div>
  );

  const fb = st.feedback || [];
  const q1 = avg(fb.map((f) => f.q1_score).filter((x) => typeof x === "number"));
  const sameQ = fb.filter((f) => s.question && f.q2_text === s.question);
  const q2 = avg(sameQ.map((f) => f.q2_score).filter((x) => typeof x === "number"));
  const joined = fb.filter((f) => f.joined_via_link).length;
  const ideas = fb.filter((f) => f.feature && f.feature.trim());

  return (
    <div className="text-sm space-y-5" data-feedback>
      <div className="font-semibold flex items-center gap-1.5"><MessageSquareHeart size={16} />Feedback · {fb.length}</div>
      {err && <div className="text-rose-700" role="alert">{err}</div>}
      {fb.length === 0 ? <div className="text-zinc-500">No answers yet. Share the link and they'll show up here.</div> : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Stat label={st.ourQuestion} value={q1} />
            {s.question ? <Stat label={s.question} value={q2} /> : <div className="rounded-xl border border-dashed border-zinc-200 p-3 text-xs text-zinc-400">Add your own question in Share to see its average here.</div>}
          </div>
          {joined > 0 && <div className="text-xs text-emerald-700 flex items-center gap-1"><UserPlus size={13} />{joined} joined StartZig through your link</div>}

          {ideas.length > 0 && (
            <section data-ideas>
              <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-1"><Lightbulb size={13} />Features people suggested</div>
              <div className="space-y-2">
                {ideas.map((f) => (
                  <div key={f.id} data-idea className="rounded-xl border border-zinc-200 p-3">
                    <div className="text-zinc-800">“{f.feature}”</div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-xs text-zinc-400">{f.name || "Someone"}</span>
                      <button type="button" onClick={() => onAddFeature(f.feature.trim())} className="h-8 px-2.5 rounded-lg bg-zinc-900 text-white text-xs font-semibold flex items-center gap-1"><Wand2 size={13} />Add with AI</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">All answers</div>
            <div className="space-y-2">
              {fb.map((f) => (
                <div key={f.id} data-answer className="rounded-xl border border-zinc-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{f.name || "Someone"}</span>
                    <span className="flex items-center gap-2 text-xs text-zinc-400">{when(f.updated_at || f.created_at)}
                      {confirmDel === f.id ? (
                        <><button type="button" onClick={() => remove(f.id)} className="rounded bg-rose-600 text-white px-2 py-0.5 font-semibold">Delete</button><button type="button" onClick={() => setConfirmDel(null)} className="rounded border border-zinc-300 px-2 py-0.5 text-zinc-600">Keep</button></>
                      ) : <button type="button" aria-label={`Delete the answer of ${f.name || "someone"}`} onClick={() => setConfirmDel(f.id)} className="hover:text-rose-600"><Trash2 size={14} /></button>}
                    </span>
                  </div>
                  <Answer text={f.q1_text} score={f.q1_score} missing={f.q1_missing} />
                  {f.q2_text && <Answer text={f.q2_text} score={f.q2_score} missing={f.q2_missing} />}
                  {f.feature && <div className="mt-2 text-xs text-zinc-500">Would add: <span className="text-zinc-800">{f.feature}</span></div>}
                  {f.note && <div className="mt-2 text-zinc-700 whitespace-pre-line">“{f.note}”</div>}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3">
      <div className="text-2xl font-extrabold">{value === null ? "–" : value}<span className="text-sm text-zinc-400 font-semibold">/10</span></div>
      <div className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{label}</div>
    </div>
  );
}
function Answer({ text, score, missing }) {
  return (
    <div className="mt-2">
      <div className="flex items-start justify-between gap-3 text-xs text-zinc-500"><span className="line-clamp-2">{text}</span>
        <span className={"shrink-0 font-bold rounded px-1.5 py-0.5 " + (score === null || score === undefined ? "bg-zinc-100 text-zinc-500" : score >= 8 ? "bg-emerald-50 text-emerald-700" : score >= 6 ? "bg-amber-50 text-amber-800" : "bg-rose-50 text-rose-700")}>{score === null || score === undefined ? "Not enough info" : `${score}/10`}</span></div>
      {missing && <div className="text-xs text-zinc-600 mt-1">Missing: {missing}</div>}
    </div>
  );
}
