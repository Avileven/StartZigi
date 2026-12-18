// ============================================================
// FILE DESTINATION: app/arena/page.jsx  (replaces the earlier version; needs the NEW file app/arena/arenaParts.jsx)
//
// Opportunities Arena. A page of its own: no dashboard menu, "StartZig / Build your startup" above the title.
// Run arena-accelerator-v2 SQL in Supabase BEFORE pushing this file.
//
//   Three tabs: Incubator, Accelerator, My profile.
//   Incubator   - the opportunities, read from opp_ideas (rows with status "accelerator" are not listed).
//                 Sub-tabs: Opportunities (the list) and Generator (GeneratorTab, connected to Gemini through
//                 InvokeLLM; needs generatorPrompts.js in app/arena; registered people only; cost set by GEN_CREDIT).
//                 Next to every opportunity: its DOMAIN and its MODEL (B2C / B2B / B2G / C2C), the same lists as
//                 the Generator (generatorData.js). What you rated it, or "Not rated yet". Filter: domain, and
//                 Show All opportunities / Not rated. A standout (2+ Amazing votes, registered + guests) shows a
//                 "Community" ball after you rate it. No vote counts anywhere.
//   Accelerator - the ventures, read from opp_accelerator: need, product, key features, pricing, AI score,
//                 Community score, link to the venture's own page (/arena/<slug>), and INSIGHTS (registered people
//                 answer and save in opp_insights; guests see the questions and are asked to register).
//   My profile  - registered people: a banner when something they rated moved to the Accelerator, their interest
//                 by domain (from their own ratings), what they rated and what happened to it, and opportunities
//                 they have not rated in their top domains. Guests are asked to register.
//   Interest click - signed in: saved to opp_interest. Guest: saved as a guest vote (opp_guest_vote) if the
//                 arena-connect SQL was run. Guest votes are counted separately.
//   Right column - standout opportunities (names only) and how many opportunities each tab holds.
//                 It stays in every tab, also in My profile and in the Generator.
//   Header      - top of the screen: StartZig on the left; Register / Log in (guest) or "Signed in as <name>" + Log out
//                 on the right. Both come back to /arena. Title, subtitle and tabs are centered above the list.
//   Filter      - Show: All opportunities / Not rated by me / Rated by me, plus domains. Green; orange while
//                 "Not rated by me" is on. A row shows what you rated, or "You haven't rated".
//   The bulb    - yellow in the Incubator; green in the Accelerator, where it only walks around.
// ============================================================
"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Filter as FilterIcon, Check, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { InvokeLLM } from "@/api/integrations";
import GeneratorTab from "./GeneratorTab";
import { DOMAINS } from "./generatorData";
import { directionsPrompt, opportunitiesPrompt, parseDirections, parseOpportunities } from "./generatorPrompts";
import {
  AUTH_BTN, AuthBar, BrandHeader, DomainChip, ModelChip, InsightsBlock, ScoreBlock, VentureBody,
  tileOf, domainIcon, formatPublished, kindOfSource,
} from "./arenaParts";

// What one Generator call costs the person (see InvokeLLM in src/api/integrations.js):
//   "sys" = free, no limit.   "mentor" = 1 credit per call (a full run is 2 calls).
// Do not use "forge": it is the ZigForge lifetime cap (10 texts) and a run would use it up.
const GEN_CREDIT = "sys";

// People who are not registered may try the generator a few times (the numbers live in the table gen_settings, see arena-guest-limit.sql).
// A run is pressing GO: only that step asks the database for a ticket. If the database cannot be asked, the guest is stopped (fail closed).
const GUEST_MESSAGES = {
  GUEST_LIMIT: "You've used your free tries. Register to keep generating.",
  DAY_LIMIT: "The free tries for today are used up. Register or log in to keep generating, or come back tomorrow.",
  OTHER: "Register or log in to use the generator.",
};
function guestStop(code) {
  const e = new Error(GUEST_MESSAGES[code] || GUEST_MESSAGES.OTHER);
  e.guest = true; // the Generator shows Register and Log in buttons instead of Try again
  return e;
}
let lastGuestTicket = { key: "", at: 0 }; // the same choice asked again within 10 minutes (after an AI error) does not cost another run
async function takeGuestTicket(selection) {
  const key = [selection.domain, selection.model, selection.value].join("|");
  if (lastGuestTicket.key === key && Date.now() - lastGuestTicket.at < 600000) return;
  const gid = getGuestId();
  if (!gid) throw guestStop("OTHER");
  const { data: res, error } = await supabase.rpc("gen_guest_ticket", { p_guest: gid });
  if (error) { console.error("Guest ticket failed:", error); throw guestStop("OTHER"); }
  if (res !== "OK") throw guestStop(res);
  lastGuestTicket = { key, at: Date.now() };
}

// Connects the Generator to Gemini through the same InvokeLLM that ZigForge uses.
// step "directions" -> list of 3 titles.  step "opportunities" -> list of 5 { title, need, opportunity }.
// A guest gets a ticket for each new run. Any problem becomes a short message that the Generator shows with "Try again".
async function arenaGenerate(step, selection, shown = []) {
  const { data } = await supabase.auth.getUser();
  const guest = !data || !data.user;
  if (guest && step === "directions") await takeGuestTicket(selection);
  const prompt = step === "directions" ? directionsPrompt(selection, shown) : opportunitiesPrompt(selection, shown);
  let out;
  try {
    out = await InvokeLLM({ prompt, creditType: GEN_CREDIT });
  } catch (e) {
    if (e && e.message === "NO_CREDITS") throw new Error("You've used all your credits this month.");
    console.error("Arena generator error:", e);
    throw new Error("The AI did not answer. Try again.");
  }
  const text = out && out.response;
  const list = step === "directions" ? parseDirections(text) : parseOpportunities(text);
  if (!list) throw new Error("The answer came back in the wrong shape. Try again.");
  return list;
}

const TAB_1 = "Incubator";
const TAB_2 = "Accelerator";
const TAB_3 = "My profile";

// Interest levels — as in the mockup. Dot colours come from the mockup's palette.
const LEVELS = [
  { key: 1, label: "Pointless", dot: "#8A8F86" },
  { key: 2, label: "Maybe", dot: "#D9A441" },
  { key: 3, label: "Interesting", dot: "#5FA98A" },
  { key: 4, label: "Amazing", dot: "#1F7059" },
];

// Text under the title of a row: the source and, when there is one, the publish date.
function greyLine(item) {
  const parts = [item.tag];
  if (item.authorName) parts.push(`Added by ${item.authorName}`);
  if (item.published) parts.push(`Since ${item.published}`);
  return parts.filter(Boolean).join(" · ");
}

// ---- Saving a generated opportunity into the list (all checks are inside the database) ----
const MAX_OWN = 5;
const SAVE_ERRORS = {
  NOT_SIGNED_IN: "Register or log in to add opportunities.",
  DUPLICATE_TITLE: "Already in the list.",
  LIMIT_REACHED: `You've used all ${MAX_OWN} of your opportunities. Delete one in My profile to add another.`,
  BAD_TITLE: "The title is too short or too long.",
  TOO_LONG: "The text is too long.",
};
function saveErrorText(err) {
  const msg = String((err && (err.message || err.details)) || "");
  const key = Object.keys(SAVE_ERRORS).find((k) => msg.includes(k));
  return key ? SAVE_ERRORS[key] : "Could not add it. Try again.";
}

// Animations (kept inside the page; no existing CSS is touched). Switched off for people who ask for less motion.
const ANIMATION_CSS = `
@keyframes arena-fade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes arena-pop { 0% { transform: scale(1); } 25% { transform: scale(0.9); } 55% { transform: scale(1.18); } 80% { transform: scale(0.97); } 100% { transform: scale(1); } }
@keyframes arena-pill { 0% { opacity: 0; transform: scale(0.3); } 60% { transform: scale(1.3); } 100% { opacity: 1; transform: scale(1); } }
@keyframes arena-saved { 0% { opacity: 0; transform: translateY(4px); } 20% { opacity: 1; transform: none; } 80% { opacity: 1; } 100% { opacity: 0; } }
@keyframes arena-appear { 0% { opacity: 0; transform: scale(0.4) translateY(10px); } 60% { opacity: 1; transform: scale(1.12); } 100% { opacity: 1; transform: none; } }
@keyframes arena-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
@keyframes arena-leg-a { 0%, 100% { transform: rotate(35deg); } 50% { transform: rotate(-35deg); } }
@keyframes arena-leg-b { 0%, 100% { transform: rotate(-35deg); } 50% { transform: rotate(35deg); } }
@keyframes arena-sway { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
@keyframes arena-nod { 0%, 100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
@keyframes arena-jump { 0% { transform: translateY(0) scale(1, 1); } 8% { transform: translateY(0) scale(1.08, 0.9); } 22% { transform: translateY(-32px) scale(0.95, 1.1); } 38% { transform: translateY(0) scale(1.08, 0.9); } 52% { transform: translateY(-22px); } 66% { transform: translateY(0) scale(1.05, 0.94); } 78% { transform: translateY(-10px); } 100% { transform: translateY(0); } }
@keyframes arena-hop { 0%, 100% { transform: translateY(0); } 12%, 45%, 78% { transform: translateY(-14px); } 28%, 62%, 92% { transform: translateY(0); } }
@keyframes arena-tilt { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(-14deg); } 45% { transform: rotate(12deg); } 70% { transform: rotate(-10deg); } }
@keyframes arena-droop { 0%, 100% { transform: rotate(0); } 25%, 75% { transform: rotate(12deg) translateY(3px); } }
@keyframes arena-flash-bulb { 0%, 100% { fill: #F6C453; } 20%, 50% { fill: #FFE98A; } }
@keyframes arena-dim-bulb { 0%, 100% { fill: #F6C453; } 25%, 75% { fill: #CDC59B; } }
.arena-fade { animation: arena-fade 320ms ease-out both; }
.arena-pop { animation: arena-pop 480ms ease-out; }
.arena-pill { animation: arena-pill 550ms ease-out both; }
.arena-saved { animation: arena-saved 1400ms ease-out forwards; }
.arena-appear { animation: arena-appear 380ms ease-out both; }
.arena-mouth { opacity: 0; }
.arena-pupil { transition: transform 350ms ease-out; }
.arena-hw { transform-origin: 50% 100%; }
.arena-walk .arena-bob { animation: arena-bob 260ms ease-in-out infinite; }
.arena-walk .arena-leg-a { transform-origin: 30px 46px; animation: arena-leg-a 260ms ease-in-out infinite; }
.arena-walk .arena-leg-b { transform-origin: 30px 46px; animation: arena-leg-b 260ms ease-in-out infinite; }
.arena-sit .arena-sway { transform-origin: 30px 49px; animation: arena-sway 2600ms ease-in-out infinite; }
.arena-sit .arena-sway2 { animation-delay: -1300ms; }
.arena-sit .arena-nod { transform-origin: 30px 44px; animation: arena-nod 1800ms ease-in-out infinite; }
.arena-r-4 .arena-hw { animation: arena-jump 2400ms ease-out; }
.arena-r-3 .arena-hw { animation: arena-hop 2200ms ease-out; }
.arena-r-2:not(.arena-sit) .arena-hw { animation: arena-tilt 2400ms ease-in-out; }
.arena-r-1:not(.arena-sit) .arena-hw { animation: arena-droop 2600ms ease-in-out; }
.arena-sit.arena-r-2 .arena-nod { animation: arena-tilt 2400ms ease-in-out; }
.arena-sit.arena-r-1 .arena-nod { animation: arena-droop 2600ms ease-in-out; }
.arena-sit.arena-r-1 .arena-sway { animation-play-state: paused; }
.arena-r-4 .arena-bulb { animation: arena-flash-bulb 2400ms ease-out; }
.arena-r-1 .arena-bulb { animation: arena-dim-bulb 2600ms ease-in-out; }
.arena-r-4 .arena-smile, .arena-r-3 .arena-smile, .arena-r-2 .arena-flat, .arena-r-1 .arena-frown { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .arena-hw, .arena-bulb, .arena-sway, .arena-nod, .arena-bob, .arena-leg-a, .arena-leg-b, .arena-fade, .arena-pop, .arena-pill, .arena-saved, .arena-appear { animation: none !important; }
}
`;

