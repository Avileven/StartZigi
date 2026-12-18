// ============================================================
// FILE DESTINATION: app/arena/GeneratorTab.jsx  (NEW file — nothing existing is touched)
//
// The content of the "Generator" tab of the Opportunities arena. It is a COMPONENT of the arena page:
// it draws only what sits UNDER the tabs (the chosen-answers row, the steps, the results).
// The page title, the tabs (GlideTabs) and the page background stay in app/arena/page.jsx.
//
// How the arena page will use it (the next step, not done here):
//     import GeneratorTab from "./GeneratorTab";
//     ...
//     {tab === "generator" && <GeneratorTab onGenerate={generate} />}
//
// Flow:  STEP 1 Domain  ->  STEP 2 Business model  ->  STEP 3 Added value  ->  GO  ->  3 directions (pick one)  ->  5 opportunities.
// Domain, Business model and Added value are three small dropdown buttons side by side. Pressing one opens a short list,
// one item per row, that scrolls. Under them a card shows the choice as  Domain + Model + Value  and GO: the icon of a chosen
// item flies from its button into its tile (its name fades in during the flight), the link between two chosen tiles fills, and
// GO lights up when all three are in. Tap a tile to change it, x to clear it. After GO the same tiles stay, with the chosen
// direction as a fourth tile. One colour per kind: Domain green, Model blue, Value gold, Direction purple (GO stays orange).
// Each step has ONE "last try" button (since 17.12): under the 3 directions (replaces them with 3 new ones) and under the 5
// opportunities (adds 5 new ones below). After it is used the button is gone and a line says to change the selection above.
// Built for phones first.
// Nothing is saved and nothing is checked in the market: every opportunity is general knowledge.
//
// The AI is NOT called from here. The page passes one function:
//     onGenerate(step, selection, shown) -> Promise   (shown = titles already on screen, for the one "last try" of each step)
//     onSave(opportunity, selection) -> Promise   (optional) adds one written opportunity to the list in the person's name;
//                                                 it throws an Error with a short message when it cannot
//     guest = true                                (optional) a person who is not registered: no "last try" buttons. An error with error.guest = true
//                                                 shows Register and Log in buttons instead of "Try again".
//     presetDomain = "Pets"                        (optional) a domain that is already chosen when the tab opens
//     quota = { used, limit }                      (optional) how many of his places are used, for the "2 of 5 used" line
//        step "directions"     -> resolves to a list of 3 direction titles (strings); each is a need: who is stuck and in what situation
//        step "opportunities"  -> resolves to a list of 5 { title, need, opportunity }
//        selection = { domain, model, value, direction }  (direction is empty for step "directions")
//     The prompts and the readers of the answers are in generatorPrompts.js; the lists are in generatorData.js.
// If onGenerate is missing, the tab shows "The generator is not connected yet."
//
// Looks like the arena: same colours, same rounded cards, same lift on hover. Its few keyframes live in a
// <style> tag below with the prefix "gen-", so the arena page's own CSS is not touched.
// ============================================================
"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Plane, Car, Utensils, Wine, HeartPulse, Dumbbell, Moon, Baby, Backpack, PawPrint, Wrench, House, Landmark,
  ShoppingBag, Shirt, Heart, Users, CalendarDays, Gamepad2, Clapperboard, GraduationCap, Languages, Briefcase,
  Scale, Shield, Accessibility, Tent, ListChecks, Target, Megaphone, Store, Code, Sparkles, Pencil, Handshake,
  Mail, PiggyBank, Coins, Workflow, User, Building2, ArrowLeftRight, Lightbulb, X, ChevronRight, ChevronDown, Check, Play, Plus,
} from "lucide-react";
import { DOMAINS, MODELS, VALUES } from "./generatorData";

const ICONS = {
  Plane, Car, Utensils, Wine, HeartPulse, Dumbbell, Moon, Baby, Backpack, PawPrint, Wrench, House, Landmark,
  ShoppingBag, Shirt, Heart, Users, CalendarDays, Gamepad2, Clapperboard, GraduationCap, Languages, Briefcase,
  Scale, Shield, Accessibility, Tent, ListChecks, Target, Megaphone, Store, Code, Sparkles, Pencil, Handshake,
  Mail, PiggyBank, Coins, Workflow, User, Building2, ArrowLeftRight,
};

