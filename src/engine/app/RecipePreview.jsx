"use client";
// StartZig Language - Preview of one feature recipe
// Created: 2026-12-24
// Target path in the project: src/engine/app/RecipePreview.jsx
//
// Used by the founder's page /lab/features: shows the tab a feature request built, working, inside a small demo
// of the app it was asked for. Changes made here are not saved anywhere.

import { useMemo, useState } from "react";
import DemoApp from "./DemoApp";
import { newDemo, tools } from "./runtime.js";
import { validateBlueprint } from "../compose/blueprint.js";
import { applyRecipe } from "../compose/recipe.js";
import { levelOf } from "../library/library.js";

/** A small demo that holds only the recipe's tab. @param {any} recipe @param {string} app @param {string} base */
export function demoForRecipe(recipe, app, base) {
  // a recipe with people in it is shown in a team demo, so it has more than one person
  const people = recipe.entity.fields.some((f) => f.type === "person");
  const b = people ? "team" : ["personal", "team", "community", "ai"].includes(base) ? base : "personal";
  const { blueprint, log } = validateBlueprint({ base: b, names: { app: app || "Preview" }, entities: [], pages: "base", features: [] });
  const demo = newDemo({ blueprint, log, parts: [] });
  applyRecipe(demo, recipe);
  return demo;
}

export default function RecipePreview({ recipe, app = "", base = "personal" }) {
  const [demo, setDemo] = useState(() => demoForRecipe(recipe, app, base));
  const page = (demo.custom || [])[0] ? `custom_${demo.custom[0].id.slice(2)}` : "";
  const mutate = (fn) => { const next = JSON.parse(JSON.stringify(demo)); const out = fn(next); setDemo(next); return out; };
  const ctx = useMemo(() => ({
    demo, data: demo.data, mode: "try", side: "customer", meId: demo.data.me.customer, has: (id) => demo.parts.includes(id), levelOf: (id) => levelOf(id, demo.base),
    act: (fn) => mutate((x) => fn(x.data, tools(x, "customer"))), ask: null, focus: { link: { page }, n: 1 }, flash: null,
    saved: () => {}, setText: () => {}, setImage: () => {}, setOptions: () => {}, removePart: () => {}, setSide: () => {},
  }), [demo]); // eslint-disable-line react-hooks/exhaustive-deps
  return <DemoApp ctx={ctx} />;
}
