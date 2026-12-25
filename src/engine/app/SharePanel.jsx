"use client";
// StartZig Language - the Share window in the editor
// Created: 2026-12-25 (approved 25.12)
// Target path in the project: src/engine/app/SharePanel.jsx
//
// A link anyone can open (no account to look), an on/off switch, a new link, the owner's own question,
// an email invite (up to 10 a day), and the feedback that came in. Only the owner sees the feedback.
// Props:
//   demo        the demo in the editor
//   api         { get(demoId), save(demoId, demo, meta), set(demoId, change), invite(demoId, email), remove(feedbackId), linkOf(code), signInHref }
//               every call resolves with the server's JSON; an error comes back as { error }
//   onShared(code)  the Studio keeps the code on the demo, so every later save updates the shared copy
//   say(text)   a short message at the bottom of the screen

import { useEffect, useState } from "react";
import { Link2, Copy, RefreshCw, Mail, Trash2, Eye, MessageSquareHeart, UserPlus } from "lucide-react";
import { shareMeta } from "./shareMeta.js";

const avg = (xs) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
const when = (t) => { try { return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); } catch { return ""; } };

export default function SharePanel({ demo, api, onShared, say }) {
  const [st, setSt] = useState({ loading: true });
  const [busy, setBusy] = useState("");
  const [question, setQuestion] = useState("");
  const [email, setEmail] = useState("");
  const [confirmNew, setConfirmNew] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [err, setErr] = useState("");

  async function refresh() {
    const r = await api.get(demo.id).catch(() => ({ error: "FAILED" }));
    if (r && r.error === "SIGN_IN") { setSt({ signedOut: true }); return; }
    if (!r || r.error) { setSt({ failed: true }); return; }
    setSt(r); setQuestion((r.share && r.share.question) || "");
  }
  useEffect(() => { refresh(); }, [demo.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function create() {
    setBusy("create"); setErr("");
    const r = await api.save(demo.id, demo, shareMeta(demo)).catch(() => ({ error: "FAILED" }));
    setBusy("");
    if (r && r.share) { onShared(r.share.code); await refresh(); say("Your link is ready"); return; }
    setErr(r && r.error === "TOO_BIG" ? "This demo has too many large pictures to share. Replace a few uploaded pictures with smaller ones and try again." : "We couldn't make the link. Try again.");
  }
  async function change(c, msg) {
    setBusy(Object.keys(c)[0]); setErr("");
    const r = await api.set(demo.id, c).catch(() => ({ error: "FAILED" }));
    setBusy("");
    if (r && r.share) { setSt((x) => ({ ...x, share: r.share })); if (c.newLink) onShared(r.share.code); if (msg) say(msg); return true; }
    setErr("That didn't save. Try again."); return false;
  }
  async function invite(e) {
    e.preventDefault();
    const to = email.trim();
    if (!to) return;
    setBusy("invite"); setErr("");
    const r = await api.invite(demo.id, to).catch(() => ({ error: "FAILED" }));
    setBusy("");
    if (r && r.ok) { setEmail(""); setSt((x) => ({ ...x, invitesLeft: r.left })); say(`Invite sent to ${to}`); return; }
    setErr({ BAD_EMAIL: "That email address doesn't look right.", DAY_LIMIT: "You've sent 10 invites today. You can send more tomorrow, or copy the link and share it yourself.", LINK_OFF: "Turn the link on to invite people." }[r && r.error] || "The email wasn't sent. Try again.");
  }
  async function remove(id) {
    const r = await api.remove(id).catch(() => ({ error: "FAILED" }));
    setConfirmDel(null);
    if (r && r.ok) { setSt((x) => ({ ...x, feedback: x.feedback.filter((f) => f.id !== id) })); say("Answer deleted"); }
    else setErr("That answer wasn't deleted. Try again.");
  }

  if (st.loading) return <div className="py-10 flex justify-center"><span className="w-6 h-6 rounded-full border-[3px] border-zinc-200 border-t-zinc-900 animate-spin" /></div>;
  if (st.signedOut) return (
    <div data-share-signin className="text-sm">
      <p className="text-zinc-600">Sign in to get a link to your demo. Anyone can open the link; you'll see their feedback here.</p>
      <a href={api.signInHref} className="mt-4 inline-flex h-11 px-5 rounded-xl bg-zinc-900 text-white font-semibold items-center">Sign in to share</a>
      <p className="text-xs text-zinc-400 mt-3">Your demo stays in this browser and is waiting for you when you come back.</p>
    </div>
  );
  if (st.failed) return <div className="text-sm text-zinc-600">We couldn't load the sharing details. <button type="button" className="underline" onClick={() => { setSt({ loading: true }); refresh(); }}>Try again</button></div>;

  const s = st.share;
  if (!s) return (
    <div data-share-new className="text-sm">
      <p className="text-zinc-600">Get a link to your demo. Paste it in a post or a message, or send it by email from here.</p>
      <ul className="mt-3 space-y-1.5 text-zinc-600">
        <li>• Anyone with the link can click around. No account needed to look.</li>
        <li>• Viewers answer two quick questions. To send them, they sign in to StartZig.</li>
        <li>• Only you see the answers, here.</li>
      </ul>
      {err && <div className="text-rose-700 mt-3">{err}</div>}
      <button type="button" onClick={create} disabled={!!busy} className="mt-5 h-11 px-5 rounded-xl bg-zinc-900 text-white font-semibold flex items-center gap-2 disabled:opacity-50"><Link2 size={16} />{busy ? "Making your link…" : "Create link"}</button>
    </div>
  );

  const link = api.linkOf(s.code);
  const fb = st.feedback || [];
  const q1 = avg(fb.map((f) => f.q1_score).filter((x) => typeof x === "number"));
  const sameQ = fb.filter((f) => s.question && f.q2_text === s.question);
  const q2 = avg(sameQ.map((f) => f.q2_score).filter((x) => typeof x === "number"));
  const joined = fb.filter((f) => f.joined_via_link).length;
  const saveQuestion = () => { if (question.trim() !== (s.question || "")) change({ question: question.trim() }, question.trim() ? "Question saved" : "Question removed"); };

  return (
    <div className="text-sm space-y-6" data-share-on>
      <section>
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="font-semibold">Anyone with the link can view</span>
          <button type="button" role="switch" aria-checked={s.on} aria-label="Anyone with the link can view" disabled={busy === "on"}
            onClick={() => change({ on: !s.on }, s.on ? "The link is off" : "The link is on")}
            className={"relative w-11 h-6 rounded-full transition " + (s.on ? "bg-emerald-500" : "bg-zinc-300")}>
            <span className={"absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all " + (s.on ? "left-[22px]" : "left-0.5")} />
          </button>
        </label>
        <div className={"mt-3 flex gap-2 " + (s.on ? "" : "opacity-40")}>
          <input readOnly value={link} aria-label="Link to your demo" onFocus={(e) => e.target.select()} className="flex-1 min-w-0 h-10 rounded-xl border border-zinc-200 px-3 bg-zinc-50 text-zinc-700" />
          <button type="button" disabled={!s.on} onClick={async () => { try { await navigator.clipboard.writeText(link); } catch {} say("Link copied"); }} className="h-10 px-3 rounded-xl bg-zinc-900 text-white font-semibold flex items-center gap-1.5"><Copy size={14} />Copy</button>
        </div>
        {!s.on && <div className="text-xs text-zinc-500 mt-2">The link is off. People who open it see that the demo isn't shared right now.</div>}
        <div className="flex items-center justify-between mt-3 text-xs text-zinc-500">
          <span className="flex items-center gap-1"><Eye size={13} />{s.views} {s.views === 1 ? "view" : "views"}</span>
          {confirmNew ? (
            <span className="flex items-center gap-2"><span>The old link will stop working.</span>
              <button type="button" onClick={async () => { if (await change({ newLink: true }, "New link ready")) setConfirmNew(false); }} className="rounded-lg bg-zinc-900 text-white px-2 py-1 font-semibold">Make new link</button>
              <button type="button" onClick={() => setConfirmNew(false)} className="rounded-lg border border-zinc-300 px-2 py-1">Cancel</button></span>
          ) : <button type="button" onClick={() => setConfirmNew(true)} className="flex items-center gap-1 hover:text-zinc-900"><RefreshCw size={13} />New link</button>}
        </div>
        <div className="text-xs text-zinc-400 mt-2">The link always shows your latest version.</div>
      </section>

      <section className="border-t border-zinc-100 pt-5">
        <div className="font-semibold">The questions viewers answer</div>
        <div className="text-xs text-zinc-500 mt-1">Each on a scale of 1 to 10, then a place for anything else.</div>
        <div className="mt-3 rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2 text-zinc-600"><span className="text-xs text-zinc-400 block">Always asked</span>{st.ourQuestion}</div>
        <label htmlFor="sz-myq" className="block text-xs text-zinc-500 mt-3 mb-1">Your own question (optional)</label>
        <input id="sz-myq" value={question} onChange={(e) => setQuestion(e.target.value.slice(0, 200))} onBlur={saveQuestion} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } }}
          placeholder="e.g. Would you pay $5 a month for this?" className="w-full h-10 rounded-xl border border-zinc-200 px-3 outline-none focus:border-zinc-900" />
      </section>

      <section className="border-t border-zinc-100 pt-5">
        <div className="font-semibold">Invite by email</div>
        <form onSubmit={invite} className="mt-2 flex gap-2">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!s.on || st.invitesLeft <= 0} placeholder="name@example.com" aria-label="Email to invite"
            className="flex-1 min-w-0 h-10 rounded-xl border border-zinc-200 px-3 outline-none focus:border-zinc-900 disabled:bg-zinc-50" />
          <button type="submit" disabled={!email.trim() || busy === "invite" || !s.on || st.invitesLeft <= 0} className="h-10 px-3 rounded-xl border border-zinc-300 font-semibold flex items-center gap-1.5 disabled:opacity-40"><Mail size={14} />{busy === "invite" ? "Sending…" : "Send"}</button>
        </form>
        <div className="text-xs text-zinc-500 mt-1.5">{s.on ? `${st.invitesLeft} of 10 invites left today. A reply to the email comes to you.` : "Turn the link on to invite people."}</div>
      </section>

      {err && <div className="text-rose-700" role="alert">{err}</div>}

      <section className="border-t border-zinc-100 pt-5" data-feedback>
        <div className="font-semibold flex items-center gap-1.5"><MessageSquareHeart size={16} />Feedback · {fb.length}</div>
        {fb.length === 0 ? <div className="text-zinc-500 mt-2">No answers yet. Share the link and they'll show up here.</div> : (
          <>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <Stat label={st.ourQuestion} value={q1} />
              {s.question ? <Stat label={s.question} value={q2} /> : <div className="rounded-xl border border-dashed border-zinc-200 p-3 text-xs text-zinc-400">Add your own question above to see its average here.</div>}
            </div>
            {joined > 0 && <div className="mt-2 text-xs text-emerald-700 flex items-center gap-1"><UserPlus size={13} />{joined} joined StartZig through your link</div>}
            <div className="mt-4 space-y-2">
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
                  {f.note && <div className="mt-2 text-zinc-700 whitespace-pre-line">“{f.note}”</div>}
                </div>
              ))}
            </div>
          </>
        )}
      </section>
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
