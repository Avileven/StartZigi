// @ts-check
// StartZig Language - Designs v0.4
// Created: 2026-12-22. Changed 2026-12-22 evening: 5 full designs instead of 10 color themes (founder's decision)
// Target path in the project: src/engine/library/designs.js
//
// A design is a starting look that goes over the whole demo: colors, fonts, corners, the top of the app,
// the big banner, section titles, cards and buttons. It is a taste and a direction, not the final design.
// Swapped without AI: the content stays the same.
// he = the name in Hebrew, for the founder's documents only (the UI is in English).

export const DESIGNS = [
  {
    id: 'design.editorial', name: 'Editorial', he: 'חם', mood: 'warm and crafted: deep green and cream, big serif titles with an italic word',
    fonts: { display: "'DM Serif Display', Georgia, serif", body: "'Inter', system-ui, sans-serif", eyebrow: "'Inter', system-ui, sans-serif" },
    c: { bg: '#f7f3ea', surface: '#ffffff', soft: '#efe7d6', ink: '#17302a', muted: '#6b6457', line: '#e4dccb', primary: '#f0bd5e', primaryInk: '#17302a', strong: '#17302a', strongInk: '#f7f3ea', accent: '#a5532e', head: '#17302a', headInk: '#f7f3ea', hero: '#17302a', heroInk: '#f7f3ea', heroAccent: '#f0bd5e' },
    r: { card: '20px', btn: '9999px', chip: '9999px', x: '14px' }, hero: 'split', italic: true, upper: true, shadow: '0 1px 2px rgba(23,48,42,.06)',
  },
  {
    id: 'design.classic', name: 'Classic', he: 'שמרני', mood: 'calm and trusted: white, navy, small corners, tidy',
    fonts: { display: "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif", body: "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif", eyebrow: "'IBM Plex Sans', system-ui, sans-serif" },
    c: { bg: '#f4f6f9', surface: '#ffffff', soft: '#e9eef5', ink: '#0f2340', muted: '#5b6b80', line: '#d9e1ec', primary: '#1d4ed8', primaryInk: '#ffffff', strong: '#0f2340', strongInk: '#ffffff', accent: '#1d4ed8', head: '#ffffff', headInk: '#0f2340', hero: '#e9eef5', heroInk: '#0f2340', heroAccent: '#1d4ed8' },
    r: { card: '8px', btn: '6px', chip: '6px', x: '6px' }, hero: 'card', italic: false, upper: false, shadow: '0 1px 3px rgba(15,35,64,.08)',
  },
  {
    id: 'design.digital', name: 'Digital', he: 'דיגיטלי', mood: 'dark and sharp: one electric color, techy type, thin lines',
    fonts: { display: "'Space Grotesk', 'Segoe UI', system-ui, sans-serif", body: "'Space Grotesk', system-ui, sans-serif", eyebrow: "'JetBrains Mono', ui-monospace, monospace" },
    c: { bg: '#0b0d12', surface: '#12161f', soft: '#1a2030', ink: '#e7ecf5', muted: '#8a94a8', line: '#252c3c', primary: '#7cf29c', primaryInk: '#0b0d12', strong: '#e7ecf5', strongInk: '#0b0d12', accent: '#7cf29c', head: '#0b0d12', headInk: '#e7ecf5', hero: '#0b0d12', heroInk: '#e7ecf5', heroAccent: '#7cf29c' },
    r: { card: '10px', btn: '8px', chip: '8px', x: '8px' }, hero: 'grid', italic: false, upper: true, shadow: 'none', dark: true,
  },
  {
    id: 'design.playful', name: 'Playful', he: 'צבעוני', mood: 'happy and bold: bright colors, very round, friendly type',
    fonts: { display: "'Fredoka', 'Trebuchet MS', system-ui, sans-serif", body: "'Nunito', system-ui, sans-serif", eyebrow: "'Fredoka', system-ui, sans-serif" },
    c: { bg: '#fff7ec', surface: '#ffffff', soft: '#ffe9cf', ink: '#2a1b3d', muted: '#76688a', line: '#f2dcc0', primary: '#ff5c8a', primaryInk: '#ffffff', strong: '#6c3cf0', strongInk: '#ffffff', accent: '#6c3cf0', head: '#ffffff', headInk: '#2a1b3d', hero: '#6c3cf0', heroInk: '#ffffff', heroAccent: '#ffd23f' },
    r: { card: '28px', btn: '9999px', chip: '9999px', x: '18px' }, hero: 'blob', italic: false, upper: false, shadow: '0 6px 0 rgba(42,27,61,.08)',
  },
  {
    id: 'design.minimal', name: 'Minimal', he: 'מינימליסטי', mood: 'quiet and roomy: black and white, huge type, big pictures, almost no frames',
    fonts: { display: "'Inter Tight', 'Helvetica Neue', Arial, sans-serif", body: "'Inter', 'Helvetica Neue', Arial, sans-serif", eyebrow: "'Inter', Arial, sans-serif" },
    c: { bg: '#ffffff', surface: '#ffffff', soft: '#f3f3f3', ink: '#0a0a0a', muted: '#737373', line: '#ececec', primary: '#0a0a0a', primaryInk: '#ffffff', strong: '#0a0a0a', strongInk: '#ffffff', accent: '#0a0a0a', head: '#ffffff', headInk: '#0a0a0a', hero: '#ffffff', heroInk: '#0a0a0a', heroAccent: '#a3a3a3' },
    r: { card: '0px', btn: '0px', chip: '0px', x: '0px' }, hero: 'huge', italic: false, upper: true, shadow: 'none',
  },
];

/** The fonts of all five designs, from Google Fonts (free). */
export const FONTS_URL = 'https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Inter:wght@400;500;600;700;800&family=IBM+Plex+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&family=Fredoka:wght@500;600;700&family=Nunito:wght@400;600;700;800&family=Inter+Tight:wght@600;700;800;900&display=swap';

/** The 10 ids of the first plan (v0.3) point to the nearest of the 5 designs. */
const OLD = {
  'design.clean': 'design.classic', 'design.warm': 'design.editorial', 'design.bold': 'design.playful', 'design.calm': 'design.minimal',
  'design.elegant': 'design.editorial', 'design.tech': 'design.digital', 'design.nature': 'design.editorial', 'design.night': 'design.digital', 'design.paper': 'design.minimal',
};
const BY_ID = new Map(DESIGNS.map((d) => [d.id, d]));
/** @param {string} id */
export const designId = (id) => (BY_ID.has(id) ? id : OLD[id] || '');
/** @param {string} id */
export const isDesign = (id) => !!designId(id);
/** @param {string} id */
export const getDesign = (id) => BY_ID.get(designId(id)) || DESIGNS[0];
