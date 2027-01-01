// @ts-check
// StartZig Language - Interpreter prompt and response schema v0.1
// Created: 2026-12-21
// Changed: 2027-01-01: "ideas" = 4-5 features specific to THIS idea, shown as "For your idea" in the Features panel.
// Changed: 2026-12-30: the AI picks a "domain"; when it does, it skips pricing and the FAQ (ready ones come from /api/lab-bank).
// Changed: 2026-12-27: one entity for each kind of thing in the main story; extra entities get their own tab ("for" = the role that keeps it).
// Changed: 2026-12-26: the AI also names the phrases of the idea (lexicon) and may fill one more template's content block.
// Target path in the project: src/engine/interpret/prompt.js
//
// Built from the dictionary every time, so new words reach the AI with no code change.
// The response schema lists the dictionary ids as the ONLY allowed values (enums),
// so the AI cannot answer outside the language.

import { STRUCTURES, JOBS, OBJECTS, TRAITS, MODIFIERS, SURFACES, EXPRESSIONS, idsOf } from '../dictionary/dictionary.js';

/** @param {import('../model/types').DictEntry[]} list @param {number} n */
const lines = (list, n) => list.map((e) => `- ${e.id}: ${e.name}. Words: ${e.aliases.slice(0, n).join(', ')}`).join('\n');

/** @param {string} idea */
export function buildInterpreterPrompt(idea) {
  return `You translate an app idea into the StartZig language. You do not design or build anything.
You only choose words from the lists below. Each list is closed: use only the ids shown.

STRUCTURE (who is inside the app), choose one:
${lines(STRUCTURES, 6)}

JOBS (what the product does), choose all that apply:
${lines(JOBS, 8)}

OBJECTS (what is worked on), choose all that apply:
${lines(OBJECTS, 6)}

TRAITS (facts stated about the idea), choose all that are stated:
${lines(TRAITS, 6)}

MODIFIERS:
${lines(MODIFIERS, 4)}

SURFACES:
${lines(SURFACES, 4)}

FIXED EXPRESSIONS (a known product comparison fills several words):
${EXPRESSIONS.filter((x) => x.sets && Object.keys(x.sets).length).map((x) => `- "${x.match[0]}" sets ${JSON.stringify(x.sets)}`).join('\n')}

RULES
1. Choose a word only if the idea states it in words, or through a fixed expression. Never guess.
2. If the idea does not say who pays, do not add trait.paid or trait.free. Add "trait.paid" to "missing".
3. If the structure is unclear, use "unknown" and add "structure" to "missing".
4. In "evidence", quote the exact words from the idea for structure, jobs, objects and traits.
5. "roles": short English nouns for the provider and the customer (e.g. Host, Guest).
6. "names": app = a short brand-like name; item = the main thing offered (e.g. Dinner); items = plural; action = the booking button verb (e.g. Book a seat).
7. "categories": 3 to 5 short category names for the items.
   "samples": exactly 6 realistic example items in English, spread over the categories. Each: title, description (one sentence),
   price (number), unit (e.g. "per person", "per day"), place (city), category (one of "categories"), provider (a first name; use 3 different providers),
   spots (whole number), dates (2 short dates like "Thu 19:30"), bring (0 to 3 short things a customer brings).
8. Answer only with JSON that matches the schema.

IDEA
"""${idea}"""`;
}

/** @param {string[]} values */
const strEnum = (values) => ({ type: 'STRING', enum: values });

