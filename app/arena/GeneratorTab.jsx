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
// Steps 1-3 are the same small scrollable list (with search); a progress bar shows how close the end is. Built for phones first.
// Nothing is saved and nothing is checked in the market: every opportunity is general knowledge.
//
// The AI is NOT called from here. The page passes one function:
//     onGenerate(step, selection) -> Promise
//        step "directions"     -> resolves to a list of 3 direction titles (strings)
//        step "opportunities"  -> resolves to a list of 5 { title, need, opportunity }
//        selection = { domain, model, value, direction }  (direction is empty for step "directions")
//     The prompts and the readers of the answers are in generatorPrompts.js; the lists are in generatorData.js.
// If onGenerate is missing, the tab shows "The generator is not connected yet."
//
// Looks like the arena: same colours, same rounded cards, same lift on hover. Its few keyframes live in a
// <style> tag below with the prefix "gen-", so the arena page's own CSS is not touched.
// ============================================================
"use client";

import React, { useRef, useState } from "react";
import {
  Plane, Car, Utensils, Wine, HeartPulse, Dumbbell, Moon, Baby, Backpack, PawPrint, Wrench, House, Landmark,
  ShoppingBag, Shirt, Heart, Users, CalendarDays, Gamepad2, Clapperboard, GraduationCap, Languages, Briefcase,
  Scale, Shield, Accessibility, Tent, ListChecks, Target, Megaphone, Store, Code, Sparkles, Pencil, Handshake,
  Mail, PiggyBank, Coins, Workflow, User, Building2, ArrowLeftRight, Lightbulb, X, ChevronRight, Search, Check, Play,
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
@media (prefers-reduced-motion: reduce) { .gen-rise, .gen-spring, .gen-pop, .gen-sk, .gen-think::after { animation: none !important; } .gen-exp { transition: none; } }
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

function Progress({ stage }) {
  const labels = ["STEP 1", "STEP 2", "STEP 3", "GO"];
  return (
    <div>
      <div className="flex items-start" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={4} aria-valuenow={Math.min(stage, 4)}>
        {labels.map((l, i) => {
          const done = i < stage;
          const on = i === stage;
          const go = i === 3;
          const dot = go
            ? done || on ? "border-[#E27A2B] bg-[#E27A2B] text-white" : "border-[#D9CFBC] bg-white text-[#8A8F86]"
            : done ? "border-[#1F7059] bg-[#1F7059] text-white" : on ? "border-[#1F7059] bg-white text-[#1F7059]" : "border-[#D9CFBC] bg-white text-[#8A8F86]";
          return (
            <React.Fragment key={l}>
              <div className="flex w-[52px] flex-none flex-col items-center gap-1">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[13px] font-bold transition-all duration-300 ${dot} ${on ? "scale-110" : ""}`}>
                  {done && !go ? <Check size={15} aria-hidden="true" /> : go ? <Play size={12} aria-hidden="true" /> : i + 1}
                </span>
                <span className={`text-[11px] font-bold tracking-[0.08em] ${on || done ? (go ? "text-[#B3500F]" : "text-[#1F7059]") : "text-[#8A8F86]"}`}>{l}</span>
              </div>
              {i < 3 && (
                <div className="mt-[12px] h-[4px] min-w-0 flex-1 overflow-hidden rounded-full bg-[#E3D9C6]">
                  <div className="h-full rounded-full bg-[#1F7059] transition-all duration-500" style={{ width: i < stage ? "100%" : "0%" }} />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
      {stage < 4 && (
        <p className="m-0 mt-2 text-center text-[13px] text-[#5F675F]">
          {stage < 3 ? `${3 - stage} more ${3 - stage === 1 ? "step" : "steps"} to go` : "Ready. Press GO"}
        </p>
      )}
    </div>
  );
}

// One small list with its own scroll: used for Domain, Business model and Added value.
function ListPicker({ items, onPick, placeholder, allowCustom, hint }) {
  const [q, setQ] = useState("");
  const t = q.trim();
  const low = t.toLowerCase();
  const list = items.filter((i) => i.name.toLowerCase().includes(low));
  const exact = items.find((i) => i.name.toLowerCase() === low);
  function enter() {
    const first = exact || list[0];
    if (first) onPick(first.name);
    else if (allowCustom && t) onPick(t);
  }
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-[#D9CFBC] bg-white">
      {placeholder && (
        <div className="flex items-center gap-2 border-b border-[#E3D9C6] bg-[#FBF7EF] px-3.5">
          <Search size={18} aria-hidden="true" className="flex-none text-[#8A8F86]" />
          <input
            type="text"
            dir="auto"
            value={q}
            placeholder={placeholder}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") enter(); }}
            className="min-h-[50px] w-full min-w-0 bg-transparent text-[16px] text-[#1C2A26] outline-none placeholder:text-[#8A8F86]"
          />
        </div>
      )}
      <ul className="m-0 max-h-[320px] list-none overflow-y-auto overscroll-contain p-0" role="listbox">
        {allowCustom && t && !exact && (
          <li>
            <button type="button" onClick={() => onPick(t)} className="flex min-h-[56px] w-full items-center gap-3 bg-[#E3F0EA] px-3.5 text-left text-[16px] font-semibold text-[#1F7059] active:bg-[#CDE9DE]">
              <Ic name="Pencil" k={0} size={36} iconSize={18} />
              <span className="min-w-0 flex-1 break-words">Use “{t}”</span>
            </button>
          </li>
        )}
        {list.map((it, i) => (
          <li key={it.name}>
            <button
              type="button"
              onClick={() => onPick(it.name)}
              className={`group flex min-h-[56px] w-full items-center gap-3 px-3.5 py-2 text-left text-[#0F2A24] transition-colors hover:bg-[#F3EFE5] active:bg-[#E3F0EA] ${i > 0 || (allowCustom && t && !exact) ? "border-t border-[#EFE7D8]" : ""}`}
            >
              <Ic name={it.icon} k={i} size={36} iconSize={18} className="group-hover:-rotate-6" />
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold leading-tight">{it.name}</span>
                {it.sub && <span className="mt-0.5 block text-[13px] text-[#5F675F]">{it.sub}</span>}
              </span>
              <ChevronRight size={18} aria-hidden="true" className="flex-none text-[#B7B2A3] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1F7059]" />
            </button>
          </li>
        ))}
        {list.length === 0 && !allowCustom && <li className="px-3.5 py-4 text-[15px] text-[#5F675F]">Nothing found.</li>}
      </ul>
      {hint && items.length > 5 && <p className="m-0 border-t border-[#E3D9C6] bg-[#FBF7EF] px-3.5 py-2 text-center text-[12px] text-[#8A8F86]">{hint}</p>}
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

function OpportunityRow({ item, index, isOpen, onToggle }) {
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
          <span className="block text-[21px] font-bold leading-tight">{item.title}</span>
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
        </div>
      </div>
    </div>
  );
}

export default function GeneratorTab({ onGenerate }) {
  const [sel, setSel] = useState(EMPTY);
  const [started, setStarted] = useState(false);     // GO was pressed
  const [phase, setPhase] = useState("idle");        // idle | loadingDirections | loadingOpportunities
  const [dirs, setDirs] = useState([]);
  const [opps, setOpps] = useState([]);
  const [openIdx, setOpenIdx] = useState(null);
  const [error, setError] = useState("");
  const req = useRef(0);                             // a newer request makes an older answer ignored

  // 0 domain, 1 model, 2 added value, 3 ready (GO), 4 direction, 5 opportunities
  const stepIndex = !sel.domain ? 0 : !sel.model ? 1 : !sel.value ? 2 : !started ? 3 : !sel.direction ? 4 : 5;

  async function call(step, selection) {
    const id = ++req.current;
    setError("");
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
      setPhase("idle");
    }
  }

  function pressGo() {
    setStarted(true);
    call("directions", sel);
  }
  function chooseDirection(d) {
    const next = { ...sel, direction: d };
    setSel(next);
    call("opportunities", next);
  }
  function goBack(i) {
    req.current++;                                    // drop any answer still on its way
    const next = { ...sel };
    KEYS.slice(i).forEach((k) => { next[k] = ""; });
    setSel(next); setStarted(i <= 2 ? false : started); setPhase("idle"); setError(""); setDirs([]); setOpps([]); setOpenIdx(null);
  }
  function retry() {
    if (stepIndex === 4) call("directions", sel);
    else if (stepIndex === 5) call("opportunities", sel);
  }

  const loading = phase !== "idle";

  return (
    <div className="flex min-w-0 flex-col gap-[22px]">
      <style>{GEN_CSS}</style>

      <Progress stage={stepIndex} />

      {stepIndex > 0 && (
        <div className="flex flex-wrap gap-2">
          {KEYS.map((k, i) =>
            sel[k] ? (
              <button
                key={k}
                type="button"
                onClick={() => goBack(i)}
                aria-label={`Remove ${sel[k]}`}
                className="gen-spring inline-flex items-center gap-2 rounded-full border-2 border-[#1F7059] bg-white py-1.5 pl-4 pr-2 text-[15px] font-semibold text-[#1F7059] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(15,42,36,0.12)] active:scale-95"
              >
                {sel[k]}
                <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#E3F0EA]"><X size={13} aria-hidden="true" /></span>
              </button>
            ) : null
          )}
        </div>
      )}

      {stepIndex === 0 && (
        <Step title="Domain">
          <ListPicker
            items={DOMAINS}
            allowCustom
            placeholder="Search, or type your own"
            hint={`${DOMAINS.length} domains. Scroll the list`}
            onPick={(name) => setSel({ ...EMPTY, domain: name })}
          />
        </Step>
      )}

      {stepIndex === 1 && (
        <Step title="Business model">
          <ListPicker items={MODELS.map((m) => ({ name: m.name, icon: m.icon, sub: m.who }))} onPick={(name) => setSel({ ...sel, model: name })} />
        </Step>
      )}

      {stepIndex === 2 && (
        <Step title="Added value">
          <ListPicker items={VALUES} onPick={(name) => setSel({ ...sel, value: name })} />
        </Step>
      )}

      {stepIndex === 3 && (
        <Step title="Ready">
          <div className="mb-5 flex flex-col gap-2">
            {[["Domain", sel.domain], ["Business model", sel.model], ["Added value", sel.value]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3">
                <span className="text-[14px] text-[#5F675F]">{k}</span>
                <span className="min-w-0 break-words text-right text-[16px] font-semibold text-[#0F2A24]">{v}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={pressGo}
            className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-full bg-[#E27A2B] px-8 text-[19px] font-extrabold tracking-[0.04em] text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(226,122,43,0.35)] active:scale-95"
          >
            <Play size={18} aria-hidden="true" /> GO
          </button>
        </Step>
      )}

      {stepIndex === 4 && (
        <Step title="Direction">
          {loading ? (
            <Thinking label="Finding directions" />
          ) : error ? (
            <ErrorBox message={error} onRetry={retry} />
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
            </div>
          )}
        </Step>
      )}

      {stepIndex === 5 && (
        loading ? (
          <Step title="Opportunities"><Thinking label="Writing opportunities" /></Step>
        ) : error ? (
          <Step title="Opportunities"><ErrorBox message={error} onRetry={retry} /></Step>
        ) : (
          <div className="flex flex-col gap-3">
            {opps.map((o, i) => (
              <OpportunityRow key={`${o.title}-${i}`} item={o} index={i} isOpen={openIdx === i} onToggle={() => setOpenIdx(openIdx === i ? null : i)} />
            ))}
          </div>
        )
      )}
    </div>
  );
}

function ErrorBox({ message, onRetry }) {
  return (
    <div className="flex flex-wrap items-center gap-3" role="alert">
      <p className="m-0 text-[16px] text-red-700">{message}</p>
      <button type="button" onClick={onRetry} className="min-h-[44px] rounded-xl border-2 border-[#1F7059] px-5 text-[15px] font-semibold text-[#1F7059] transition-all duration-200 hover:-translate-y-0.5 active:scale-95">
        Try again
      </button>
    </div>
  );
}
