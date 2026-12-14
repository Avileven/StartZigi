// ============================================================
// FILE DESTINATION: app/arena/page.jsx  (NEW file — nothing existing is touched; replaces the earlier version)
//
// Opportunities Arena — screen built from the approved mockup (Main.dc.html, 8 Dec 2026),
// with a column on the right reserved for more information.
//
//   Tab 1 "Incubator"   — the 30 ideas, read from the NEW table opp_ideas (run arena_setup.sql first).
//   Tab 2 "Accelerator" — the ventures are read from the table opp_accelerator (run arena-accelerator SQL first).
//                         Each one shows the need, the product, key features, pricing, an AI score and a Community score
//                         ("—" while empty), and an INSIGHTS block: two 1-10 scores, one question about features, and
//                         one open question ("What would make this opportunity stronger?"). Registered people answer and
//                         save (table opp_insights, one sheet per person per venture, editable). Guests see the questions
//                         and are asked to register. An idea that moved to this tab is not in tab 1.
//                         On a phone the two score blocks are hidden in the closed row (they covered the title).
//   Closed row           — small picture, title, grey line "source · field · Since date". All rows closed on entry.
//   Interest click       — anyone can click. Signed-in person: saved to opp_interest (counters update by trigger).
//                          Signed-out visitor: saved as a GUEST vote (table opp_guest_interest, through the function
//                          opp_guest_vote, with a random id kept in this browser). Guest votes are counted separately.
//                          Needs arena-connect SQL to be run first.
//   Life in the page     — smooth open/close, hover lift, a burst animation after a click, the card moves on to the
//                          next idea by itself, and rows you already rated carry a small marker.
//   Every idea shows what you rated it, or "Not rated yet". Filter has Show: All ideas / Not rated.
//   An idea with STANDOUT_MIN or more Amazing votes (registered + guests together) is a standout: after you rate it,
//   a ball labelled "Community" fills next to your rating. No vote counts are shown anywhere.
//   Right column: "Standout ideas" (up to 5 names, no numbers) + how many ideas are in Incubator and Accelerator.
//   Header: Register / Log in (guest) or "Signed in as <name>" + Log out (signed in). Both go back to /arena.
//   Incubator has two sub-tabs: Ideas (the list) and Generator (GeneratorTab, in app/arena/GeneratorTab.jsx).
//   Sits inside the normal app layout because /arena is not in LayoutWrapper's marketingPages — not edited.
// ============================================================
"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Wrench, PawPrint, Shield, Pencil, Utensils, Heart, Film, Plane, ShoppingBag, GraduationCap,
  Repeat, Briefcase, Factory, Users, Sparkles, Dumbbell, Landmark, Rocket, Gamepad2, Activity, Target, Filter as FilterIcon, Check,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import GeneratorTab from "./GeneratorTab";

const TAB_1 = "Incubator";
const TAB_2 = "Accelerator";

// Interest levels — as in the mockup. Dot colours come from the mockup's palette.
const LEVELS = [
  { key: 1, label: "Pointless", dot: "#8A8F86" },
  { key: 2, label: "Maybe", dot: "#D9A441" },
  { key: 3, label: "Interesting", dot: "#5FA98A" },
  { key: 4, label: "Amazing", dot: "#1F7059" },
];

// Small picture on every row: an icon per field, on a tile in the mockup's colours.
// FIELD names are working labels (to be confirmed).
const FIELD_ICON = {
  "Home & repair": Wrench, "Pets": PawPrint, "Security": Shield, "Creators & writing": Pencil,
  "Food & drink": Utensils, "Teens & wellbeing": Heart, "Media & creators": Film, "Travel": Plane,
  "Shopping": ShoppingBag, "Education": GraduationCap, "Sharing economy": Repeat,
  "Business services": Briefcase, "Manufacturing": Factory, "Family & care": Users,
  "Lifestyle & interests": Sparkles, "Sports & fitness": Dumbbell, "Health & fitness": Activity,
  "Finance": Landmark, "Careers": Briefcase, "Startups & work": Rocket, "Games": Gamepad2,
  "Sales & CRM": Target,
};
const TILES = [
  "bg-[#E3F0EA] text-[#1F7059]",
  "bg-[#FCE9D8] text-[#9A4309]",
  "bg-[#F6E7BF] text-[#8A5A00]",
  "bg-[#E1E5E2] text-[#44514B]",
];
// Colour of a field chip once it is switched on (same four colours as the row tiles, a bit stronger).
const CHIP_ON = [
  "border-[#1F7059] bg-[#1F7059] text-white",
  "border-[#E27A2B] bg-[#E27A2B] text-white",
  "border-[#D9A441] bg-[#D9A441] text-[#3B2A00]",
  "border-[#44514B] bg-[#44514B] text-white",
];
const FIELD_ORDER = Object.keys(FIELD_ICON);
const chipOnOf = (field) => CHIP_ON[Math.max(0, FIELD_ORDER.indexOf(field)) % CHIP_ON.length];
const tileOf = (field) => TILES[Math.max(0, FIELD_ORDER.indexOf(field)) % TILES.length];

