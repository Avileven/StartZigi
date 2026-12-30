"use client";
// StartZig Language - Demo building blocks v0.2
// Created: 2026-12-21. Changed 2026-12-22: a feature's label no longer blocks clicks on small buttons under it
// Changed 2026-12-30: RemoveX, an X that removes one item of a list in Edit mode (never the last one).
// Changed 2026-12-30: Abstract, a drawing in the demo's colours instead of a photo for topics that are ideas (and where
//   plain is set); the picker offers it too ("abstract").
// Changed 2026-12-28: pictures come from our photo library by topic (library/images.js); in Edit mode a click opens the
// library to pick another photo or upload one (before: a random photo service that mostly failed, then drawn squares).
// Target path in the project: src/engine/app/kit.jsx
//
// Text, pictures and feature areas that every template uses.
// In Edit mode: text is edited in place, pictures are replaced by upload, a feature shows an X to remove it.

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ImagePlus, Pencil } from "lucide-react";
import { getPart } from "../library/library.js";
import { LIBRARY, TOPICS, pickFor, topicFor, demoTopics, ourUrl, unsplashUrl, srcSetOf, loadHidden } from "../library/images.js";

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

/** A saved picture's address: an upload (data: URL) as it is, a library photo ("lib:<id>") from our copy. */
export function imageSrc(v, w = 480) {
  if (typeof v !== "string" || !v) return null;
  if (v.startsWith("lib:")) { const id = v.slice(4); return ourUrl(id, w) || unsplashUrl(id, w); }
  return v;
}

/** A picture (28.12): the person's own (uploaded, or picked from the library), otherwise a photo from our library
 *  that fits the idea's topic. Two sizes; the browser takes the one the screen needs. If a file cannot load: our copy,
 *  then Unsplash's server, then a plain colour (no drawn shapes any more). In Edit mode a click opens the library. */
// 30.12 (founder): fewer ordinary photos. A drawing made of simple shapes in the demo's own colours (the design's
// CSS variables), with a shape that fits the topic: links (community, sharing), bars (data), rings (money),
// grid (code), waves (AI, tech), blocks (work). The same place always gets the same drawing. Nothing to load.
const H = (x) => { let h = 2166136261; for (const ch of String(x)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
export function Abstract({ motif, seed, className = "", style }) {
  const r = (i, a, b) => a + ((H(seed + ":" + i) % 1000) / 1000) * (b - a);
  const P = "var(--primary, #18181b)", A = "var(--accent, #e11d48)";
  let shapes = null;
  if (motif === "links") {
    const pts = Array.from({ length: 7 }, (_, i) => [r(i, 60, 340), r(i + 50, 50, 250), r(i + 90, 8, 26)]);
    shapes = <>
      {pts.map((p, i) => pts.slice(i + 1, i + 3).map((q, j) => <line key={i + "-" + j} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={P} strokeOpacity=".18" strokeWidth="2.5" />))}
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={p[2]} fill={i === 0 ? A : P} fillOpacity={i === 0 ? ".8" : ".22"} />)}
    </>;
  } else if (motif === "bars") {
    shapes = Array.from({ length: 8 }, (_, i) => { const h = r(i, 50, 230); return <rect key={i} x={28 + i * 45} y={280 - h} width="30" height={h} rx="8" fill={i === Math.floor(r(99, 0, 8)) ? A : P} fillOpacity={i === Math.floor(r(99, 0, 8)) ? ".8" : ".2"} />; });
  } else if (motif === "rings") {
    shapes = Array.from({ length: 4 }, (_, i) => <circle key={i} cx={r(i, 80, 320)} cy={r(i + 9, 70, 230)} r={r(i + 19, 50, 120)} fill="none" stroke={i === 1 ? A : P} strokeOpacity={i === 1 ? ".7" : ".18"} strokeWidth={r(i + 29, 8, 20)} />);
  } else if (motif === "grid") {
    const on = new Set(Array.from({ length: 6 }, (_, i) => Math.floor(r(i, 0, 60))));
    shapes = Array.from({ length: 60 }, (_, i) => { const x = 22 + (i % 10) * 38, y = 30 + Math.floor(i / 10) * 42; return on.has(i) ? <rect key={i} x={x - 10} y={y - 10} width="20" height="20" rx="5" fill={i % 3 === 0 ? A : P} fillOpacity={i % 3 === 0 ? ".75" : ".25"} /> : <circle key={i} cx={x} cy={y} r="3" fill={P} fillOpacity=".18" />; });
  } else if (motif === "waves") {
    shapes = Array.from({ length: 4 }, (_, i) => { const y = 90 + i * 50, a = r(i, 20, 50); return <path key={i} d={`M0 ${y} C 100 ${y - a}, 200 ${y + a}, 300 ${y} S 400 ${y - a}, 500 ${y}`} fill="none" stroke={i === 1 ? A : P} strokeOpacity={i === 1 ? ".7" : ".18"} strokeWidth={r(i + 7, 6, 14)} strokeLinecap="round" />; });
  } else {
    shapes = Array.from({ length: 5 }, (_, i) => <rect key={i} x={r(i, 10, 260)} y={r(i + 5, 10, 180)} width={r(i + 11, 90, 180)} height={r(i + 17, 60, 130)} rx="18" fill={i === 2 ? A : P} fillOpacity={i === 2 ? ".7" : ".15"} transform={`rotate(${r(i + 23, -12, 12)} 200 150)`} />);
  }
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={"block w-full h-full " + className} style={{ background: "linear-gradient(135deg, var(--soft, #f4f4f5), var(--surface, #ffffff))", ...style }} aria-hidden="true" data-abstract={motif}>
      {shapes}
    </svg>
  );
}