// Same four tile colours as the arena rows.
const TILES = [
  "bg-[#E3F0EA] text-[#1F7059]",
  "bg-[#FCE9D8] text-[#9A4309]",
  "bg-[#F6E7BF] text-[#8A5A00]",
  "bg-[#E1E5E2] text-[#44514B]",
];

const GEN_CSS = `
@keyframes gen-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes gen-spring { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
@keyframes gen-pop { 50% { transform: scale(1.06); } }
@keyframes gen-shim { to { background-position: -200% 0; } }
@keyframes gen-dots { 0% { content: ""; } 25% { content: "."; } 50% { content: ".."; } 75% { content: "..."; } }
.gen-rise { animation: gen-rise .45s cubic-bezier(.2,.7,.2,1) both; }
.gen-spring { animation: gen-spring .5s cubic-bezier(.34,1.56,.64,1) both; }
.gen-pop { animation: gen-pop .35s ease both; }
.gen-sk { background: linear-gradient(100deg,#EFE7D8 30%,#FBF7EF 50%,#EFE7D8 70%); background-size: 200% 100%; animation: gen-shim 1.3s linear infinite; }
.gen-think::after { content: ""; display: inline-block; width: 1.2em; text-align: left; animation: gen-dots 1.2s steps(4) infinite; }
.gen-exp { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .4s cubic-bezier(.2,.7,.2,1); }
.gen-open .gen-exp { grid-template-rows: 1fr; }
@keyframes gen-land { 0% { transform: scale(.2) rotate(-25deg); } 100% { transform: none; } }
@keyframes gen-wig { 25% { transform: rotate(-4deg); } 75% { transform: rotate(4deg); } }
@keyframes gen-beat { 50% { transform: scale(1.14); } }
.gen-land { animation: gen-land .55s cubic-bezier(.34,1.8,.5,1) both; }
.gen-wig { animation: gen-wig .4s; }
.gen-beat { animation: gen-beat .5s both; }
@media (prefers-reduced-motion: reduce) {
  .gen-land, .gen-wig, .gen-beat { animation: none !important; } .gen-rise, .gen-spring, .gen-pop, .gen-sk, .gen-think::after { animation: none !important; } .gen-exp { transition: none; } }
`;

const EMPTY = { domain: "", model: "", value: "", direction: "" };
const KEYS = ["domain", "model", "value", "direction"];

function Ic({ name, k, size = 38, iconSize = 20, className = "" }) {
  const Icon = ICONS[name] || Lightbulb;
  return (
    <span
      className={`flex flex-none items-center justify-center transition-transform duration-300 ${TILES[k % 4]} ${className}`}
      style={{ width: size, height: size, borderRadius: size > 40 ? 12 : 11 }}
    >
      <Icon size={iconSize} aria-hidden="true" />
    </span>
  );
}

function Step({ title, children }) {
  return (
    <div className="gen-rise rounded-2xl border-2 border-[#E3D9C6] bg-[#FDFBF7] p-[22px] shadow-[0_6px_20px_rgba(15,42,36,0.05)]">
      <span className="mb-4 block text-[13px] font-semibold uppercase tracking-[0.12em] text-[#8A8F86]">{title}</span>
      {children}
    </div>
  );
}

// One colour per kind of choice: dropdown button, its list, its tile and the link to the next tile.
const CAT = {
  domain: { fg: "#1F7059", bg: "#E3F0EA", line: "#CFE6DB", edge: "#1F7059" },
  model: { fg: "#2F6FA8", bg: "#E4EEF8", line: "#CFE0F1", edge: "#2F6FA8" },
  value: { fg: "#8A5A00", bg: "#F6E7BF", line: "#EBD79E", edge: "#C58A12" },
  direction: { fg: "#6B4A9A", bg: "#EEE7F6", line: "#DDD1EE", edge: "#6B4A9A" },
};

