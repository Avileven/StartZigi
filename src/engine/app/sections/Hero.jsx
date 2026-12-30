"use client";
// StartZig Language - Hero section v0.4 (the top banner)
// Changed 2026-12-30: in Edit mode each highlight under the hero has an X that removes it (with Undo; never the last one).
// Changed 2026-12-30 (later): minimal look: no picture unless the person adds one (Add picture in Edit mode); the hero is then text only.
// Created: 2026-12-22. Changed 2026-12-22 evening: five layouts, one per design, with the brand words
// Changed 2026-12-27: in a marketplace, a second button "Join as a <the other role>" shows the demo from that side.
// Changed 2026-12-29: on the home page the button goes into the app (onCta).
// Changed 2026-12-28: the split picture is marked (data-hero-img) so a phone puts it under the text.
// Target path in the project: src/engine/app/sections/Hero.jsx
//
// Every word is editable in place (Edit mode). The button takes the person to the main list of the page.
// After the banner: a strip of four highlights.

import { ArrowRight, Sparkles, MapPin, Users, Star, Heart, Zap, ShieldCheck, Clock } from "lucide-react";
import { AddPicture, hasPicture, Img, Text, useDemo, RemoveX, isHidden } from "../kit";
import { mainEntity, sidesOf, roleName } from "../runtime.js";
import { brandOf } from "../skin.js";
import { getDesign } from "../../library/designs.js";

const ICONS = [MapPin, Users, Sparkles, Star, Heart, Zap, ShieldCheck, Clock];
const pickIcon = (t, i) => {
  const s = t.toLowerCase();
  if (/place|local|near|city|hosted|map/.test(s)) return MapPin;
  if (/group|people|team|together|member|community/.test(s)) return Users;
  if (/review|rated|star|best/.test(s)) return Star;
  if (/secure|safe|pay|trust/.test(s)) return ShieldCheck;
  if (/fast|instant|quick|ai|smart/.test(s)) return Zap;
  if (/time|date|remind|never/.test(s)) return Clock;
  if (/love|favorite|care/.test(s)) return Heart;
  return ICONS[i % ICONS.length];
};