export function Img({ k, word, n = 0, className = "", round = false, editable = true, plain = false }) {
  const ctx = useDemo();
  const [stage, setStage] = useState(0); // 0: our copy, 1: Unsplash's server, 2: nothing loads
  const [loaded, setLoaded] = useState(false);
  const [picking, setPicking] = useState(false);
  const [hidden, setHidden] = useState(null);
  const box = useRef(null);
  const imgRef = useRef(null);
  useEffect(() => { let on = true; loadHidden().then((h) => { if (on) setHidden(h); }); return () => { on = false; }; }, []);
  const chosen = ctx.demo.images && ctx.demo.images[k];
  const libId = typeof chosen === "string" && chosen.startsWith("lib:") ? chosen.slice(4) : null;
  const wantAbstract = chosen === "abstract";
  const own = chosen && !libId && !wantAbstract ? chosen : null;
  const auto = pickFor(ctx.demo, k, word, n, hidden || new Set());
  const pick = libId ? { id: libId, alt: "" } : auto;
  // 30.12: a drawing instead of a photo: chosen in the library, a topic that is an idea, or a place that takes no photo by default
  const drawn = !own && !libId && word !== "portrait" && (wantAbstract || auto.abstract || plain);
  const id = pick.id;
  useEffect(() => { setStage(0); setLoaded(false); }, [id, own]);
  // 29.12: a picture that finished before its "load" was heard (seen on phones) still shows
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) setLoaded(true);
    const t = setTimeout(() => { const e2 = imgRef.current; if (e2 && e2.complete && e2.naturalWidth > 0) setLoaded(true); }, 1500);
    return () => clearTimeout(t);
  }, [id, own, stage]);
  const from = stage === 0 && ourUrl(id, 480) ? ourUrl : unsplashUrl;
  const big = k === "hero";
  const sizes = big ? "(max-width: 767px) 100vw, 60vw" : round ? "96px" : "(max-width: 639px) 100vw, 360px";
  const canEdit = ctx.mode === "edit" && editable;
  const show = own || stage < 2;
  if (drawn) return (
    <div ref={box} className={(className.includes("absolute") ? "" : "relative ") + "overflow-hidden group/img " + (round ? "rounded-full " : "") + className}
      onClick={canEdit ? (e) => { e.stopPropagation(); setPicking(true); } : undefined} data-img={k} data-stage="drawn">
      <Abstract motif={auto.motif} seed={k} className="absolute inset-0" />
      {canEdit && (
        <div className="absolute inset-0 hidden group-hover/img:flex items-center justify-center bg-black/40 text-white text-xs font-semibold gap-1 cursor-pointer">
          <ImagePlus size={16} /> {round ? "" : "Change picture"}
        </div>
      )}
      {picking && box.current && createPortal(
        <Library topic={auto.topic} demo={ctx.demo} word={word} close={() => setPicking(false)} drawing={{ motif: auto.motif, seed: k }}
          choose={(v) => { setPicking(false); ctx.setImage(k, v); }} />, box.current.ownerDocument.body)}
    </div>
  );
  return (
    <div ref={box} className={(className.includes("absolute") ? "" : "relative ") + "overflow-hidden group/img " + (round ? "rounded-full " : "") + className} style={{ background: TONES[n % TONES.length] }}
      onClick={canEdit ? (e) => { e.stopPropagation(); setPicking(true); } : undefined} data-img={k} data-photo={own ? "own" : id} data-stage={own ? "own" : stage === 0 && ourUrl(id, 480) ? "ours" : stage < 2 ? "unsplash" : "failed"}>
      {show && (
        <img ref={imgRef} src={own || from(id, big ? 1400 : 480)} srcSet={own ? undefined : srcSetOf(id, from)} sizes={own ? undefined : sizes} alt={pick.alt || ""} loading={big ? "eager" : "lazy"} decoding="async"
          className={"relative w-full h-full object-cover transition-opacity duration-300 " + (own || loaded ? "opacity-100" : "opacity-0")}
          style={{ objectPosition: word === "portrait" ? "center 30%" : "center" }}
          onLoad={() => setLoaded(true)} onError={() => { if (!own) setStage((s) => (s === 0 && ourUrl(id, 480) ? 1 : 2)); }} />
      )}
      {canEdit && (
        <div className="absolute inset-0 hidden group-hover/img:flex items-center justify-center bg-black/40 text-white text-xs font-semibold gap-1 cursor-pointer">
          <ImagePlus size={16} /> {round ? "" : "Change picture"}
        </div>
      )}
      {picking && box.current && createPortal(
        <Library topic={libId ? null : pick.topic} demo={ctx.demo} word={word} close={() => setPicking(false)} drawing={word === "portrait" ? null : { motif: auto.motif, seed: k }}
          choose={(v) => { setPicking(false); ctx.setImage(k, v); }} />, box.current.ownerDocument.body)}
    </div>
  );
}