/** JSON schema for Gemini's responseSchema (OpenAPI subset). */
export function responseSchema() {
  const str = { type: 'STRING' };
  return {
    type: 'OBJECT',
    properties: {
      structure: strEnum([...idsOf('structure'), 'unknown']),
      jobs: { type: 'ARRAY', items: strEnum(idsOf('job')) },
      objects: { type: 'ARRAY', items: strEnum(idsOf('object')) },
      traits: { type: 'ARRAY', items: strEnum(idsOf('trait')) },
      modifiers: { type: 'ARRAY', items: strEnum(idsOf('modifier')) },
      surface: strEnum([...idsOf('surface'), 'unknown']),
      roles: { type: 'OBJECT', properties: { provider: str, consumer: str } },
      names: { type: 'OBJECT', properties: { app: str, item: str, items: str, action: str } },
      categories: { type: 'ARRAY', items: str },
      missing: { type: 'ARRAY', items: str },
      evidence: { type: 'OBJECT', properties: { structure: str, jobs: str, objects: str, traits: str, surface: str } },
      samples: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            title: str, description: str, price: { type: 'NUMBER' }, unit: str, place: str, category: str, provider: str,
            spots: { type: 'INTEGER' }, dates: { type: 'ARRAY', items: str }, bring: { type: 'ARRAY', items: str },
          },
        },
      },
    },
    required: ['structure', 'jobs', 'objects', 'traits', 'missing', 'names', 'roles', 'categories', 'samples'],
  };
}

/**
 * The same prompt for a plain text call (no response schema, as with InvokeLLM):
 * the exact JSON shape is written into the prompt.
 * @param {string} idea
 */
export function buildInterpreterPromptText(idea) {
  return buildInterpreterPrompt(idea) + `

ANSWER FORMAT
Answer with one JSON object only. No text before or after it, no code fences. Use exactly these keys:
{
  "structure": "<one structure id or unknown>",
  "jobs": ["<job ids>"],
  "objects": ["<object ids>"],
  "traits": ["<trait ids>"],
  "modifiers": ["<modifier ids>"],
  "surface": "<surface id or unknown>",
  "roles": { "provider": "<noun>", "consumer": "<noun>" },
  "names": { "app": "<name>", "item": "<noun>", "items": "<plural>", "action": "<button verb>" },
  "missing": ["<ids not stated>"],
  "evidence": { "structure": "<quote>", "jobs": "<quote>", "objects": "<quote>", "traits": "<quote>" },
  "categories": ["<category>"],
  "samples": [ { "title": "", "description": "", "price": 0, "unit": "", "place": "", "category": "", "provider": "", "spots": 8, "dates": ["Thu 19:30"], "bring": [] } ]
}`;
}

export const SUPPORTED_COUNTS = { structures: STRUCTURES.length, jobs: JOBS.length, objects: OBJECTS.length, traits: TRAITS.length };

/* ------------------------------------------------------------------ */
/* v0.3 (22.12): the Blueprint prompt. The AI picks the nearest base    */
/* and adapts it, using ONLY library ids. compose/blueprint.js checks   */
/* the answer. The old prompt above stays for the v0.2 Studio and the   */
/* old route app/api/interpret.                                         */
/* ------------------------------------------------------------------ */
import { BASES } from '../library/bases.js';
import { SECTIONS } from '../library/sections.js';
import { FIELD_TYPES } from '../library/fields.js';
import { DESIGNS } from '../library/designs.js';
import { levelOf, blurbOf, partsOf } from '../library/library.js';
import { phraseList } from '../lexicon/lexicon.js';
import { DOMAINS } from './domains.js';

const sectionLine = (s) => {
  const need = [s.needs.entity ? 'needs "entity"' : '', s.needs.field ? `the entity needs a ${s.needs.field} field` : ''].filter(Boolean).join(', ');
  const opts = Object.entries(s.options || {}).map(([k, v]) => `${k}: ${v.join('|')}`).join('; ');
  return `- ${s.id}: ${s.name}.${need ? ` ${need}.` : ''}${opts ? ` Options ${opts}.` : ''}`;
};

// 24.12: what the prompt also tells the AI: today's date, and the names of the person's other demos (so a name is not used twice).
// The Studio sets it before each build (see setIdeaContext in interpret.js).
let IDEA_CONTEXT = { avoidNames: [] };
export function setPromptContext(ctx) { IDEA_CONTEXT = { avoidNames: [], ...(ctx || {}) }; }