export default function Hero({ onCta } = {}) {
  const c = useDemo();
  const D = getDesign(c.bp.design);
  const b = brandOf(c.demo);
  // 30.12: a highlight removed in Edit mode is not shown
  const hls = b.highlights.map((h, i) => [h, i]).filter(([, i]) => !isHidden(c, `hero.hl.${i}`));
  const cols = ["grid-cols-1", "grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-4"][Math.min(hls.length, 4)];
  const e = mainEntity(c.bp);
  const go = onCta || (() => { const el = document.querySelector("[data-after-hero]"); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" }); });
  const eyebrow = <Text as="span" p="hero.eyebrow" d={b.eyebrow} />;
  const title = (cls, accentCls) => (
    <h1 className={"sz-display leading-[1.02] " + cls} style={{ fontWeight: D.id === "design.editorial" ? 400 : 800 }}>
      <Text as="span" p="hero.title" d={b.headline} />
      {b.accent && <><br /><span className={accentCls} style={{ color: "var(--heroAccent)", fontStyle: D.italic ? "italic" : "normal" }}><Text as="span" p="hero.accent" d={b.accent} /></span></>}
    </h1>
  );
  const sub = (cls = "") => <p className={"mt-4 max-w-md opacity-90 " + cls}><Text as="span" p="hero.subtitle" d={b.subline} /></p>;
  // 27.12: in a marketplace the other side joins from here ("Join as a Manufacturer"): it shows the demo from their side
  const other = c.bp.base === "base.marketplace" && sidesOf(c.bp).length > 1 && c.switchTo ? roleName(c.bp, "provider") : "";
  const cta = (cls = "") => (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button type="button" onClick={go} className={"mt-6 inline-flex items-center gap-2 h-12 px-6 font-semibold " + cls} style={{ background: "var(--primary)", color: "var(--primaryInk)", borderRadius: "var(--rb)" }}>
        <Text as="span" p="hero.cta" d={b.cta} /><ArrowRight size={18} />
      </button>
      {other && (
        <button type="button" data-join-other onClick={() => c.switchTo("provider", {})} className="mt-6 inline-flex items-center gap-2 h-12 px-5 font-semibold border-2" style={{ borderColor: "currentColor", borderRadius: "var(--rb)" }}>
          <Text as="span" p="hero.join" d={`Join as a ${other}`} dbl />
        </button>
      )}
    </span>
  );
  const strip = (
    <div className={"sz-strip grid " + cols + " border-y mb-8 -mx-6"} data-strip>
      {hls.map(([h, i]) => { const I = pickIcon(h, i); return <div key={i} className="relative flex items-center justify-center gap-2 py-3 text-sm font-semibold" data-hl={i}><RemoveX k={`hero.hl.${i}`} count={hls.length} className="!top-1/2 !-translate-y-1/2 !right-1 !w-6 !h-6" /><I size={17} /><Text as="span" p={`hero.hl.${i}`} d={h} /></div>; })}
    </div>
  );
  // 30.12 (founder): minimal look. A picture only if the person added one; otherwise the hero is text only.
  const pic = hasPicture(c, "hero");
  const img = (cls) => <Img k="hero" word={e.name} n={0} className={cls} />;
  const add = !pic && <div className="absolute top-3 right-3 z-20"><AddPicture k="hero" word={e.name} /></div>;

  let banner;
  if (D.hero === "split") {
    banner = (
      <div className="relative -mx-6 -mt-6 mb-0 overflow-hidden" style={{ background: "var(--hero)", color: "var(--heroInk)", minHeight: pic ? 400 : 0 }}>
        {pic && <div className="absolute inset-y-0 right-0 w-[58%]" data-hero-img>{img("absolute inset-0")}<div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(90deg, var(--hero) 0%, rgba(0,0,0,0) 45%)" }} /></div>}
        {add}
        <div className={"relative z-10 px-10 py-14 " + (pic ? "max-w-xl" : "max-w-3xl")}>
          <span className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold tracking-[0.16em] uppercase" style={{ borderColor: "var(--heroAccent)", color: "var(--heroAccent)" }}><Sparkles size={13} />{eyebrow}</span>
          <div className="mt-6">{title("text-6xl")}</div>
          {sub("text-lg")}{cta()}
        </div>
      </div>
    );
  } else if (D.hero === "card") {
    banner = (
      <div className={"relative -mx-6 -mt-6 px-10 py-12 grid gap-10 items-center " + (pic ? "grid-cols-2" : "grid-cols-1")} style={{ background: "var(--hero)", color: "var(--heroInk)" }}>
        {add}
        <div>
          <div className="text-sm font-semibold" style={{ color: "var(--heroAccent)" }}>{eyebrow}</div>
          <div className="mt-3">{title("text-5xl")}</div>
          {sub()}{cta()}
        </div>
        {pic && <div className="rounded-lg overflow-hidden shadow-lg border border-white" data-hero-img>{img("h-72")}</div>}
      </div>
    );
  } else if (D.hero === "grid") {
    banner = (
      <div className="relative -mx-6 -mt-6 px-10 py-16 overflow-hidden border-b" style={{ background: "var(--hero)", color: "var(--heroInk)", borderColor: "var(--line)", backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)", backgroundSize: "44px 44px" }}>
        <div className="absolute -top-24 right-24 w-96 h-96 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(124,242,156,.28), transparent 65%)" }} />
        {add}
        <div className={"relative grid gap-10 items-center " + (pic ? "grid-cols-[1.2fr_1fr]" : "grid-cols-1")}>
          <div>
            <div className="text-xs" style={{ fontFamily: "var(--eyebrow)", color: "var(--heroAccent)" }}>{"// "}{eyebrow}</div>
            <div className="mt-4">{title("text-6xl tracking-tight")}</div>
            {sub()}{cta()}
          </div>
          {pic && <div className="border p-2" style={{ borderColor: "var(--line)", borderRadius: "var(--rc)" }} data-hero-img>{img("h-64")}</div>}
        </div>
      </div>
    );
  } else if (D.hero === "blob") {
    banner = (
      <div className="relative mb-6 px-10 py-12 overflow-hidden" style={{ background: "var(--hero)", color: "var(--heroInk)", borderRadius: "var(--rc)" }}>
        <div className="absolute right-4 -bottom-16 w-40 h-40 rounded-full pointer-events-none" style={{ background: "var(--heroAccent)", opacity: 0.9 }} />
        <div className="absolute right-[38%] -top-10 w-28 h-28 rounded-full pointer-events-none" style={{ background: "var(--primary)" }} />
        {add}
        <div className={"relative grid gap-8 items-center " + (pic ? "grid-cols-[1.3fr_1fr]" : "grid-cols-1")}>
          <div>
            <span className="inline-block rounded-full px-4 py-1 text-sm font-bold" style={{ background: "var(--heroAccent)", color: "var(--ink)" }}>{eyebrow}</span>
            <div className="mt-4">{title("text-6xl")}</div>
            {sub()}{cta("shadow-[0_5px_0_rgba(0,0,0,.18)]")}
          </div>
          {pic && <div className="w-72 h-72 rounded-full overflow-hidden border-8 justify-self-center" style={{ borderColor: "var(--heroAccent)" }} data-hero-img>{img("w-full h-full")}</div>}
        </div>
      </div>
    );
  } else {
    banner = (
      <div className="relative mb-6 pt-6">
        {add}
        <div className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: "var(--muted)" }}>{eyebrow}</div>
        <div className="mt-4">{title("text-8xl tracking-tighter")}</div>
        <div className="flex items-end justify-between gap-6">{sub("text-lg")}{cta()}</div>
        {pic && <div className="mt-8" data-hero-img>{img("h-80")}</div>}
      </div>
    );
  }
  return (
    <div data-hero={D.hero}>
      {banner}
      {D.hero === "split" || D.hero === "card" || D.hero === "grid" ? strip : <div className={"sz-strip grid " + cols + " border mb-8"} style={{ borderRadius: "var(--rc)" }} data-strip>{hls.map(([h, i]) => { const I = pickIcon(h, i); return <div key={i} className="relative flex items-center justify-center gap-2 py-3 text-sm font-semibold" data-hl={i}><RemoveX k={`hero.hl.${i}`} count={hls.length} className="!top-1/2 !-translate-y-1/2 !right-1 !w-6 !h-6" /><I size={17} /><Text as="span" p={`hero.hl.${i}`} d={h} /></div>; })}</div>}
      <div data-after-hero />
    </div>
  );
}

