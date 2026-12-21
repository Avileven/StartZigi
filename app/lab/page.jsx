// StartZig Language - Lab page v0.3
// Created: 2026-12-21
// Target path in the project: app/lab/page.jsx  ->  startzig.com/lab
"use client";
import Studio from "@/engine/app/Studio";
import { InvokeLLM } from "@/api/integrations";
import { interpretIdea } from "@/engine/interpret/interpret.js";
import { SITE_EXAMPLES } from "@/engine/interpret/examples.js";

export default function LabPage() {
  return <Studio interpret={(idea) => interpretIdea(InvokeLLM, idea)} examples={SITE_EXAMPLES} />;
}
