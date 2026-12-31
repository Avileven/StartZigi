// @ts-check
// StartZig Language - Directions v1.0
// Created: 2026-12-31 (approved 31.12)
// Target path in the project: src/engine/compose/directions.js
//
// "More directions for this demo" (founder 30.12): not other ideas, but the SAME idea built as another kind of
// product. No AI: the engine picks up to 3 other templates and builds each one from the same blueprint, with the
// same things, records, brand, FAQ and plans. Only templates that can show the idea's own records are offered
// (a template whose screens would need new writing - steps, posts, AI examples - is offered only when the
// first build already wrote that part).

const SAFE = ['base.marketplace', 'base.community', 'base.personal', 'base.team', 'base.data'];
const BLOCK = { 'base.program': 'program', 'base.publication': 'publication', 'base.ai': 'ai', 'base.automation': 'automation', 'base.devtool': 'api', 'base.widget': 'widget', 'base.data': 'data' };

// the most natural other ways first, by the template that was built
const ORDER = {
  'base.marketplace': ['base.community', 'base.team', 'base.personal', 'base.data'],
  'base.community': ['base.marketplace', 'base.personal', 'base.team', 'base.data'],
  'base.personal': ['base.team', 'base.community', 'base.marketplace', 'base.data'],
  'base.team': ['base.personal', 'base.data', 'base.marketplace', 'base.community'],
  'base.data': ['base.team', 'base.personal', 'base.community', 'base.marketplace'],
};
const OTHER = ['base.personal', 'base.team', 'base.community', 'base.marketplace', 'base.data'];

const low = (s) => String(s || '').toLowerCase();

/** words for one direction, made from the demo's own names */
function words(base, bp) {
  const main = (bp.entities && bp.entities[0]) || { name: 'item', plural: 'items' };
  const items = low(main.plural || main.name + 's');
  const roles = (bp.names && bp.names.roles) || [];
  const [a, b] = [low(roles[0] || 'customers'), low(roles[1] || 'providers')];
  const plural = (r) => (r.endsWith('s') ? r : r + 's');
  switch (base) {
    case 'base.marketplace': return { title: `Offer and book ${items}`, line: `${cap(plural(b))} offer ${items}, ${plural(a)} find them, book and pay.` };
    case 'base.community': return { title: `Share and discuss ${items}`, line: `Members share ${items}, comment and vote on them. No booking or payment.` };
    case 'base.personal': return { title: `Keep your own ${items}`, line: `One person keeps their own ${items} and sees them on a dashboard.` };
    case 'base.team': return { title: `Manage ${items} as a team`, line: `A team manages all the ${items} together on a shared board.` };
    case 'base.data': return { title: `Watch ${items} in numbers`, line: `The ${items} as numbers: totals, trends, breakdowns and alerts.` };
    case 'base.program': return { title: 'Follow it step by step', line: `People follow the steps one by one and track their progress.` };
    case 'base.publication': return { title: 'Read it as posts', line: `Readers follow posts and subscribe for more.` };
    case 'base.ai': return { title: 'Let the AI do it', line: (bp.ai && bp.ai.task) ? cap(String(bp.ai.task).replace(/\.$/, '')) + '.' : `You give it your input and the AI returns the result.` };
    case 'base.automation': return { title: 'Run it by itself', line: `Rules that run the work by themselves when something happens.` };
    case 'base.devtool': return { title: 'Use it from code', line: `Developers call it from their own code, with keys, logs and docs.` };
    case 'base.widget': return { title: `Show ${items} on any website`, line: `A small piece that sits on other sites and shows ${items}.` };
    default: return { title: 'Another way', line: '' };
  }
}
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// a block counts only when the first build really wrote it (not an empty shell)
function hasOwn(bp, k) {
  const x = bp[k]; if (!x) return false;
  if (k === 'ai') return Array.isArray(x.examples) && x.examples.length > 0;
  if (k === 'program') return Array.isArray(x.units) && x.units.some((u) => u.steps && u.steps.some((st) => st.content && !/^What this step is about/.test(st.content)));
  if (k === 'publication') return Array.isArray(x.posts) && x.posts.some((p) => p.body && p.body[0] && !/^The first paragraph/.test(p.body[0]));
  if (k === 'automation') return Array.isArray(x.examples) && x.examples.length > 0 && x.apps && x.apps.some((a) => !['Forms', 'Email', 'Sheets', 'Chat'].includes(a.name));
  if (k === 'api') return Array.isArray(x.endpoints) && x.endpoints.length > 0;
  if (k === 'widget') return Array.isArray(x.items) && x.items.length > 0;
  return true;
}
// a template must make sense for the idea's main thing: people pay for it in a marketplace; it has numbers in a dashboard
function fits(base, bp) {
  const f = ((bp.entities && bp.entities[0] && bp.entities[0].fields) || []).map((x) => x.type);
  if (base === 'base.marketplace') return f.includes('money');
  if (base === 'base.data') return f.includes('money') || f.includes('number') || f.includes('choice');
  return true;
}

/** up to 3 other ways to build the same idea. @param {any} bp the first version's blueprint */
export function directionsFor(bp, max = 3) {
  if (!bp || !bp.base) return [];
  const built = bp.base;
  // a template whose own part was already written by the first build comes first: it is ready and specific
  const ready = Object.entries(BLOCK).filter(([b, k]) => b !== built && !SAFE.includes(b) && hasOwn(bp, k)).map(([b]) => b);
  const list = [...ready, ...(ORDER[built] || OTHER)].filter((b, i, a) => b !== built && a.indexOf(b) === i && fits(b, bp));
  const short = (t) => (t.length > 150 ? t.slice(0, 147).replace(/\s+\S*$/, '') + '…' : t);
  return list.slice(0, max).map((base) => { const w = words(base, bp); return { base, title: w.title, line: short(w.line) }; });
}

/** the same blueprint, as another template (the engine fills the rest). */
export function blueprintForDirection(bp, base) {
  const out = JSON.parse(JSON.stringify(bp));
  out.base = base;
  out.pages = 'base';
  delete out.fit; delete out.gaps;
  return out;
}
