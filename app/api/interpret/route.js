// StartZig Language - Interpreter API v0.1
// Created: 2026-12-21
// Target path in the project: app/api/interpret/route.js
//
// The ONLY place the language uses AI. One call per idea.
// Runs on the server: the key GEMINI_API_KEY never reaches the browser.
// Open only to signed-in users whose email is in ADMIN_EMAILS.

import { NextResponse } from "next/server";
import { buildInterpreterPrompt, responseSchema } from "@/engine/interpret/prompt.js";
import { validateInterpretation } from "@/engine/validate/validate.js";

export const dynamic = "force-dynamic";
const MODEL = "gemini-3.5-flash";

async function getUserEmail(req) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return null;
  const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return null;
  const user = await res.json();
  return user && user.email ? String(user.email).toLowerCase() : null;
}

export async function POST(req) {
  const email = await getUserEmail(req);
  if (!email) return NextResponse.json({ error: "Sign in to StartZig first" }, { status: 401 });
  const admins = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  if (!admins.includes(email)) return NextResponse.json({ error: "The lab is open to admins only" }, { status: 403 });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json({ error: "GEMINI_API_KEY is not set on the server" }, { status: 500 });

  let idea = "";
  try { idea = String((await req.json()).idea || "").trim().slice(0, 2000); } catch {}
  if (!idea) return NextResponse.json({ error: "Write an idea first" }, { status: 400 });

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: buildInterpreterPrompt(idea) }] }],
      generationConfig: { temperature: 0, responseMimeType: "application/json", responseSchema: responseSchema() },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return NextResponse.json({ error: (data.error && data.error.message) || `AI error ${res.status}` }, { status: 502 });

  let raw = null;
  try { raw = JSON.parse(data.candidates[0].content.parts.map((p) => p.text || "").join("")); } catch {}
  if (!raw) return NextResponse.json({ error: "The AI answer was not readable" }, { status: 502 });

  const { output, issues } = validateInterpretation(raw);
  return NextResponse.json({ output, issues, usage: data.usageMetadata || null, model: MODEL });
}
