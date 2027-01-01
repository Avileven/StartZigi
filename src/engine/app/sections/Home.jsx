"use client";
// StartZig Demo Lab - the demo's home page (the product's website)
// Changed: 2027-01-01: marketplace steps follow how a deal happens (pay / request / messages).
// Changed: 2027-01-01: a peek card with a picture is the photo itself (round corners, no box).
// Changed: 2026-12-31: under each quote, the record it is about, also when the AI wrote a category (matchRecord).
// Changed: 2026-12-30: in Edit mode each feature, step, peek card and quote has an X that removes it from the home page
//   (with Undo; never the last one).
// Changed 2026-12-30 (later): peek cards show a picture only if the person added one; otherwise a small topic icon.
// Created: 2026-12-29
// Target path in the project: src/engine/app/sections/Home.jsx
//
// Founder, 29.12: "it opens straight on the dashboard, there is no home page". Every demo now opens on a home page,
// like a product's website: the banner, what you can do, how it works, a look inside, what people say, prices,
// questions (the f.faq feature: in by default, can be removed, editable) and a last call. No prices (founder, 29.12). "Get started" goes into the app. Everything comes from what the first build already
// wrote (brand, pricing, FAQ, quotes, the app's records), so it costs no AI. Every text is editable (double-click),
// every picture can be swapped from the library.

import { ArrowRight, Quote, Sparkles, Search, CalendarDays, Bell, MessageCircle, Heart, Star, CreditCard, BarChart3, Users, Wand2, Tag, Image as ImageIcon, Clock, ShieldCheck, LayoutGrid, Zap } from "lucide-react";
import { useEffect, useRef } from "react";
import { TopicIcon, hasPicture, RemoveX, isHidden, Img, Text, useDemo } from "../kit";
import Hero from "./Hero";
import { FaqList } from "./Site.jsx";
import { mainEntity, pagesFor, titleOf as recTitle, matchRecord } from "../runtime.js";
import { getPart, blurbOf, isModule, levelOf } from "../../library/library.js";

const PART_ICON = {
  "f.search": Search, "f.calendar": CalendarDays, "f.notifications": Bell, "f.messages": MessageCircle, "f.favorites": Heart,
  "f.reviews": Star, "f.payment": CreditCard, "f.stats": BarChart3, "f.community": Users, "f.generate": Wand2, "f.categories": Tag,
  "f.images": ImageIcon, "f.reminders": Clock, "f.approval": ShieldCheck, "f.subscriptions": CreditCard, "f.order": LayoutGrid,
};

