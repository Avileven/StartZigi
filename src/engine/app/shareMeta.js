// StartZig Language - what a shared demo's card shows (25.12)
// Target path in the project: src/engine/app/shareMeta.js
// The app's name, its hero line and its colours, taken from the demo as the owner edited it.
import { brandOf } from "./skin.js";
import { getDesign } from "../library/designs.js";

const one = (x) => String(x || "").replace(/\s+/g, " ").trim();

export function shareMeta(demo) {
  const t = demo.texts || {};
  const b = brandOf(demo) || {};
  const c = getDesign(demo.blueprint.design).c;
  return {
    app: t["app.name"] || demo.blueprint.names.app,
    tagline: one([t["hero.title"] || b.headline, t["hero.accent"] || b.accent].filter(Boolean).join(" ")),
    subtitle: one(t["hero.subtitle"] || b.subline || ""),
    look: { hero: c.hero, heroInk: c.heroInk, heroAccent: c.heroAccent, primary: c.primary, primaryInk: c.primaryInk },
  };
}