/** One photo of the library, small, with the same fallbacks as Img. */
function Thumb({ id, alt, on, pick }) {
  const [stage, setStage] = useState(0);
  const from = stage === 0 && ourUrl(id, 480) ? ourUrl : unsplashUrl;
  if (stage === 2) return null;
  return (
    <button type="button" onClick={pick} title={alt} className={"relative aspect-[4/3] rounded-lg overflow-hidden bg-zinc-100 " + (on ? "ring-4 ring-sky-500" : "hover:ring-2 hover:ring-zinc-400")} data-lib-photo={id}>
      <img src={from(id, 480)} alt={alt} loading="lazy" className="w-full h-full object-cover" onError={() => setStage((s) => (s === 0 && ourUrl(id, 480) ? 1 : 2))} />
    </button>
  );
}

/** The picture library window: the photos of this picture's topic, the demo's other topics, all topics, or an upload. */
function Library({ topic, demo, word, choose, close, drawing }) {
  const [hidden, setHidden] = useState(new Set());
  useEffect(() => { loadHidden().then(setHidden); }, []);
  const mine = [...new Set([topic || topicFor(demo, word), ...demoTopics(demo)].filter((t) => LIBRARY[t]))];
  const [t, setT] = useState(mine[0] || "work");
  const input = useRef(null);
  const list = LIBRARY[t].filter(([id]) => !hidden.has(id));
  return (
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-3" onClick={close} data-library>
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-4 md:p-5 text-zinc-900" onClick={(e) => e.stopPropagation()} dir="ltr">
        <div className="flex items-center justify-between mb-3">
          <div className="text-lg font-extrabold">Choose a picture</div>
          <button type="button" aria-label="Close" onClick={close}><X size={20} /></button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {mine.map((x) => <button key={x} type="button" onClick={() => setT(x)} className={"px-3 py-1.5 rounded-full text-sm font-semibold " + (t === x ? "bg-zinc-900 text-white" : "bg-zinc-100")}>{label(x)}</button>)}
          <select value={mine.includes(t) ? "" : t} onChange={(e) => e.target.value && setT(e.target.value)} className="h-8 rounded-full border border-zinc-300 px-2 text-sm">
            <option value="">All topics…</option>
            {TOPICS.concat("portrait").map((x) => <option key={x} value={x}>{label(x)}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2" data-keep>
          {drawing && (
            <button type="button" onClick={() => choose("abstract")} title="A drawing in your demo's colours" data-lib-abstract
              className="relative aspect-[4/3] rounded-lg overflow-hidden bg-zinc-100 hover:ring-2 hover:ring-zinc-400">
              <Abstract motif={drawing.motif} seed={drawing.seed} className="absolute inset-0" />
              <span className="absolute bottom-1 left-1 rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-800">Abstract</span>
            </button>
          )}
          {list.map(([id, alt]) => <Thumb key={id} id={id} alt={alt} pick={() => choose(`lib:${id}`)} />)}
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <button type="button" onClick={() => input.current && input.current.click()} className="h-10 px-4 rounded-xl bg-zinc-900 text-white font-semibold text-sm flex items-center gap-2"><ImagePlus size={16} />Upload your own</button>
          <button type="button" onClick={() => choose(null)} className="h-10 px-4 rounded-xl border border-zinc-300 font-semibold text-sm">Back to automatic</button>
          <span className="text-xs text-zinc-400 ml-auto">Photos: Unsplash</span>
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files && e.target.files[0]; if (f) choose(await readPicture(f)); e.target.value = ""; }} />
        </div>
      </div>
    </div>
  );
}
const label = (t) => ({ realestate: "Real estate", code: "Code", tech: "Tech", portrait: "People (faces)", people: "People (groups)" }[t] || t[0].toUpperCase() + t.slice(1));

