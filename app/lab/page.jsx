// StartZig Language - Lab page v0.4
// Created: 2026-12-21. Changed 2026-12-22: the idea becomes a Blueprint (composeIdea); the AI tool section of a demo uses ask.
// Changed 2026-12-24: the demo is built through app/api/gemini-stream, so the build screen shows real progress.
// Changed 2026-12-24 evening: "Request a feature" (app/api/feature-request) and the features the founder approved.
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
const requestFeature = async (payload) => {
  const res = await fetch("/api/feature-request", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: JSON.stringify(payload) });
  if (!res.ok) throw new Error("FEATURE_REQUEST_FAILED");
  return res.json();
};
const loadApproved = async () => {
  const res = await fetch("/api/feature-request?list=approved", { cache: "no-store" });
  const out = await res.json().catch(() => ({}));
  return res.ok ? out.list || [] : [];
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
      loadApproved={loadApproved}
    />
  );
}
