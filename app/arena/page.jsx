// ============================================================
// FILE DESTINATION: app/arena/page.jsx  (NEW file — nothing existing is touched)
// (arenaIdeas.js is no longer read by this page; it stays only as the source of the 30 ideas)
//
// Stage-1 "Bank" of the Opportunities Arena.
//   - reads the ideas from the NEW table opp_ideas and the person's own clicks from opp_interest
//     (run arena_setup.sql in Supabase first)
//   - anyone can browse; a click needs a signed-in user, a signed-out visitor is sent to
//     /login?next=/arena and comes back here (login already supports ?next=)
//   - no links to this page from anywhere: open it by typing /arena
//   - the page sits inside the normal app layout (sidebar) because /arena is not
//     in LayoutWrapper's marketingPages list — that list is deliberately NOT edited yet
// ============================================================
"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import {
  Wrench, Smile, Shield, Pencil, Utensils, Heart, Film, Plane, ShoppingBag,
  GraduationCap, Repeat, Briefcase, Factory, Users, Sparkles, Dumbbell, Landmark,
  Rocket, Gamepad2, Activity, ChevronDown, Check,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

// Interest levels — NAMES ARE A PROPOSAL ONLY (not confirmed).
const LEVELS = [
  { key: 1, label: "Pointless" },
  { key: 2, label: "Maybe" },
  { key: 3, label: "Interesting" },
  { key: 4, label: "Amazing" },
];

// Small picture per field: an icon on a coloured tile (no images exist yet).
const FIELD_STYLE = {
  "Home & repair": { Icon: Wrench, tile: "bg-amber-100 text-amber-700" },
  "Pets": { Icon: Smile, tile: "bg-orange-100 text-orange-700" },
  "Security": { Icon: Shield, tile: "bg-red-100 text-red-700" },
  "Creators & writing": { Icon: Pencil, tile: "bg-fuchsia-100 text-fuchsia-700" },
  "Food & drink": { Icon: Utensils, tile: "bg-rose-100 text-rose-700" },
  "Teens & wellbeing": { Icon: Heart, tile: "bg-pink-100 text-pink-700" },
  "Media & creators": { Icon: Film, tile: "bg-purple-100 text-purple-700" },
  "Travel": { Icon: Plane, tile: "bg-sky-100 text-sky-700" },
  "Shopping": { Icon: ShoppingBag, tile: "bg-emerald-100 text-emerald-700" },
  "Education": { Icon: GraduationCap, tile: "bg-indigo-100 text-indigo-700" },
  "Sharing economy": { Icon: Repeat, tile: "bg-teal-100 text-teal-700" },
  "Business services": { Icon: Briefcase, tile: "bg-slate-200 text-slate-700" },
  "Manufacturing": { Icon: Factory, tile: "bg-stone-200 text-stone-700" },
  "Family & care": { Icon: Users, tile: "bg-lime-100 text-lime-700" },
  "Lifestyle & interests": { Icon: Sparkles, tile: "bg-violet-100 text-violet-700" },
  "Sports & fitness": { Icon: Dumbbell, tile: "bg-cyan-100 text-cyan-700" },
  "Health & fitness": { Icon: Activity, tile: "bg-green-100 text-green-700" },
  "Finance": { Icon: Landmark, tile: "bg-blue-100 text-blue-700" },
  "Careers": { Icon: Briefcase, tile: "bg-yellow-100 text-yellow-700" },
  "Startups & work": { Icon: Rocket, tile: "bg-indigo-100 text-indigo-700" },
  "Games": { Icon: Gamepad2, tile: "bg-fuchsia-100 text-fuchsia-700" },
};
const FALLBACK_STYLE = { Icon: Sparkles, tile: "bg-gray-100 text-gray-600" };

