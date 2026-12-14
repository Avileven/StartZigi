// ============================================================
// FILE DESTINATION: app/arena/[slug]/VentureClient.jsx  (NEW file)
//
// The page of one venture: open to everyone. Shows the venture in full (need, product, key features, pricing,
// AI score, Community score) and the INSIGHTS questions. Registered people answer; guests are asked to register
// and come back to this same page. A box with the link of the page, to copy.
// ============================================================
"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  AuthBar, BrandHeader, DomainChip, ModelChip, InsightsBlock, ScoreBlock, VentureBody, ShareLine,
  formatPublished, kindOfSource,
} from "../arenaParts";

export default function VentureClient({ slug }) {
  const [state, setState] = useState("loading"); // loading | ready | missing | error
  const [row, setRow] = useState(null);
  const [userId, setUserId] = useState(null);
  const [userName, setUserName] = useState("");
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("opp_accelerator")
          .select("id, slug, title, field, model, source, published_at, need, opportunity, features, pricing, ai_score, community_score")
          .eq("slug", slug)
          .maybeSingle();
        if (error) throw error;
        if (cancelled) return;
        if (!data) { setState("missing"); return; }
        setRow(data);
        const { data: auth } = await supabase.auth.getUser();
        const uid = auth?.user?.id || null;
        if (cancelled) return;
        setUserId(uid);
        setUserName(auth?.user?.user_metadata?.username || auth?.user?.email || "");
        if (uid) {
          const { data: mine, error: mineError } = await supabase
            .from("opp_insights")
            .select("features_score, features_text, model_score, suggestion_text")
            .eq("accelerator_id", data.id)
            .eq("user_id", uid)
            .maybeSingle();
          if (mineError) console.error("Insights could not be read:", mineError);
          else if (!cancelled) setSaved(mine || null);
        }
        if (!cancelled) setState("ready");
      } catch (e) {
        console.error("Venture page load failed:", e);
        if (!cancelled) setState("error");
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  const saveInsights = async (accId, answers) => {
    if (!userId) return "Register to share your insights.";
    const next = { accelerator_id: accId, user_id: userId, ...answers, updated_at: new Date().toISOString() };
    const { error } = await supabase.from("opp_insights").upsert(next, { onConflict: "accelerator_id,user_id" });
    if (error) {
      console.error("Insights save failed:", error);
      return "Your insights could not be saved. Please try again.";
    }
    setSaved(next);
    return "";
  };

  const here = `/arena/${slug}`;
  const item =
    row && {
      id: row.id,
      kind: kindOfSource(row.source),
      tag: row.source,
      published: formatPublished(row.published_at),
      need: row.need,
      oppLabel: "THE PRODUCT",
      opp: row.opportunity,
      features: Array.isArray(row.features) ? row.features : [],
      pricing: Array.isArray(row.pricing) ? row.pricing : [],
    };

  return (
    <div className="min-h-screen w-full bg-[#F3ECDF] text-[#0F2A24]">
      <div className="mx-auto flex max-w-[900px] flex-col gap-6 px-6 pb-16 pt-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <BrandHeader />
          <AuthBar ready={state !== "loading"} userId={userId} userName={userName} nextPath={here} />
        </div>

        <a href="/arena" className="w-fit text-[15px] font-semibold text-[#1F7059] underline">← All opportunities</a>

        {state === "loading" && <p className="text-[16px] text-[#5F675F]">Loading…</p>}
        {state === "error" && <p className="text-[16px] text-red-700">Could not load this page. Please try again later.</p>}
        {state === "missing" && <p className="text-[16px] text-[#5F675F]">This venture was not found.</p>}

        {state === "ready" && row && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-3">
                <h1 className="m-0 text-[40px] font-extrabold leading-[1.1] tracking-[-0.02em]">{row.title}</h1>
                <span className="flex flex-wrap gap-1.5"><DomainChip field={row.field} /><ModelChip model={row.model} /></span>
              </div>
              <span className="flex items-center gap-6">
                <ScoreBlock label="AI score" value={row.ai_score} />
                <ScoreBlock label="Community score" value={row.community_score} />
              </span>
            </div>

            <div className="flex flex-col gap-4 rounded-2xl bg-[#FDFBF7] p-6">
              <div className="flex flex-wrap items-center gap-2.5 text-[14px] text-[#5F675F]">
                <span className={`rounded-full px-3 py-[5px] font-semibold ${item.kind === "ai" ? "bg-[#E3F0EA] text-[#1F7059]" : "bg-[#FCE9D8] text-[#9A4309]"}`}>{item.tag}</span>
                {item.published && <span>Published {item.published}</span>}
              </div>
              <VentureBody item={item} />
              <InsightsBlock key={row.id} accId={row.id} signedIn={!!userId} saved={saved} onSave={saveInsights} nextPath={here} />
              <ShareLine slug={slug} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
