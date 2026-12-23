"use client";
// StartZig Language - Code section v0.3 (phase 5)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/CodeBox.jsx
//
// A code box with Run: JavaScript runs in the person's own browser and the output and errors show below.
// With the AI tool on, "Explain" sends the code to the AI (one call). Snippets are saved in the demo.

import { useState } from "react";
import { Play, Save, Sparkles } from "lucide-react";
import { useDemo } from "../kit";
import { Btn } from "./ui";
import { L } from "../runtime.js";
import { uid } from "../../library/content.js";

const START = `// Write JavaScript and press Run
function greet(name) {
  return "Hello, " + name + "!";
}
console.log(greet("world"));
console.log([3, 1, 2].sort());`;

/** Runs code with console.log captured. Stops a loop that runs too long. */
function run(code) {
  const out = [];
  const fake = { log: (...a) => out.push(a.map((x) => (typeof x === "object" ? JSON.stringify(x) : String(x))).join(" ")), error: (...a) => out.push("Error: " + a.join(" ")), warn: (...a) => out.push("Warning: " + a.join(" ")) };
  const t0 = Date.now();
  try {
    const guarded = code.replace(/\b(while|for)\s*\(([^)]*)\)\s*\{/g, (m) => `${m} if (Date.now() - __t0 > 2000) throw new Error("Stopped: ran over 2 seconds");`);
    // eslint-disable-next-line no-new-func
    const value = new Function("console", "__t0", `"use strict";\n${guarded}`)(fake, t0);
    if (value !== undefined) out.push("→ " + String(value));
    return { ok: true, lines: out.length ? out : ["(no output)"], ms: Date.now() - t0 };
  } catch (e) {
    return { ok: false, lines: [...out, String(e && e.message ? e.message : e)], ms: Date.now() - t0 };
  }
}

export default function CodeBox({ page }) {
  const c = useDemo();
  const saved = L(c.data, "snippets").filter((s) => s.page === page.id && s.userId === c.meId);
  const [code, setCode] = useState(saved[0]?.code || START);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const explain = async () => {
    if (!c.ask) { setRes({ ok: false, lines: ["The AI is not connected here."] }); return; }
    setBusy(true);
    try { const a = await c.ask(`Explain this code in plain words, briefly, then suggest one improvement:\n\n${code}`); setRes({ ok: true, lines: String(a || "").split("\n") }); }
    catch { setRes({ ok: false, lines: ["The AI did not answer. Try again."] }); }
    finally { setBusy(false); }
  };
  return (
    <div className="mb-6" data-code>
      <div className="rounded-2xl overflow-hidden border border-zinc-800">
        <div className="bg-zinc-800 text-zinc-300 text-xs px-3 py-2 flex items-center gap-2">JavaScript
          <span className="ml-auto flex gap-2">
            {c.has("f.generate") && <button type="button" onClick={explain} className="flex items-center gap-1 text-white"><Sparkles size={13} />{busy ? "Working…" : "Explain"}</button>}
            <button type="button" onClick={() => setRes(run(code))} className="flex items-center gap-1 text-white font-semibold"><Play size={13} />Run</button>
          </span>
        </div>
        <textarea aria-label="Code" value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false}
          onKeyDown={(e) => { if (e.key === "Tab") { e.preventDefault(); const el = e.currentTarget; const s = el.selectionStart; setCode(code.slice(0, s) + "  " + code.slice(el.selectionEnd)); setTimeout(() => { el.selectionStart = el.selectionEnd = s + 2; }, 0); } if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) setRes(run(code)); }}
          className="w-full h-64 bg-[#16181d] text-emerald-200 font-mono text-sm p-4 outline-none resize-y" />
      </div>
      {res && <div className={"mt-3 rounded-2xl border p-4 font-mono text-sm whitespace-pre-wrap " + (res.ok ? "border-zinc-200 bg-white" : "border-rose-300 bg-rose-50 text-rose-800")} data-output>{res.lines.join("\n")}{res.ms !== undefined && <div className="text-xs text-zinc-400 mt-2 font-sans">{res.ms} ms</div>}</div>}
      <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); const t = title.trim() || `Snippet ${saved.length + 1}`; c.act((d, tt) => { L(d, "snippets").unshift({ id: uid("sn"), page: page.id, userId: tt.me, title: t, code }); }); setTitle(""); }}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name this snippet" className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
        <Btn type="submit" kind="ghost"><Save size={16} />Save</Btn>
      </form>
      {saved.length > 0 && <div className="flex flex-wrap gap-2 mt-3">{saved.map((s) => <button key={s.id} type="button" onClick={() => { setCode(s.code); setRes(null); }} className="rounded-full border border-zinc-300 bg-white px-3 py-1 text-sm">{s.title}</button>)}</div>}
    </div>
  );
}