function formatSince(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function FieldFilter({ fields, value, onChange }) {
  const [open, setOpen] = useState(false);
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
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
      >
        {value}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-20 mt-2 max-h-72 w-56 overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
        >
          {["All", ...fields].map((f) => (
            <li key={f}>
              <button
                type="button"
                role="option"
                aria-selected={f === value}
                onClick={() => { onChange(f); setOpen(false); }}
                className="flex w-full items-center justify-between px-4 py-2 text-left text-sm text-gray-700 hover:bg-indigo-50"
              >
                {f}
                {f === value && <Check className="h-4 w-4 text-indigo-600" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function IdeaRow({ idea, isOpen, onToggle, choice, onChoose }) {
  const { Icon, tile } = FIELD_STYLE[idea.field] || FALLBACK_STYLE;
  const chosen = LEVELS.find((l) => l.key === choice);

  return (
    <li className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-4 p-4 text-left hover:bg-gray-50"
      >
        <span className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl ${tile}`}>
          <Icon className="h-6 w-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-semibold text-gray-900">{idea.title}</span>
          <span className="block truncate text-xs text-gray-500">
            {idea.source} · {idea.field} · Since {formatSince(idea.added)}
          </span>
        </span>
        {chosen && !isOpen && (
          <span className="hidden flex-shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 sm:inline">
            {chosen.label}
          </span>
        )}
        <ChevronDown className={`h-5 w-5 flex-shrink-0 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="border-t border-gray-100 bg-gray-50 px-4 pb-5 pt-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">The need</p>
          <p className="mt-1 text-sm leading-relaxed text-gray-800">{idea.need}</p>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-gray-500">The opportunity</p>
          <p className="mt-1 text-sm leading-relaxed text-gray-800">{idea.opportunity}</p>

          <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-gray-500">How interesting is this to you?</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Interest level">
            {LEVELS.map((l) => {
              const active = choice === l.key;
              return (
                <button
                  key={l.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChoose(idea.id, l.key)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-gray-300 bg-white text-gray-700 hover:border-indigo-300 hover:bg-indigo-50"
                  }`}
                >
                  {l.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </li>
  );
}

export default function ArenaPage() {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [userId, setUserId] = useState(null);
  const [fieldFilter, setFieldFilter] = useState("All");
  const [openId, setOpenId] = useState(null);
  const [choices, setChoices] = useState({}); // { [ideaId]: levelKey }
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: rows, error } = await supabase
          .from("opp_ideas")
          .select("id, title, field, source, need, opportunity, created_at, sort_order")
          .order("sort_order", { ascending: true });
        if (error) throw error;
        if (cancelled) return;
        setIdeas((rows || []).map((r) => ({ ...r, added: r.created_at })));

        const { data: auth } = await supabase.auth.getUser();
        const uid = auth?.user?.id || null;
        if (cancelled) return;
        setUserId(uid);
        if (uid) {
          const { data: mine, error: mineError } = await supabase
            .from("opp_interest")
            .select("idea_id, level")
            .eq("user_id", uid);
          if (mineError) throw mineError;
          if (!cancelled) setChoices(Object.fromEntries((mine || []).map((m) => [m.idea_id, m.level])));
        }
      } catch (e) {
        console.error("Arena load failed:", e);
        if (!cancelled) setLoadError("Could not load the opportunities. Please try again later.");
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const fields = useMemo(
    () => Array.from(new Set(ideas.map((i) => i.field))).sort(),
    [ideas]
  );
  const visible = useMemo(
    () => (fieldFilter === "All" ? ideas : ideas.filter((i) => i.field === fieldFilter)),
    [ideas, fieldFilter]
  );

  const choose = async (ideaId, level) => {
    setSaveError("");
    if (!userId) {
      window.location.href = `/login?next=${encodeURIComponent("/arena")}`;
      return;
    }
    const previous = choices[ideaId];
    setChoices((c) => ({ ...c, [ideaId]: level })); // show it at once, undo if saving fails
    const { error } = await supabase
      .from("opp_interest")
      .upsert(
        { idea_id: ideaId, user_id: userId, level, updated_at: new Date().toISOString() },
        { onConflict: "idea_id,user_id" }
      );
    if (error) {
      console.error("Arena save failed:", error);
      setChoices((c) => {
        const next = { ...c };
        if (previous === undefined) delete next[ideaId]; else next[ideaId] = previous;
        return next;
      });
      setSaveError("Your choice could not be saved. Please try again.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-10">
      {/* Tabs — only the Bank exists for now */}
      <div className="flex items-center justify-between gap-3 border-b border-gray-200">
        <div className="flex gap-6">
          <span className="-mb-px border-b-2 border-indigo-600 pb-3 text-sm font-semibold text-indigo-700">Bank</span>
        </div>
        <div className="pb-2">
          <FieldFilter fields={fields} value={fieldFilter} onChange={setFieldFilter} />
        </div>
      </div>

      {loading && <p className="mt-6 text-sm text-gray-500">Loading…</p>}
      {loadError && <p className="mt-6 text-sm text-red-600">{loadError}</p>}
      {saveError && <p className="mt-4 text-sm text-red-600">{saveError}</p>}

      {!loading && !loadError && (
        <>
          <p className="mt-4 text-sm text-gray-500">
            {visible.length} {visible.length === 1 ? "opportunity" : "opportunities"}
            {fieldFilter !== "All" ? ` in ${fieldFilter}` : ""}
          </p>

          <ul className="mt-3 space-y-3">
            {visible.map((idea) => (
              <IdeaRow
                key={idea.id}
                idea={idea}
                isOpen={openId === idea.id}
                onToggle={() => setOpenId(openId === idea.id ? null : idea.id)}
                choice={choices[idea.id]}
                onChoose={choose}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
