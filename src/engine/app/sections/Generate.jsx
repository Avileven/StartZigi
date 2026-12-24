"use client";
// StartZig Language - AI tool section v0.3 (input and result)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Generate.jsx
//
// Approved 22.12: no demo without a result. The 3 ready examples (written by the AI in the first call)
// answer at once. The person's own input gets a real answer: one call to Gemini through the server
// (the site passes ctx.ask), within the monthly limit.
// Forms: one = input and one result; chat = a conversation; agent = the result is a list of steps,
// and with "Approve before action" each step waits for the person's OK.

import { useState } from "react";
import { Sparkles, Send, Link2, FileUp, ImagePlus, Check, X, Bookmark, Copy, Download } from "lucide-react";
import { Text, Zone, pickPicture, useDemo } from "../kit";
import { Btn } from "./ui";

const prompt = (bp, idea, input, history) => `You are the AI inside the app "${bp.names.app}". ${bp.ai?.task || `The app: ${idea}`}
Answer the user's input directly, as the product would. Plain text, no markdown headings. Keep it under 250 words.${bp.ai?.output === "list" || bp.form === "agent" ? " Answer as a numbered list, one item per line." : ""}${bp.ai?.output === "score" ? " Start with a score from 0 to 100 on its own line." : ""}
${history ? `Conversation so far:\n${history}\n` : ""}User input:
"""${input}"""`;

