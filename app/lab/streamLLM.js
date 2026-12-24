// StartZig Language - streaming AI call for the lab
// Created: 2026-12-24
// Target path in the project: app/lab/streamLLM.js
// Used by the lab page (app/lab/page.jsx) and the owner's test page (app/lab/bench/page.jsx).
import { supabase } from "@/lib/supabase";

/**
 * Sends a prompt to /api/gemini-stream and calls onText with every piece of the answer.
 * Resolves with what the server says at the end ({ model, ms, usage, cost }). Throws on errors.
 * extra: only for the owner's test page (model, thinking, json, variant).
 */
export async function streamLLM({ prompt, creditType }, onText, extra = {}) {
  let token = "";
  try {
    const { data: s } = await supabase.auth.getSession();
    token = (s && s.session && s.session.access_token) || "";
  } catch { /* guest */ }
  const res = await fetch("/api/gemini-stream", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ prompt, creditType, ...extra }),
  });
  if (res.status === 404) throw new Error("STREAM_UNAVAILABLE");
  if (!res.body) throw new Error("The AI did not answer.");
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", end = null;
  const read = (row) => {
    if (!row.trim()) return;
    let o;
    try { o = JSON.parse(row); } catch { return; }
    if (o.error) throw new Error(o.error === "AI_LIMIT" ? "AI_LIMIT" : o.error);
    if (o.text) onText(o.text);
    if (o.done) end = o;
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) { read(buf.slice(0, i)); buf = buf.slice(i + 1); }
  }
  read(buf);
  if (!end) throw new Error("The AI stopped in the middle. Try again.");
  return end;
}

