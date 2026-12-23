"use client";
// StartZig Language - Demo building blocks v0.2
// Created: 2026-12-21. Changed 2026-12-22: a feature's label no longer blocks clicks on small buttons under it
// Target path in the project: src/engine/app/kit.jsx
//
// Text, pictures and feature areas that every template uses.
// In Edit mode: text is edited in place, pictures are replaced by upload, a feature shows an X to remove it.

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { X, ImagePlus, Pencil } from "lucide-react";
import { getPart } from "../library/library.js";

export const DemoCtx = createContext(null);
export const useDemo = () => useContext(DemoCtx);

/** A short yellow glow on a text that was just changed, so the change is seen. */
export function glow(el) {
  if (el && el.animate) el.animate([{ backgroundColor: "rgba(253,224,71,0.9)" }, { backgroundColor: "rgba(253,224,71,0)" }], { duration: 1400, easing: "ease-out" });
}

/** Text the person can change. dbl = change with a double click (for tabs and buttons that also do something). */
export function Text({ p, d, as: Tag = "span", className = "", dbl = false }) {
  const ctx = useDemo();
  const v = (ctx.demo.texts && ctx.demo.texts[p]) ?? d;
  const [editing, setEditing] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!editing || dbl || !ref.current) return;
    const el = ref.current;
    el.focus();
    const r = document.createRange(); r.selectNodeContents(el);
    const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  }, [editing, dbl]);
  if (ctx.mode !== "edit") return <Tag className={className}>{v}</Tag>;
  if (dbl && editing) {
    // Short labels inside buttons (tabs, the app name, a button's words) are renamed in a small box.
    const done = (el) => { setEditing(false); const t = el.value.trim(); if (t && t !== v) { ctx.setText(p, t); setTimeout(() => glow(ref.current), 30); } };
    return (
      <input autoFocus defaultValue={v} aria-label="Rename" size={Math.max(4, v.length + 1)}
        className="rounded border-2 border-rose-500 bg-white text-zinc-900 px-1 text-sm font-semibold outline-none"
        onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); done(e.currentTarget); } if (e.key === "Escape") setEditing(false); }}
        onKeyUp={(e) => e.preventDefault()}
        onBlur={(e) => done(e.currentTarget)} />
    );
  }
  const start = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setEditing(true);
  };
  return (
    <Tag
      ref={ref}
      contentEditable={editing}
      suppressContentEditableWarning
      title={dbl ? "Double-click to rename" : "Click to edit"}
      className={className + " rounded outline-none cursor-text hover:outline hover:outline-2 hover:outline-dashed hover:outline-rose-400 " + (editing ? "outline outline-2 outline-rose-500 bg-white text-zinc-900" : "")}
      onClick={dbl ? undefined : (editing ? (e) => e.stopPropagation() : start)}
      onDoubleClick={dbl ? start : undefined}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } if (e.key === "Escape") { e.currentTarget.textContent = v; e.currentTarget.blur(); } }}
      onBlur={(e) => { setEditing(false); const el = e.currentTarget; const t = el.textContent.trim(); if (t && t !== v) { ctx.setText(p, t); glow(el); } else el.textContent = v; }}
    >
      {v}
      {dbl && !editing && (
        <span aria-hidden="true" data-rename="" title="Rename" onClick={start}
          className="inline-flex align-middle ml-1 opacity-0 group-hover:opacity-100"><Pencil size={12} /></span>
      )}
    </Tag>
  );
}

const TONES = ["#f5d0a9", "#cfe3f5", "#d8ecd0", "#ecd8f0", "#f3e3a3", "#f9c9c9"];

/** Shrink an uploaded picture so the demo stays light. */
function readPicture(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = reject;
    fr.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const max = 1100;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.82));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/**
 * A drawing that is always there, under the photo: simple shapes in the demo's colours.
 * If the photo site does not answer, this is what people see, so no picture is ever empty.
 */
function Art({ n, person }) {
  const a = "var(--primary, #e0a43a)", b = "var(--accent, #2f6f5e)", ink = "var(--ink, #1f2937)";
  if (person) {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <circle cx="50" cy="40" r="17" fill={ink} opacity="0.28" />
        <path d="M16 100 C16 72 32 62 50 62 C68 62 84 72 84 100 Z" fill={ink} opacity="0.28" />
      </svg>
    );
  }
  const v = n % 4;
  return (
    <svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
      {v === 0 && <><circle cx="300" cy="90" r="70" fill={a} opacity="0.55" /><rect x="40" y="150" width="190" height="90" rx="45" fill={b} opacity="0.35" /><circle cx="110" cy="80" r="18" fill={ink} opacity="0.15" /></>}
      {v === 1 && <><path d="M0 200 C80 140 160 250 240 190 S360 150 400 180 L400 280 L0 280 Z" fill={b} opacity="0.4" /><circle cx="120" cy="90" r="46" fill={a} opacity="0.6" /><rect x="260" y="50" width="80" height="80" rx="18" fill={ink} opacity="0.12" transform="rotate(12 300 90)" /></>}
      {v === 2 && <><rect x="60" y="50" width="130" height="180" rx="24" fill={a} opacity="0.5" /><rect x="210" y="90" width="130" height="140" rx="24" fill={b} opacity="0.35" /><circle cx="330" cy="60" r="22" fill={ink} opacity="0.14" /></>}
      {v === 3 && <><circle cx="200" cy="140" r="95" fill={a} opacity="0.35" /><circle cx="200" cy="140" r="55" fill={b} opacity="0.4" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={40 + i * 80} cy="250" r="7" fill={ink} opacity="0.15" />)}</>}
    </svg>
  );
}