/** @param {string} idea */
export function buildBlueprintPromptText(idea) {
  const today = new Date().toISOString().slice(0, 10);
  const avoid = (IDEA_CONTEXT.avoidNames || []).filter(Boolean).slice(0, 40);
  const bases = BASES.map((b) => {
    const parts = partsOf(b.id).filter((p) => !p.id.startsWith('mod.'));
    const core = parts.filter((p) => levelOf(p.id, b.id) === 'core').map((p) => p.id).join(', ');
    const adv = parts.filter((p) => levelOf(p.id, b.id) === 'advanced').map((p) => `${p.id} (${blurbOf(p.id, b.id)})`).join('; ');
    return `- ${b.id}: ${b.name}. ${b.blurb}. Default roles: ${b.roles.join(', ')}.\n  Always in: ${core}.\n  Can be added: ${adv}.`;
  }).join('\n');
  return `You turn an app idea into a Blueprint for a working demo in the StartZig language.
You do not write code. You choose ONLY from the lists below and fill in names and sample content.

BASES (choose the nearest one; the person never sees it)
${bases}
A business with its own clients, a shop, a service, a course seller or a directory is base.marketplace with one provider.
base.community only when the main content is what the MEMBERS write (posts, reviews, questions, photos). A club or program where
  the venture gives members things to do or join (missions, challenges, events, classes) is base.marketplace with one provider:
  the things are the listings and members join them.
A tool or API that takes an input and returns a result (look up, check, convert, analyse, score) is base.ai with form one,
  even when there is no AI inside: the demo is a page to try it.
If the main thing the product does is AI turning an input into a result, use base.ai, with form:
  one = give an input, get one result; chat = talk with an assistant; agent = it does tasks, showing each step.
If another base fits but the idea has one AI step, keep that base and add the feature f.generate.
base.data when the main thing the person does is WATCH NUMBERS about something (web or app analytics, revenue and subscriptions,
  monitoring and uptime, rankings, prices of competitors, followers). Fill "data" for it.
base.devtool when the product is used by DEVELOPERS through an API, SDK or developer service (an API, infrastructure, a library,
  agent tooling). Fill "api" for it. A tool that only gives a result for an input a non-developer types stays base.ai.
base.program when people FOLLOW A PROGRAM step by step: a course, lessons, coaching or training plans, practice, missions or
  challenges the venture gives them (also a club whose members do missions). Fill "program" for it; roles = the member, then the coach.
base.automation when people BUILD AUTOMATIONS or workflows: connect apps, no-code or low-code builders, agents that run steps,
  "when this happens do that". Fill "automation" for it.
base.widget when the product LIVES INSIDE OTHER SITES OR APPS: a widget, popup, chat bubble, banner, browser extension, plugin,
  home-screen widget. Fill "widget" for it.
base.publication when the product is WRITING OR CONTENT a writer publishes to readers: a newsletter, blog, digest, reports,
  paid posts. Fill "publication" for it; roles = the reader, then the writer.

SECTIONS (a page is a list of sections; use only these types)
${SECTIONS.filter((s) => s.built).map(sectionLine).join('\n')}

FIELD TYPES (use only these)
${FIELD_TYPES.map((f) => f.id).join(', ')}

DESIGNS (the starting look; choose the one that fits the idea's mood)
${DESIGNS.map((d) => `${d.id}: ${d.mood}`).join('\n')}

RULES
1. Use only ids from the lists. If the idea needs something the lists do not have, write it in plain words in "gaps". Never invent an id.
2. entities: the kinds of things people keep or browse in this app, one for each kind in the MAIN STORY of the idea (usually 1 or 2,
   at most 3). When the story has two kinds of things, make both: a CRM has clients AND invoices, an email tool has campaigns AND
   contacts, a business that sells a maker's products under its own brand has the maker's products AND its own branded products.
   Each with 3 to 7 fields. A "choice" field needs "options".
   The demo already keeps bookings, orders, reviews and ratings, messages, comments, payments, users and profiles by itself:
   never make an entity or a field for these (no "rating" field, no "Booking" entity).
   When "pages" is "base", the first entity fills the base's pages and every other entity gets a tab of its own.
   With two roles, give every entity after the first "for": the role that keeps and adds it (one of "roles"); leave it out when both do.
   Field names are plain English words as a person reads them, like "Duration (minutes)" or "Body part", never like code (duration_minutes, bodyPart).
3. pages: either the word "base" (the starting pages of the base) or a list of pages, each { "name", "roles": [], "sections": [...] }.
   "roles": [] means everyone. Every section that needs an entity names it by the entity name.
4. Every app has a page "Dashboard": the user's own place with his records, numbers and next actions. It is not for the owner of the venture.
5. features: ids from "Can be added" that the demo should START with. The "Always in" ones are added by the system.
   offer: ids from "Can be added" that make sense for THIS idea (usually 5 to 10), so the person can add them later.
   Leave out anything that does not fit this idea, even if the base allows it. Read each feature's purpose: offer it only when that
   purpose is part of this idea (for example f.match only when the idea matches people with people or with things).
6. content: for every entity, 4 realistic sample records in English, keyed by the entity name; keys are the field names.
   Today is ${today}: dates in the samples are from today on. Leave image, media and file values out: the demo adds its own pictures.
   Write no web addresses anywhere (no links, no example.com): they would be made up. Do not add a "link" field for them.
7. names: "app" a short brand-like name${avoid.length ? ` that is NOT one of these (the person's other demos): ${avoid.join(', ')}` : ''}, "roles" 1 or 2 short English nouns (a marketplace has 2: the customer first, then the provider).
8. If f.generate is used, fill "ai": "task" = one sentence telling the AI what to do with the person's input,
   "input" = kinds from text|file|image|link|media, "output" = one of text|list|image|score|report|media,
   "resultName" = a short name for what the product returns, like "Manuscript report" or "Trip plan" (not "Result"),
   "examples" = exactly 3 realistic examples, each { "input", "label", "result" } where "label" says in a few words what the input is
   (like "Chapter 1 of Neon Rust, 2,400 words") and "result" is the full result the product would return.
9. "words": the dictionary words of the idea: "structure" one of ${idsOf('structure').join(', ')};
   "jobs" from ${idsOf('job').join(', ')}; "traits" from ${idsOf('trait').join(', ')}. Only what the idea states.
10. "brand": short, lively English words for the top of the app, like a good landing page:
   "eyebrow" (2 to 5 words, e.g. "The hands-on dinner club"), "headline" (2 to 4 words, ends with a period, e.g. "Cook together."),
   "accent" (2 to 4 words that finish the headline, e.g. "Eat together."), "subline" (one sentence, up to 20 words),
   "cta" (the main button, 2 to 3 words), "highlights" (4 very short facts, 2 to 3 words each, e.g. "Small groups").
11a. "domain": the id from the DOMAINS list whose kind of product THIS idea is, or "none" when no domain fits it well.
   When "domain" is not "none", do NOT write "pricing" and do NOT write "site.faq" (write only "site.contact"): the demo has ready ones.
11. Only when "domain" is "none", "pricing": 2 to 4 plans that fit this idea's business model: "name", "price" (a number per month, 0 for free),
   "blurb" (one short line), "features" (3 to 5 short lines of what is included), "cta" (button text), "highlight" (true for one plan).
12. "site": the FAQ and Contact pages of the app. Only when "domain" is "none", "faq" = 5 questions a real customer of THIS app would ask, each { "q", "a" }
   with a short, concrete answer (one or two sentences). "contact" = { "email" (at the app's own name), "phone", "hours" }.
13. "community": 4 short posts that real users of THIS app would write in its community, each { "about", "text" }:
   "about" is the exact title of one of your sample records (or "" for a general post), "text" one or two sentences.
14. Only for base.data, "data": "metrics" = the 4 headline numbers of THIS product, each { "name", "unit" one of number|money|percent|time|level
   (number and money are added up over days, like visitors or revenue; level is a measured value that is not added up, like
   response time in ms, followers, a price or a rank; time is seconds),
   "good" up|down (is a rise good?), "typical" = a normal day's value as a number (time in seconds) }; "breakdowns" = 2 lists that explain
   the numbers, each { "name" like "Top sources", "items" = 5 real-looking names }; "events" = 4 short lines of live activity, they may use
   {item} for a breakdown item; "sources" = 2 to 4 places the data comes from; "live" = what the live counter counts, like "visitors now".
   Do not write the numbers of days: the demo makes them. The first entity is what the table lists (pages, customers, monitors).
15. Only for base.devtool, "api": 3 to 5 real endpoints of THIS product, each { "method", "path" starting with /v1,
   "name" (2 to 4 words), "about" (one line), "params" (1 to 4, each { "name", "example" }), "response" (a short realistic JSON object
   the endpoint returns for the example) }; "events" = 3 to 5 webhook event names like "message.delivered". No host or web address.
16. Only for base.program, "program": "coach" = the coach's name; "units" = 3 units of 3 steps of THIS program, each step
   { "title", "minutes", "content" (2 or 3 sentences that teach or explain), "task" (one thing to do now) }; "checkin" = 3 weekly
   questions { "q", "type" scale|number|text }; "badges" = 4 short badge names; "challenges" = 0 to 4 challenges or missions people
   can join { "name", "days", "about" } (fill them when the idea has challenges, missions or events).
17. Only for base.automation, "automation": "apps" = 5 or 6 apps THIS product connects (the product itself can be one), each with
   2 or 3 "triggers" (things that happen) and 2 or 3 "actions" (things it can do); "examples" = 3 automations the person already has,
   "templates" = 4 ready ones { "name", "about" } with a "trigger" { "app", "event" } and 1 to 3 "steps" { "app", "action" } that use
   ONLY those apps, triggers and actions.
18. Only for base.widget, "widget": "kind" one of popup|bubble|bar|sidebar|inline|extension; "host" the kind of site it shows on,
   one of store|blog|saas|news; "items" = 4 things the widget shows to visitors, each { "title", "text" }, real-looking for THIS
   product; "cta" = its button words, or ""; "settings" = 3 or 4 things the owner can change, each { "name", "type" text|color|toggle|choice,
   "options" (choice only), "value" }.
19. Only for base.publication, "publication": "tagline" (one line), "author" (the writer's name), "about" (2 or 3 sentences),
   "tags" (3 or 4), "posts" = 5 posts of THIS publication, each { "title", "subtitle", "tag", "paid" (true for 1 or 2),
   "body" = 3 short paragraphs that read like the real post }.
20a. "ideas": 4 or 5 features that products like THIS one often have and that THIS idea would gain from, which are NOT
   already in "features" or "offer" - specific to the idea (a wine community: "Wine tags", "Tasting notes"), never generic.
   Each { "name" (2 to 4 words), "line" (one sentence in the idea's words, at most 14 words), "part" (the feature id from
   the FEATURES list when one really does it, otherwise "none") }.
20. "actions": what the person mainly DOES in this product, 1 to 3 ids from this list, the main one first:
   find_book, buy, post_discuss, team_track, personal_log, run_tool, watch_numbers, use_api, follow_program, automate,
   widget, publish, play, compare_calc, device, edit_media, system_utility. Choose "base" to match the main action.
   Fill the base-specific key of the base you chose (data, api, program, automation, widget or publication).
   Also fill another of these keys when THIS idea clearly needs that part too, with content for THIS idea: a budget app connects to
   the bank (automation, with the bank among the apps), a SaaS tool shows its numbers (data), a translation tool also offers an API to developers (api),
   a coaching app has a step-by-step plan (program), a newsletter tool has posts and subscribers (publication). Usually 0 or 1 extra key.
21. "phrases": 1 to 5 things this idea MEANS, each { "phrase": an id from the PHRASES list, "words": the exact words of the idea
   that say it }. Read the meaning, not single words: a family meal planner is about a catalog of recipes and a weekly plan, not about
   selling, even if it says "grocery list". Use only ids from the list; leave out what the idea does not say.
22. Answer with one JSON object only. No text before or after it, no code fences.

DOMAINS (kinds of product with a ready FAQ and price plans)
${DOMAINS.map(([id, label]) => `- ${id}: ${label}`).join('\n')}

PHRASES (what an idea can mean)
${phraseList().join('\n')}

ANSWER FORMAT
{
  "actions": ["<1 to 3 action ids, the main one first>"],
  "phrases": [ { "phrase": "<phrase id>", "words": "<the idea's own words>" } ],
  "base": "<base id>",
  "form": "<one|chat|agent, only for base.ai>",
  "design": "<design id>",
  "domain": "<domain id or none>",
  "brand": { "eyebrow": "", "headline": "", "accent": "", "subline": "", "cta": "", "highlights": ["", "", "", ""] },
  "names": { "app": "<name>", "roles": ["<role>"] },
  "words": { "structure": "<id>", "jobs": ["<id>"], "traits": ["<id>"] },
  "entities": [ { "name": "<Name>", "plural": "<Names>", "for": "<only for an entity after the first, with two roles: the role that keeps it>", "fields": [ { "name": "<Field>", "type": "<type>", "options": ["<only for choice>"] } ] } ],
  "pages": "base",
  "features": ["<feature id>"],
  "offer": ["<feature id>"],
  "pricing": { "plans": [ { "name": "", "price": 0, "blurb": "", "features": [""], "cta": "", "highlight": false } ] }, <- only when domain is "none"
  "site": { "faq": [ { "q": "", "a": "" } ] <- only when domain is "none", "contact": { "email": "", "phone": "", "hours": "" } },
  "community": [ { "about": "", "text": "" } ],
  "content": { "<Entity name>": [ { "<Field>": "<value>" } ] },
  "ai": { "task": "", "input": ["text"], "output": "text", "resultName": "", "examples": [ { "input": "", "label": "", "result": "" } ] },
  "api": { "endpoints": [ { "method": "GET", "path": "/v1/...", "name": "", "about": "", "params": [ { "name": "", "example": "" } ], "response": {} } ], "events": [""] },
  "program": { "coach": "", "units": [ { "name": "", "steps": [ { "title": "", "minutes": 10, "content": "", "task": "" } ] } ], "checkin": [ { "q": "", "type": "scale" } ], "badges": [""], "challenges": [ { "name": "", "days": 7, "about": "" } ] },
  "automation": { "apps": [ { "name": "", "triggers": [""], "actions": [""] } ], "examples": [ { "name": "", "trigger": { "app": "", "event": "" }, "steps": [ { "app": "", "action": "" } ] } ], "templates": [ { "name": "", "about": "", "trigger": { "app": "", "event": "" }, "steps": [ { "app": "", "action": "" } ] } ] },
  "widget": { "kind": "popup", "host": "store", "cta": "", "items": [ { "title": "", "text": "" } ], "settings": [ { "name": "", "type": "text", "options": [""], "value": "" } ] },
  "publication": { "tagline": "", "author": "", "about": "", "tags": [""], "posts": [ { "title": "", "subtitle": "", "tag": "", "paid": false, "body": ["", ""] } ] },
  "data": { "live": "", "metrics": [ { "name": "", "unit": "number", "good": "up", "typical": 0 } ], "breakdowns": [ { "name": "", "items": [""] } ], "events": [""], "sources": [""] },
  "ideas": [ { "name": "", "line": "", "part": "<feature id or none>" } ],
  "gaps": ["<what the lists do not have, in words>"]
}

IDEA
"""${idea}"""`;
}
