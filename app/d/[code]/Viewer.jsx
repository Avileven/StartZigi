// ============================================================
// FILE DESTINATION: app/d/[code]/Viewer.jsx  (NEW file)
// Created: 2026-12-25
// Changed: 2026-12-29: sign in and sign up go to the Lab's own page (/lab/join), not the old /login and /register.
// The client side of a shared demo page: connects the engine's SharedDemo to the site
// (the Supabase session, the sign-in pages with ?next= back here, and the existing Google button).
// ============================================================
"use client";
import SharedDemo from "@/engine/app/SharedDemo";
import { InvokeLLM } from "@/api/integrations";
import { supabase } from "@/lib/supabase";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";

const authHeader = async () => {
  try { const { data: s } = await supabase.auth.getSession(); const t = s && s.session && s.session.access_token; return t ? { Authorization: `Bearer ${t}` } : {}; } catch { return {}; }
};

export default function Viewer({ code }) {
  const here = `/d/${code}`;
  const load = async () => {
    const res = await fetch(`/api/lab-demo?code=${encodeURIComponent(code)}`, { headers: await authHeader(), cache: "no-store" });
    return res.json().catch(() => ({ off: true }));
  };
  const send = async (answers, pendingAt) => {
    const res = await fetch("/api/lab-feedback", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: JSON.stringify({ code, ...answers, pendingAt }) });
    return res.json().catch(() => ({ error: "FAILED" }));
  };
  const ask = async (prompt) => { const r = await InvokeLLM({ prompt, creditType: "sys" }); return r && r.response; };
  return (
    <SharedDemo code={code} load={load} send={send} ask={ask}
      loginHref={`/lab/join?next=${encodeURIComponent(here)}`} registerHref={`/lab/join?mode=new&next=${encodeURIComponent(here)}`}
      google={<GoogleSignInButton next={here} />} />
  );
}