/** Three steps, by the kind of product, with the app's own words. */
// 1.1.2027: on a marketplace, the steps follow how a deal happens (the question asked while building)
const DEAL_STEPS = {
  pay: (many) => [["Find", `Browse ${many} and pick the one that fits you.`], ["Book and pay", "Pick your dates and pay in the app. The other side is paid automatically."], ["Enjoy", "Get it done, then leave a review for the next person."]],
  request: (many) => [["Find", `Browse ${many} and pick the one that fits you.`], ["Send a request", "Ask for your dates with a short note. The owner approves it."], ["Meet and settle", "Agree where to meet and settle the payment directly."]],
  messages: (many) => [["Browse", `See all the ${many} and what each one offers.`], ["Message", "Write to the owner and ask anything."], ["Arrange it yourselves", "Agree on the details, the time and the payment between you."]],
};
function stepsOf(bp, deal) {
  if (bp.base === "base.marketplace" && DEAL_STEPS[deal]) { const e0 = mainEntity(bp) || { plural: "items" }; return DEAL_STEPS[deal](String(e0.plural || "items").toLowerCase()); }
  const e = mainEntity(bp) || { name: "item", plural: "items" };
  const one = String(e.name).toLowerCase(), many = String(e.plural || `${e.name}s`).toLowerCase();
  const result = (bp.ai && bp.ai.resultName) || "result";
  const S = {
    "base.marketplace": [["Find", `Browse ${many} and pick the one that fits you.`], ["Book", "Book or order in a few taps, with everything in one place."], ["Enjoy", "Get it done, then leave a review for the next person."]],
    "base.team": [["Invite your team", "Bring everyone in, in under a minute."], [`Add ${many}`, `Put every ${one} in one shared place.`], ["Track progress", "See what is moving and what needs you."]],
    "base.community": [["Join", "Make a profile in seconds."], ["Post and talk", "Share, comment and vote on what matters."], ["Follow", "Keep up with the people you like."]],
    "base.ai": [["Add your input", "Type, paste or upload what you have."], ["Let the AI work", "It does the heavy lifting in seconds."], [`Get your ${String(result).toLowerCase()}`, "Use it, change it, or run it again."]],
    "base.program": [["Start the path", "Pick your goal and begin with a short first step."], ["A little every day", "Short daily steps and check-ins keep you going."], ["See your progress", "Streaks, badges and how far you have come."]],
    "base.personal": [[`Add your first ${one}`, "It takes less than a minute."], ["Keep it up to date", "Small updates, whenever it suits you."], ["See the picture", "Trends and progress, at a glance."]],
    "base.data": [["Connect your data", "Plug in your sources once."], ["Watch it live", "Numbers and charts that update by themselves."], ["Act on alerts", "Know the moment something changes."]],
    "base.publication": [["Read", "Start with the free posts."], ["Subscribe", "Get every new post in your inbox."], ["Join in", "Comment and talk with other readers."]],
    "base.automation": [["Connect your apps", "Pick the tools you already use."], ["Set a rule", "When this happens, do that."], ["It runs by itself", "Save hours every week."]],
    "base.devtool": [["Get a key", "Sign up and get your API key."], ["Call the API", "One request from your code."], ["Watch usage", "Logs and numbers in your dashboard."]],
    "base.widget": [["Add one line", "Paste a short code into your site."], ["Make it yours", "Colors, text and timing."], ["Watch the results", "See who saw it and who clicked."]],
  };
  return S[bp.base] || S["base.personal"];
}

function Band({ children, className = "", tint = false, ...rest }) {
  return <section className={"px-5 md:px-10 py-12 md:py-16 " + (tint ? "bg-zinc-50 " : "bg-white ") + className} {...rest}>{children}</section>;
}
function Title({ eyebrow, p, d, center = true }) {
  return (
    <div className={"mb-8 " + (center ? "text-center" : "")}>
      {eyebrow && <div className="sz-eyebrow text-xs font-semibold uppercase tracking-wider mb-2"><Text as="span" p={`${p}.eyebrow`} d={eyebrow} dbl /></div>}
      <h2 className="sz-display text-3xl md:text-4xl font-extrabold tracking-tight"><Text as="span" p={p} d={d} dbl /></h2>
    </div>
  );
}