// One dropdown button with its floating list: one item per row, the list scrolls.
function Dropdown({ idx, cat, label, value, items, open, onToggle, onPick, alignRight }) {
  const c = CAT[cat];
  return (
    <div className="relative min-w-0">
      <button
        type="button"
        data-gen-btn={idx}
        onClick={onToggle}
        aria-expanded={open}
        aria-haspopup="listbox"
        style={{ borderColor: c.edge, background: value ? c.fg : "#fff", color: value ? "#fff" : "#0F2A24" }}
        className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-[10px] border-2 px-2 text-[14px] font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.96]"
      >
        <span className="min-w-0 truncate">{value || label}</span>
        <ChevronDown size={14} aria-hidden="true" className={`flex-none transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          role="listbox"
          className={`gen-rise absolute top-[calc(100%+6px)] z-30 m-0 max-h-[240px] min-w-[230px] list-none overflow-y-auto overscroll-contain rounded-xl border border-[#D9CFBC] bg-white p-0 shadow-[0_10px_30px_rgba(15,42,36,0.18)] ${alignRight ? "right-0" : "left-0"}`}
        >
          {items.map((it) => {
            const on = it.name === value;
            return (
              <li key={it.name} role="option" aria-selected={on} style={{ borderBottom: `1px solid ${c.line}` }}>
                <button
                  type="button"
                  onClick={() => onPick(it.name)}
                  style={{ background: on ? c.fg : c.bg, color: on ? "#fff" : "#0F2A24" }}
                  className={`flex min-h-[46px] w-full items-center gap-2 px-4 text-left text-[15px] transition-[filter] hover:brightness-95 active:brightness-90 ${on ? "font-semibold" : ""}`}
                >
                  <span className="min-w-0 flex-1">{it.name}</span>
                  {it.sub && <span className="flex-none text-[12px]" style={{ color: on ? "#E6F0EC" : "#6B746E" }}>{it.sub}</span>}
                  {on && <Check size={16} aria-hidden="true" className="flex-none" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// One tile of the  Domain + Model + Value  card. Empty = dashed "Choose". Chosen = icon and name in the kind's colour.
// "arriving" keeps the name hidden for a moment, so it fades in while the icon is still flying.
function Tile({ idx, cat, label, item, onOpen, onClear, arriving }) {
  const c = CAT[cat];
  return (
    <div
      data-gen-tile={idx}
      data-gen-filled={item ? "1" : "0"}
      style={item ? { borderColor: c.edge } : undefined}
      className={`relative flex min-w-0 flex-1 flex-col rounded-[14px] border-2 transition-all duration-300 ${
        item ? "bg-white shadow-[0_6px_16px_rgba(15,42,36,0.1)]" : "border-dashed border-[#D9CFBC]"
      }`}
    >
      <button type="button" onClick={onOpen} aria-label={item ? `Change ${label}: ${item.name}` : `Choose ${label}`} className="flex w-full min-w-0 flex-col items-center gap-1.5 rounded-[12px] px-1.5 py-2.5 text-center">
        <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#8A8F86]">{label}</span>
        <span
          id={`gen-ib-${idx}`}
          style={item ? { background: c.bg, color: c.fg } : undefined}
          className={`flex h-[46px] w-[46px] items-center justify-center rounded-xl ${item ? "" : "bg-[#F4ECDD] text-[#B7B2A3]"}`}
        >
          {item ? React.createElement(ICONS[item.icon] || Lightbulb, { size: 24, "aria-hidden": true }) : <Plus size={22} aria-hidden="true" />}
        </span>
        <b
          className={`w-full break-words text-[14px] leading-[1.15] ${item && arriving ? "transition-none" : "transition-opacity duration-[600ms] ease-in"} ${item ? "text-[#0F2A24]" : "font-medium text-[#B7B2A3]"}`}
          style={{ opacity: item && arriving ? 0 : 1 }}
        >
          {item ? item.name : "Choose"}
        </b>
      </button>
      {item && (
        <button type="button" onClick={onClear} aria-label={`Clear ${label}`} style={{ background: c.bg, color: c.fg }} className="absolute right-1 top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full active:scale-90">
          <X size={11} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

// The chosen direction: a wide purple tile under the three.
function DirectionTile({ text, onOpen, onClear }) {
  const c = CAT.direction;
  return (
    <div className="relative flex items-center gap-3 rounded-[14px] border-2 bg-white px-3 py-2.5 shadow-[0_6px_16px_rgba(15,42,36,0.1)]" style={{ borderColor: c.edge }}>
      <button type="button" onClick={onOpen} aria-label={`Change direction: ${text}`} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl" style={{ background: c.bg, color: c.fg }}><Sparkles size={20} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-[#8A8F86]">Direction</span>
          <span className="block text-[14px] font-bold leading-snug text-[#0F2A24]">{text}</span>
        </span>
      </button>
      <button type="button" onClick={onClear} aria-label="Clear direction" style={{ background: c.bg, color: c.fg }} className="flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full active:scale-90">
        <X size={11} aria-hidden="true" />
      </button>
    </div>
  );
}

function Link({ on, color }) {
  return (
    <div className="flex w-[22px] flex-none items-center justify-center" aria-hidden="true">
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-[#E3D9C6]">
        <div className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500" style={{ width: on ? "100%" : "0%", background: color, transitionDelay: on ? ".25s" : "0s" }} />
      </div>
    </div>
  );
}

function Thinking({ label }) {
  return (
    <div className="flex flex-col gap-3" role="status" aria-live="polite">
      <p className="gen-think m-0 mb-1 text-[17px] font-semibold text-[#1F7059]">{label}</p>
      {[0, 1, 2].map((i) => (
        <div key={i} className="gen-sk h-[76px] rounded-2xl" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </div>
  );
}

function OpportunityRow({ item, index, isOpen, onToggle, save, onSave, quota }) {
  const state = save || { status: "idle" };
  const full = quota && quota.used >= quota.limit;
  return (
    <div
      className={`gen-rise ${isOpen ? "gen-open " : ""}overflow-hidden rounded-2xl border-2 bg-[#FDFBF7] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(15,42,36,0.08)] ${
        isOpen ? "border-[#1F7059]" : "border-[#E3D9C6]"
      }`}
      style={{ animationDelay: `${index * 110}ms` }}
    >
      <button type="button" onClick={onToggle} aria-expanded={isOpen} className="group flex w-full items-center gap-4 px-5 py-[18px] text-left text-[#0F2A24]">
        <span
          className={`flex h-12 w-12 flex-none items-center justify-center rounded-xl transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 ${
            isOpen ? "bg-[#E3F0EA] text-[#1F7059]" : "bg-[#E1E5E2] text-[#44514B]"
          }`}
        >
          <Lightbulb size={22} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[21px] font-bold leading-tight">
            {item.title}
            {state.status === "saved" && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#E3F0EA] px-2.5 py-0.5 align-middle text-[12px] font-semibold text-[#1F7059]"><Check size={12} aria-hidden="true" />Added</span>}
          </span>
          {!isOpen && <span className="mt-1 block truncate text-[14px] text-[#8A8F86]">{item.need}</span>}
        </span>
        <span className="flex-none text-[14px] text-[#5F675F] transition-all duration-300 group-hover:-translate-x-1 group-hover:font-semibold group-hover:text-[#1F7059]">
          {isOpen ? "Close ▴" : "Open ▾"}
        </span>
      </button>
      <div className="gen-exp">
        <div className="overflow-hidden" style={{ visibility: isOpen ? "visible" : "hidden", transition: `visibility 0s linear ${isOpen ? "0s" : ".4s"}` }}>
          <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2 rounded-[14px] bg-white px-[22px] py-5">
              <span className="text-[12px] font-bold tracking-[0.12em] text-[#B3500F]">THE NEED</span>
              <p className="m-0 text-[17px] leading-normal text-[#1C2A26]">{item.need}</p>
            </div>
            <div className="flex flex-col gap-2 rounded-[14px] bg-[#1F7059] px-[22px] py-5">
              <span className="text-[12px] font-bold tracking-[0.12em] text-[#CDE9DE]">THE OPPORTUNITY</span>
              <p className="m-0 text-[17px] leading-normal text-white">{item.opportunity}</p>
            </div>
          </div>
          {onSave && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 pb-5">
              {state.status === "saved" ? (
                <span className="flex items-center gap-2 text-[15px] font-semibold text-[#1F7059]"><Check size={18} aria-hidden="true" />Added. It is in the opportunities list and in My profile.</span>
              ) : full ? (
                <span className="text-[14px] text-[#5F675F]">You have used all {quota.limit} places. Delete one in My profile to add another.</span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onSave}
                    aria-disabled={state.status === "saving"}
                    className="flex min-h-[46px] items-center gap-2 rounded-full bg-[#1F7059] px-6 text-[15px] font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(31,112,89,0.3)] active:scale-95"
                  >
                    <Plus size={16} aria-hidden="true" />{state.status === "saving" ? "Adding…" : "Add to opportunities"}
                  </button>
                  {quota && <span className="text-[13px] text-[#5F675F]">{quota.used} of {quota.limit} used</span>}
                </>
              )}
              {state.status === "error" && <span className="w-full text-[14px] text-red-700" role="alert">{state.message}</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GeneratorTab({ onGenerate, onSave, quota, presetDomain, guest }) {
  // presetDomain (optional): a field name from the list, already chosen when the tab opens (the bridge "Generate in <field>").
  const [sel, setSel] = useState(() => (presetDomain && DOMAINS.some((d) => d.name === presetDomain) ? { ...EMPTY, domain: presetDomain } : EMPTY));
  const [started, setStarted] = useState(false);     // GO was pressed
  const [arriving, setArriving] = useState(-1);       // tile whose name is still hidden while its icon flies in
  const [menu, setMenu] = useState(-1);               // which dropdown is open (0 domain, 1 model, 2 added value)
  const pickRef = useRef(null);
  const [phase, setPhase] = useState("idle");        // idle | loadingDirections | loadingOpportunities
  const [dirs, setDirs] = useState([]);
  const [opps, setOpps] = useState([]);
  const [openIdx, setOpenIdx] = useState(null);
  const [error, setError] = useState("");
  const [errorGuest, setErrorGuest] = useState(false);
  const [moreBusy, setMoreBusy] = useState("");        // "" | "dirs" | "opps"  (a last try is running)
  const [dirsLast, setDirsLast] = useState(false);     // the one last try of the directions was used
  const [oppsLast, setOppsLast] = useState(false);     // the one last try of the opportunities was used
  const [moreError, setMoreError] = useState("");
  const [saves, setSaves] = useState({});             // by opportunity title: { status: "saving" | "saved" | "error", message }
  const req = useRef(0);                             // a newer request makes an older answer ignored

  // 0-2 choosing (first empty dropdown), 3 ready (GO), 4 direction, 5 opportunities
  const filled = [sel.domain, sel.model, sel.value].filter(Boolean).length;
  const firstEmpty = !sel.domain ? 0 : !sel.model ? 1 : 2;
  const stepIndex = filled < 3 ? firstEmpty : !started ? 3 : !sel.direction ? 4 : 5;

  useEffect(() => {
    const close = (e) => { if (pickRef.current && !pickRef.current.contains(e.target)) setMenu(-1); };
    const esc = (e) => { if (e.key === "Escape") setMenu(-1); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);

  async function call(step, selection) {
    const id = ++req.current;
    setError("");
    setErrorGuest(false);
    setPhase(step === "directions" ? "loadingDirections" : "loadingOpportunities");
    try {
      if (typeof onGenerate !== "function") throw new Error("The generator is not connected yet.");
      const out = await onGenerate(step, selection);
      if (id !== req.current) return;
      if (!Array.isArray(out) || out.length === 0) throw new Error("The answer came back empty. Try again.");
      if (step === "directions") setDirs(out.slice(0, 3));
      else { setOpps(out); setOpenIdx(null); }
      setPhase("idle");
    } catch (e) {
      if (id !== req.current) return;
      setError(e && e.message ? e.message : "Something went wrong. Try again.");
      setErrorGuest(!!(e && e.guest));
      setPhase("idle");
    }
  }

  const LISTS = { domain: DOMAINS, model: MODELS.map((m) => ({ ...m, sub: m.who })), value: VALUES };
  const KEY_AT = ["domain", "model", "value"];

  // The icon of the chosen item flies from its button into its tile (skipped for people who ask for less motion).
  function fly(idx) {
    if (typeof window === "undefined" || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) { setArriving(-1); return; }
    const btn = document.querySelector(`[data-gen-btn="${idx}"]`);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const dest = document.getElementById(`gen-ib-${idx}`);
      if (!btn || !dest || !dest.animate) { setArriving(-1); return; }
      const b = btn.getBoundingClientRect();
      const r = dest.getBoundingClientRect();
      const el = dest.cloneNode(true);
      el.removeAttribute("id");
      el.style.cssText += `;position:fixed;z-index:99;pointer-events:none;left:${b.left + b.width / 2 - r.width / 2}px;top:${b.top + b.height / 2 - r.height / 2}px;width:${r.width}px;height:${r.height}px;`;
      document.body.appendChild(el);
      dest.style.visibility = "hidden";
      setArriving(-1);                               // the name now fades in (600 ms), landing together with the icon
      const dx = r.left - (b.left + b.width / 2 - r.width / 2);
      const dy = r.top - (b.top + b.height / 2 - r.height / 2);
      const anim = el.animate(
        [
          { transform: "translate(0,0) scale(.6)" },
          { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 30}px) scale(1.25) rotate(8deg)`, offset: 0.55 },
          { transform: `translate(${dx}px,${dy}px) scale(1)` },
        ],
        { duration: 620, easing: "cubic-bezier(.4,.1,.2,1)" }
      );
      anim.onfinish = () => {
        el.remove();
        dest.style.visibility = "";
        dest.classList.add("gen-land");
        const all = document.querySelectorAll("[data-gen-tile] [id^=gen-ib-]");
        const full = [...document.querySelectorAll("[data-gen-tile]")].every((t) => t.getAttribute("data-gen-filled") === "1");
        if (full) all.forEach((n, k) => setTimeout(() => { n.classList.remove("gen-land"); void n.offsetWidth; n.classList.add("gen-beat"); }, k * 160 + 300));
      };
    }));
  }
  function pick(key, name, i) {
    setSel((cur) => ({ ...cur, [key]: name }));
    setMenu(-1);
    setArriving(i);
    fly(i);
  }
  function clearOne(i) { setSel((cur) => ({ ...cur, [KEY_AT[i]]: "" })); }
  function openTile(i, e) {
    const t = e && e.currentTarget && e.currentTarget.closest("[data-gen-tile]");
    if (t) { t.classList.add("gen-wig"); setTimeout(() => t.classList.remove("gen-wig"), 400); }
    setMenu(i);
  }
  function pressGo() {
    if (filled < 3) return;
    setStarted(true);
    setMenu(-1);
    call("directions", sel);
  }
  function chooseDirection(d) {
    const next = { ...sel, direction: d };
    setSel(next);
    setOppsLast(false);
    setMoreError("");
    call("opportunities", next);
  }
  function goBack(i) {
    req.current++;                                    // drop any answer still on its way
    const next = { ...sel, direction: "" };
    if (i <= 2) next[KEYS[i]] = "";                    // the other choices stay
    setSel(next); setStarted(i <= 2 ? false : started); setPhase("idle"); setError(""); if (i <= 2) setDirs([]); setOpps([]); setOpenIdx(null); setMoreBusy(""); setMoreError(""); setOppsLast(false); if (i <= 2) setDirsLast(false);   // changing only the direction keeps the 3 directions already written
    if (i <= 2) setMenu(i);
  }
  function retry() {
    if (stepIndex === 4) call("directions", sel);
    else if (stepIndex === 5) call("opportunities", sel);
  }

  const loading = phase !== "idle";

  // The one last try of a step. Directions: the 3 on screen are replaced by 3 new ones. Opportunities: 5 new ones are added below.
  // Both ask for titles that are not on screen yet. A try that fails does not use up the last chance.
  async function lastTry(kind) {
    if (moreBusy || typeof onGenerate !== "function") return;
    const id = ++req.current;
    setMoreBusy(kind);
    setMoreError("");
    try {
      const isDirs = kind === "dirs";
      const shown = isDirs ? dirs.slice() : opps.map((o) => o.title);
      const out = await onGenerate(isDirs ? "directions" : "opportunities", sel, shown);
      if (id !== req.current) return;
      const seen = new Set(shown.map((t) => t.trim().toLowerCase()));
      const fresh = Array.isArray(out)
        ? out.filter((o) => { const t = isDirs ? o : o && o.title; return t && !seen.has(String(t).trim().toLowerCase()); })
        : [];
      if (fresh.length === 0) throw new Error(isDirs ? "No new directions came back. Try again." : "No new opportunities came back. Try again.");
      if (isDirs) { setDirs(fresh.slice(0, 3)); setDirsLast(true); }
      else { setOpps((cur) => [...cur, ...fresh]); setOppsLast(true); }
    } catch (e) {
      if (id !== req.current) return;
      setMoreError(e && e.message ? e.message : "Something went wrong. Try again.");
    }
    if (id === req.current) setMoreBusy("");
  }

  async function saveOne(o) {
    if (!onSave || (saves[o.title] && (saves[o.title].status === "saving" || saves[o.title].status === "saved"))) return;
    setSaves((cur) => ({ ...cur, [o.title]: { status: "saving" } }));
    try {
      await onSave(o, sel);
      setSaves((cur) => ({ ...cur, [o.title]: { status: "saved" } }));
    } catch (e) {
      setSaves((cur) => ({ ...cur, [o.title]: { status: "error", message: (e && e.message) || "Could not add it. Try again." } }));
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-[22px]">
      <style>{GEN_CSS}</style>

      {stepIndex <= 3 && (
        <div className="flex flex-col gap-3" ref={pickRef}>
          <div className="grid grid-cols-3 gap-2">
            <Dropdown idx={0} cat="domain" label="Domain" value={sel.domain} items={DOMAINS} open={menu === 0} onToggle={() => setMenu(menu === 0 ? -1 : 0)} onPick={(name) => pick("domain", name, 0)} />
            <Dropdown idx={1} cat="model" label="Model" value={sel.model} items={LISTS.model} open={menu === 1} onToggle={() => setMenu(menu === 1 ? -1 : 1)} onPick={(name) => pick("model", name, 1)} />
            <Dropdown idx={2} cat="value" label="Value" value={sel.value} items={VALUES} alignRight open={menu === 2} onToggle={() => setMenu(menu === 2 ? -1 : 2)} onPick={(name) => pick("value", name, 2)} />
          </div>
          {filled >= 1 && (
          <div className="relative overflow-hidden rounded-[18px] border-2 border-[#E3D9C6] bg-[#FDFBF7] p-3">
            <div className="flex items-stretch">
              {KEY_AT.map((key, i) => {
                const list = LISTS[key];
                const item = list.find((x) => x.name === sel[key]) || null;
                return (
                  <React.Fragment key={key}>
                    {i > 0 && <Link on={!!sel[KEY_AT[i - 1]] && !!sel[key]} color={CAT[KEY_AT[i - 1]].fg} />}
                    <Tile idx={i} cat={key} label={["Domain", "Model", "Value"][i]} item={item} arriving={arriving === i} onOpen={(e) => openTile(i, e)} onClear={() => clearOne(i)} />
                  </React.Fragment>
                );
              })}
            </div>
            <button
              type="button"
              onClick={pressGo}
              aria-disabled={filled < 3}
              className={`mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E27A2B] text-[17px] font-extrabold tracking-[0.04em] text-white transition-all duration-300 ${
                filled < 3 ? "cursor-default opacity-35" : "shadow-[0_8px_20px_rgba(226,122,43,0.35)] hover:-translate-y-0.5 active:scale-95"
              }`}
            >
              <Play size={16} aria-hidden="true" /> GO
            </button>
            <p className="m-0 mt-1.5 text-center text-[12px] text-[#5F675F]">{filled < 3 ? `${3 - filled} more to go` : "Ready. Press GO"}</p>
          </div>
          )}
        </div>
      )}

      {stepIndex >= 4 && (
        <div className="overflow-hidden rounded-[18px] border-2 border-[#E3D9C6] bg-[#FDFBF7] p-3">
          <div className="flex items-stretch">
            {KEY_AT.map((key, i) => {
              const item = LISTS[key].find((x) => x.name === sel[key]) || null;
              return (
                <React.Fragment key={key}>
                  {i > 0 && <Link on color={CAT[KEY_AT[i - 1]].fg} />}
                  <Tile idx={i} cat={key} label={["Domain", "Model", "Value"][i]} item={item} onOpen={() => goBack(i)} onClear={() => goBack(i)} />
                </React.Fragment>
              );
            })}
          </div>
          {sel.direction && (
            <>
              <div className="flex h-3.5 justify-center" aria-hidden="true"><i className="block w-1 rounded-full" style={{ background: CAT.direction.fg }} /></div>
              <DirectionTile text={sel.direction} onOpen={() => goBack(3)} onClear={() => goBack(3)} />
            </>
          )}
        </div>
      )}

      {stepIndex === 4 && (
        <Step title="Direction">
          {loading ? (
            <Thinking label="Finding directions" />
          ) : error ? (
            <ErrorBox message={error} onRetry={retry} guest={errorGuest} />
          ) : (
            <div className="flex flex-col gap-3">
              {dirs.map((d, i) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => chooseDirection(d)}
                  className="gen-rise group flex items-center gap-4 rounded-[14px] border-2 border-transparent bg-white px-5 py-[18px] text-left text-[#0F2A24] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1F7059] hover:shadow-[0_8px_20px_rgba(15,42,36,0.1)] active:scale-[0.985]"
                  style={{ animationDelay: `${i * 90}ms` }}
                >
                  <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-[#E3F0EA] font-extrabold text-[#1F7059]">{i + 1}</span>
                  <span className="text-[19px] font-bold leading-tight">{d}</span>
                  <ChevronRight size={20} aria-hidden="true" className="ml-auto flex-none text-[#1F7059] transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              ))}
              {!guest && <LastTry used={dirsLast} busy={moreBusy === "dirs"} disabled={!!moreBusy} error={moreError} onTry={() => lastTry("dirs")} label="None of these fit? Let's try one last time." />}
            </div>
          )}
        </Step>
      )}

      {stepIndex === 5 && (
        loading ? (
          <Step title="Opportunities"><Thinking label="Writing opportunities" /></Step>
        ) : error ? (
          <Step title="Opportunities"><ErrorBox message={error} onRetry={retry} guest={errorGuest} /></Step>
        ) : (
          <div className="flex flex-col gap-3">
            {opps.map((o, i) => (
              <OpportunityRow key={`${o.title}-${i}`} item={o} index={i} isOpen={openIdx === i} onToggle={() => setOpenIdx(openIdx === i ? null : i)} save={saves[o.title]} onSave={onSave ? () => saveOne(o) : null} quota={quota} />
            ))}
            {!guest && <LastTry used={oppsLast} busy={moreBusy === "opps"} disabled={!!moreBusy} error={moreError} onTry={() => lastTry("opps")} label="Didn't find a good fit? Let's try one last time." />}
          </div>
        )
      )}
    </div>
  );
}

// The one last try of a step: a button; once used, a quiet line that points back to the selection above.
function LastTry({ used, busy, disabled, error, onTry, label }) {
  if (used) return <p className="m-0 mt-1 text-[14px] text-[#6B726D]">Want something different? Change your selection above.</p>;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={onTry}
        disabled={disabled}
        className="min-h-[46px] rounded-full border-2 border-[#1F7059] bg-transparent px-6 text-left text-[15px] font-bold text-[#1F7059] transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:cursor-wait disabled:opacity-60"
      >
        {busy ? "Writing…" : label}
      </button>
      {error && <span className="text-[14px] text-red-700" role="alert">{error}</span>}
    </div>
  );
}

function ErrorBox({ message, onRetry, guest }) {
  return (
    <div className="flex flex-wrap items-center gap-3" role="alert">
      <p className="m-0 text-[16px] text-red-700">{message}</p>
      {guest ? (
        <>
          <a href="/register?next=%2Farena" className="flex min-h-[44px] items-center rounded-xl border-2 border-[#1F7059] bg-[#1F7059] px-5 text-[15px] font-semibold text-white no-underline transition-all duration-200 hover:-translate-y-0.5 active:scale-95">Register</a>
          <a href="/login?next=%2Farena" className="flex min-h-[44px] items-center rounded-xl border-2 border-[#1F7059] bg-transparent px-5 text-[15px] font-semibold text-[#1F7059] no-underline transition-all duration-200 hover:-translate-y-0.5 active:scale-95">Log in</a>
        </>
      ) : (
        <button type="button" onClick={onRetry} className="min-h-[44px] rounded-xl border-2 border-[#1F7059] px-5 text-[15px] font-semibold text-[#1F7059] transition-all duration-200 hover:-translate-y-0.5 active:scale-95">
          Try again
        </button>
      )}
    </div>
  );
}
