// @ts-check
// StartZig Language - screens the AI builds for one request v1
// Created: 2026-12-26
// Target path in the project: src/engine/compose/screen.js
//
// Founder, 26.12: the first build uses only the engine. After that, when the person asks for something and nothing in
// the app really fits, the AI builds it ("if it doesn't see something that fits, it makes it itself").
// The AI writes one self-contained HTML page for that one tab. It runs in a closed box (a sandboxed iframe: no network,
// no access to the demo or the site), gets the demo's colors and data, and must load without an error
// (app/sections/AiScreen.jsx checks). The rest of the demo stays the engine's. The person can ask to change it.

export const SCREEN_LIMITS = { html: 90_000, name: 40, blurb: 140, what: 700, instruction: 400 };

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const rid = () => Math.random().toString(36).slice(2, 8);

/**
 * The prompt. New screen: spec. Change: spec + current html + instruction. Fix: + error.
 * @param {{ spec: {name:string, blurb?:string, what:string}, summary: any, look?: any, data?: any, html?: string, instruction?: string, error?: string }} x
 */
export function buildScreenPrompt(x) {
  const s = x.summary || {};
  const look = x.look || {};
  const head = `You build one screen (one tab) of an existing app demo. Answer with ONE complete HTML document only: no text before or after it, no code fences.

App: ${str(s.app) || 'My app'}. Idea: ${str(s.idea) || 'not given'}.
Its data: ${(s.entities || []).join('; ') || 'none'}. Its tabs: ${(s.tabs || []).join(', ') || 'none'}.
The tab: "${x.spec.name}"${x.spec.blurb ? ` - ${x.spec.blurb}` : ''}.
What it must show and do: ${x.spec.what}`;
  const rules = `
Rules:
- One HTML document with <style> and <script> inside it. Plain JavaScript, no libraries, no imports, no fetch, no web addresses at all
  (no images or fonts from the web: draw with CSS, SVG or canvas). It runs in a closed box with no network.
- window.DEMO is ready before your script runs: { app, colors: { primary, primaryInk, hero, heroInk, accent }, records: { "<data name>": [ {field: value} ] } }.
  Use its colors, and use its records where they fit; add your own sample data that fits THIS app where they do not.
- It must really work in a demo: buttons, inputs, tabs, timers or drag do something visible. No "coming soon", no placeholders, no apologies.
- Clean, modern, roomy: system font, 14-16px text, rounded cards, the primary color for actions. It fills the width; height as needed (no fixed full-screen height).
- English text. At most 70,000 characters.`;
  if (x.html) {
    return `${head}

This is the screen as it is now:
<<<HTML
${String(x.html).slice(0, SCREEN_LIMITS.html)}
HTML>>>
${x.error ? `\nIt failed to load with this error: ${str(x.error).slice(0, 300)}\nFix it.` : ''}${x.instruction ? `\nThe person asks to change it: "${str(x.instruction).slice(0, SCREEN_LIMITS.instruction)}"\nKeep everything else as it is.` : ''}
${rules}`;
  }
  return `${head}
${x.error ? `\nThe last try failed to load with this error: ${str(x.error).slice(0, 300)}. Avoid it.` : ''}
Colors: primary ${look.primary || '#18181b'}, hero ${look.hero || '#fafafa'}.
${rules}`;
}

/**
 * Checks the AI answer: a full HTML document, small enough, and nothing that reaches outside the box.
 * @param {string} text
 * @returns {{ html: string|null, error: string|null }}
 */
export function validateScreen(text) {
  let t = String(text || '').trim();
  const fence = t.match(/```(?:html)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  const start = t.search(/<!doctype html|<html/i);
  if (start > 0) t = t.slice(start);
  if (!/<html[\s>]/i.test(t) && !/<body[\s>]/i.test(t)) return { html: null, error: 'Not an HTML document' };
  if (t.length > SCREEN_LIMITS.html) return { html: null, error: 'Too long' };
  // the box blocks the network anyway (CSP + sandbox); take out what would only fail there
  t = t.replace(/<script\b[^>]*\bsrc\s*=[^>]*>\s*<\/script>/gi, '').replace(/<link\b[^>]*>/gi, '').replace(/@import[^;]+;/gi, '');
  return { html: t, error: null };
}

/** What the screen gets as window.DEMO: the app, its colors and a few records of each kind of data. @param {any} demo @param {any} look */
export function screenData(demo, look = {}) {
  const bp = demo.blueprint;
  const records = {};
  for (const e of bp.entities.filter((x) => x.id !== 'run').slice(0, 6)) {
    records[e.plural || e.name] = (demo.data.records[e.id] || []).slice(0, 12).map((r) => {
      const o = {};
      for (const f of e.fields) { const v = r.v[f.id]; if (v != null && v !== '') o[f.name] = typeof v === 'object' ? JSON.stringify(v) : v; }
      return o;
    });
  }
  return { app: (demo.texts && demo.texts['app.name']) || bp.names.app, colors: { primary: look.primary, primaryInk: look.primaryInk, hero: look.hero, heroInk: look.heroInk, accent: look.heroAccent }, records };
}

/** The page of one AI screen. @param {any} c */
export function screenPage(c) {
  return { id: `custom_${c.id.slice(2)}`, name: c.name, roles: [], feature: c.id, custom: true, sections: [{ type: 'aiscreen', screen: c.id, own: true }] };
}

/**
 * Puts a screen into a demo (call inside the Studio's mutate). Changing a screen keeps its id and its place.
 * @param {any} demo @param {{ id?: string, name: string, blurb?: string, what: string, html: string, request?: string }} s
 */
export function applyScreen(demo, s) {
  demo.custom = demo.custom || [];
  let kept = s.id ? demo.custom.find((c) => c.id === s.id) : null;
  if (kept) { kept.html = s.html; kept.changes = (kept.changes || 0) + 1; if (s.request) kept.history = [...(kept.history || []), s.request].slice(-10); }
  else {
    kept = { id: `s.${rid()}${rid()}`, kind: 'screen', name: str(s.name).slice(0, SCREEN_LIMITS.name) || 'New screen', blurb: str(s.blurb).slice(0, SCREEN_LIMITS.blurb), what: str(s.what).slice(0, SCREEN_LIMITS.what), html: s.html, source: 'ai', history: s.request ? [s.request] : [] };
    demo.custom.push(kept);
  }
  if (!demo.parts.includes(kept.id)) demo.parts.push(kept.id);
  return kept;
}

/**
 * The page the box loads: the screen, with window.DEMO before it, a rule that blocks the network, and a reporter that tells
 * the demo whether it loaded, failed, and how tall it is.
 * @param {string} html @param {any} data @param {string} token
 */
export function boxDocument(html, data, token) {
  const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:">`;
  const json = JSON.stringify(data || {}).replace(/</g, '\\u003c');
  const pre = `${csp}<script>window.DEMO=${json};(function(){var T=${JSON.stringify(token)};var p=function(m){try{parent.postMessage(Object.assign({sz:T},m),'*')}catch(e){}};var bad=0;window.addEventListener('error',function(e){bad++;p({kind:'error',message:String(e.message||'error').slice(0,300)})});window.addEventListener('load',function(){setTimeout(function(){if(!bad)p({kind:'ok'});p({kind:'size',h:document.documentElement.scrollHeight})},300)});new (window.ResizeObserver||function(){this.observe=function(){}})(function(){p({kind:'size',h:document.documentElement.scrollHeight})}).observe(document.documentElement)})();</script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + pre);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => `${m}<head>${pre}</head>`);
  return `<!doctype html><html><head>${pre}</head><body>${html}</body></html>`;
}
