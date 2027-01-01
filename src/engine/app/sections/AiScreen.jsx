"use client";
// StartZig Language - a screen the AI built for one request v1
// Created: 2026-12-26
// Target path in the project: src/engine/app/sections/AiScreen.jsx
//
// Shows the screen (compose/screen.js) in a closed box: a sandboxed iframe with no network and no access to the demo.
// The box tells us when it loaded, failed or changed height. In the Studio's edit mode the owner can ask to change it.

import { useEffect, useMemo, useRef, useState } from "react";
import { Wand2 } from "lucide-react";
import { useDemo } from "../kit";
import { boxDocument, screenData } from "../../compose/screen.js";
import { getDesign } from "../../library/designs.js";

/**
 * Loads a screen in a hidden box and says whether it worked: { ok: true } or { ok: false, message }.
 * Used before a new or changed screen goes into the demo. No answer within 8 seconds counts as a failure.
 */
export function checkScreen(html, data) {
  return new Promise((resolve) => {
    if (typeof document === "undefined") { resolve({ ok: true }); return; }
    const token = Math.random().toString(36).slice(2);
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts");
    f.setAttribute("data-screen-check", "");
    f.style.cssText = "position:absolute;left:-5000px;top:0;width:1024px;height:700px;border:0";
    let done = false;
    const end = (r) => { if (done) return; done = true; window.removeEventListener("message", on); clearTimeout(t); f.remove(); resolve(r); };
    const on = (e) => { const m = e.data; if (!m || m.sz !== token || e.source !== f.contentWindow) return; if (m.kind === "error") end({ ok: false, message: m.message }); else if (m.kind === "ok") end({ ok: true }); };
    const t = setTimeout(() => end({ ok: false, message: "The screen did not finish loading" }), 8000);
    window.addEventListener("message", on);
    f.srcdoc = boxDocument(html, data, token);
    document.body.appendChild(f);
  });
}

/** The box alone. */
export function ScreenBox({ html, data, onState, minHeight = 420, hidden = false }) {
  const token = useMemo(() => Math.random().toString(36).slice(2), [html]);
  const [h, setH] = useState(minHeight);
  const ref = useRef(null);
  useEffect(() => {
    const on = (e) => {
      const m = e.data;
      if (!m || m.sz !== token || (ref.current && e.source !== ref.current.contentWindow)) return;
      if (m.kind === "size" && m.h) setH(Math.max(minHeight, Math.min(4000, Math.round(m.h) + 8)));
      if ((m.kind === "ok" || m.kind === "error") && onState) onState(m);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [token, onState, minHeight]);
  const doc = useMemo(() => boxDocument(html, data, token), [html, data, token]);
  return (
    <iframe ref={ref} title="Screen" data-ai-screen sandbox="allow-scripts" srcDoc={doc} referrerPolicy="no-referrer"
      style={hidden ? { position: "absolute", width: 1024, height: 700, left: -5000, top: 0, border: 0 } : { width: "100%", height: h, border: 0, display: "block" }} />
  );
}

export default function AiScreen({ section }) {
  const c = useDemo();
  const s = (c.demo.custom || []).find((x) => x.id === section.screen);
  const look = getDesign(c.bp.design).c;
  const data = useMemo(() => screenData(c.demo, look), [c.demo.data, c.demo.texts]); // eslint-disable-line react-hooks/exhaustive-deps
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  if (!s) return null;
  const canChange = c.mode === "edit" && typeof c.changeScreen === "function";
  async function change(e) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try { await c.changeScreen(s.id, text.trim()); setText(""); } finally { setBusy(false); }
  }
  return (
    <div data-ai-screen-section={s.id} className="rounded-2xl overflow-hidden border border-zinc-200 bg-white">
      <ScreenBox html={s.html} data={data} />
      {canChange && (
        <form onSubmit={change} className="border-t border-zinc-200 bg-zinc-50 p-3 flex gap-2" data-change-screen>
          <input value={text} onChange={(e) => setText(e.target.value.slice(0, 400))} disabled={busy} placeholder="Ask to change this screen, e.g. add a filter by date"
            className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm outline-none focus:border-zinc-900 bg-white" />
          <button type="submit" disabled={!text.trim() || busy} className="h-10 px-4 rounded-xl bg-zinc-900 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-40">
            {busy ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Changing…</> : <><Wand2 size={16} />Change{c.zigLabel ? ` · ${c.zigLabel}` : ""}</>}
          </button>
        </form>
      )}
    </div>
  );
}
