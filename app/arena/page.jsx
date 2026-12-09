// ============================================================
// FILE DESTINATION: app/arena/page.jsx  (NEW file — nothing existing is touched; replaces the earlier version)
//
// Opportunities Arena — screen built from the approved mockup (Main.dc.html, 8 Dec 2026),
// with ONE addition requested on 9 Dec: a column on the right reserved for more information.
//
//   Tab 1 "Bank"        — the 30 ideas, read from the NEW table opp_ideas (run arena_setup.sql first).
//   Tab 2 "[second tab]" — DealSense in two versions (idea version, in-depth version). Name of the tab not decided.
//                          Each row shows an AI score and a Community score on the right (no values yet: "—").
//                          Idea version: only the four interest levels. In-depth version: feedback questions shown only
//                          so the design can be judged — nothing is saved.
//   Interest click       — signed-in person: saved to opp_interest (counters update by trigger).
//                          signed-out visitor: the click is shown on screen only; nothing is saved yet
//                          (counting clicks without an account needs a separate DB piece — not built).
//   No links to this page from anywhere: open it by typing /arena.
//   Sits inside the normal app layout because /arena is not in LayoutWrapper's marketingPages — not edited.
// ============================================================
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

// Interest levels — as in the mockup.
const LEVELS = [
  { key: 1, label: "Pointless" },
  { key: 2, label: "Maybe" },
  { key: 3, label: "Interesting" },
  { key: 4, label: "Amazing" },
];

// Filter menu — as in the mockup.
const FILTERS = [
  { k: "all", label: "All" },
  { k: "ai", label: "Found by AI" },
  { k: "idea", label: "Members' ideas" },
  { k: "proto", label: "Members' prototypes" },
];

// Tab 2 content: DealSense (idea version: Dealsense.docx; in-depth version: concept image of 5 Dec 2026).
const DEALSENSE_ROWS = [
  {
    id: "deal-idea",
    kind: "ai",
    title: "DealSense · Idea version",
    tag: "AI",
    scores: { ai: null, community: null },
    rateable: true, // idea stage: one of four levels, no feedback questions
    need:
      "Small businesses often lose sales proposals without knowing why. Existing tools offer partial insights, but lack a simple, affordable way to understand why clients reject proposals and how to improve future sales.",
    oppLabel: "THE OPPORTUNITY – DealSense",
    opp:
      "DealSense is a proposed AI-powered solution that helps small service businesses understand why they win or lose proposals. By collecting client feedback and identifying patterns across deals, it aims to reveal what could be improved in pricing, proposals and the sales process.\n\nThe goal is to turn lost opportunities into useful insights that help businesses win more customers.",
  },
  {
    id: "deal-deep",
    kind: "ai",
    title: "DealSense · In-depth version",
    tag: "AI",
    scores: { ai: null, community: null },
    feedback: [
      { section: "THE PRODUCT", q: "How clearly and accurately is this product defined? (1-10)", slider: true, follow: "What feels unclear or inaccurate?" },
      { section: "KEY FEATURES", q: "How well do these features support what this product is meant to do? (1-10)", slider: true, follow: "What feature would you add?" },
      { section: "BUSINESS MODEL", q: "How well does this business model fit the product and the value it provides? (1-10)", slider: true },
    ],
    need:
      "In large organizations, win-loss analysis is handled by complex solutions that cost thousands of dollars a month and rely on customer interviews, recorded calls and CRM integration. The small business market has only partial solutions, priced at roughly $10 to $90 a month. None of them gives a small business a simple answer to why it loses proposals and what to change to win more.",
    oppLabel: "THE PRODUCT",
    opp:
      "DealSense is an AI-based deal analysis platform that helps small service businesses understand why their proposals are won or lost, and improve revenue. It works on its own, with no integration with an existing CRM.",
    features: [
      { t: "Proposal log and client feedback", d: "Track every proposal and automatically ask lost clients why they didn't move forward." },
      { t: "Insights and pricing benchmarks", d: "See what separates won from lost proposals, and how your prices compare to the market." },
      { t: "Improvement loop", d: "Get one suggested change, test it on your next proposals and see whether it worked." },
    ],
    pricing: [
      { name: "Free", price: "Free", d: "Proposal log and basic win-loss tracking." },
      { name: "Pro", price: "$30", d: "Adds client feedback and insights on won and lost proposals." },
      { name: "Premium", price: "$50", d: "Adds pricing benchmarks and the improvement loop." },
    ],
  },
];