export default function Home() {
  const c = useDemo();
  const bp = c.bp;
  const e = mainEntity(bp);
  const pages = pagesFor(c.demo, "customer");
  const enter = () => { const first = pages[0]; c.go(first ? { page: first.id } : { page: "" }); };
  const recs = e ? ((c.data.records || {})[e.id] || []).slice(0, 3) : [];
  // what the idea added first (advanced parts), then the template's own; never the plumbing (profiles, catalog, records)
  const usable = (c.demo.parts || []).filter((id) => !isModule(id) && getPart(id) && !["f.items", "f.profiles", "f.catalog", "f.faq"].includes(id));
  const parts = [...usable.filter((id) => levelOf(id, c.demo.base) === "advanced"), ...usable.filter((id) => levelOf(id, c.demo.base) !== "advanced")].slice(0, 6);
  // 30.12: what was removed in Edit mode is not shown
  const shownParts = parts.filter((id) => !isHidden(c, `home.feat.${id}`));
  const steps = stepsOf(bp, c.demo && c.demo.deal).map(([t, d], i) => [t, d, i]).filter(([, , i]) => !isHidden(c, `home.step.${i}`));
  const peek = recs.filter((r) => !isHidden(c, `home.peek.${r.id}`));
  // 31.12: under each quote, the record it is about (also when the AI wrote a category or part of the name)
  const allRecs = e ? ((c.data.records || {})[e.id] || []) : [];
  const usedQ = new Set();
  const quotes = (bp.community || []).filter((q) => q && q.text).slice(0, 3).map((q, i) => {
    const r = q.about ? matchRecord(q.about, allRecs, (x) => recTitle(e, x), e, usedQ) : null;
    if (r) usedQ.add(r.id);
    return { ...q, about: r ? recTitle(e, r) : q.about, i };
  }).filter((q) => !isHidden(c, `home.q.${q.i}`));
  const hasFaq = !c.has || c.has("f.faq");
  const faqRef = useRef(null);
  // the footer's "FAQ" (and adding the feature) brings you here, at the questions
  useEffect(() => { if (c.nav && c.nav.at === "faq" && faqRef.current && faqRef.current.scrollIntoView) faqRef.current.scrollIntoView({ behavior: "smooth", block: "start" }); }, [c.nav]);
  const app = c.demo.texts["app.name"] || bp.names.app;
  const titleOf = (r) => recTitle(e, r);
  const subOf = (r) => { const f = e && (e.fields || []).filter((x) => x.type === "text" || x.type === "choice")[1]; return (f && r[f.id]) || ""; };

  return (
    <div className="-mx-4 md:-mx-6 -mt-4 md:-mt-6 -mb-4 md:-mb-6" data-home>
      <div className="px-4 md:px-6 pt-4 md:pt-6 bg-white"><Hero onCta={enter} /></div>

      {shownParts.length > 0 && (
        <Band data-home-features>
          <Title eyebrow="Features" p="home.features" d={`Everything you need in ${app}`} />
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {shownParts.map((id, i) => { const I = PART_ICON[id] || [Sparkles, Zap, Star][i % 3]; return (
              <div key={id} className="relative rounded-2xl border border-zinc-200 bg-white p-5" data-home-feat={id}>
                <RemoveX k={`home.feat.${id}`} count={shownParts.length} />
                <span className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: "var(--primary)", color: "var(--primaryInk)" }}><I size={18} /></span>
                <div className="font-bold"><Text p={`home.feat.${id}`} d={getPart(id).name} dbl /></div>
                <div className="text-sm text-zinc-500 mt-1"><Text p={`home.featb.${id}`} d={blurbOf(id, c.demo.base) || ""} dbl /></div>
              </div>
            ); })}
          </div>
        </Band>
      )}

      <Band tint data-home-how>
        <Title eyebrow="How it works" p="home.how" d="Up and running in three steps" />
        <div className={"grid gap-6 max-w-5xl mx-auto " + (steps.length === 3 ? "grid-cols-3" : steps.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
          {steps.map(([t, d, i]) => (
            <div key={i} className="relative text-center" data-home-step={i}>
              <RemoveX k={`home.step.${i}`} count={steps.length} className="!top-0 !right-0" />
              <div className="w-12 h-12 mx-auto rounded-full flex items-center justify-center text-lg font-extrabold mb-3" style={{ background: "var(--primary)", color: "var(--primaryInk)" }}>{steps.findIndex((x) => x[2] === i) + 1}</div>
              <div className="font-bold text-lg"><Text p={`home.step.${i}`} d={t} dbl /></div>
              <div className="text-sm text-zinc-500 mt-1"><Text p={`home.stepb.${i}`} d={d} dbl /></div>
            </div>
          ))}
        </div>
      </Band>

      {peek.length > 0 && (
        <Band data-home-peek>
          <Title eyebrow="Take a look" p="home.peek" d={`Inside ${app}`} />
          <div className="grid grid-cols-3 gap-4 max-w-5xl mx-auto">
            {peek.map((r, i) => (
              <div key={r.id} className="relative" data-home-peekcard={r.id}>
              <RemoveX k={`home.peek.${r.id}`} count={peek.length} />
              {hasPicture(c, `rec.${r.id}`) ? (
                // 1.1.2027: with a picture, the photo is the card (round corners, no box); the name and details under it
                <button type="button" onClick={enter} className="w-full text-left group/peek" data-peek-photo>
                  <div className="rounded-[22px] overflow-hidden"><Img k={`rec.${r.id}`} word={e.name} n={i} className="aspect-[4/3] w-full transition-transform duration-500 group-hover/peek:scale-[1.03]" /></div>
                  <div className="pt-3 px-0.5"><div className="sz-display font-bold truncate">{titleOf(r)}</div>{subOf(r) && <div className="text-xs text-zinc-500 truncate mt-0.5">{subOf(r)}</div>}</div>
                </button>
              ) : (
                <button type="button" onClick={enter} className="w-full h-full text-left rounded-2xl border border-zinc-200 bg-white overflow-hidden hover:shadow-md transition-shadow">
                  <div className="px-4 pt-4"><TopicIcon words={[titleOf(r), e.name]} className="w-10 h-10" /></div>
                  <div className="p-4"><div className="font-bold truncate">{titleOf(r)}</div>{subOf(r) && <div className="text-sm text-zinc-500 truncate">{subOf(r)}</div>}</div>
                </button>
              )}
              </div>
            ))}
          </div>
          <div className="text-center mt-6"><button type="button" onClick={enter} className="inline-flex items-center gap-2 font-semibold hover:underline"><Text as="span" p="home.peek.all" d={`See all ${String(e.plural || "").toLowerCase()}`} dbl /><ArrowRight size={16} /></button></div>
        </Band>
      )}

      {quotes.length > 0 && (
        <Band tint data-home-quotes>
          <Title eyebrow="What people say" p="home.quotes" d="Loved by early users" />
          <div className="grid grid-cols-3 gap-4 max-w-5xl mx-auto">
            {quotes.map((q) => { const i = q.i; return (
              <figure key={i} className="relative rounded-2xl bg-white border border-zinc-200 p-5 flex flex-col" data-home-quote={i}>
                <RemoveX k={`home.q.${i}`} count={quotes.length} />
                <Quote size={20} className="text-zinc-300 mb-2" />
                <blockquote className="text-sm leading-relaxed flex-1"><Text p={`home.q.${i}`} d={q.text} dbl /></blockquote>
                <figcaption className="flex items-center gap-3 mt-4">
                  <Img k={`home.qp.${i}`} word="portrait" n={i + 3} round className="w-9 h-9 shrink-0" />
                  <span className="text-xs text-zinc-500 min-w-0 truncate"><Text p={`home.qa.${i}`} d={q.about || "Early user"} dbl /></span>
                </figcaption>
              </figure>
            ); })}
          </div>
        </Band>
      )}

      {hasFaq && (
        <section ref={faqRef} className="px-5 md:px-10 py-12 md:py-16 bg-zinc-50" data-home-faq>
          <Title eyebrow="FAQ" p="home.faq" d="Questions, answered" />
          <div className="max-w-3xl mx-auto"><FaqList /></div>
        </section>
      )}

      <section className="px-5 md:px-10 py-14 text-center" style={{ background: "var(--primary)", color: "var(--primaryInk)" }} data-home-cta>
        <h2 className="sz-display text-3xl md:text-4xl font-extrabold tracking-tight"><Text as="span" p="home.final" d={`Ready to try ${app}?`} dbl /></h2>
        <p className="mt-2 opacity-80"><Text as="span" p="home.final.sub" d="Start free. No card needed." dbl /></p>
        <button type="button" onClick={enter} className="mt-6 inline-flex items-center gap-2 h-12 px-6 rounded-xl font-semibold bg-white text-zinc-900" data-home-start>
          <Text as="span" p="home.final.cta" d="Get started" dbl /><ArrowRight size={18} />
        </button>
      </section>
    </div>
  );
}
