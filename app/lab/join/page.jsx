// ============================================================
// FILE DESTINATION: app/lab/join/page.jsx  (NEW file)
// Created: 2026-12-29 (approved 29.12)
// Sign in / create an account for the Demo Lab only (founder 29.12: the old app is left aside; a sign-up made for
// the new one). No dashboard, no old terms dialog: after signing in the person goes straight back to where they
// came from (?next=, a path on this site: the Lab, or a shared demo /d/<code> where their waiting feedback is
// sent by itself). The terms: one line on the page, with links; on a new email account the time they agreed is
// kept on the account (user_metadata.lab_terms_at). Google uses the site's existing Google button.
//   /lab/join?next=/d/abc123          sign in
//   /lab/join?mode=new&next=/lab      create an account
// ============================================================
"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";

// only a path on this site (never another site)
const safeNext = (n) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/lab");
const MESSAGES = {
  "Invalid login credentials": "The email or password is not right.",
  "Email not confirmed": "Please confirm your email first. We sent you a link.",
  "User already registered": "There is already an account with this email. Sign in instead.",
};
const say = (m) => MESSAGES[m] || m || "Something went wrong. Try again.";

export default function Join() {
  const [mode, setMode] = useState("in");
  const [next, setNext] = useState("/lab");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(""); // "confirm" | "reset"

  useEffect(() => {
    let n = "/lab";
    try { const q = new URLSearchParams(window.location.search); n = safeNext(q.get("next")); if (q.get("mode") === "new") setMode("new"); } catch {}
    setNext(n);
    // already signed in: straight back
    supabase.auth.getSession().then(({ data }) => { if (data && data.session) window.location.replace(n); }).catch(() => {});
  }, []);

  const back = () => window.location.assign(next);
  const here = () => `${window.location.origin}/lab/join?next=${encodeURIComponent(next)}`;

  async function submit(e) {
    e.preventDefault(); setErr("");
    if (mode === "new" && !name.trim()) { setErr("Please write your name."); return; }
    if (mode === "new" && password.length < 8) { setErr("The password needs at least 8 characters."); return; }
    setBusy(true);
    try {
      if (mode === "new") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { full_name: name.trim(), lab_terms_at: new Date().toISOString() }, emailRedirectTo: here() },
        });
        if (error) throw error;
        if (data && data.session) return back();
        setSent("confirm");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        return back();
      }
    } catch (x) { setErr(say(x && x.message)); }
    setBusy(false);
  }

  async function forgot() {
    setErr("");
    if (!email.trim()) { setErr("Write your email first, then press Forgot password."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
      if (error) throw error;
      setSent("reset");
    } catch (x) { setErr(say(x && x.message)); }
    setBusy(false);
  }

  const terms = (
    <p className="text-xs text-zinc-500 text-center leading-relaxed" data-terms>
      By continuing you agree to the <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline">Terms</a> and the <a href="/privacypolicy" target="_blank" rel="noopener noreferrer" className="underline">Privacy Policy</a>.
    </p>
  );

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900 flex items-center justify-center p-4" dir="ltr" data-join>
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-zinc-200 p-6">
        <div className="text-center mb-5">
          <div className="font-extrabold text-xl">Start<span className="text-rose-600">Zig</span> <span className="text-zinc-400 font-semibold">Demo Lab</span></div>
          <div className="text-sm text-zinc-500 mt-1">{next.startsWith("/d/") ? "Sign in to send your feedback. You'll come right back." : mode === "new" ? "Create a free account to keep and share your demos." : "Sign in to keep and share your demos."}</div>
        </div>

        {sent ? (
          <div className="text-center text-sm space-y-3" data-sent>
            <div className="font-semibold">Check your email</div>
            <div className="text-zinc-600">{sent === "confirm" ? `We sent a link to ${email}. Open it to finish, and you'll come back here.` : `We sent a link to ${email} to choose a new password.`}</div>
            <button type="button" className="text-sm underline text-zinc-600" onClick={() => { setSent(""); setMode("in"); }}>Back to sign in</button>
          </div>
        ) : (
          <>
            <div className="flex gap-1 bg-zinc-100 rounded-xl p-1 mb-4">
              {[["in", "Sign in"], ["new", "Create account"]].map(([k, l]) => (
                <button key={k} type="button" aria-pressed={mode === k} onClick={() => { setMode(k); setErr(""); }} className={"flex-1 py-2 rounded-lg text-sm font-bold " + (mode === k ? "bg-white shadow-sm" : "text-zinc-500")}>{l}</button>
              ))}
            </div>
            <GoogleSignInButton next={next} />
            <div className="flex items-center gap-3 my-4 text-xs text-zinc-400"><span className="flex-1 h-px bg-zinc-200" />or with email<span className="flex-1 h-px bg-zinc-200" /></div>
            <form onSubmit={submit} className="space-y-3">
              {mode === "new" && <input aria-label="Your name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value.slice(0, 60))} autoComplete="name" className="w-full h-11 rounded-xl border border-zinc-200 px-3 outline-none focus:border-zinc-900" />}
              <input type="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required className="w-full h-11 rounded-xl border border-zinc-200 px-3 outline-none focus:border-zinc-900" />
              <input type="password" aria-label="Password" placeholder={mode === "new" ? "Password (8 or more characters)" : "Password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "new" ? "new-password" : "current-password"} required className="w-full h-11 rounded-xl border border-zinc-200 px-3 outline-none focus:border-zinc-900" />
              {err && <div className="text-sm text-rose-700" role="alert">{err}</div>}
              <button type="submit" disabled={busy} className="w-full h-11 rounded-xl bg-zinc-900 text-white font-semibold disabled:opacity-60">{busy ? "One moment…" : mode === "new" ? "Create account" : "Sign in"}</button>
            </form>
            {mode === "in" && <button type="button" onClick={forgot} className="mt-3 w-full text-center text-xs text-zinc-500 underline">Forgot password?</button>}
            <div className="mt-4">{terms}</div>
          </>
        )}
        <a href={next} className="mt-5 block text-center text-xs text-zinc-400 hover:text-zinc-700">← Back</a>
      </div>
    </div>
  );
}