/** A picture: the uploaded one, otherwise a generic photo by word, over a drawing that is always there. In Edit mode a click replaces it. */
export function Img({ k, word, n = 0, className = "", round = false, editable = true }) {
  const ctx = useDemo();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const input = useRef(null);
  const own = ctx.demo.images && ctx.demo.images[k];
  const kw = encodeURIComponent(String(word || "people").toLowerCase().split(/\s+/)[0]);
  const src = own || (!failed ? `https://loremflickr.com/800/560/${kw}?lock=${n + 11}` : null);
  const canEdit = ctx.mode === "edit" && editable;
  return (
    <div className={(className.includes("absolute") ? "" : "relative ") + "overflow-hidden group/img " + (round ? "rounded-full " : "") + className} style={{ background: TONES[n % TONES.length] }}
      onClick={canEdit ? (e) => { e.stopPropagation(); input.current && input.current.click(); } : undefined}>
      {!own && <Art n={n} person={word === "portrait"} />}
      {src && <img src={src} alt="" className={"relative w-full h-full object-cover transition-opacity duration-300 " + (own || loaded ? "opacity-100" : "opacity-0")} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />}
      {canEdit && (
        <>
          <div className="absolute inset-0 hidden group-hover/img:flex items-center justify-center bg-black/40 text-white text-xs font-semibold gap-1 cursor-pointer">
            <ImagePlus size={16} /> {round ? "" : "Replace picture"}
          </div>
          <input ref={input} type="file" accept="image/*" className="hidden" onClick={(e) => e.stopPropagation()}
            onChange={async (e) => { const f = e.target.files && e.target.files[0]; if (f) ctx.setImage(k, await readPicture(f)); e.target.value = ""; }} />
        </>
      )}
    </div>
  );
}

/** Upload a picture without showing one (used in forms). */
export async function pickPicture() {
  return new Promise((resolve) => {
    const i = document.createElement("input");
    i.type = "file"; i.accept = "image/*";
    i.onchange = async () => resolve(i.files && i.files[0] ? await readPicture(i.files[0]) : null);
    i.click();
  });
}

/** The area of a feature. In Edit mode: outlined on hover, with its name and an X that removes the feature. */
export function Zone({ f, children, inline = false, className = "" }) {
  const ctx = useDemo();
  const ref = useRef(null);
  const lit = ctx.flash === f && ctx.has(f);
  useEffect(() => { if (lit && ref.current && ref.current.scrollIntoView) ref.current.scrollIntoView({ block: "center", behavior: "smooth" }); }, [lit]);
  if (!ctx.has(f)) return null;
  const glow = lit ? " ring-4 ring-amber-400 ring-offset-2 rounded-lg" : "";
  if (ctx.mode !== "edit") return inline ? <span ref={ref} className={className + glow}>{children}</span> : <div ref={ref} className={className + glow}>{children}</div>;
  const part = getPart(f);
  const Tag = inline ? "span" : "div";
  const core = ctx.levelOf(f) === "core";
  return (
    <Tag ref={ref} data-zone={f} className={(className.includes("absolute") ? "" : "relative ") + "group/zone rounded-lg outline-offset-2 hover:outline hover:outline-2 hover:outline-sky-400 " + (inline ? "inline-block " : "block ") + className + glow}>
      {children}
      <span className="absolute -top-3 left-1 z-20 hidden group-hover/zone:flex items-center gap-1 rounded-md bg-sky-600 text-white text-[10px] font-semibold px-1.5 py-0.5 whitespace-nowrap pointer-events-none">
        {part ? part.name : f}
        {!core && (
          <button type="button" aria-label={`Remove ${part ? part.name : f}`} className="ml-1 rounded bg-white/20 hover:bg-white/40 px-0.5 pointer-events-auto"
            onClick={(e) => { e.stopPropagation(); ctx.removePart(f); }}><X size={11} /></button>
        )}
      </span>
    </Tag>
  );
}

export const money = (n) => `$${Number(n || 0).toLocaleString("en-US")}`;
export const ago = (t) => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
};