export default function Generate({ section }) {
  const c = useDemo();
  const { bp, has, A, data: d } = c;
  const ai = bp.ai || { form: "one", input: ["text"], output: "text", examples: [] };
  const form = section.form || bp.form || ai.form || "one";
  const [input, setInput] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  // 24.12: the tool opens with its first example already run, so the result side is never empty
  const [result, setResult] = useState(() => {
    const ex = (c.bp.ai && c.bp.ai.examples || [])[0];
    return ex && ex.result && (c.bp.ai.form || "one") !== "chat" ? { input: ex.label || ex.input, text: ex.result } : null;
  });
  const [chat, setChat] = useState([]);
  const [steps, setSteps] = useState({});
  const [copied, setCopied] = useState(false);
  const presets = [...ai.examples.map((x) => x.input), ...((d.presets || []).filter((p) => p.userId === c.meId).map((p) => p.text))];

  const finish = (inText, outText) => {
    if (form === "chat") setChat((x) => [...x, { me: true, text: inText }, { me: false, text: outText }]);
    else setResult({ input: inText, text: outText });
    setSteps({});
    if (has("f.history")) A.saveRun(inText, outText);
  };
  const run = async (text) => {
    const t = (text ?? input).trim() || (file ? file.name : "");
    if (!t) { setErr("Write something first"); return; }
    setErr("");
    const ready = ai.examples.find((x) => x.input === t);
    if (ready) { finish(ready.label || t, ready.result); setInput(""); return; }
    if (!c.ask) { setErr("The AI is not connected here. Try one of the examples."); return; }
    setBusy(true);
    try {
      const history = form === "chat" ? chat.map((m) => `${m.me ? "User" : "AI"}: ${m.text}`).join("\n") : "";
      const out = await c.ask(prompt(bp, c.demo.idea, file ? `${t}\n(attached: ${file.name})` : t, history));
      finish(t, String(out || "").trim() || "No answer came back. Try again.");
      setInput("");
    } catch (e) {
      setErr(e && e.message === "AI_LIMIT" ? "The AI limit for this month was reached." : "The AI did not answer. Try again.");
    } finally { setBusy(false); }
  };
  const lines = (text) => String(text).split(/\n+|\s(?=\d+[.)]\s)/).map((x) => x.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").trim()).filter(Boolean);
  const kinds = ai.input || ["text"];

  const inputBox = (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4">
      <textarea value={input} onChange={(e) => { setInput(e.target.value); setErr(""); }} aria-label="Your input"
        placeholder={kinds.includes("link") && !kinds.includes("text") ? "Paste a link" : form === "chat" ? "Write a message" : "Write your input"}
        className="w-full h-24 outline-none resize-none" onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run(); }} />
      {file && <div className="text-xs text-zinc-500 mb-2 flex items-center gap-2">{file.src && <img src={file.src} alt="" className="h-10 rounded" />}Attached: {file.name}<button type="button" aria-label="Remove file" onClick={() => setFile(null)}><X size={12} /></button></div>}
      <div className="flex items-center gap-2">
        {kinds.includes("image") && <button type="button" onClick={async () => { const p = await pickPicture(); if (p) setFile({ name: "picture.jpg", src: p }); }} className="text-sm text-zinc-500 flex items-center gap-1"><ImagePlus size={16} />Picture</button>}
        {(kinds.includes("file") || kinds.includes("media")) && (
          <label className="text-sm text-zinc-500 flex items-center gap-1 cursor-pointer"><FileUp size={16} />{kinds.includes("media") ? "Audio or video" : "File"}
            <input type="file" className="hidden" onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) setFile({ name: f.name }); e.target.value = ""; }} /></label>
        )}
        {kinds.includes("link") && <span className="text-sm text-zinc-400 flex items-center gap-1"><Link2 size={16} />Links work too</span>}
        <div className="flex-1" />
        <Zone f="f.presets" inline>{input.trim() && <Btn kind="ghost" onClick={() => c.act((dd, t) => { dd.presets = dd.presets || []; dd.presets.push({ userId: t.me, text: input.trim() }); })}><Bookmark size={16} />Save input</Btn>}</Zone>
        <Btn onClick={() => run()} disabled={busy}>{busy ? "Working…" : form === "chat" ? <><Send size={16} />Send</> : <><Sparkles size={16} />Run</>}</Btn>
      </div>
      {err && <div className="text-sm text-rose-700 mt-2">{err}</div>}
      <Zone f="f.confirm"><div className="text-xs text-zinc-500 mt-2 flex items-center gap-1"><Check size={12} />Each step waits for your OK before it runs</div></Zone>
    </div>
  );

  const examples = (presets.length > 0 || has("f.presets")) && (
    <Zone f={has("f.presets") ? "f.presets" : "f.generate"}><div className="mt-3">
      <div className="text-xs text-zinc-500 mb-2">{has("f.presets") ? "Saved inputs" : "Try an example"}</div>
      <div className="flex flex-wrap gap-2">{presets.map((p, i) => <button key={i} type="button" onClick={() => run(p)} className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-sm hover:border-zinc-900 max-w-full truncate">{p.length > 70 ? p.slice(0, 70) + "…" : p}</button>)}{!presets.length && <span className="text-sm text-zinc-500">Type an input and press "Save input" to keep it here.</span>}</div>
    </div></Zone>
  );

  if (form === "chat") {
    return (
      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 mb-6 items-start" data-layout="ai-chat">
      <div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 mb-3 min-h-[240px] space-y-2">
          {!chat.length && <div className="text-sm text-zinc-400">Start the conversation below.</div>}
          {chat.map((m, i) => <div key={i} className={"max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-line " + (m.me ? "ml-auto bg-zinc-900 text-white" : "bg-zinc-100")}>{m.text}</div>)}
          {busy && <div className="text-sm text-zinc-400">Typing…</div>}
        </div>
        {inputBox}
      </div>
      <aside className="rounded-2xl border border-zinc-200 bg-white p-4">{examples || <div className="text-sm text-zinc-500">Ask anything. The assistant answers here.</div>}</aside>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-6 mb-6 items-start" data-layout="ai-two">
      <div>{inputBox}{examples}</div>
      {!result && <div className="rounded-2xl border-2 border-dashed border-zinc-200 p-8 text-center text-zinc-500 self-stretch flex items-center justify-center">Write your input and press Run. The result appears here.</div>}
      {result && (
        <div className="rounded-2xl border-2 border-zinc-900 bg-white p-5" data-result>
          <div className="flex items-center justify-between mb-3">
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wide text-zinc-500"><Text p="ai.resultName" d={ai.resultName || "Your result"} /></div>
              {result.input && <div className="text-sm text-zinc-600 mt-1 truncate" data-input>From: {result.input.length > 90 ? result.input.slice(0, 90) + "…" : result.input}</div>}
            </div>
            <div className="flex gap-2">
              <Btn kind="ghost" onClick={() => { try { navigator.clipboard.writeText(result.text); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1500); }}><Copy size={14} />{copied ? "Copied" : "Copy"}</Btn>
              <Zone f="f.share" inline><Btn kind="ghost" onClick={() => { try { navigator.clipboard.writeText(`https://demo.startzig.com/r/${Date.now().toString(36)}`); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1500); }}>Share</Btn></Zone>
              <Zone f="f.export" inline><Btn kind="ghost" onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([result.text], { type: "text/plain" })); a.download = `${(ai.resultName || "result").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`; a.click(); }}><Download size={14} />Export</Btn></Zone>
            </div>
          </div>
          {file && file.src && ai.output === "image" && <img src={file.src} alt="" className="h-40 rounded-lg mb-3" />}
          {form === "agent" ? (
            <div className="space-y-2">{lines(result.text).map((s, i) => (
              <div key={i} className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3 text-sm">
                <span className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                <span className={"flex-1 " + (steps[i] === "skip" ? "line-through text-zinc-400" : "")}>{s}</span>
                {has("f.confirm") ? (steps[i] ? <span className={"text-xs font-semibold " + (steps[i] === "ok" ? "text-emerald-700" : "text-zinc-400")}>{steps[i] === "ok" ? "Done" : "Skipped"}</span>
                  : <span className="flex gap-1"><Btn kind="dark" className="h-8 px-3" onClick={() => setSteps({ ...steps, [i]: "ok" })}><Check size={14} />Approve</Btn><Btn kind="ghost" className="h-8 px-3" onClick={() => setSteps({ ...steps, [i]: "skip" })}>Skip</Btn></span>)
                  : <span className="text-xs font-semibold text-emerald-700">Done</span>}
              </div>))}</div>
          ) : ai.output === "list" ? <ol className="list-decimal ml-5 space-y-1">{lines(result.text).map((s, i) => <li key={i}>{s}</li>)}</ol>
            : <div className="whitespace-pre-line leading-relaxed">{result.text}</div>}
        </div>
      )}
    </div>
  );
}
