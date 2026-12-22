// @ts-check
// StartZig Language - Design themes v0.3 (ids only)
// Created: 2026-12-22
// Target path in the project: src/engine/library/designs.js
//
// Approved 22.12: 10 design themes, swapped without AI. Only in the language plan for now:
// here are the ids so a Blueprint can name one (rule B001). Colors, fonts and shapes are NOT built yet (built: false).
// Names and moods are a proposal by Claude, not approved.

export const DESIGNS = [
  { id: 'design.clean', name: 'Clean', mood: 'white, calm, one accent color', built: false },
  { id: 'design.warm', name: 'Warm', mood: 'soft warm tones, rounded', built: false },
  { id: 'design.bold', name: 'Bold', mood: 'strong color, big type', built: false },
  { id: 'design.calm', name: 'Calm', mood: 'pastel, airy, health and wellbeing', built: false },
  { id: 'design.playful', name: 'Playful', mood: 'bright, fun, kids and games', built: false },
  { id: 'design.elegant', name: 'Elegant', mood: 'dark text, serif, premium', built: false },
  { id: 'design.tech', name: 'Tech', mood: 'dark mode, sharp, tools and AI', built: false },
  { id: 'design.nature', name: 'Nature', mood: 'greens and earth, outdoors', built: false },
  { id: 'design.night', name: 'Night', mood: 'deep dark, neon accent, media', built: false },
  { id: 'design.paper', name: 'Paper', mood: 'off-white, editorial, reading', built: false },
];

const IDS = new Set(DESIGNS.map((d) => d.id));
/** @param {string} id */
export const isDesign = (id) => IDS.has(id);
