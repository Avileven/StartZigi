// ============================================================
// FILE DESTINATION: app/arena/arenaParts.jsx  (NEW file)
//
// Pieces shared by the arena page (app/arena/page.jsx) and the page of a single venture (app/arena/[slug]/).
// Domains and models come from generatorData.js, the same lists the Generator uses: ONE list for both.
// ============================================================
"use client";

import React, { useEffect, useState } from "react";
import {
  Plane, Car, Utensils, Wine, HeartPulse, Dumbbell, Moon, Baby, Backpack, PawPrint, Wrench, House, Landmark,
  ShoppingBag, Shirt, Heart, Users, CalendarDays, Gamepad2, Clapperboard, GraduationCap, Languages, Briefcase,
  Scale, Shield, Accessibility, Tent, ListChecks, Target, Megaphone, Store, Code, Sparkles, Pencil, Handshake, Mail,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { DOMAINS, MODELS } from "./generatorData";

const ICONS = {
  Plane, Car, Utensils, Wine, HeartPulse, Dumbbell, Moon, Baby, Backpack, PawPrint, Wrench, House, Landmark,
  ShoppingBag, Shirt, Heart, Users, CalendarDays, Gamepad2, Clapperboard, GraduationCap, Languages, Briefcase,
  Scale, Shield, Accessibility, Tent, ListChecks, Target, Megaphone, Store, Code, Sparkles, Pencil, Handshake, Mail,
};

// One small picture per domain, on a tile in the arena's four colours.
const TILES = [
  "bg-[#E3F0EA] text-[#1F7059]",
  "bg-[#FCE9D8] text-[#9A4309]",
  "bg-[#F6E7BF] text-[#8A5A00]",
  "bg-[#E1E5E2] text-[#44514B]",
];
// Colour of a domain chip once it is switched on in the filter.
const CHIP_ON = [
  "border-[#1F7059] bg-[#1F7059] text-white",
  "border-[#E27A2B] bg-[#E27A2B] text-white",
  "border-[#D9A441] bg-[#D9A441] text-[#3B2A00]",
  "border-[#44514B] bg-[#44514B] text-white",
];
export const DOMAIN_ORDER = DOMAINS.map((d) => d.name);
const idxOf = (field) => Math.max(0, DOMAIN_ORDER.indexOf(field));
export const chipOnOf = (field) => CHIP_ON[idxOf(field) % CHIP_ON.length];
export const tileOf = (field) => TILES[idxOf(field) % TILES.length];
export const domainIcon = (field) => {
  const d = DOMAINS.find((x) => x.name === field);
  return (d && ICONS[d.icon]) || Sparkles;
};

// The two indicators next to every opportunity: its domain and its model (as in the Generator).
export function DomainChip({ field }) {
  if (!field) return null;
  const Icon = domainIcon(field);
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${tileOf(field)}`}>
      <Icon className="h-3.5 w-3.5" />
      {field}
    </span>
  );
}
export function ModelChip({ model }) {
  if (!model) return null;
  const m = MODELS.find((x) => x.name === model);
  return (
    <span title={m ? m.who : undefined} className="inline-flex items-center rounded-full bg-[#F6E7BF] px-2.5 py-0.5 text-[12px] font-semibold text-[#5C4A12]">
      {model}
    </span>
  );
}

// StartZig, above the page title. The arena is a page of its own, without the dashboard menu.
export function BrandHeader() {
  return (
    <a href="/" className="flex w-fit flex-col no-underline">
      <span className="text-[18px] font-extrabold tracking-[0.12em] text-[#1F7059]">StartZig</span>
      <span className="text-[13px] text-[#5F675F]">Build your startup</span>
    </a>
  );
}

export function formatPublished(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function kindOfSource(source) {
  return String(source || "").trim().toLowerCase() === "ai" ? "ai" : null;
}


export const BURST_COLORS = ["#E27A2B", "#F6C453", "#5FA98A", "#1F7059", "#B3500F"];

export function ScoreBlock({ label, value }) {
  return (
    <span className="flex flex-col items-center">
      <span className="text-[26px] font-extrabold leading-none text-[#1F7059]">{value ?? "—"}</span>
      <span className="mt-1 text-[12px] text-[#5F675F]">{label}</span>
    </span>
  );
}


export const AUTH_BTN =
  "rounded-full border-2 border-[#0F2A24] px-5 py-2 text-[15px] font-semibold transition-all duration-200 hover:-translate-y-px active:scale-95";

// Top-right of the page: who is in, or how to get in. Register and Log in come back to /arena.
export function AuthBar({ ready, userId, userName, nextPath = "/arena" }) {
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
      <a href={`/login?next=${encodeURIComponent(nextPath)}`} className={`${AUTH_BTN} bg-transparent text-[#0F2A24] hover:bg-white`}>Log in</a>
      <a href={`/register?next=${encodeURIComponent(nextPath)}`} className={`${AUTH_BTN} border-[#1F7059] bg-[#1F7059] text-white hover:bg-[#17594A]`}>Register</a>
    </div>
  );
}


// Insights on a venture in the Accelerator: two scores and one open question.
// Registered people answer and save (opp_insights). Guests see the questions and are asked to register.
export function InsightsBlock({ accId, signedIn, saved, onSave, nextPath = "/arena" }) {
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
          <a href={`/register?next=${encodeURIComponent(nextPath)}`} className={`${AUTH_BTN} border-[#1F7059] bg-[#1F7059] text-white hover:bg-[#17594A]`}>Register</a>
          <a href={`/login?next=${encodeURIComponent(nextPath)}`} className={`${AUTH_BTN} bg-transparent text-[#0F2A24] hover:bg-white`}>Log in</a>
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

// What an opened venture shows: the need, the product, key features and pricing.
export function VentureBody({ item }) {
  return (
    <>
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
    </>
  );
}

// The link of a venture's own page: to copy and use in a post.
export function ShareLine({ slug }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/arena/${slug}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // the link stays selectable in the box
    }
  };
  return (
    <div className="flex flex-col gap-2 rounded-[14px] bg-white p-4">
      <span className="text-[12px] font-bold tracking-[0.12em] text-[#B3500F]">PAGE OF THIS VENTURE</span>
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          className="min-w-0 flex-1 rounded-[10px] border border-[#D9CFBC] bg-[#F6F1E6] px-3 py-2 text-[14px] text-[#1C2A26]"
          aria-label="Link to this venture"
        />
        <button type="button" onClick={copy} className="min-h-[42px] rounded-xl border-2 border-[#1F7059] bg-white px-4 text-[14px] font-semibold text-[#1F7059] transition-all duration-150 hover:bg-[#E3F0EA] active:scale-95">
          {copied ? "Copied" : "Copy link"}
        </button>
        <a href={`/arena/${slug}`} className="text-[14px] font-semibold text-[#1F7059] underline">Open page</a>
      </div>
    </div>
  );
}