function formatPublished(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function kindOfSource(source) {
  return String(source || "").trim().toLowerCase() === "ai" ? "ai" : null;
}

function greyLine(item) {
  const parts = [item.tag, item.field];
  if (item.published) parts.push(`Since ${item.published}`);
  return parts.filter(Boolean).join(" · ");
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
const BURST_COLORS = ["#E27A2B", "#F6C453", "#5FA98A", "#1F7059", "#B3500F"];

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
  }, [target]);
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
          className={`relative z-10 rounded-[10px] px-6 py-3 text-[17px] font-semibold transition-all duration-300 active:scale-95 ${
            target === t.key ? "-translate-y-px text-[#1F7059]" : "text-[#5F675F]"
          }`}
        >
          {t.label}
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
function IdeaWalker({ containerRef, openId, burst }) {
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
      const sit = openId ? sitSpot() : null;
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
  }, [containerRef, openId]);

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
                <path className="arena-bulb" d="M30 4 C14 4 8 16 8 24 C8 32 16 34 20 42 L40 42 C44 34 52 32 52 24 C52 16 46 4 30 4 Z" fill="#F6C453" />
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
              <path d="M30 4 C14 4 8 16 8 24 C8 32 16 34 20 42 L40 42 C44 34 52 32 52 24 C52 16 46 4 30 4 Z" fill="#F6C453" />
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
  const active = selected.length + (showRate && rate === "unrated" ? 1 : 0);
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
        className={`flex min-h-[48px] items-center gap-2.5 rounded-[10px] border-2 border-[#1F7059] px-[18px] text-[16px] font-medium transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(31,112,89,0.2)] active:scale-95 ${
          active ? "bg-[#1F7059] text-white" : "bg-white text-[#0F2A24]"
        }`}
      >
        <FilterIcon className="h-4 w-4" />
        Filter
        {active > 0 && (
          <span key={active} className="arena-pill flex h-6 min-w-[24px] items-center justify-center rounded-full bg-white px-1.5 text-[13px] font-bold text-[#1F7059]">
            {active}
          </span>
        )}
        <span className="text-[12px]">▾</span>
      </button>
      {open && (
        <div className="arena-fade absolute right-0 top-14 z-20 flex w-[min(560px,calc(100vw-32px))] flex-col gap-3 rounded-2xl border border-[#D9CFBC] bg-white p-4 shadow-[0_10px_30px_rgba(15,42,36,0.15)]">
          {showRate && (
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#8A8F86]">Show</span>
              <div className="flex flex-wrap gap-2">
                {[["all", "All ideas"], ["unrated", "Not rated"]].map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={rate === k}
                    onClick={() => onRate(k)}
                    className={`flex min-h-[42px] items-center rounded-full border-2 px-3.5 text-[15px] font-semibold transition-all duration-200 active:scale-90 ${
                      rate === k ? "border-[#1F7059] bg-[#1F7059] text-white" : "border-[#E3D9C6] bg-[#FDFBF7] text-[#0F2A24] hover:border-[#1F7059]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#8A8F86]">Fields</span>
            {active > 0 && (
              <button type="button" onClick={onClear} className="text-[14px] font-semibold text-[#1F7059] hover:underline">Clear</button>
            )}
          </div>
          <div className="flex max-h-[320px] flex-wrap gap-2 overflow-y-auto">
            {fields.map((f) => {
              const on = selected.includes(f.name);
              const Icon = FIELD_ICON[f.name] || Sparkles;
              return (
                <button
                  key={f.name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggle(f.name)}
                  className={`flex min-h-[42px] items-center gap-2 rounded-full border-2 px-3.5 text-[15px] font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(15,42,36,0.12)] active:scale-90 ${
                    on ? chipOnOf(f.name) : "border-[#E3D9C6] bg-[#FDFBF7] text-[#0F2A24] hover:border-[#1F7059]"
                  }`}
                >
                  {on ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  {f.name}
                  <span className={`text-[12px] ${on ? "opacity-80" : "text-[#8A8F86]"}`}>{f.n}</span>
                </button>
              );
            })}
          </div>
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

function ScoreBlock({ label, value }) {
  return (
    <span className="flex flex-col items-center">
      <span className="text-[26px] font-extrabold leading-none text-[#1F7059]">{value ?? "—"}</span>
      <span className="mt-1 text-[12px] text-[#5F675F]">{label}</span>
    </span>
  );
}

// Insights on a venture in the Accelerator: two scores and one open question.
// Registered people answer and save (opp_insights). Guests see the questions and are asked to register.
function InsightsBlock({ accId, signedIn, saved, onSave }) {
  const [featuresScore, setFeaturesScore] = useState(saved?.features_score ?? null);
  const [featuresText, setFeaturesText] = useState(saved?.features_text || "");
  const [modelScore, setModelScore] = useState(saved?.model_score ?? null);
  const [suggestion, setSuggestion] = useState(saved?.suggestion_text || "");
  const [status, setStatus] = useState(""); // "" | "saving" | "saved" | an error text
  const edit = (setter) => (value) => { setter(value); if (status) setStatus(""); };
  const locked = !signedIn;

  const save = async () => {
    if (featuresScore === null && modelScore === null && !featuresText.trim() && !suggestion.trim()) {
      setStatus("Answer at least one question first.");
      return;
    }
    setStatus("saving");
    const error = await onSave(accId, {
      features_score: featuresScore,
      features_text: featuresText.trim() || null,
      model_score: modelScore,
      suggestion_text: suggestion.trim() || null,
    });
    setStatus(error || "saved");
  };

  const cardCls =
    "flex flex-col gap-2.5 rounded-[14px] border-2 border-transparent bg-white p-[18px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(15,42,36,0.08)]";
  const hover = (i) => ({
    onMouseEnter: (e) => { e.currentTarget.style.borderColor = BURST_COLORS[i % BURST_COLORS.length]; },
    onMouseLeave: (e) => { e.currentTarget.style.borderColor = "transparent"; },
  });
  const textCls = "w-full rounded-[10px] border border-[#D9CFBC] bg-white p-3 text-[15px] text-[#1C2A26] disabled:bg-[#F6F1E6]";
  const slider = (value, onChange, label) => (
    <div className="flex items-center gap-3">
      <input
        type="range" min="1" max="10" step="1"
        value={value ?? 5}
        disabled={locked}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-[#1F7059] disabled:cursor-default"
        aria-label={label}
      />
      <span className="w-10 text-right text-[15px] font-bold text-[#1F7059]">{value ?? "—"}</span>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[17px] font-bold text-[#B3500F]">Insights</span>

      <div className={cardCls} {...hover(0)}>
        <span className="text-[12px] font-bold tracking-[0.12em] text-[#B3500F]">KEY FEATURES</span>
        <span className="text-[16px] font-medium text-[#1C2A26]">How well do these features support what this product is meant to do? (1-10)</span>
        {slider(featuresScore, edit(setFeaturesScore), "Key features score")}
        <span className="text-[14px] text-[#5F675F]">What feature would you add?</span>
        <textarea rows={2} disabled={locked} value={featuresText} onChange={(e) => edit(setFeaturesText)(e.target.value)} className={textCls} aria-label="What feature would you add?" />
      </div>

      <div className={cardCls} {...hover(1)}>
        <span className="text-[12px] font-bold tracking-[0.12em] text-[#B3500F]">BUSINESS MODEL</span>
        <span className="text-[16px] font-medium text-[#1C2A26]">How well does this business model fit the product and the value it provides? (1-10)</span>
        {slider(modelScore, edit(setModelScore), "Business model score")}
      </div>

      <div className={cardCls} {...hover(2)}>
        <span className="text-[12px] font-bold tracking-[0.12em] text-[#B3500F]">YOUR SUGGESTION</span>
        <span className="text-[16px] font-medium text-[#1C2A26]">What would make this opportunity stronger?</span>
        <textarea rows={3} disabled={locked} value={suggestion} onChange={(e) => edit(setSuggestion)(e.target.value)} className={textCls} aria-label="What would make this opportunity stronger?" />
      </div>

      {locked ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[15px] text-[#5F675F]">Register to share your insights.</span>
          <a href="/register?next=%2Farena" className={`${AUTH_BTN} border-[#1F7059] bg-[#1F7059] text-white hover:bg-[#17594A]`}>Register</a>
          <a href="/login?next=%2Farena" className={`${AUTH_BTN} bg-transparent text-[#0F2A24] hover:bg-white`}>Log in</a>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={status === "saving"}
            className="min-h-[48px] rounded-xl border-2 border-[#1F7059] bg-[#1F7059] px-6 text-[16px] font-semibold text-white transition-all duration-150 hover:-translate-y-0.5 active:scale-95"
          >
            {saved ? "Update insights" : "Save insights"}
          </button>
          {status === "saving" && <span className="text-[14px] text-[#5F675F]">Saving…</span>}
          {status === "saved" && <span className="text-[14px] font-semibold text-[#1F7059]">Saved</span>}
          {status && status !== "saving" && status !== "saved" && <span className="text-[14px] text-red-700">{status}</span>}
        </div>
      )}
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
function SidePanel({ standout, incubatorCount, acceleratorCount, ready }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E3D9C6] bg-[#FDFBF7] p-6 shadow-[0_6px_20px_rgba(15,42,36,0.05)]">
      <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#8A8F86]">Standout ideas</span>
      {ready && standout.length === 0 && (
        <span className="text-[14px] leading-[1.5] text-[#5F675F]">No standout ideas yet.</span>
      )}
      <div className="flex flex-col gap-3">
        {standout.map((it, i) => (
          <div key={it.id} className="flex items-start gap-3 text-[15px] font-semibold leading-snug text-[#0F2A24]">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#E3F0EA] text-[13px] font-bold text-[#1F7059]">{i + 1}</span>
            <span className="min-w-0">{it.title}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1.5 border-t border-[#E3D9C6] pt-4 text-[14px] text-[#5F675F]">
        <span className="flex justify-between"><span>In the Incubator</span><b className="text-[#0F2A24]">{ready ? incubatorCount : "—"}</b></span>
        <span className="flex justify-between"><span>In the Accelerator</span><b className="text-[#0F2A24]">{ready ? acceleratorCount : "—"}</b></span>
      </div>
    </div>
  );
}

function Row({ item, index, isOpen, onToggle, choice, onChoose, burst, savedNote, ballFill, signedIn, myInsight, onSaveInsights }) {
  const Icon = FIELD_ICON[item.field] || Sparkles;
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
          <span className="mt-0.5 block truncate text-[13px] text-[#5F675F]">{greyLine(item)}</span>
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
          {!chosen && item.rateable && (
            <span className="text-[12px] text-[#8A8F86]">Not rated yet</span>
          )}
          {chosen && ballFill > 0 && (
            <span className="flex flex-col items-center gap-0.5" aria-label="Community">
              <span className="relative h-7 w-7 overflow-hidden rounded-full border-2 border-[#1F7059] bg-white">
                <span
                  className="absolute inset-x-0 bottom-0 bg-[#1F7059]"
                  style={{ height: `${Math.round(ballFill * 100)}%`, transition: "height 900ms cubic-bezier(0.2, 0.8, 0.2, 1)" }}
                />
              </span>
              <span className="text-[10px] leading-none text-[#5F675F]">Community</span>
            </span>
          )}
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

            {item.need && (
              <div className="flex flex-col gap-2 rounded-[14px] bg-white px-[22px] py-5">
                <span className="text-[12px] font-bold tracking-[0.12em] text-[#B3500F]">THE NEED</span>
                <span className="text-[16px] leading-[1.6] text-[#1C2A26]">{item.need}</span>
              </div>
            )}

            <div className="flex flex-col gap-2 rounded-[14px] bg-[#1F7059] px-[22px] py-5">
              <span className="text-[12px] font-bold tracking-[0.12em] text-[#CDE9DE]">{item.oppLabel}</span>
              <span className="whitespace-pre-line text-[16px] leading-[1.6] text-white">{item.opp}</span>
            </div>

            {item.features && (
              <div className="flex flex-col gap-2.5">
                <span className="text-[17px] font-bold text-[#B3500F]">Key features</span>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {item.features.map((f, i) => (
                    <div key={f.t} className="flex gap-3 rounded-[14px] bg-white p-4">
                      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[#E3F0EA] text-[14px] font-bold text-[#1F7059]">{i + 1}</span>
                      <span className="flex flex-col gap-1">
                        <span className="text-[15px] font-bold">{f.t}</span>
                        <span className="text-[14px] leading-[1.5] text-[#5F675F]">{f.d}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {item.pricing && (
              <div className="flex flex-col gap-2.5">
                <span className="text-[17px] font-bold text-[#B3500F]">Pricing</span>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {item.pricing.map((p) => (
                    <div key={p.name} className="flex flex-col gap-1 rounded-[14px] border border-[#CDE9DE] bg-[#F1F9F5] p-4">
                      <span className="text-[15px] font-bold">{p.name}</span>
                      <span className="text-[14px] leading-[1.5] text-[#5F675F]">{p.d}</span>
                      <span className="mt-2 text-[26px] font-extrabold">{p.price}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {item.insights && <InsightsBlock key={item.id} accId={item.id} signedIn={signedIn} saved={myInsight} onSave={onSaveInsights} />}

            {item.rateable && (
              <InterestButtons ideaId={item.id} choice={choice} onChoose={onChoose} burst={burst} savedNote={savedNote} />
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

// An idea is a "standout" when it has at least STANDOUT_MIN Amazing votes. The ball is full at FULL_AT Amazing votes.
// Both numbers are only used here and can be changed freely.
const STANDOUT_MIN = 2;
const FULL_AT = 10;

const AUTH_BTN =
  "rounded-full border-2 border-[#0F2A24] px-5 py-2 text-[15px] font-semibold transition-all duration-200 hover:-translate-y-px active:scale-95";

// Top-right of the page: who is in, or how to get in. Register and Log in come back to /arena.
function AuthBar({ ready, userId, userName }) {
  if (!ready) return null;
  if (userId) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[15px] text-[#5F675F]">
          Signed in as <b className="text-[#0F2A24]">{userName || "you"}</b>
        </span>
        <button
          type="button"
          className={`${AUTH_BTN} bg-transparent text-[#0F2A24] hover:bg-white`}
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.reload();
          }}
        >
          Log out
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a href="/login?next=%2Farena" className={`${AUTH_BTN} bg-transparent text-[#0F2A24] hover:bg-white`}>Log in</a>
      <a href="/register?next=%2Farena" className={`${AUTH_BTN} border-[#1F7059] bg-[#1F7059] text-white hover:bg-[#17594A]`}>Register</a>
    </div>
  );
}

// Second level under Incubator: the list of ideas, or the generator.
function SubTabs({ value, onChange }) {
  const tabs = [{ key: "ideas", label: "Ideas" }, { key: "generator", label: "Generator" }];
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

export default function ArenaPage() {
  const [tab, setTab] = useState("incubator");
  const [selFields, setSelFields] = useState([]); // empty = every field
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [userId, setUserId] = useState(null);
  const [userName, setUserName] = useState("");
  const [sub, setSub] = useState("ideas"); // Incubator sub-tab: "ideas" | "generator"
  const [choices, setChoices] = useState({});
  const [accelRows, setAccelRows] = useState([]); // ventures in the Accelerator, from opp_accelerator
  const [accelError, setAccelError] = useState("");
  const [myInsights, setMyInsights] = useState({}); // this person's saved insights, by venture id
  const [baseChoices, setBaseChoices] = useState({}); // what was saved before this visit's clicks (to adjust the counters)
  const [rate, setRate] = useState("all"); // Filter > Show: "all" | "unrated"
  const [justRated, setJustRated] = useState(() => new Set()); // stay visible in "Not rated" until the filter changes
  const [saveError, setSaveError] = useState("");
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
          .select("id, title, field, source, need, opportunity, created_at, sort_order, cnt_3, cnt_4")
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
        setIdeas(list);

        try {
          const { data: ar, error: ae } = await supabase
            .from("opp_accelerator")
            .select("id, slug, title, field, source, published_at, need, opportunity, features, pricing, ai_score, community_score, sort_order")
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
      ideas.map((r) => ({
        id: r.id,
        kind: kindOfSource(r.source),
        title: r.title,
        field: r.field,
        tag: r.source,
        published: formatPublished(r.created_at),
        need: r.need,
        oppLabel: "THE OPPORTUNITY",
        opp: r.opportunity,
        rateable: true,
        c3: (r.cnt_3 || 0) + (r.g_cnt_3 || 0), // Interesting votes, registered + guests
        c4: (r.cnt_4 || 0) + (r.g_cnt_4 || 0), // Amazing votes, registered + guests
      })),
    [ideas]
  );

  // Counters as loaded, corrected for what this person clicked during this visit.
  const amazingOf = (it) => it.c4 + (choices[it.id] === 4 ? 1 : 0) - (baseChoices[it.id] === 4 ? 1 : 0);
  const interestingOf = (it) => it.c3 + (choices[it.id] === 3 ? 1 : 0) - (baseChoices[it.id] === 3 ? 1 : 0);
  const standout = [...incubatorItems]
    .filter((it) => amazingOf(it) >= STANDOUT_MIN)
    .sort((a, b) => amazingOf(b) - amazingOf(a) || interestingOf(b) - interestingOf(a))
    .slice(0, 5);
  const ballFillOf = (it) => {
    const n = it.rateable ? amazingOf(it) : 0;
    return n >= STANDOUT_MIN ? Math.min(1, Math.max(0.2, n / FULL_AT)) : 0;
  };

  const accelItems = useMemo(
    () =>
      accelRows.map((r) => ({
        id: r.id,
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
  const tabItems = tab === "incubator" ? incubatorItems : accelItems;
  const fieldList = useMemo(() => {
    const m = new Map();
    tabItems.forEach((it) => m.set(it.field, (m.get(it.field) || 0) + 1));
    return [...m.entries()].map(([name, n]) => ({ name, n }));
  }, [tabItems]);
  const passes = (it) =>
    (selFields.length === 0 || selFields.includes(it.field)) &&
    (tab !== "incubator" || rate !== "unrated" || !choices[it.id] || justRated.has(it.id));
  const items = tabItems.filter(passes);
  const gen = tab === "incubator" && sub === "generator"; // the generator replaces the list and the side column
  const toggleField = (name) => {
    setSelFields((cur) => (cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name]));
    setOpenId(null);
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

    // The card moves on to the next idea by itself.
    clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => {
      const list = incubatorItems.filter(passes);
      const at = list.findIndex((it) => it.id === ideaId);
      const next = at >= 0 ? list[at + 1] : null;
      setOpenId(next ? next.id : null);
      if (next) {
        setTimeout(() => {
          const el = document.getElementById(`arena-row-${next.id}`);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    }, 2600);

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
      <div className={`mx-auto grid max-w-[1320px] gap-8 px-6 pb-16 pt-10 ${gen ? "" : "lg:grid-cols-[minmax(0,1fr)_340px]"}`}>
        {/* Left: the arena */}
        <div className="flex min-w-0 flex-col gap-[22px]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h1 className="m-0 text-[44px] font-extrabold leading-[1.1] tracking-[-0.02em]">Opportunities</h1>
              <p className="m-0 text-[18px] text-[#5F675F]">Business opportunities shaped by the entrepreneurial community.</p>
            </div>
            <AuthBar ready={!loading} userId={userId} userName={userName} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <GlideTabs
              tabs={[{ key: "incubator", label: TAB_1 }, { key: "accelerator", label: TAB_2 }]}
              value={tab}
              onChange={(k) => { setTab(k); setSub("ideas"); setSelFields([]); setRate("all"); setJustRated(new Set()); setOpenId(null); }}
            />
            {!gen && (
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

          {tab === "incubator" && <SubTabs value={sub} onChange={(k) => { setSub(k); setOpenId(null); }} />}

          {gen && <GeneratorTab />}

          {!gen && tab === "incubator" && loading && <p className="text-[16px] text-[#5F675F]">Loading…</p>}
          {!gen && tab === "incubator" && loadError && <p className="text-[16px] text-red-700">{loadError}</p>}
          {!gen && tab === "accelerator" && accelError && <p className="text-[16px] text-red-700">{accelError}</p>}
          {saveError && <p className="text-[16px] text-red-700">{saveError}</p>}

          <div className={`relative flex flex-col gap-3 ${gen ? "hidden" : ""}`} ref={listRef}>
            <IdeaWalker containerRef={listRef} openId={openId} burst={burst} />
            <div className="contents" key={`${tab}-${selFields.join("|")}-${rate}`}>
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
              />
            ))}
            {!loading && !loadError && !(tab === "accelerator" && accelError) && items.length === 0 && (
              <p className="text-[16px] text-[#5F675F]">Nothing here yet.</p>
            )}
            </div>
          </div>
        </div>

        {/* Right: standout ideas and the size of each tab */}
        <aside className={gen ? "hidden" : "hidden lg:block"}>
          <FollowScroll><SidePanel standout={standout} incubatorCount={incubatorItems.length} acceleratorCount={accelItems.length} ready={!loading} /></FollowScroll>
        </aside>
      </div>
    </div>
  );
}