/** Upload a picture without showing one (used in forms). */
export async function pickPicture() {
  return new Promise((resolve) => {
    const i = document.createElement("input");
    i.type = "file"; i.accept = "image/*";
    i.onchange = async () => resolve(i.files && i.files[0] ? await readPicture(i.files[0]) : null);
    i.click();
  });
}

/** 30.12 (founder): in Edit mode, an item of a list can be removed: a small X on the item. Never the last one.
 *  k: the key kept in demo.hiddenItems; or onRemove for something else (a record). count: items left in the list. */
export function RemoveX({ k, count = 2, onRemove, label = "Remove this item", className = "" }) {
  const c = useDemo();
  if (c.mode !== "edit" || !c.hideItem || count <= 1) return null;
  return (
    <button type="button" aria-label={label} title={label} data-remove-item={k || ""}
      onClick={(e) => { e.stopPropagation(); e.preventDefault(); if (onRemove) c.removeWithUndo(onRemove); else c.hideItem(k); }}
      className={"absolute top-2 right-2 z-20 w-7 h-7 rounded-full bg-white/95 border border-zinc-300 text-zinc-600 hover:text-rose-600 hover:border-rose-400 shadow-sm flex items-center justify-center " + className}>
      <X size={14} />
    </button>
  );
}
/** Is this item removed (demo.hiddenItems)? */
export const isHidden = (c, k) => !!(c.hidden && c.hidden[k]);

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

/** 29.12: ?debug=img on a demo page: a small list of how each picture loaded (for the founder's phone). */
export function ImgDebug() {
  const [rows, setRows] = useState([]);
  const [on, setOn] = useState(false);
  useEffect(() => { try { setOn(new URLSearchParams(window.location.search).get("debug") === "img"); } catch {} }, []);
  useEffect(() => {
    if (!on) return undefined;
    const look = () => setRows([...document.querySelectorAll("[data-img]")].slice(0, 12).map((b) => {
      const i = b.querySelector("img");
      let host = "-";
      try { host = i && i.currentSrc ? new URL(i.currentSrc).host.split(".")[0] + " " + (i.currentSrc.match(/-(480|1400)\.jpg|w=(\d+)/) || [""])[0] : "-"; } catch {}
      return { k: b.getAttribute("data-img"), stage: b.getAttribute("data-stage"), host, done: i ? (i.complete ? (i.naturalWidth > 0 ? "ok " + i.naturalWidth : "broken") : "loading") : "no img", shown: i ? getComputedStyle(i).opacity : "-" };
    }));
    look(); const t = setInterval(look, 1500); return () => clearInterval(t);
  }, [on]);
  if (!on) return null;
  return (
    <div data-img-debug style={{ position: "fixed", left: 8, top: 8, zIndex: 9999, background: "rgba(0,0,0,.85)", color: "#fff", font: "11px/1.35 monospace", padding: 8, borderRadius: 8, maxWidth: "95vw" }}>
      <div>pictures · {typeof window !== "undefined" ? window.innerWidth + "px x" + (window.devicePixelRatio || 1) : ""}</div>
      {rows.map((r, n) => <div key={n}>{r.k}: {r.stage} | {r.host} | {r.done} | shown {r.shown}</div>)}
    </div>
  );
}
