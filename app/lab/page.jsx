// StartZig Language - Lab page v0.4
// Created: 2026-12-21. Changed 2026-12-22: the idea becomes a Blueprint (composeIdea); the AI tool section of a demo uses ask.
// Changed 2026-12-24: the demo is built through app/api/gemini-stream, so the build screen shows real progress.
// Changed 2026-12-26: generateScreen (app/api/feature-screen).
// Changed 2026-12-30: "More directions for this demo" (app/api/lab-directions), passed to the Studio as directions.
// Changed 2026-12-24 evening: "Request a feature" (app/api/feature-request) and the features the founder approved.
// Changed 2026-12-25: Share a demo (app/api/lab-share, lab-invite); the shared page is app/d/[code].
// Changed 2026-12-31: cloud: the demos of signed-in people are saved on the server too (app/api/lab-demos).
// Changed 2027-01-01: zigs (the Pro tab, app/api/lab-zigs); Pro calls throw NO_ZIGS / SIGN_IN.
// Target path in the project: app/lab/page.jsx  ->  startzig.com/lab
"use client";
import Studio from "@/engine/app/Studio";
import { InvokeLLM } from "@/api/integrations";
import { composeIdea, composeIdeaStream } from "@/engine/interpret/interpret.js";
import { SITE_EXAMPLES } from "@/engine/interpret/examples.js";
import { streamLLM } from "./streamLLM";
import { supabase } from "@/lib/supabase";

const authHeader = async () => {
  try { const { data: s } = await supabase.auth.getSession(); const t = s && s.session && s.session.access_token; return t ? { Authorization: `Bearer ${t}` } : {}; } catch { return {}; }
};
// 1.1.2027: Pro calls answer NO_ZIGS (none left) or SIGN_IN; the error carries what is left (e.zigs)
const proError = async (res, other) => {
  const out = await res.json().catch(() => ({}));
  const e = new Error(["NO_ZIGS", "SIGN_IN", "ZIGS_UNAVAILABLE"].includes(out.error) ? out.error : other);
  e.zigs = out.zigs || null;
  return e;
};
const requestFeature = async (payload) => {
  const res = await fetch("/api/feature-request", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: JSON.stringify(payload) });
  if (!res.ok) throw await proError(res, "FEATURE_REQUEST_FAILED");
  return res.json();
};
// 26.12: a screen the AI builds when nothing in the app really fits (and changes to it)
const generateScreen = async (payload) => {
  const res = await fetch("/api/feature-screen", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: JSON.stringify(payload) });
  if (!res.ok) throw await proError(res, "FEATURE_SCREEN_FAILED");
  return res.json();
};
// 30.12: "More directions for this demo" (app/api/lab-directions)
const directions = async (payload) => {
  const res = await fetch("/api/lab-directions", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: JSON.stringify(payload) });
  const out = await res.json().catch(() => ({}));
  return res.ok && Array.isArray(out.directions) ? out.directions : [];
};
const loadApproved = async () => {
  const res = await fetch("/api/feature-request?list=approved", { cache: "no-store" });
  const out = await res.json().catch(() => ({}));
  return res.ok ? out.list || [] : [];
};

// sharing a demo (25.12); every call answers the server's JSON, an error as { error }
const call = async (url, method, body) => {
  try {
    const res = await fetch(url, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(await authHeader()) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: "no-store" });
    const out = await res.json().catch(() => ({}));
    return res.ok ? out : { error: out.error || "FAILED" };
  } catch { return { error: "FAILED" }; }
};
const share = {
  get: (demoId) => call(`/api/lab-share?demo=${encodeURIComponent(demoId)}`, "GET"),
  save: (demoId, demo, meta) => call("/api/lab-share", "POST", { demoId, demo, meta }),
  set: (demoId, change) => call("/api/lab-share", "PATCH", { demoId, ...change }),
  invite: (demoId, email) => call("/api/lab-invite", "POST", { demoId, email }),
  remove: (id) => call(`/api/lab-share?feedback=${encodeURIComponent(id)}`, "DELETE"),
  linkOf: (code) => `${typeof window !== "undefined" ? window.location.origin : "https://www.startzig.com"}/d/${code}`,
  signInHref: "/lab/join?next=/lab", // 29.12: the Lab's own sign-in (app/lab/join)
};

// 31.12: a signed-in person's demos are kept on the server too (app/api/lab-demos); every call answers { error } when not signed in
const cloud = {
  list: () => call("/api/lab-demos", "GET"),
  get: (id) => call(`/api/lab-demos?id=${encodeURIComponent(id)}`, "GET"),
  save: (demo) => call("/api/lab-demos", "POST", { demo }),
  remove: (id) => call(`/api/lab-demos?id=${encodeURIComponent(id)}`, "DELETE"),
};

// 1.1.2027: the Pro tab: how many Zigs are left, and "I want Pro" until payments exist (app/api/lab-zigs)
const zigs = {
  get: () => call("/api/lab-zigs", "GET"),
  want: (plan) => call("/api/lab-zigs", "POST", { want: plan }),
};

const ask = async (prompt) => {
  const res = await InvokeLLM({ prompt, creditType: "sys" });
  return res && res.response;
};

export default function LabPage() {
  return (
    <Studio
      interpret={(idea) => composeIdea(InvokeLLM, idea)}
      interpretStream={(idea, onProgress) => composeIdeaStream(streamLLM, idea, onProgress)}
      ask={ask}
      examples={SITE_EXAMPLES}
      requestFeature={requestFeature}
      generateScreen={generateScreen}
      loadApproved={loadApproved}
      share={share}
      directions={directions}
      cloud={cloud}
      zigs={zigs}
    />
  );
}
