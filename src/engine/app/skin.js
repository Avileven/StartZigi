// StartZig Language - Design skin v0.4
// Created: 2026-12-22
// Target path in the project: src/engine/app/skin.js
//
// Puts one of the 5 designs over the whole demo: CSS variables plus rules that restyle the shared classes
// of every section (surfaces, buttons, chips, lines, corners, fonts). Only inside the demo (.sz), never the Studio.
// brandOf() gives the words of the banner: the AI's words, or words made from the names when there are none.

import { getDesign, FONTS_URL } from '../library/designs.js';
import { mainEntity } from './runtime.js';

/** Load the Google Fonts of the designs once. */
export function loadFonts() {
  if (typeof document === 'undefined' || document.getElementById('sz-fonts')) return;
  const l = document.createElement('link');
  l.id = 'sz-fonts'; l.rel = 'stylesheet'; l.href = FONTS_URL;
  document.head.appendChild(l);
}

/** CSS of one design, scoped to the demo root [data-skin="<id>"]. */
export function skinCss(id) {
  const d = getDesign(id);
  const c = d.c;
  const S = `[data-skin="${d.id}"]`;
  return `
${S}{--bg:${c.bg};--surface:${c.surface};--soft:${c.soft};--ink:${c.ink};--muted:${c.muted};--line:${c.line};--primary:${c.primary};--primaryInk:${c.primaryInk};--strong:${c.strong};--strongInk:${c.strongInk};--accent:${c.accent};--head:${c.head};--headInk:${c.headInk};--hero:${c.hero};--heroInk:${c.heroInk};--heroAccent:${c.heroAccent};--rc:${d.r.card};--rb:${d.r.btn};--rx:${d.r.x};--rchip:${d.r.chip};--display:${d.fonts.display};--body:${d.fonts.body};--eyebrow:${d.fonts.eyebrow};--shadow:${d.shadow};
  background:var(--bg)!important;color:var(--ink);font-family:var(--body);border-color:var(--line)!important;border-radius:var(--rc)!important}
${S} main{background:var(--bg)!important}
${S} .bg-white{background-color:var(--surface)!important}
${S} .bg-zinc-50,${S} .bg-zinc-50\\/50,${S} .bg-zinc-50\\/60{background-color:var(--bg)!important}
${S} .bg-zinc-100,${S} .bg-zinc-200{background-color:var(--soft)!important}
${S} .bg-zinc-900{background-color:var(--strong)!important;color:var(--strongInk)!important;border-color:var(--strong)!important}
${S} .bg-zinc-900 *{color:inherit}
${S} .bg-rose-600,${S} .hover\\:bg-rose-700:hover,${S} .bg-rose-500{background-color:var(--primary)!important;color:var(--primaryInk)!important;border-color:var(--primary)!important}
${S} .bg-rose-50,${S} .bg-rose-50\\/40{background-color:var(--soft)!important}
${S} .text-rose-600,${S} .text-rose-700,${S} .text-rose-800{color:var(--accent)!important}
${S} .border-zinc-100,${S} .border-zinc-200,${S} .border-zinc-300,${S} .border-zinc-900,${S} .border-emerald-300{border-color:var(--line)!important}
${S} .border-zinc-900.border-2,${S} .border-2.border-zinc-900{border-color:var(--ink)!important}
${S} .divide-zinc-100>*+*{border-color:var(--line)!important}
${S} .text-zinc-400,${S} .text-zinc-500,${S} .text-zinc-600,${S} .text-zinc-700{color:var(--muted)!important}
${S} .text-zinc-900{color:var(--ink)!important}
${S} .rounded-2xl{border-radius:var(--rc)!important}
${S} .rounded-xl,${S} .rounded-lg{border-radius:var(--rx)!important}
${S} .sz-btn{border-radius:var(--rb)!important}
${S} button.rounded-full.h-9{border-radius:var(--rchip)!important}
${S} .shadow-sm,${S} .shadow-md,${S} .hover\\:shadow-md:hover{box-shadow:var(--shadow)!important}
${S} h1,${S} .sz-display{font-family:var(--display);letter-spacing:${d.id === 'design.minimal' ? '-0.03em' : '-0.01em'}}
${S} h1{font-weight:${d.id === 'design.editorial' ? 400 : 800}}
${S} input,${S} textarea,${S} select{background-color:var(--surface);color:var(--ink);border-color:var(--line)}
${S} input::placeholder,${S} textarea::placeholder{color:var(--muted)}
${S} .sz-eyebrow{font-family:var(--eyebrow);color:var(--accent);letter-spacing:.14em;${d.upper ? 'text-transform:uppercase;' : ''}}
${S} .sz-tag{background:var(--surface);color:var(--ink);font-family:var(--eyebrow);border-radius:var(--rchip);${d.upper ? 'text-transform:uppercase;letter-spacing:.08em;' : ''}}
${S} .sz-head{background:var(--head)!important;color:var(--headInk)!important;border-color:var(--line)!important}
${S} .sz-head nav button{color:var(--headInk)!important;opacity:.75}
${S} .sz-head nav button.bg-zinc-100{background:transparent!important;opacity:1;box-shadow:inset 0 -2px 0 var(--primary)}
${S} .sz-logo{background:var(--primary);color:var(--primaryInk)}
${S} .sz-name{font-family:var(--display);color:var(--headInk)!important}
${S} .sz-strip{background:var(--soft);color:var(--ink);border-color:var(--line)}
${S} .sz-strip svg{color:var(--accent)}
${d.dark ? `${S} .text-emerald-700,${S} .text-emerald-800{color:#7cf29c!important}${S} .bg-emerald-50,${S} .bg-amber-50,${S} .bg-sky-50{background-color:var(--soft)!important}${S} .text-amber-800,${S} .text-sky-800{color:#ffd27a!important}${S} .text-zinc-800{color:var(--ink)!important}` : ''}
`;
}

/** The words of the banner. @param {any} demo */
export function brandOf(demo) {
  const bp = demo.blueprint;
  const b = bp.brand || {};
  const e = mainEntity(bp);
  const item = e.name.toLowerCase();
  const items = e.plural.toLowerCase();
  const app = demo.texts['app.name'] || bp.names.app;
  const prov = String(bp.names.roles[1] || 'host').toLowerCase();
  const by = {
    'base.marketplace': [`${e.plural} from local ${prov}s`, `Find your next ${item}.`, 'Book it today.', `${e.plural} from ${prov}s near you. Pick one, book it, and you are set.`, `Explore ${items}`],
    'base.personal': [`Your ${items}, sorted`, `All your ${items}.`, 'One calm place.', `Keep track of your ${items} and see how you are doing at a glance.`, `Add a ${item}`],
    'base.team': [`${app} for teams`, 'Work as one.', 'Ship it together.', `Everyone sees the same ${items}, who owns what, and what is next.`, `See the board`],
    'base.community': [`The ${app} community`, 'Meet your people.', 'Share what you love.', `Post, react and connect with people who care about the same things.`, 'Join the talk'],
    'base.ai': [`${app} · AI`, 'Give it anything.', 'Get it done.', bp.ai?.task || 'Type, upload or paste, and get a result in seconds.', 'Try it now'],
    'base.data': [`${app} analytics`, 'Your numbers.', 'At a glance.', 'See what changed, why, and what is happening right now.', 'Open the dashboard'],
    'base.devtool': [`${app} for developers`, 'Build with it.', 'In minutes.', 'Try the API, read the docs and ship your first call today.', 'Try a request'],
    'base.program': [`The ${app} program`, 'One step a day.', 'Real progress.', 'Follow the path, keep your streak and check in with your coach.', 'Start the path'],
    'base.automation': [`${app} automations`, 'Set it up once.', 'It runs itself.', 'Connect your apps and let the steps run every time something happens.', 'Create an automation'],
    'base.widget': [`${app} for your site`, 'Add it in a minute.', 'Visitors love it.', 'Paste one line and it shows on every page.', 'See it live'],
    'base.publication': [`${app}`, 'Read it first.', 'Every week.', bp.publication?.tagline || 'New posts straight to your inbox.', 'Subscribe'],
  }[bp.base] || [app, `${app}.`, '', '', 'Start'];
  const fromParts = { 'f.payment': 'Secure payment', 'f.reviews': 'Real reviews', 'f.capacity': 'Small groups', 'f.calendar': 'Pick a date', 'f.messages': 'Chat directly',
    'f.favorites': 'Save favorites', 'f.notifications': 'Instant updates', 'f.generate': 'AI powered', 'f.history': 'Saved history', 'f.share': 'Easy sharing',
    'f.assign': 'Clear owners', 'f.reminders': 'Never forget', 'f.comments': 'Talk it over', 'f.posts': 'Share updates', 'f.booking': 'Book in a click', 'f.search': 'Find it fast' };
  const hl = (b.highlights && b.highlights.length ? b.highlights : demo.parts.map((p) => fromParts[p]).filter(Boolean)).concat(['Free to start', 'Works anywhere', 'Made for people']).slice(0, 4);
  return { eyebrow: b.eyebrow || by[0], headline: b.headline || by[1], accent: b.accent || by[2], subline: b.subline || by[3], cta: b.cta || by[4], highlights: hl };
}

/** A small word above each page title. */
export const PAGE_EYEBROW = { explore: 'Find your pick', dashboard: 'Your space', my_bookings: 'Your plans', saved: 'Kept for later', messages: 'Stay in touch', calendar: "What's coming",
  orders: 'Your orders', pricing: 'Simple pricing', ai: 'Ask the AI', inbox: 'Your messages', cart: 'Almost there', applications: 'Your applications', matches: 'People for you', plans: 'Choose a plan', approvals: 'Waiting for you', community: 'Join the conversation', add: 'Something new', board: 'Who does what', all: 'Everything' };
