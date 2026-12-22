"use client";
// StartZig Language - Hero section v0.3 (the top banner)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Hero.jsx

import { Img, Text, useDemo } from "../kit";
import { mainEntity } from "../runtime.js";

export default function Hero() {
  const c = useDemo();
  const bp = c.bp;
  const e = mainEntity(bp);
  const market = bp.base === "base.marketplace";
  const app = c.demo.texts["app.name"] || bp.names.app;
  const title = market ? `Find your next ${e.name.toLowerCase()}` : `Welcome to ${app}`;
  const sub = market ? `${e.plural} from ${String(bp.names.roles[1] || "provider").toLowerCase()}s near you` : `Your ${e.plural.toLowerCase()}, all in one place`;
  return (
    <div className="relative h-48 rounded-2xl overflow-hidden mb-6">
      <Img k="hero" word={e.name} n={0} className="absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent pointer-events-none" />
      <div className="absolute left-8 top-10 text-white max-w-lg">
        <Text as="div" p="hero.title" d={title} className="text-3xl font-extrabold tracking-tight" />
        <Text as="div" p="hero.subtitle" d={sub} className="mt-2 opacity-90" />
      </div>
    </div>
  );
}