function formatPublished(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function kindOfSource(source) {
  return String(source || "").trim().toLowerCase() === "ai" ? "ai" : null;
}

function FilterButton({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const current = FILTERS.find((f) => f.k === value) || FILTERS[0];
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[48px] items-center gap-2.5 rounded-[10px] border-2 border-[#1F7059] bg-white px-[18px] text-[16px] font-medium text-[#0F2A24]"
      >
        Show: <b className="text-[#1F7059]">{current.label}</b> <span className="text-[12px]">▾</span>
      </button>
      {open && (
        <div className="absolute right-0 top-14 z-10 flex min-w-[240px] flex-col rounded-xl border border-[#D9CFBC] bg-white p-1.5 shadow-[0_10px_30px_rgba(15,42,36,0.15)]">
          {FILTERS.map((f) => (
            <button
              key={f.k}
              type="button"
              onClick={() => { onChange(f.k); setOpen(false); }}
              className={`min-h-[44px] rounded-lg px-3.5 py-3 text-left text-[16px] text-[#0F2A24] ${
                f.k === value ? "bg-[#E3F0EA] font-semibold" : "bg-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function InterestButtons({ ideaId, choice, onChoose }) {
  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-[17px] font-bold">How interesting is this to you?</span>
      <div className="flex flex-wrap gap-2.5">
        {LEVELS.map((l) => (
          <button
            key={l.key}
            type="button"
            onClick={() => onChoose(ideaId, l.key)}
            className={`min-h-[52px] flex-[1_1_130px] rounded-xl border-2 text-[16px] font-semibold ${
              choice === l.key
                ? "border-[#1F7059] bg-[#1F7059] text-white"
                : "border-[#CFC6B4] bg-white text-[#0F2A24]"
            }`}
          >
            {l.label}
          </button>
        ))}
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

// Display only — answers are kept in this component's memory and are not saved anywhere.
function FeedbackBlock({ items }) {
  const [vals, setVals] = useState({});
  const [texts, setTexts] = useState({});
  return (
    <div className="flex flex-col gap-3">
      <span className="text-[17px] font-bold text-[#B3500F]">Feedback</span>
      {items.map((it, i) => (
        <div key={i} className="flex flex-col gap-2.5 rounded-[14px] bg-white p-[18px]">
          {it.section && <span className="text-[12px] font-bold tracking-[0.12em] text-[#B3500F]">{it.section}</span>}
          <span className="text-[16px] font-medium text-[#1C2A26]">{it.q}</span>
          {it.scale && <span className="text-[13px] text-[#5F675F]">{it.scale}</span>}
          {it.slider && (
            <div className="flex items-center gap-3">
              <input
                type="range" min="1" max="10" step="1"
                value={vals[i] ?? 5}
                onChange={(e) => setVals((v) => ({ ...v, [i]: Number(e.target.value) }))}
                className="h-2 w-full cursor-pointer accent-[#1F7059]"
                aria-label={it.q}
              />
              <span className="w-10 text-right text-[15px] font-bold text-[#1F7059]">{vals[i] ?? "—"}</span>
            </div>
          )}
          {(it.follow || it.textOnly) && (
            <>
              {it.follow && <span className="text-[14px] text-[#5F675F]">{it.follow}</span>}
              <textarea
                rows={it.textOnly ? 3 : 2}
                value={texts[i] || ""}
                onChange={(e) => setTexts((t) => ({ ...t, [i]: e.target.value }))}
                className="w-full rounded-[10px] border border-[#D9CFBC] bg-white p-3 text-[15px] text-[#1C2A26]"
                aria-label={it.follow || it.q}
              />
            </>
          )}
        </div>
      ))}
    </div>
  );
}

function Row({ item, isOpen, onToggle, choice, onChoose, rated }) {
  return (
    <div className={`overflow-hidden rounded-2xl border-2 bg-[#FDFBF7] ${isOpen ? "border-[#E27A2B]" : "border-transparent"}`}>
      <button
        type="button"
        onClick={onToggle}
        className="flex min-h-[64px] w-full items-center justify-between gap-4 bg-transparent px-6 py-[22px] text-left"
      >
        <span className="min-w-0 text-[21px] font-bold text-[#0F2A24]">{item.title}</span>
        <span className="flex flex-shrink-0 items-center gap-6">
          {item.scores && (
            <>
              <ScoreBlock label="AI score" value={item.scores.ai} />
              <ScoreBlock label="Community score" value={item.scores.community} />
            </>
          )}
          <span className="text-[14px] text-[#5F675F]">{isOpen ? "Close ▴" : "Open ▾"}</span>
        </span>
      </button>

      {isOpen && (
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

          {item.feedback && <FeedbackBlock items={item.feedback} />}

          {item.rateable && <InterestButtons ideaId={item.id} choice={choice} onChoose={onChoose} />}
        </div>
      )}
    </div>
  );
}

export default function ArenaPage() {
  const [tab, setTab] = useState("bank");
  const [filter, setFilter] = useState("all");
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [userId, setUserId] = useState(null);
  const [choices, setChoices] = useState({});
  const [saveError, setSaveError] = useState("");
  const [openId, setOpenId] = useState(undefined); // undefined = first row open, as in the mockup

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: rows, error } = await supabase
          .from("opp_ideas")
          .select("id, title, source, need, opportunity, created_at, sort_order")
          .order("sort_order", { ascending: true });
        if (error) throw error;
        if (cancelled) return;
        setIdeas(rows || []);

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

  const bankItems = useMemo(
    () =>
      ideas.map((r) => ({
        id: r.id,
        kind: kindOfSource(r.source),
        title: r.title,
        tag: r.source,
        published: formatPublished(r.created_at),
        need: r.need,
        oppLabel: "THE OPPORTUNITY",
        opp: r.opportunity,
        rateable: true,
      })),
    [ideas]
  );

  const items = (tab === "bank" ? bankItems : DEALSENSE_ROWS).filter(
    (it) => filter === "all" || it.kind === filter
  );
  const effectiveOpen = openId === undefined ? items[0]?.id : openId;

  const choose = async (ideaId, level) => {
    setSaveError("");
    const previous = choices[ideaId];
    setChoices((c) => ({ ...c, [ideaId]: level })); // shown at once
    const isStatic = DEALSENSE_ROWS.some((r) => r.id === ideaId);
    if (!userId || isStatic) return; // signed-out visitor or a sample row: shown on screen only, nothing saved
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

  const tabClass = (active) =>
    `rounded-[10px] px-6 py-3 text-[17px] font-semibold ${active ? "bg-white text-[#1F7059]" : "text-[#5F675F]"}`;

  return (
    <div className="min-h-full w-full bg-[#F3ECDF] text-[#0F2A24]">
      <div className="mx-auto grid max-w-[1320px] gap-8 px-6 pb-16 pt-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left: the arena */}
        <div className="flex min-w-0 flex-col gap-[22px]">
          <div className="flex flex-col gap-2">
            <h1 className="m-0 text-[44px] font-extrabold leading-[1.1] tracking-[-0.02em]">Opportunities</h1>
            <p className="m-0 text-[18px] text-[#5F675F]">Business opportunities shaped by the entrepreneurial community.</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-1.5 rounded-[14px] bg-[#E9E0D0] p-1.5">
              <button type="button" className={tabClass(tab === "bank")} onClick={() => { setTab("bank"); setOpenId(undefined); }}>Bank</button>
              <button type="button" className={tabClass(tab === "second")} onClick={() => { setTab("second"); setOpenId(undefined); }}>[second tab]</button>
            </div>
            <FilterButton value={filter} onChange={(k) => { setFilter(k); setOpenId(undefined); }} />
          </div>

          {tab === "bank" && loading && <p className="text-[16px] text-[#5F675F]">Loading…</p>}
          {tab === "bank" && loadError && <p className="text-[16px] text-red-700">{loadError}</p>}
          {saveError && <p className="text-[16px] text-red-700">{saveError}</p>}

          <div className="flex flex-col gap-3">
            {items.map((it) => (
              <Row
                key={it.id}
                item={it}
                isOpen={effectiveOpen === it.id}
                onToggle={() => setOpenId(effectiveOpen === it.id ? null : it.id)}
                choice={choices[it.id]}
                onChoose={choose}
              />
            ))}
            {!loading && !loadError && items.length === 0 && (
              <p className="text-[16px] text-[#5F675F]">Nothing here yet.</p>
            )}
          </div>
        </div>

        {/* Right: space reserved for more information (content not decided yet) */}
        <aside className="hidden lg:block">
          <div className="sticky top-6 flex min-h-[320px] items-start rounded-2xl border-2 border-dashed border-[#CFC6B4] p-5">
            <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#8A8F86]">Reserved for more information</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