// Colours used on the cards you point at.

// Two tabs with a white highlight that glides to whichever tab you point at, overshoots a little, and settles.
function GlideTabs({ tabs, value, onChange }) {
  const [hover, setHover] = useState(null);
  const [box, setBox] = useState({ left: 0, width: 0, ready: false });
  const wrap = useRef(null);
  const refs = useRef({});
  const target = hover || value;
  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[target];
      if (el) setBox({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [target, tabs.map((t) => t.count ?? "").join("|")]);
  return (
    <div
      ref={wrap}
      className="relative flex gap-1.5 rounded-[14px] bg-[#E9E0D0] p-1.5"
      onMouseLeave={() => setHover(null)}
    >
      <span
        aria-hidden="true"
        className="absolute bottom-1.5 top-1.5 rounded-[10px] bg-white shadow-[0_4px_12px_rgba(15,42,36,0.12)]"
        style={{
          left: box.left, width: box.width, opacity: box.ready ? 1 : 0,
          transition: "left 450ms cubic-bezier(0.34, 1.56, 0.64, 1), width 450ms cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      />
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          ref={(el) => { refs.current[t.key] = el; }}
          onMouseEnter={() => setHover(t.key)}
          onFocus={() => setHover(t.key)}
          onBlur={() => setHover(null)}
          onClick={() => onChange(t.key)}
          className={`relative z-10 rounded-[10px] px-3.5 py-3 text-[15px] font-semibold transition-all duration-300 active:scale-95 sm:px-6 sm:text-[17px] ${
            target === t.key ? "-translate-y-px text-[#1F7059]" : "text-[#5F675F]"
          }`}
        >
          {t.label}
          {t.count != null && <span className="ml-1.5 align-middle text-[12px] font-bold opacity-50">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

// A small light bulb (an idea) that lives inside the list and keeps you company while you scroll.
// With every idea closed: it walks up and down between the rows you can see, through the text, stops, then walks on.
// When an idea is open: it is already sitting next to the question "How interesting is this to you?", facing the
// buttons, with its legs hanging down. When you click a level its eyes turn to the button you clicked and it reacts.
// When you close the idea it gets up and walks around again. If you scroll past the question while the card is
// still on screen it stays with you at the edge of the card; if the card leaves the screen it walks among the rows
// you can see, and sits by the question again when you scroll back.
// It never blocks a click.
function IdeaWalker({ containerRef, openId, burst, green, noSit }) {
  const bulbColor = green ? "#1F7059" : "#F6C453"; // yellow in the Incubator, green in the Accelerator
  const [pos, setPos] = useState(null); // { x, y, face, walking, sit, ms }
  const [react, setReact] = useState(0); // level of the rating it is reacting to (0 = none)
  useEffect(() => {
    if (!burst) return undefined;
    setReact(burst.level);
    const t = setTimeout(() => setReact(0), 2800);
    return () => clearTimeout(t);
  }, [burst && burst.nonce]);
  const [look, setLook] = useState({ dx: 0, dy: 2.5 }); // where the pupils point (down, towards the buttons)
  const box = useRef(null);
  useEffect(() => {
    if (!burst || !box.current) return;
    const r = box.current.getBoundingClientRect();
    const dx = Math.max(-2.5, Math.min(2.5, (burst.x - (r.left + r.width / 2)) / 60));
    setLook({ dx, dy: 2.5 });
    const t = setTimeout(() => setLook({ dx: 0, dy: 2.5 }), 2800);
    return () => clearTimeout(t);
  }, [burst && burst.nonce]);
  const st = useRef({ mode: "wander", moving: false, nextAt: 0, x: null, y: null, target: null });
  const W = 48;
  const H = 51;

  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let alive = true;
    let moveTimer = null;
    const S = st.current;
    S.moving = false; // a walk cut short by the previous run must not freeze it
    S.mode = "wander";
    S.nextAt = Date.now() + 1200;
    const rowEl = (id) => document.getElementById(`arena-row-${id}`);
    const inView = (r) => r.bottom > 110 && r.top < window.innerHeight - 70;

    const travel = (to, sit) => {
      const from = S.x === null ? null : { x: S.x, y: S.y };
      const dist = from ? Math.hypot(to.x - from.x, to.y - from.y) : 0;
      const ms = from ? Math.max(350, Math.min(sit ? 1100 : 2800, (dist / (sit ? 380 : 200)) * 1000)) : 0;
      const face = from && to.x < from.x - 2 ? -1 : 1;
      S.x = to.x; S.y = to.y;
      S.moving = dist > 4;
      setPos({ x: to.x, y: to.y, face, walking: S.moving, sit: false, ms });
      clearTimeout(moveTimer);
      moveTimer = setTimeout(() => {
        if (!alive) return;
        S.moving = false;
        setPos((p) => (p ? { ...p, walking: false, sit: !!sit, face: sit ? 1 : p.face } : p));
        if (!sit) S.nextAt = Date.now() + 1800 + Math.random() * 2200; // stands still for a moment
      }, ms + 50);
    };

    // Where it sits: to the right of the question "How interesting is this to you?" of the open idea.
    // It is there from the moment the idea opens, also when the question is still below the screen.
    const sitSpot = () => {
      const c = containerRef.current;
      const row = openId && rowEl(openId);
      if (!c || !row) return null;
      const rr = row.getBoundingClientRect();
      if (!inView(rr)) return null;
      const cr = c.getBoundingClientRect();
      const range = document.createRange();
      const anchorEl = row.querySelector("[data-arena-question]") || row.querySelector("[data-arena-title]");
      if (!anchorEl) return null;
      range.selectNodeContents(anchorEl);
      const q = range.getBoundingClientRect();
      let yVp = q.top - 24;
      yVp = Math.max(yVp, 105); // scrolled past the question: stays with you at the top of the card
      yVp = Math.min(Math.max(yVp, rr.top + 4), rr.bottom - H - 4);
      const note = row.querySelector(".arena-saved") ? 80 : 0; // leaves room for "Saved"
      const x = Math.min(q.right - cr.left + 12 + note, cr.width - W - 4);
      return { x: Math.max(0, x), y: yVp - cr.top };
    };

    const wanderTo = () => {
      const c = containerRef.current;
      if (!c) return;
      const rows = [...c.querySelectorAll('[id^="arena-row-"]')].filter((el) => inView(el.getBoundingClientRect()));
      if (!rows.length) return;
      const el = rows[Math.floor(Math.random() * rows.length)];
      S.target = { id: el.id.replace("arena-row-", ""), frac: Math.random(), dy: Math.random() * 16 - 8 };
      const spot = wanderSpot();
      if (spot) travel(spot, false);
    };
    const wanderSpot = () => {
      const c = containerRef.current;
      const el = S.target && rowEl(S.target.id);
      if (!c || !el) return null;
      const cr = c.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - cr.left + 24 + Math.max(0, r.width - W - 120) * S.target.frac, y: r.top - cr.top + (r.height - H) / 2 + S.target.dy };
    };
    const onScreen = () => {
      const c = containerRef.current;
      if (!c || S.y === null) return true;
      const y = c.getBoundingClientRect().top + S.y;
      return y > 60 && y < window.innerHeight - 40;
    };

    const tick = () => {
      if (!alive) return;
      const sit = openId && !noSit ? sitSpot() : null; // in the Accelerator it only walks around
      if (sit) {
        if (S.mode !== "sit") {
          S.mode = "sit";
          // already there when the idea opens: it pops up next to the question
          clearTimeout(moveTimer);
          S.moving = false;
          S.x = sit.x; S.y = sit.y;
          setPos((p) => ({ x: sit.x, y: sit.y, face: 1, walking: false, sit: true, ms: 0, appear: ((p && p.appear) || 0) + 1 }));
        } else if (!S.moving) {
          // keep its place next to the question (also while you scroll or the card changes size)
          if (Math.abs(sit.x - S.x) > 1 || Math.abs(sit.y - S.y) > 1) {
            S.x = sit.x; S.y = sit.y;
            setPos((p) => (p ? { ...p, x: sit.x, y: sit.y, ms: 120, sit: true } : p));
          }
        }
        return;
      }
      if (S.mode === "sit") { S.mode = "wander"; S.nextAt = 0; } // title is off screen, or the idea was closed: get up
      if (S.moving) return;
      if (!onScreen()) { S.nextAt = 0; } // you scrolled away: come along
      if (Date.now() >= S.nextAt) {
        S.nextAt = Date.now() + 5000; // replaced when it stops walking
        wanderTo();
      } else {
        const spot = wanderSpot();
        if (spot && onScreen()) {
          S.x = spot.x; S.y = spot.y;
          setPos((p) => (p ? { ...p, x: spot.x, y: spot.y, ms: 120, sit: false } : p));
        }
      }
    };

    let raf = 0;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; tick(); }); };
    const interval = setInterval(tick, 250);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    tick();
    return () => {
      alive = false;
      st.current.moving = false;
      clearTimeout(moveTimer);
      clearInterval(interval);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [containerRef, openId, noSit]);

  if (!pos) return null;
  return (
    <div
      ref={box}
      aria-hidden="true"
      className={`pointer-events-none absolute left-0 top-0 z-10 ${pos.walking ? "arena-walk" : ""} ${pos.sit ? "arena-sit" : ""} ${react ? `arena-r-${react}` : ""}`}
      style={{
        width: W, height: H,
        transform: `translate(${pos.x}px, ${pos.y}px)`,
        transition: `transform ${pos.ms}ms ${pos.walking ? "linear" : "ease-out"}`,
      }}
    >
      <div className="arena-hw">
       <div style={{ transform: `scaleX(${pos.face})`, transformOrigin: "50% 50%" }}>
        {pos.sit ? (
          <svg key={`sit-${pos.appear || 0}`} className="arena-appear" width={W} height={H} viewBox="0 0 60 64" style={{ overflow: "visible" }}>
            <g className="arena-whole">
              <g className="arena-nod">
                <path className="arena-bulb" d="M30 4 C14 4 8 16 8 24 C8 32 16 34 20 42 L40 42 C44 34 52 32 52 24 C52 16 46 4 30 4 Z" fill={bulbColor} />
                <rect x="20" y="42" width="20" height="7" rx="2" fill="#5F675F" />
                <circle cx="22" cy="22" r="6" fill="#fff" />
                <circle cx="38" cy="22" r="6" fill="#fff" />
                <circle className="arena-pupil" cx="22" cy="22" r="2.8" fill="#0F2A24" style={{ transform: `translate(${look.dx}px, ${look.dy}px)` }} />
                <circle className="arena-pupil" cx="38" cy="22" r="2.8" fill="#0F2A24" style={{ transform: `translate(${look.dx}px, ${look.dy}px)` }} />
                <path className="arena-mouth arena-smile" d="M24 33 Q30 39 36 33" fill="none" stroke="#0F2A24" strokeWidth="2" strokeLinecap="round" />
                <path className="arena-mouth arena-flat" d="M25 35 L35 35" fill="none" stroke="#0F2A24" strokeWidth="2" strokeLinecap="round" />
                <path className="arena-mouth arena-frown" d="M24 37 Q30 32 36 37" fill="none" stroke="#0F2A24" strokeWidth="2" strokeLinecap="round" />
              </g>
              <g className="arena-sway">
                <path d="M25 49 L25 60" stroke="#0F2A24" strokeWidth="5" strokeLinecap="round" />
                <path d="M25 60 L29 60" stroke="#0F2A24" strokeWidth="4" strokeLinecap="round" />
              </g>
              <g className="arena-sway arena-sway2">
                <path d="M35 49 L35 60" stroke="#0F2A24" strokeWidth="5" strokeLinecap="round" />
                <path d="M35 60 L39 60" stroke="#0F2A24" strokeWidth="4" strokeLinecap="round" />
              </g>
            </g>
          </svg>
        ) : (
          <div className="arena-bob">
            <svg width={W} height={H} viewBox="0 0 60 64">
              <line className="arena-leg-b" x1="30" y1="46" x2="30" y2="62" stroke="#0F2A24" strokeWidth="5" strokeLinecap="round" />
              <line className="arena-leg-a" x1="30" y1="46" x2="30" y2="62" stroke="#0F2A24" strokeWidth="5" strokeLinecap="round" />
              <path d="M30 4 C14 4 8 16 8 24 C8 32 16 34 20 42 L40 42 C44 34 52 32 52 24 C52 16 46 4 30 4 Z" fill={bulbColor} />
              <rect x="20" y="42" width="20" height="7" rx="2" fill="#5F675F" />
              <circle cx="31" cy="22" r="5" fill="#fff" />
              <circle cx="44" cy="22" r="5" fill="#fff" />
              <circle cx="33" cy="22" r="2.4" fill="#0F2A24" />
              <circle cx="46" cy="22" r="2.4" fill="#0F2A24" />
            </svg>
          </div>
        )}
       </div>
      </div>
    </div>
  );
}

function FieldFilter({ fields, selected, onToggle, onClear, showRate, rate, onRate }) {
  const [open, setOpen] = useState(false);
  const active = selected.length + (showRate && rate !== "all" ? 1 : 0);
  // Green for "All opportunities" and "Rated by me", orange while "Not rated by me" is on (button and chosen domains).
  const orange = showRate && rate === "unrated";
    const ref = useRef(null);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex min-h-[48px] items-center gap-2.5 rounded-[10px] border-2 px-[18px] text-[16px] font-medium transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(31,112,89,0.2)] active:scale-95 ${
          orange ? "border-[#E27A2B]" : "border-[#1F7059]"
        } ${active ? (orange ? "bg-[#E27A2B] text-white" : "bg-[#1F7059] text-white") : "bg-white text-[#0F2A24]"}`}
      >
        <FilterIcon className="h-4 w-4" />
        Filter
        {active > 0 && (
          <span key={active} className={`arena-pill flex h-6 min-w-[24px] items-center justify-center rounded-full bg-white px-1.5 text-[13px] font-bold ${orange ? "text-[#E27A2B]" : "text-[#1F7059]"}`}>
            {active}
          </span>
        )}
        <span className="text-[12px]">▾</span>
      </button>
      {open && (
        <div className="arena-fade absolute left-1/2 top-14 z-20 -ml-[min(170px,calc((100vw-32px)/2))] flex max-h-[min(460px,70vh)] w-[min(340px,calc(100vw-32px))] flex-col gap-1 overflow-y-auto rounded-2xl border border-[#D9CFBC] bg-white p-2 shadow-[0_10px_30px_rgba(15,42,36,0.15)] md:left-auto md:right-0 md:ml-0">
          {showRate && (
            <>
              <span className="px-3 pb-1 pt-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#8A8F86]">Show</span>
              {[["all", "All opportunities"], ["unrated", "Not rated by me"], ["rated", "Rated by me"]].map(([k, label]) => {
                const on = rate === k;
                const warm = k === "unrated";
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onRate(k)}
                    className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-[15px] font-semibold transition-colors duration-150 ${
                      on ? (warm ? "bg-[#E27A2B] text-white" : "bg-[#1F7059] text-white") : warm ? "bg-[#FCEBDD] text-[#0F2A24] hover:bg-[#F9DEC8]" : "bg-[#E3F0EA] text-[#0F2A24] hover:bg-[#D3E8DE]"
                    }`}
                  >
                    <span className="min-w-0 flex-1">{label}</span>
                    {on && <Check className="h-4 w-4 flex-none" aria-hidden="true" />}
                  </button>
                );
              })}
              <div className="my-1 border-t border-[#EFE7D6]" />
            </>
          )}
          <div className="flex items-center justify-between px-3 pb-1 pt-2">
            <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#8A8F86]">Fields</span>
            {active > 0 && (
              <button type="button" onClick={onClear} className={`bg-transparent text-[14px] font-semibold hover:underline ${orange ? "text-[#B3500F]" : "text-[#1F7059]"}`}>Clear</button>
            )}
          </div>
          {fields.map((f) => {
            const on = selected.includes(f.name);
            const Icon = domainIcon(f.name);
            return (
              <button
                key={f.name}
                type="button"
                aria-pressed={on}
                onClick={() => onToggle(f.name)}
                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-[15px] font-semibold transition-colors duration-150 ${
                  on ? (orange ? "bg-[#E27A2B] text-white" : "bg-[#1F7059] text-white") : "bg-[#E3F0EA] text-[#0F2A24] hover:bg-[#D3E8DE]"
                }`}
              >
                {on ? <Check className="h-4 w-4 flex-none" aria-hidden="true" /> : <Icon className="h-4 w-4 flex-none text-[#1F7059]" aria-hidden="true" />}
                <span className="min-w-0 flex-1">{f.name}</span>
                <span className={`text-[12px] ${on ? "opacity-80" : "text-[#5F675F]"}`}>{f.n}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InterestButtons({ ideaId, choice, onChoose, burst, savedNote }) {
  return (
    <div className="flex flex-col gap-2.5">
      <span className="flex items-center gap-3 text-[17px] font-bold">
        <span data-arena-question>How interesting is this to you?</span>
        {savedNote && burst?.ideaId === ideaId && (
          <span key={burst.nonce} className="arena-saved text-[14px] font-semibold text-[#1F7059]">{savedNote}</span>
        )}
      </span>
      <div className="flex flex-wrap gap-2.5">
        {LEVELS.map((l) => {
          const active = choice === l.key;
          const bursting = burst && burst.ideaId === ideaId && burst.level === l.key;
          return (
            <span key={l.key} className="relative flex-[1_1_130px]">
              <button
                type="button"
                onClick={(e) => onChoose(ideaId, l.key, e.currentTarget.getBoundingClientRect())}
                className={`${bursting ? "arena-pop " : ""}min-h-[52px] w-full rounded-xl border-2 text-[16px] font-semibold transition-all duration-150 hover:-translate-y-1 hover:shadow-[0_8px_18px_rgba(31,112,89,0.25)] active:scale-95 ${
                  active
                    ? "border-[#1F7059] bg-[#1F7059] text-white"
                    : "border-[#CFC6B4] bg-white text-[#0F2A24] hover:border-[#1F7059]"
                }`}
              >
                {l.label}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}


// Keeps its content in view while the person scrolls, whatever the page around it does
// (it follows the scroll itself instead of relying on CSS "sticky", which stops working inside some layouts).
function FollowScroll({ children, offset = 24 }) {
  const holder = useRef(null);
  const inner = useRef(null);
  useEffect(() => {
    const h = holder.current;
    const el = inner.current;
    if (!h || !el) return undefined;
    // The part of the page that actually scrolls: the nearest scrolling ancestor, otherwise the window.
    const viewTop = () => {
      for (let p = h.parentElement; p; p = p.parentElement) {
        const oy = getComputedStyle(p).overflowY;
        if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight + 1) return p.getBoundingClientRect().top;
      }
      return 0;
    };
    const update = () => {
      const holderTop = h.getBoundingClientRect().top;
      const max = Math.max(0, h.offsetHeight - el.offsetHeight);
      const y = Math.min(max, Math.max(0, viewTop() + offset - holderTop));
      el.style.transform = `translateY(${y}px)`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true, capture: true });
    window.addEventListener("resize", update);
    const ro = new ResizeObserver(update);
    ro.observe(h); ro.observe(el);
    return () => {
      window.removeEventListener("scroll", update, { capture: true });
      window.removeEventListener("resize", update);
      ro.disconnect();
    };
  }, [offset]);
  return (
    <div ref={holder} className="h-full">
      <div ref={inner} className="will-change-transform" style={{ transition: "transform 180ms ease-out" }}>{children}</div>
    </div>
  );
}

// Right column: the standout ideas (names only, no numbers) and how many ideas each tab holds.
function SideCard({ title, children }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E3D9C6] bg-[#FDFBF7] p-6 shadow-[0_6px_20px_rgba(15,42,36,0.05)]">
      <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#8A8F86]">{title}</span>
      {children}
    </div>
  );
}

function SidePanel({ standout, recent, moved, ready, signedIn, used, limit, newCount, onProfile, onOpenItem }) {
  return (
    <div className="flex flex-col gap-4">
      <SideCard title="Top picks">
        {ready && standout.length === 0 && (
          <span className="text-[14px] leading-[1.5] text-[#5F675F]">No top picks yet.</span>
        )}
        <div className="flex flex-col gap-3">
          {standout.map((it, i) => (
            <button key={it.id} type="button" onClick={() => onOpenItem({ item: it, moved: false })} className="group flex items-start gap-3 bg-transparent p-0 text-left text-[15px] font-semibold leading-snug text-[#0F2A24]">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#E3F0EA] text-[13px] font-bold text-[#1F7059]">{i + 1}</span>
              <span className="min-w-0 group-hover:text-[#1F7059] group-hover:underline">{it.title}</span>
            </button>
          ))}
        </div>
        {moved && (
          <button type="button" onClick={() => onOpenItem({ item: moved, moved: true })} className="group flex flex-col items-start gap-0.5 border-t border-[#E3D9C6] bg-transparent p-0 pt-4 text-left text-[14px] text-[#5F675F]">
            <span>Just moved to the Accelerator</span>
            <b className="text-[15px] text-[#0F2A24] group-hover:text-[#1F7059] group-hover:underline">{moved.title}</b>
          </button>
        )}
      </SideCard>

      {recent.length > 0 && (
        <SideCard title="New this week">
          <div className="flex flex-col gap-3">
            {recent.map((it) => (
              <button key={it.id} type="button" onClick={() => onOpenItem({ item: it, moved: false })} className="group flex flex-col items-start gap-0.5 bg-transparent p-0 text-left">
                <span className="text-[15px] font-semibold leading-snug text-[#0F2A24] group-hover:text-[#1F7059] group-hover:underline">{it.title}</span>
                <span className="text-[13px] text-[#5F675F]">{it.authorName ? `Added by ${it.authorName}` : it.tag}</span>
              </button>
            ))}
          </div>
        </SideCard>
      )}

      {ready && (
        <SideCard title="You">
          {signedIn ? (
            <>
              <span className="text-[15px] leading-[1.5] text-[#0F2A24]">
                <b>{used} of {limit}</b> opportunities added.
                {newCount > 0 && <> <span className="font-semibold text-[#B3500F]">{newCount} with new reactions.</span></>}
              </span>
              <button type="button" onClick={onProfile} className="min-h-[44px] rounded-xl border-2 border-[#1F7059] bg-transparent px-5 text-[15px] font-semibold text-[#1F7059] transition-all duration-150 hover:bg-[#E3F0EA] active:scale-95">My profile</button>
            </>
          ) : (
            <>
              <span className="text-[15px] leading-[1.5] text-[#0F2A24]">You're not registered yet. Once you register, you can follow the opportunities you liked, get recommendations for new ones, and more.</span>
              <a href="/register?next=%2Farena" className="flex min-h-[44px] items-center justify-center rounded-xl border-2 border-[#1F7059] bg-[#1F7059] px-5 text-[15px] font-semibold text-white no-underline transition-all duration-150 hover:bg-[#17594A] active:scale-95">Register</a>
            </>
          )}
        </SideCard>
      )}
    </div>
  );
}

// The "Community" ball: empty = waiting for reactions, fuller = more people said Amazing. Hover (or tap) explains it.
function CommunityBall({ fill, animate }) {
  const [tap, setTap] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const text = fill >= 0.5 ? "The community is excited about this one" : fill > 0 ? "Some of the community like this one" : "Waiting for reactions";
  return (
    <span
      className="group relative flex flex-col items-center gap-0.5"
      role="img"
      aria-label={`Community: ${text}`}
      onClick={(e) => {
        e.stopPropagation();
        setTap(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setTap(false), 2500);
      }}
    >
      <span className="relative h-7 w-7 overflow-hidden rounded-full border-2 border-[#1F7059] bg-white">
        <span
          className="absolute inset-x-0 bottom-0 bg-[#B3500F]"
          style={{ height: `${Math.round(fill * 100)}%`, transition: animate ? "height 900ms cubic-bezier(0.2, 0.8, 0.2, 1)" : undefined }}
        />
      </span>
      <span className="text-[10px] leading-none text-[#5F675F]">Community</span>
      <span
        className={`pointer-events-none absolute right-full top-1/2 z-30 mr-2 w-max -translate-y-1/2 max-w-[220px] rounded-lg bg-[#0F2A24] px-3 py-2 text-left text-[12px] font-medium leading-snug text-white shadow-lg transition-opacity duration-150 group-hover:opacity-100 ${tap ? "opacity-100" : "opacity-0"}`}
      >
        {text}
      </span>
    </span>
  );
}

function Row({ item, index, isOpen, onToggle, choice, onChoose, burst, savedNote, ballFill, signedIn, myInsight, onSaveInsights, similar = [], onGoItem, bridgeField, onGenerateIn }) {
  const Icon = domainIcon(item.field);
  const chosen = LEVELS.find((l) => l.key === choice);
  return (
    <div
      id={`arena-row-${item.id}`}
      className={`arena-fade scroll-mt-6 overflow-hidden rounded-2xl border-2 bg-[#FDFBF7] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(15,42,36,0.08)] ${
        isOpen ? "border-[#E27A2B]" : "border-transparent"
      }`}
      style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="group flex min-h-[64px] w-full items-center gap-4 bg-transparent px-6 py-[18px] text-left"
      >
        <span className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl transition-transform duration-300 ease-out group-hover:-rotate-6 group-hover:scale-110 ${tileOf(item.field)}`}>
          <Icon className="h-6 w-6" />
        </span>
        <span className="min-w-0 flex-1 transition-transform duration-300 ease-out group-hover:translate-x-1.5">
          <span data-arena-title className="block text-[21px] font-bold leading-tight text-[#0F2A24]">{item.title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-1.5">
            <DomainChip field={item.field} />
            <ModelChip model={item.model} />
            <span className="text-[13px] text-[#5F675F]">{greyLine(item)}</span>
          </span>
        </span>
        <span className="flex flex-shrink-0 items-center gap-5">
          {item.scores && (
            <span className="hidden items-center gap-5 sm:flex">
              <ScoreBlock label="AI score" value={item.scores.ai} />
              <ScoreBlock label="Community score" value={item.scores.community} />
            </span>
          )}
          {chosen && (
            <span
              key={burst && burst.ideaId === item.id ? burst.nonce : "still"}
              className={`flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-[#44514B] ${burst && burst.ideaId === item.id ? "arena-pill" : ""}`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: chosen.dot }} />
              {chosen.label}
            </span>
          )}
          {item.mine && !chosen && (
            <span className="rounded-full bg-[#E3F0EA] px-2.5 py-1 text-[12px] font-semibold text-[#1F7059]">Yours</span>
          )}
          {!chosen && item.rateable && !item.mine && (
            <span className="text-[12px] text-[#8A8F86]">You haven't rated</span>
          )}
          {item.rateable && <CommunityBall fill={ballFill} animate />}
          <span className="text-[14px] text-[#5F675F] transition-all duration-300 group-hover:-translate-x-1 group-hover:font-semibold group-hover:text-[#1F7059]">{isOpen ? "Close ▴" : "Open ▾"}</span>
        </span>
      </button>

      {/* Smooth open/close: the body is always there and slides open. */}
      <div
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
      >
        <div
          className="min-h-0 overflow-hidden"
          style={{ visibility: isOpen ? "visible" : "hidden", transition: `visibility 0s linear ${isOpen ? "0s" : "0.3s"}` }}
        >
          <div className="flex flex-col gap-4 px-6 pb-6">
            <div className="flex flex-wrap items-center gap-2.5 text-[14px] text-[#5F675F]">
              <span
                className={`rounded-full px-3 py-[5px] font-semibold ${
                  item.kind === "ai" ? "bg-[#E3F0EA] text-[#1F7059]" : "bg-[#FCE9D8] text-[#9A4309]"
                }`}
              >
                {item.tag}
              </span>
              {item.published && <span>Published {item.published}</span>}
            </div>

            <VentureBody item={item} />

            {item.insights && <InsightsBlock key={item.id} accId={item.id} signedIn={signedIn} saved={myInsight} onSave={onSaveInsights} />}

            {item.rateable && (
              <InterestButtons ideaId={item.id} choice={choice} onChoose={onChoose} burst={burst} savedNote={savedNote} />
            )}

            {item.rateable && choice >= 3 && similar.length > 0 && (
              <div className="flex flex-col gap-2 rounded-[14px] border border-[#CFE3DA] bg-[#F3F8F5] p-3.5">
                <span className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#1F7059]">
                  More like this{similar.every((x) => x.field === item.field) ? ` · ${item.field}` : ""}
                </span>
                {similar.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => onGoItem({ item: x, moved: false })}
                    className="flex items-center justify-between gap-3 rounded-[10px] border border-[#E1EAE5] bg-white px-3 py-2.5 text-left text-[15px] font-bold text-[#0F2A24] transition-all duration-150 hover:border-[#1F7059] active:scale-[0.99]"
                  >
                    <span className="min-w-0">{x.title}</span>
                    <span className="flex-shrink-0 text-[#1F7059]" aria-hidden="true">›</span>
                  </button>
                ))}
              </div>
            )}

            {item.rateable && choice && bridgeField && onGenerateIn && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E3D9C6] bg-white p-3.5">
                <span className="min-w-[200px] flex-1">
                  <span className="block text-[16px] font-bold text-[#0F2A24]">You've rated everything in {bridgeField}.</span>
                  <span className="block text-[13px] text-[#5F675F]">Want fresh ones? ZigSpark can write new opportunities for this field.</span>
                </span>
                <button
                  type="button"
                  onClick={() => onGenerateIn(bridgeField)}
                  className="min-h-[44px] rounded-full border-2 border-[#1F7059] bg-[#1F7059] px-5 text-[15px] font-bold text-white transition-all duration-150 hover:-translate-y-0.5 active:scale-95"
                >
                  Generate in {bridgeField}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Guest id: random, kept in this browser only (a guest who clears the browser can vote again).
const GUEST_KEY = "arena_guest_id";
function getGuestId() {
  try {
    let g = window.localStorage.getItem(GUEST_KEY);
    if (!g || g.length < 16 || g.length > 64) {
      g = window.crypto && window.crypto.randomUUID
        ? window.crypto.randomUUID()
        : `g-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      window.localStorage.setItem(GUEST_KEY, g);
    }
    return g;
  } catch (e) {
    return null;
  }
}

// An idea is a "standout" when it has at least STANDOUT_MIN Amazing votes. The ball is full at BALL_FULL_AT Amazing votes.
// Both numbers are only used here and can be changed freely.
const STANDOUT_MIN = 2;
const BALL_FULL_AT = 5; // the ball is full at this many Amazing votes (beta; raise it when there are many people)

// Second level under Incubator: the list of ideas, or the generator.
function SubTabs({ value, onChange }) {
  const tabs = [{ key: "ideas", label: "Opportunities" }, { key: "generator", label: "ZigSpark" }];
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={`rounded-full border-2 px-5 py-1.5 text-[15px] font-semibold transition-all duration-200 active:scale-95 ${
            value === t.key
              ? "border-[#1F7059] bg-[#1F7059] text-white"
              : "border-[#D8CDB8] bg-transparent text-[#5F675F] hover:border-[#1F7059] hover:text-[#1F7059]"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ---- My profile -----------------------------------------------------------------------------
function daysAgo(iso) {
  if (!iso) return "";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (Number.isNaN(d)) return "";
  if (d <= 0) return "today";
  return d === 1 ? "1 day ago" : `${d} days ago`;
}
const levelWord = (avg) => (avg >= 3 ? "High" : avg >= 2 ? "Medium" : "Low");
const levelColor = (avg) => (avg >= 3 ? "#1F7059" : avg >= 2 ? "#D9A441" : "#8A8F86");
const PROFILE_CARD = "flex flex-col gap-4 rounded-2xl border border-[#E3D9C6] bg-[#FDFBF7] p-6 shadow-[0_6px_20px_rgba(15,42,36,0.05)]";

function DisplayNameCard({ name, onSave }) {
  const [val, setVal] = useState(name || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => { setVal(name || ""); }, [name]);
  const clean = val.trim();
  const save = async () => {
    setBusy(true);
    setMsg("");
    try {
      await onSave(clean);
      setMsg("Saved.");
    } catch (e) {
      setMsg(String((e && e.message) || "").includes("NO_PROFILE") ? "Your profile was not found." : "Could not save the name. Try again.");
    }
    setBusy(false);
  };
  return (
    <div className={PROFILE_CARD}>
      <div className="flex flex-col gap-0.5">
        <span className="text-[20px] font-bold">Your display name</span>
        <span className="text-[14px] text-[#5F675F]">Shown next to the opportunities you add. {name ? "" : "You have none yet, so it shows StartZig member."}</span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={val}
          onChange={(e) => { setVal(e.target.value); setMsg(""); }}
          maxLength={40}
          aria-label="Display name"
          className="min-h-[46px] min-w-[200px] flex-1 rounded-xl border-2 border-[#D9CFBB] bg-white px-4 text-[16px] text-[#0F2A24] outline-none focus:border-[#1F7059]"
        />
        <button
          type="button"
          onClick={save}
          disabled={busy || clean.length < 2 || clean === (name || "")}
          className="min-h-[46px] rounded-xl border-2 border-[#1F7059] bg-[#1F7059] px-6 text-[15px] font-semibold text-white transition-all duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
      {msg && <span className="text-[14px] text-[#44514B]" role="status">{msg}</span>}
    </div>
  );
}

function MyOpportunities({ mine, newIds, ballFillOf, onOpen, onDelete }) {
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [err, setErr] = useState("");
  const del = async (it) => {
    setBusyId(it.id);
    setErr("");
    try {
      await onDelete(it);
      setConfirmId(null);
    } catch (e) {
      setErr("Could not delete it. Try again.");
    }
    setBusyId(null);
  };
  return (
    <div className={PROFILE_CARD}>
      <div className="flex flex-col gap-0.5">
        <span className="text-[20px] font-bold">My opportunities</span>
        <span className="text-[14px] text-[#5F675F]">{mine.length} of {MAX_OWN} used. Add more from the Generator.</span>
      </div>
      {mine.length === 0 && <span className="text-[15px] text-[#5F675F]">You have not added an opportunity yet. Create one in the Generator and press "Add to opportunities".</span>}
      {err && <span className="text-[14px] text-red-700" role="alert">{err}</span>}
      <div className="flex flex-col">
        {mine.map((it) => {
          const moved = it.status === "accelerator";
          const fill = moved ? 0 : ballFillOf(it);
          return (
            <div key={it.id} className="flex flex-wrap items-center gap-3 border-t border-[#EFE7D6] py-3 first:border-t-0">
              <button type="button" onClick={() => onOpen({ item: it, moved })} className="min-w-[180px] flex-1 bg-transparent text-left">
                <span className="flex items-center gap-2 text-[17px] font-bold leading-tight">
                  {it.title}
                  {newIds.has(it.id) && <span className="rounded-full bg-[#E27A2B] px-2 py-0.5 text-[11px] font-bold text-white">New reactions</span>}
                </span>
                <span className="mt-1 flex flex-wrap gap-1.5"><DomainChip field={it.field} /><ModelChip model={it.model} /></span>
              </button>
              {!moved && <CommunityBall fill={fill} />}
              <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${moved ? "bg-[#F6E7BF] text-[#5C4A12]" : "bg-white text-[#44514B]"}`}>
                {moved ? "Moved to Accelerator" : "In the Incubator"}
              </span>
              {!moved && (confirmId === it.id ? (
                <span className="flex items-center gap-2">
                  <button type="button" disabled={busyId === it.id} onClick={() => del(it)} className="min-h-[40px] rounded-xl bg-red-700 px-4 text-[14px] font-semibold text-white active:scale-95">{busyId === it.id ? "Deleting…" : "Yes, delete"}</button>
                  <button type="button" onClick={() => setConfirmId(null)} className="min-h-[40px] rounded-xl border-2 border-[#D9CFBB] bg-transparent px-4 text-[14px] font-semibold text-[#44514B] active:scale-95">Keep</button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmId(it.id)} className="flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#D9CFBB] bg-transparent px-3 text-[14px] font-semibold text-[#44514B] transition-colors hover:border-red-700 hover:text-red-700"><Trash2 size={16} aria-hidden="true" />Delete</button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProfileTab({ ready, userId, userName, banner, interests, rated, picked, ballFillOf, onOpen, mine, newIds, onDeleteMine, taste, displayName, onRename }) {
  if (!ready) return <p className="text-[16px] text-[#5F675F]">Loading…</p>;
  if (!userId) {
    return (
      <div className={PROFILE_CARD}>
        <span className="text-[22px] font-bold">Your profile</span>
        <span className="text-[16px] leading-[1.6] text-[#5F675F]">
          You're not registered yet. Once you register, you can follow the opportunities you liked, get recommendations for new ones, and more.
        </span>
        <div className="flex flex-wrap gap-3">
          <a href="/register?next=%2Farena" className={`${AUTH_BTN} border-[#1F7059] bg-[#1F7059] text-white hover:bg-[#17594A]`}>Register</a>
          <a href="/login?next=%2Farena" className={`${AUTH_BTN} bg-transparent text-[#0F2A24] hover:bg-white`}>Log in</a>
        </div>
      </div>
    );
  }
  const first = String(userName || "").split("@")[0];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <span className="text-[28px] font-extrabold leading-tight">Welcome back{first ? `, ${first}` : ""}</span>
        <span className="text-[16px] text-[#5F675F]">Here is what happened to what you rated, and what matches your interests.</span>
      </div>

      {banner && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-[#1F7059] bg-[#E3F0EA] px-5 py-4">
          <span className="min-w-[180px] flex-1">
            <span className="block text-[16px] font-bold text-[#0F2A24]">
              An opportunity you rated {LEVELS.find((l) => l.key === banner.level)?.label} moved to the Accelerator.
            </span>
            <span className="block text-[14px] text-[#44514B]">{banner.item.title} · {daysAgo(banner.movedAt)}</span>
          </span>
          <button
            type="button"
            onClick={() => onOpen(banner)}
            className="min-h-[44px] rounded-xl border-2 border-[#1F7059] bg-[#1F7059] px-5 text-[15px] font-semibold text-white transition-all duration-150 hover:-translate-y-0.5 active:scale-95"
          >
            Open
          </button>
        </div>
      )}

      <DisplayNameCard name={displayName} onSave={onRename} />

      <MyOpportunities mine={mine} newIds={newIds} ballFillOf={ballFillOf} onOpen={onOpen} onDelete={onDeleteMine} />

      <div className={PROFILE_CARD}>
        <div className="flex flex-col gap-0.5">
          <span className="text-[20px] font-bold">Your interests</span>
          <span className="text-[14px] text-[#5F675F]">Built from the opportunities you rated</span>
        </div>
        {taste && (
          <div className="flex flex-col gap-2 rounded-[14px] bg-white p-4">
            <span className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#8A8F86]">Your taste</span>
            <span className="text-[18px] font-bold leading-snug text-[#0F2A24]">
              You lean toward {[...taste.fields, ...taste.models].map((x) => x.name).reduce((acc, n, i, a) => acc + (i === 0 ? "" : i === a.length - 1 ? " and " : ", ") + n, "")}
            </span>
            <span className="flex flex-wrap gap-1.5">
              {taste.fields.map((x) => <span key={`f-${x.name}`} className="rounded-full bg-[#E3F0EA] px-2.5 py-1 text-[12px] font-bold text-[#1F7059]">{x.name} · {x.n} liked</span>)}
              {taste.models.map((x) => <span key={`m-${x.name}`} className="rounded-full bg-[#FCE9D8] px-2.5 py-1 text-[12px] font-bold text-[#9A4309]">{x.name} · {x.n} liked</span>)}
            </span>
          </div>
        )}
        {interests.length === 0 ? (
          <span className="text-[15px] text-[#5F675F]">Rate a few opportunities in the Incubator and your interests will appear here.</span>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {interests.map((x) => (
              <div key={x.field} className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between gap-2 text-[14px]">
                  <span className="font-semibold">{x.field}</span>
                  <span className="font-bold" style={{ color: levelColor(x.avg) }}>{levelWord(x.avg)}</span>
                </span>
                <span className="h-2 overflow-hidden rounded-full bg-[#E9E0D0]">
                  <span className="block h-full rounded-full" style={{ width: `${Math.round((x.avg / 4) * 100)}%`, background: levelColor(x.avg) }} />
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={PROFILE_CARD}>
        <div className="flex flex-col gap-0.5">
          <span className="text-[20px] font-bold">Opportunities you rated</span>
          <span className="text-[14px] text-[#5F675F]">See what happened to them</span>
        </div>
        {rated.length === 0 && <span className="text-[15px] text-[#5F675F]">You have not rated an opportunity yet.</span>}
        <div className="flex flex-col">
          {rated.map((r) => {
            const lv = LEVELS.find((l) => l.key === r.level);
            const fill = r.moved ? 0 : ballFillOf(r.item);
            return (
              <button
                key={r.item.id}
                type="button"
                onClick={() => onOpen(r)}
                className="flex flex-wrap items-center gap-3 border-t border-[#EFE7D6] bg-transparent py-3 text-left transition-colors first:border-t-0 hover:bg-white/60"
              >
                <span className="min-w-[180px] flex-1">
                  <span className="block text-[17px] font-bold leading-tight">{r.item.title}</span>
                  <span className="mt-1 flex flex-wrap gap-1.5"><DomainChip field={r.item.field} /><ModelChip model={r.item.model} /></span>
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-[#44514B]">
                  <span className="h-2 w-2 rounded-full" style={{ background: lv?.dot }} />
                  {lv?.label}
                </span>
                {!r.moved && <CommunityBall fill={fill} />}
                <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${r.moved ? "bg-[#F6E7BF] text-[#5C4A12]" : "text-[#5F675F]"}`}>
                  {r.moved ? `Moved to Accelerator${r.movedAt ? " · " + daysAgo(r.movedAt) : ""}` : "In the Incubator"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {picked.length > 0 && (
        <div className={PROFILE_CARD}>
          <div className="flex flex-col gap-0.5">
            <span className="text-[20px] font-bold">Picked for your interests</span>
            <span className="text-[14px] text-[#5F675F]">Opportunities you have not rated yet, in your top domains</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {picked.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onOpen({ item: it, moved: false })}
                className="flex flex-col gap-2 rounded-[14px] bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(15,42,36,0.08)]"
              >
                <span className="text-[16px] font-bold leading-tight">{it.title}</span>
                <span className="flex flex-wrap gap-1.5"><DomainChip field={it.field} /><ModelChip model={it.model} /></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ArenaPage() {
  const [tab, setTab] = useState("incubator");
  const [selFields, setSelFields] = useState([]); // empty = every field
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [userId, setUserId] = useState(null);
  const [userName, setUserName] = useState("");
  const [displayName, setDisplayName] = useState(""); // user_profiles.username; empty when none
  const [mineIds, setMineIds] = useState(() => new Set()); // ids of the opportunities I added
  const [newIds, setNewIds] = useState(() => new Set()); // my opportunities with a reaction since I last looked
  const [sub, setSub] = useState("ideas"); // Incubator sub-tab: "ideas" | "generator"
  const [choices, setChoices] = useState({});
  const [accelRows, setAccelRows] = useState([]); // ventures in the Accelerator, from opp_accelerator
  const [accelError, setAccelError] = useState("");
  const [myInsights, setMyInsights] = useState({}); // this person's saved insights, by venture id
  const [baseChoices, setBaseChoices] = useState({}); // what was saved before this visit's clicks (to adjust the counters)
  const [quick, setQuick] = useState(""); // quick filter: "" (everything) | "new" | "standout" | "yours"
  const [rate, setRate] = useState("all"); // Filter > Show: "all" | "unrated"
  const [justRated, setJustRated] = useState(() => new Set()); // stay visible in "Not rated" until the filter changes
  const [saveError, setSaveError] = useState("");
  const [presetDomain, setPresetDomain] = useState(""); // the field the bridge from the list passes to ZigSpark
  const [openId, setOpenId] = useState(null); // every row is closed on entry
  const [burst, setBurst] = useState(null); // { ideaId, level, nonce } for the animation after a click
  const [savedNote, setSavedNote] = useState("");
  const advanceTimer = useRef(null);
  const listRef = useRef(null);

  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  // The reaction has finished after about three seconds; clear it so it cannot replay later.
  useEffect(() => {
    if (!burst) return undefined;
    const t = setTimeout(() => setBurst(null), 3200);
    return () => clearTimeout(t);
  }, [burst]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: rows, error } = await supabase
          .from("opp_ideas")
          .select("id, title, field, model, status, status_changed_at, source, need, opportunity, created_at, sort_order, cnt_3, cnt_4")
          .order("sort_order", { ascending: true });
        if (error) throw error;
        if (cancelled) return;
        let list = rows || [];
        // Guest counters exist only after the arena-connect SQL was run: if they are missing, the arena still works.
        const { data: gRows, error: gErr } = await supabase.from("opp_ideas").select("id, g_cnt_3, g_cnt_4");
        if (!gErr && gRows) {
          const gm = new Map(gRows.map((g) => [g.id, g]));
          list = list.map((r) => ({ ...r, g_cnt_3: gm.get(r.id)?.g_cnt_3 || 0, g_cnt_4: gm.get(r.id)?.g_cnt_4 || 0 }));
        }
        // Author columns exist only after the arena-save SQL was run: if they are missing, the arena still works.
        const { data: aRows, error: aErr } = await supabase.from("opp_ideas").select("id, author_id, author_name");
        if (!aErr && aRows) {
          const am = new Map(aRows.map((a) => [a.id, a]));
          list = list.map((r) => ({ ...r, author_id: am.get(r.id)?.author_id || null, author_name: am.get(r.id)?.author_name || null }));
        }
        setIdeas(list);

        try {
          const { data: ar, error: ae } = await supabase
            .from("opp_accelerator")
            .select("id, slug, title, field, model, source_idea_id, source, published_at, need, opportunity, features, pricing, ai_score, community_score, sort_order")
            .order("sort_order", { ascending: true });
          if (ae) throw ae;
          if (!cancelled) setAccelRows(ar || []);
        } catch (e) {
          console.error("Accelerator load failed:", e);
          if (!cancelled) setAccelError("Could not load the Accelerator. Please try again later.");
        }

        const { data: auth } = await supabase.auth.getUser();
        const uid = auth?.user?.id || null;
        if (cancelled) return;
        setUserId(uid);
        setUserName(auth?.user?.user_metadata?.username || auth?.user?.email || "");
        if (uid) {
          // The name people chose (or got from Google) lives in user_profiles.username.
          const { data: prof, error: profErr } = await supabase.from("user_profiles").select("username").eq("id", uid).maybeSingle();
          if (!profErr && prof && prof.username) {
            setUserName(prof.username);
            setDisplayName(prof.username);
          }
          const { data: mineRows, error: mineErr } = await supabase.rpc("opp_my_opportunities");
          if (!mineErr && mineRows && !cancelled) setMineIds(new Set(mineRows.map((m) => m.id)));
        }
        if (!uid) {
          // Guest: bring back the choices made earlier in this browser.
          const gid = getGuestId();
          if (gid) {
            const { data: gv, error: gvError } = await supabase.rpc("opp_guest_my_votes", { p_guest: gid });
            if (gvError) console.error("Guest votes could not be read:", gvError);
            else if (!cancelled) {
              const m = Object.fromEntries((gv || []).map((x) => [x.idea_id, x.level]));
              setChoices(m);
              setBaseChoices(m);
            }
          }
        }
        if (uid) {
          const { data: mine, error: mineError } = await supabase
            .from("opp_interest")
            .select("idea_id, level")
            .eq("user_id", uid);
          if (mineError) throw mineError;
          if (!cancelled) {
            const m = Object.fromEntries((mine || []).map((x) => [x.idea_id, x.level]));
            setChoices(m);
            setBaseChoices(m);
          }
          const { data: act, error: actErr } = await supabase.rpc("opp_my_activity");
          if (!actErr && act && !cancelled) setNewIds(new Set(act.filter((a) => a.has_new).map((a) => a.idea_id)));
          const { data: ins, error: insError } = await supabase
            .from("opp_insights")
            .select("accelerator_id, features_score, features_text, model_score, suggestion_text")
            .eq("user_id", uid);
          if (insError) console.error("Insights could not be read:", insError);
          else if (!cancelled) setMyInsights(Object.fromEntries((ins || []).map((x) => [x.accelerator_id, x])));
        }
      } catch (e) {
        console.error("Arena load failed:", e);
        if (!cancelled) setLoadError("Could not load the opportunities. Please try again later.");
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const incubatorItems = useMemo(
    () =>
      ideas.filter((r) => (r.status || "idea") !== "accelerator").map((r) => ({
        id: r.id,
        kind: kindOfSource(r.source),
        title: r.title,
        field: r.field,
        model: r.model,
        createdAt: r.created_at,
        authorName: r.author_name,
        mine: !!userId && (r.author_id === userId || mineIds.has(r.id)),
        tag: r.source,
        published: formatPublished(r.created_at),
        need: r.need,
        oppLabel: "THE OPPORTUNITY",
        opp: r.opportunity,
        rateable: true,
        c3: (r.cnt_3 || 0) + (r.g_cnt_3 || 0), // Interesting votes, registered + guests
        c4: (r.cnt_4 || 0) + (r.g_cnt_4 || 0), // Amazing votes, registered + guests
      })),
    [ideas, userId, mineIds]
  );

  // Counters as loaded, corrected for what this person clicked during this visit.
  const amazingOf = (it) => it.c4 + (choices[it.id] === 4 ? 1 : 0) - (baseChoices[it.id] === 4 ? 1 : 0);
  const interestingOf = (it) => it.c3 + (choices[it.id] === 3 ? 1 : 0) - (baseChoices[it.id] === 3 ? 1 : 0);
  const standout = [...incubatorItems]
    .filter((it) => amazingOf(it) >= STANDOUT_MIN)
    .sort((a, b) => amazingOf(b) - amazingOf(a) || interestingOf(b) - interestingOf(a))
    .slice(0, 5);
  // More like this: not rated yet, same field first and then same model, at most 3.
  const similarOf = (it) => {
    const pool = incubatorItems.filter((x) => x.id !== it.id && x.rateable && !choices[x.id]);
    const same = pool.filter((x) => x.field === it.field);
    const other = pool.filter((x) => x.field !== it.field && x.model && x.model === it.model);
    return [...same, ...other].slice(0, 3);
  };
  // All the opportunities of a field (not counting my own) are rated: the bridge to ZigSpark appears.
  const fieldDoneOf = (field) => {
    const f = incubatorItems.filter((x) => x.field === field && !x.mine && x.rateable);
    return f.length >= 2 && f.every((x) => choices[x.id]);
  };
  const ballFillOf = (it) => {
    const n = it.rateable ? amazingOf(it) : 0;
    return n >= 1 ? Math.min(1, Math.max(0.2, n / BALL_FULL_AT)) : 0; // during the beta the ball starts filling at the first Amazing
  };

  // Opportunities that already moved up to the Accelerator (their rows stay in opp_ideas so the votes stay linked).
  const movedItems = useMemo(
    () =>
      ideas
        .filter((r) => r.status === "accelerator")
        .map((r) => ({ id: r.id, title: r.title, field: r.field, model: r.model, movedAt: r.status_changed_at })),
    [ideas]
  );

  // ---- Right column ----
  const recentItems = [...incubatorItems]
    .filter((it) => it.createdAt && (Date.now() - new Date(it.createdAt).getTime()) / 86400000 <= 7)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 4);
  const lastMoved =
    [...movedItems]
      .filter((it) => it.movedAt && (Date.now() - new Date(it.movedAt).getTime()) / 86400000 <= 14)
      .sort((a, b) => new Date(b.movedAt) - new Date(a.movedAt))[0] || null;

  // ---- My profile: everything comes from what this person rated ----
  const ratedAll = [
    ...incubatorItems.filter((it) => choices[it.id]).map((it) => ({ item: it, level: choices[it.id], moved: false })),
    ...movedItems.filter((it) => choices[it.id]).map((it) => ({ item: it, level: choices[it.id], moved: true, movedAt: it.movedAt })),
  ].sort((a, b) => b.level - a.level || a.item.title.localeCompare(b.item.title));
  const interestByField = (() => {
    const m = new Map();
    ratedAll.forEach((r) => {
      const f = r.item.field;
      if (!f) return;
      const e = m.get(f) || { field: f, sum: 0, n: 0 };
      e.sum += r.level;
      e.n += 1;
      m.set(f, e);
    });
    return [...m.values()].map((e) => ({ field: e.field, avg: e.sum / e.n, n: e.n })).sort((a, b) => b.avg - a.avg || b.n - a.n).slice(0, 5);
  })();
  const topFields = interestByField.slice(0, 3).map((x) => x.field);
  // Your taste: what this person liked (Interesting or Amazing), by field and by model. Shown from 3 liked opportunities.
  const taste = (() => {
    const liked = ratedAll.filter((r) => r.level >= 3 && !r.moved);
    if (liked.length < 3) return null;
    const count = (key) => {
      const m = new Map();
      liked.forEach((r) => { const k = r.item[key]; if (k) m.set(k, (m.get(k) || 0) + 1); });
      return [...m.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
    };
    const fields = count("field").slice(0, 2);
    const models = count("model").slice(0, 1);
    if (fields.length === 0 && models.length === 0) return null;
    return { fields, models };
  })();
  const pickedItems = incubatorItems
    .filter((it) => !choices[it.id] && topFields.includes(it.field))
    .sort((a, b) => topFields.indexOf(a.field) - topFields.indexOf(b.field))
    .slice(0, 4);
  // A notice for the last 14 days: something this person rated Interesting or Amazing moved to the Accelerator.
  const profileBanner =
    ratedAll
      .filter((r) => r.moved && r.level >= 3 && r.movedAt && (Date.now() - new Date(r.movedAt).getTime()) / 86400000 <= 14)
      .sort((a, b) => new Date(b.movedAt) - new Date(a.movedAt))[0] || null;

  // ---- My opportunities (added from the Generator) ----
  const myOpps = useMemo(
    () => (userId ? ideas.filter((r) => r.author_id === userId || mineIds.has(r.id)) : []).map((r) => ({
      id: r.id, title: r.title, field: r.field, model: r.model, status: r.status || "idea",
      c4: (r.cnt_4 || 0) + (r.g_cnt_4 || 0), rateable: true,
    })),
    [ideas, userId, mineIds]
  );

  async function saveGenerated(o, selection) {
    if (!userId) throw new Error(SAVE_ERRORS.NOT_SIGNED_IN);
    const field = selection && selection.domain;
    const model = selection && selection.model;
    const { data: newId, error } = await supabase.rpc("opp_add_generated", {
      p_title: o.title, p_need: o.need, p_opportunity: o.opportunity, p_field: field, p_model: model,
    });
    if (error) throw new Error(saveErrorText(error));
    setMineIds((cur) => new Set(cur).add(newId));
    const now = new Date().toISOString();
    setIdeas((cur) => [
      { id: newId, title: o.title.trim(), field, model, status: "idea", source: "AI", need: o.need, opportunity: o.opportunity,
        created_at: now, sort_order: (cur.reduce((m, r) => Math.min(m, r.sort_order ?? 0), 0)) - 1,
        cnt_3: 0, cnt_4: 0, g_cnt_3: 0, g_cnt_4: 0, author_id: userId, author_name: displayName || "StartZig member" },
      ...cur,
    ]);
  }

  async function renameMe(name) {
    const { data, error } = await supabase.rpc("opp_set_display_name", { p_name: name });
    if (error) throw error;
    const n = data || name.trim();
    setDisplayName(n);
    setUserName(n);
    setIdeas((cur) => cur.map((r) => (r.author_id === userId || mineIds.has(r.id) ? { ...r, author_name: n } : r)));
  }

  async function deleteMine(it) {
    const { error } = await supabase.rpc("opp_delete_mine", { p_id: it.id });
    if (error) throw error;
    setIdeas((cur) => cur.filter((r) => r.id !== it.id));
    setChoices((cur) => { const n = { ...cur }; delete n[it.id]; return n; });
    setBaseChoices((cur) => { const n = { ...cur }; delete n[it.id]; return n; });
  }

  // Looking at the profile counts as having seen the new reactions (the marks stay visible during this visit).
  useEffect(() => {
    if (tab === "profile" && userId) supabase.rpc("opp_mark_seen").then(() => {}, () => {});
  }, [tab, userId]);

  const accelItems = useMemo(
    () =>
      accelRows.map((r) => ({
        id: r.id,
        slug: r.slug,
        model: r.model,
        sourceIdeaId: r.source_idea_id,
        kind: kindOfSource(r.source),
        title: r.title,
        field: r.field,
        tag: r.source,
        published: formatPublished(r.published_at),
        scores: { ai: r.ai_score, community: r.community_score },
        need: r.need,
        oppLabel: "THE PRODUCT",
        opp: r.opportunity,
        features: Array.isArray(r.features) ? r.features : [],
        pricing: Array.isArray(r.pricing) ? r.pricing : [],
        insights: true,
      })),
    [accelRows]
  );
  const tabItems = tab === "incubator" ? incubatorItems : tab === "accelerator" ? accelItems : [];
  const fieldList = useMemo(() => {
    const m = new Map();
    tabItems.forEach((it) => m.set(it.field, (m.get(it.field) || 0) + 1));
    return [...m.entries()].map(([name, n]) => ({ name, n }));
  }, [tabItems]);
  const passes = (it) =>
    (selFields.length === 0 || selFields.includes(it.field)) &&
    (tab !== "incubator" || rate === "all" || (rate === "unrated" ? !choices[it.id] || justRated.has(it.id) : !!choices[it.id]));
  const filtered = tabItems.filter(passes);
  const isNew = (it) => !!it.createdAt && (Date.now() - new Date(it.createdAt).getTime()) / 86400000 <= 7;
  const QUICK = {
    new: isNew,
    standout: (it) => amazingOf(it) >= STANDOUT_MIN,
    yours: (it) => !!it.mine,
  };
  const quickCount = (k) => (tab === "incubator" ? filtered.filter(QUICK[k]).length : 0);
  const items = tab === "incubator" && quick ? filtered.filter(QUICK[quick]) : filtered;
  const gen = tab === "incubator" && sub === "generator"; // the generator replaces the list and the side column
  const prof = tab === "profile"; // the profile replaces the list and the side column
  const hideList = gen || prof;
  const toggleField = (name) => {
    setSelFields((cur) => (cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name]));
    setOpenId(null);
  };

  // A click in My profile: go to that opportunity (or to its venture in the Accelerator).
  const openFromProfile = (entry) => {
    setQuick("");
    setSelFields([]);
    setRate("all");
    setJustRated(new Set());
    let id;
    if (entry.moved) {
      const v = accelItems.find((a) => a.sourceIdeaId === entry.item.id);
      setTab("accelerator");
      id = v ? v.id : null;
    } else {
      setTab("incubator");
      setSub("ideas");
      id = entry.item.id;
    }
    setOpenId(id);
    if (id) {
      setTimeout(() => {
        const el = document.getElementById(`arena-row-${id}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 450);
    }
  };

  // The bridge from the list: open ZigSpark with the field already chosen.
  const openGeneratorIn = (field) => {
    setPresetDomain(field);
    setTab("incubator");
    setSub("generator");
    setOpenId(null);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Saves this person's insights on a venture. Returns "" when saved, otherwise a short error text.
  const saveInsights = async (accId, answers) => {
    if (!userId) return "Register to share your insights.";
    const row = { accelerator_id: accId, user_id: userId, ...answers, updated_at: new Date().toISOString() };
    const { error } = await supabase.from("opp_insights").upsert(row, { onConflict: "accelerator_id,user_id" });
    if (error) {
      console.error("Insights save failed:", error);
      return "Your insights could not be saved. Please try again.";
    }
    setMyInsights((m) => ({ ...m, [accId]: row }));
    return "";
  };

  const choose = async (ideaId, level, rect) => {
    setSaveError("");
    const previous = choices[ideaId];
    setChoices((c) => ({ ...c, [ideaId]: level })); // shown at once
    setJustRated((s) => new Set(s).add(ideaId));
    setBurst({
      ideaId, level, nonce: Date.now(),
      x: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
      y: rect ? rect.top + rect.height / 2 : window.innerHeight / 2,
    });

    let error;
    if (!userId) {
      const gid = getGuestId();
      if (!gid) { setSavedNote("Got it"); return; } // this browser cannot keep a guest id: shown on screen only
      ({ error } = await supabase.rpc("opp_guest_vote", { p_idea: ideaId, p_guest: gid, p_level: level }));
    } else {
      ({ error } = await supabase
        .from("opp_interest")
        .upsert(
          { idea_id: ideaId, user_id: userId, level, updated_at: new Date().toISOString() },
          { onConflict: "idea_id,user_id" }
        ));
    }
    if (error) {
      console.error("Arena save failed:", error);
      setSavedNote("");
      setChoices((c) => {
        const next = { ...c };
        if (previous === undefined) delete next[ideaId]; else next[ideaId] = previous;
        return next;
      });
      setSaveError("Your choice could not be saved. Please try again.");
    } else {
      setSavedNote("Saved");
    }
  };


  return (
    <div className="min-h-screen w-full bg-[#F3ECDF] text-[#0F2A24]">
      <style>{ANIMATION_CSS}</style>
      {/* Top of the screen: StartZig on the left, who is signed in (or Register / Log in) on the right. */}
      <div className="flex flex-wrap items-start justify-between gap-4 px-6 pt-6">
        <BrandHeader />
        <AuthBar ready={!loading} userId={userId} userName={userName} />
      </div>
      <div className={`mx-auto grid max-w-[1320px] gap-8 px-6 pb-16 pt-8 lg:grid-cols-[minmax(0,1fr)_340px]`}>
        {/* Left: the arena */}
        <div className="flex min-w-0 flex-col gap-[22px]">
          <div className="flex flex-col items-center gap-2 text-center">
            <h1 className="m-0 text-[44px] font-extrabold leading-[1.1] tracking-[-0.02em] text-[#1F7059]">Opportunities</h1>
            <p className="m-0 text-[18px] font-medium text-[#B3500F]">Business opportunities shaped by the entrepreneurial community.</p>
            <span
              title="This version is still being tested"
              className="rounded-full border border-[#B3500F] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#B3500F]"
            >
              Beta
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <GlideTabs
              tabs={[{ key: "incubator", label: TAB_1, count: loading ? null : incubatorItems.length }, { key: "accelerator", label: TAB_2, count: loading ? null : accelItems.length }, { key: "profile", label: TAB_3 }]}
              value={tab}
              onChange={(k) => { setTab(k); setSub("ideas"); setPresetDomain(""); setSelFields([]); setRate("all"); setJustRated(new Set()); setOpenId(null); }}
            />
            {!hideList && (
              <FieldFilter
                fields={fieldList}
                selected={selFields}
                onToggle={toggleField}
                onClear={() => { setSelFields([]); setRate("all"); setJustRated(new Set()); setOpenId(null); }}
                showRate={tab === "incubator"}
                rate={rate}
                onRate={(k) => { setRate(k); setJustRated(new Set()); setOpenId(null); }}
              />
            )}
          </div>

          {tab === "accelerator" && (
            <p className="m-0 text-center text-[14px] text-[#5F675F]">Opportunities that were shown to the community and matured into discussion and deeper exploration.</p>
          )}

          {tab === "incubator" && (
            <div className="flex flex-col items-center gap-2">
              <SubTabs value={sub} onChange={(k) => { setSub(k); setPresetDomain(""); setOpenId(null); }} />
              <p className="m-0 text-center text-[14px] text-[#5F675F]">
                {sub === "generator"
                  ? "Generate business opportunities that fit you, powered by our AI algorithm."
                  : "Business opportunities from AI and the community. Rate them, watch them grow."}
              </p>
              {sub !== "generator" && (
                <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Quick filter">
                  {[["new", "New"], ["standout", "Top picks"], ["yours", "Yours"]].map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={quick === k}
                      onClick={() => { setQuick(quick === k ? "" : k); setOpenId(null); }}
                      className={`rounded-full border-2 px-4 py-1 text-[14px] font-semibold transition-all duration-200 active:scale-95 ${
                        quick === k ? "border-[#1F7059] bg-[#E3F0EA] text-[#1F7059]" : "border-[#D8CDB8] bg-transparent text-[#5F675F] hover:border-[#1F7059] hover:text-[#1F7059]"
                      }`}
                    >
                      {label} <span className="opacity-60">{quickCount(k)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {gen && <GeneratorTab guest={!loading && !userId} presetDomain={presetDomain} onGenerate={arenaGenerate} onSave={saveGenerated} quota={userId ? { used: myOpps.length, limit: MAX_OWN } : null} />}
          {prof && (
            <ProfileTab
              ready={!loading}
              userId={userId}
              userName={userName}
              banner={profileBanner}
              interests={interestByField}
              rated={ratedAll}
              picked={pickedItems}
              ballFillOf={ballFillOf}
              onOpen={openFromProfile}
              mine={myOpps}
              newIds={newIds}
              onDeleteMine={deleteMine}
              taste={taste}
              displayName={displayName}
              onRename={renameMe}
            />
          )}

          {!hideList && tab === "incubator" && loading && <p className="text-[16px] text-[#5F675F]">Loading…</p>}
          {!hideList && tab === "incubator" && loadError && <p className="text-[16px] text-red-700">{loadError}</p>}
          {!hideList && tab === "accelerator" && accelError && <p className="text-[16px] text-red-700">{accelError}</p>}
          {saveError && <p className="text-[16px] text-red-700">{saveError}</p>}

          <div className={`relative flex flex-col gap-3 ${hideList ? "hidden" : ""}`} ref={listRef}>
            <IdeaWalker containerRef={listRef} openId={openId} burst={burst} green={tab === "accelerator"} noSit={tab !== "incubator"} />
            <div className="contents" key={`${tab}-${selFields.join("|")}-${rate}-${quick}`}>
            {items.map((it, i) => (
              <Row
                key={it.id}
                item={it}
                index={i}
                isOpen={openId === it.id}
                onToggle={() => setOpenId(openId === it.id ? null : it.id)}
                choice={choices[it.id]}
                onChoose={choose}
                burst={burst}
                savedNote={savedNote}
                ballFill={ballFillOf(it)}
                signedIn={!!userId}
                myInsight={myInsights[it.id]}
                onSaveInsights={saveInsights}
                similar={tab === "incubator" && choices[it.id] >= 3 ? similarOf(it) : []}
                onGoItem={openFromProfile}
                bridgeField={tab === "incubator" && userId && choices[it.id] && fieldDoneOf(it.field) && DOMAINS.some((d) => d.name === it.field) ? it.field : ""}
                onGenerateIn={openGeneratorIn}
              />
            ))}
            {!loading && !loadError && !(tab === "accelerator" && accelError) && items.length === 0 && (
              <p className="text-[16px] text-[#5F675F]">
                {tab === "incubator" && quick === "yours" ? "You haven't added an opportunity yet."
                  : tab === "incubator" && quick === "new" ? "No new opportunities this week."
                  : tab === "incubator" && quick === "standout" ? "No top picks yet."
                  : "Nothing here yet."}
              </p>
            )}
            </div>
          </div>
        </div>

        {/* Right: standout opportunities, what is new, and a small card about you */}
        <aside className="hidden lg:block">
          <FollowScroll><SidePanel
            standout={standout}
            recent={recentItems}
            moved={lastMoved}
            ready={!loading}
            signedIn={!!userId}
            used={myOpps.length}
            limit={MAX_OWN}
            newCount={newIds.size}
            onProfile={() => { setTab("profile"); setSub("ideas"); setSelFields([]); setRate("all"); setJustRated(new Set()); setOpenId(null); }}
            onOpenItem={openFromProfile}
          /></FollowScroll>
        </aside>
      </div>
    </div>
  );
}
