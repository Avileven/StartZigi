// @ts-check
// StartZig Language - the phrase dictionary ("lexicon") v1
// Created: 2026-12-26
// Target path in the project: src/engine/lexicon/lexicon.js
//
// The vocabulary the engine builds with. A phrase is one thing a person can mean ("people book a time",
// "an AI writes something"), whatever words they use for it. Each phrase brings:
//   screens  section types that show it
//   features library features that do it
//   usual    what products of this kind usually also have (category knowledge, the "slang" of the field)
// WORDS: the person's own wording -> extra meaning (a budget app usually connects to the bank, has rules...).
// Built from the study of 843 ideas and 63 real products (25.12, project doc). The AI will add to it (stage 4).
// Only parts that already exist are used: no new screens are invented here.
// Changed: 2026-12-27: second things (THINGS) that come with a phrase or a word rule; new phrases (white label, audio, behavior,
// countdown, outreach) with new parts; generic word rules made narrower (browser, coding, interviews, templates, automat);
// "usually has it" lists cleaned of what the 101-idea test showed does not belong (widget/sources for AI chats, API docs for AI
// media, approvals for documents, feeds for feedback, live rooms for code; check-ins for habits are only a default now).

/** A second kind of thing the idea has (27.12): the engine adds it when the answer gave only one.
 * side: who keeps it when there are two roles; match: names of things already there that mean it is covered.
 * A field with from: 'main' takes its sample values from the titles of the main thing's records.
 * @typedef {{ name: string, plural: string, side?: 'customer'|'provider', match: RegExp, fields: {name: string, type: string, options?: string[], from?: string}[] }} Thing */
/** @typedef {{ label: string, screens: string[], features: string[], usual: string[], things?: Thing[] }} Phrase */

/** @type {Record<string, Phrase>} */
/** The second things (27.12), shared by phrases and word rules. */
export const THINGS = {
  branded: { name: 'Branded Product', plural: 'My Branded Products', side: 'customer', match: /brand|my product|store product|listing/i, fields: [{ name: 'Product name', type: 'text' }, { name: 'Based on', type: 'text', from: 'main' }, { name: 'Brand', type: 'text' }, { name: 'My price', type: 'money' }, { name: 'Status', type: 'choice', options: ['Draft', 'Live in my store'] }] },
  contact: { name: 'Contact', plural: 'Contacts', match: /contact|prospect|lead|subscriber|recipient|customer|client|audience|people/i, fields: [{ name: 'Name', type: 'text' }, { name: 'Company', type: 'text' }, { name: 'Email', type: 'text' }, { name: 'Status', type: 'choice', options: ['New', 'Contacted', 'Replied'] }] },
  deal: { name: 'Deal', plural: 'Deals', match: /deal|opportunit|pipeline/i, fields: [{ name: 'Deal', type: 'text' }, { name: 'Value', type: 'money' }, { name: 'Stage', type: 'choice', options: ['New', 'Proposal', 'Won', 'Lost'] }, { name: 'Close date', type: 'date' }] },
  invoice: { name: 'Invoice', plural: 'Invoices', match: /invoice|bill/i, fields: [{ name: 'Number', type: 'text' }, { name: 'Client', type: 'text' }, { name: 'Amount', type: 'money' }, { name: 'Due', type: 'date' }, { name: 'Status', type: 'choice', options: ['Draft', 'Sent', 'Paid'] }] },
  budget: { name: 'Budget', plural: 'Budgets', match: /budget|limit|goal/i, fields: [{ name: 'Category', type: 'text' }, { name: 'Monthly limit', type: 'money' }, { name: 'Spent', type: 'money' }] },
  event: { name: 'Event', plural: 'Events', side: 'provider', match: /event|session|class|meetup|party|wedding/i, fields: [{ name: 'Event', type: 'text' }, { name: 'Date', type: 'date' }, { name: 'Place', type: 'place' }] },
  client: { name: 'Client', plural: 'Clients', side: 'provider', match: /client|customer|brand|account|company/i, fields: [{ name: 'Client', type: 'text' }, { name: 'Contact person', type: 'text' }, { name: 'Plan', type: 'choice', options: ['Basic', 'Pro', 'Custom'] }, { name: 'Since', type: 'date' }] },
  feedback: { name: 'Feedback', plural: 'Feedback', match: /feedback|response|report|review|comment|idea|request|suggestion|survey/i, fields: [{ name: 'Feedback', type: 'longtext' }, { name: 'From', type: 'text' }, { name: 'Score', type: 'number' }, { name: 'Date', type: 'date' }] },
  warehouse: { name: 'Warehouse', plural: 'Warehouses', match: /warehouse|inventor|stock|depot/i, fields: [{ name: 'Warehouse', type: 'text' }, { name: 'City', type: 'place' }, { name: 'Capacity (pallets)', type: 'number' }, { name: 'Used (%)', type: 'number' }] },
  meeting: { name: 'Meeting', plural: 'Meetings', match: /meeting|call|recording|transcript/i, fields: [{ name: 'Meeting', type: 'text' }, { name: 'Date', type: 'date' }, { name: 'People', type: 'number' }, { name: 'Summary', type: 'longtext' }] },
  set: { name: 'Set', plural: 'Sets', match: /\bset|playlist|mix/i, fields: [{ name: 'Set', type: 'text' }, { name: 'Tracks', type: 'number' }, { name: 'Length (minutes)', type: 'number' }, { name: 'Gig date', type: 'date' }] },
  reward: { name: 'Reward', plural: 'Rewards', side: 'provider', match: /reward|prize|point/i, fields: [{ name: 'Reward', type: 'text' }, { name: 'Earned for', type: 'text' }, { name: 'Minutes or points', type: 'number' }] },
  file: { name: 'File', plural: 'Files', match: /file|document|doc|asset|attachment/i, fields: [{ name: 'File name', type: 'text' }, { name: 'Kind', type: 'choice', options: ['Doc', 'Image', 'Sheet', 'PDF'] }, { name: 'Added', type: 'date' }] },
};

export const PHRASES = {
  ai_tool: { label: 'an AI tool that makes something', screens: ['generate'], features: ['f.generate', 'f.history'], usual: ['collection'] },
  ai_media: { label: 'AI that makes pictures, video or sound', screens: ['generate'], features: ['f.generate', 'f.history'], usual: ['collection'] },
  ai_chat: { label: 'an AI chat or assistant', screens: ['generate'], features: ['f.generate', 'f.history'], usual: ['connections'] },
  ai_coach: { label: 'an AI coach or tutor', screens: ['path', 'progress', 'generate'], features: ['f.generate', 'f.reminders'], usual: ['calendar', 'stats'] },
  ai_agent: { label: 'an AI agent that does tasks', screens: ['automations', 'runs'], features: [], usual: ['connections', 'f.history'] },
  automate: { label: 'automate work between apps', screens: ['automations', 'runs', 'connections', 'templates'], features: [], usual: ['collection', 'form'] },
  api: { label: 'an API for developers', screens: ['playground', 'apidocs', 'apikeys', 'apilogs'], features: [], usual: ['metrics'] },
  dev_infra: { label: 'developer infrastructure', screens: ['apilogs', 'metrics'], features: [], usual: [] },
  monitor: { label: 'watch something and alert', screens: ['metrics', 'alerts'], features: ['f.notifications'], usual: [] },
  test: { label: 'test and check', screens: ['runs', 'alerts'], features: [], usual: [] },
  data: { label: 'numbers and analytics', screens: ['metrics'], features: [], usual: ['sources', 'alerts', 'collection'] },
  course: { label: 'learn through a course', screens: ['path', 'progress', 'builder'], features: [], usual: ['hero', 'f.payment', 'feed'] },
  habits: { label: 'build a habit or reach a goal', screens: ['progress'], features: ['f.reminders'], usual: ['checkin', 'challenges', 'calendar', 'stats'] },
  log: { label: 'keep a personal log', screens: ['collection', 'form', 'stats'], features: ['f.favorites'], usual: ['f.categories', 'calendar'] },
  docs: { label: 'documents and records', screens: ['collection', 'form', 'detail'], features: [], usual: ['f.search'] },
  approval: { label: 'ask and approve', screens: ['detail'], features: ['f.approval'], usual: [] },
  feedback: { label: 'collect feedback', screens: ['form', 'stats'], features: ['f.reactions'], usual: ['board', 'f.comments'] , things: [THINGS.feedback] },
  catalog: { label: 'a catalog to browse', screens: ['hero', 'collection', 'detail'], features: ['f.search', 'f.categories', 'f.favorites'], usual: ['f.reviews', 'stats'] },
  jobs: { label: 'jobs and applications', screens: ['hero', 'collection', 'detail'], features: ['f.search', 'f.apply'], usual: ['form', 'board'] },
  marketplace: { label: 'a marketplace between two sides', screens: ['hero', 'collection', 'detail'], features: ['f.booking', 'f.reviews', 'f.payment'], usual: ['conversation', 'f.search'] },
  shop: { label: 'sell products', screens: ['hero', 'collection', 'detail'], features: ['f.cart', 'f.order', 'f.payment'], usual: ['f.reviews', 'stats', 'collection'] },
  book: { label: 'book a time', screens: ['calendar'], features: ['f.booking', 'f.calendar', 'f.reminders'], usual: ['connections', 'f.payment', 'widgetpreview'] },
  schedule: { label: 'plan shifts or schedules', screens: ['calendar', 'board'], features: ['f.calendar', 'f.assign'], usual: ['f.approval', 'stats'] },
  events: { label: 'events with places', screens: ['calendar', 'collection'], features: ['f.capacity', 'f.calendar'], usual: ['f.payment', 'f.messages'] , things: [THINGS.event] },
  live: { label: 'live video or rooms', screens: ['live'], features: [], usual: [] },
  community: { label: 'a community that posts and talks', screens: ['feed'], features: ['f.community', 'f.posts', 'f.reactions', 'f.comments'], usual: ['calendar', 'f.search', 'conversation'] },
  chat: { label: 'people message each other', screens: ['conversation'], features: ['f.messages'], usual: [] },
  inbox: { label: 'one inbox for messages', screens: ['conversation', 'notifications'], features: ['f.messages', 'f.notifications'], usual: ['f.reminders', 'stats'] },
  social_media: { label: 'manage social media posts', screens: ['calendar', 'generate', 'metrics'], features: ['f.generate'], usual: ['connections', 'collection', 'automations'] },
  seo: { label: 'search engine ranking', screens: ['metrics', 'alerts', 'generate'], features: ['f.generate'], usual: ['sources', 'collection'] },
  ads: { label: 'ads and campaigns', screens: ['metrics', 'automations'], features: [], usual: [] },
  crm: { label: 'customers and sales pipeline', screens: ['board', 'collection', 'detail'], features: ['f.assign', 'f.reminders', 'f.messages'], usual: ['conversation', 'notifications', 'stats', 'connections'] },
  money: { label: 'track money', screens: ['stats'], features: ['f.ledger'], usual: ['f.categories', 'automations', 'connections', 'calendar'] , things: [THINGS.budget] },
  split: { label: 'split costs', screens: [], features: ['f.split'], usual: [] },
  trade: { label: 'trading and markets', screens: ['metrics', 'alerts', 'generate'], features: ['f.generate'], usual: [] },
  match: { label: 'match people', screens: ['profile'], features: ['f.match', 'f.messages'], usual: [] },
  map: { label: 'places on a map', screens: ['map'], features: [], usual: [] },
  tasks: { label: 'tasks and projects', screens: ['board', 'collection'], features: ['f.assign', 'f.reminders'], usual: ['calendar', 'stats', 'f.comments'] },
  publish: { label: 'publish posts to readers', screens: ['pubhome', 'pubposts', 'archive', 'subscribers'], features: ['f.subscriptions'], usual: ['metrics', 'generate'] },
  subscribe: { label: 'paid membership', screens: [], features: ['f.subscriptions'], usual: [] },
  service: { label: 'a service people order', screens: ['hero', 'form'], features: ['f.subscriptions', 'f.order'], usual: ['board', 'collection'] },
  widget: { label: 'a widget on a website', screens: ['widgetpreview', 'install'], features: [], usual: ['metrics', 'connections'] },
  canvas: { label: 'design on a canvas', screens: ['canvas'], features: [], usual: ['collection', 'generate', 'connections', 'f.comments'] },
  code: { label: 'write and run code', screens: ['code'], features: [], usual: ['collection'] },
  game: { label: 'a game', screens: ['game'], features: [], usual: [] },
  model3d: { label: 'a 3D model', screens: ['model3d'], features: [], usual: [] },
  device: { label: 'readings from a device', screens: ['device'], features: [], usual: [] },
  desktop: { label: 'a computer program', screens: ['desktop'], features: [], usual: [] },
  voice: { label: 'talk and listen', screens: ['voice'], features: [], usual: ['collection'] },
  interview: { label: 'job interviews (hiring, or practice for a job interview)', screens: ['code', 'calendar', 'conversation'], features: ['f.calendar', 'f.messages'], usual: ['collection', 'live'] },
  white_label: { label: "sell a maker's products under your own brand (white label, private label, dropshipping)", screens: ['storefront'], features: ['f.order'], usual: [], things: [THINGS.branded] },
  audio: { label: 'play and mix sounds or music', screens: ['player'], features: [], usual: [] },
  behavior: { label: 'see how people use a site (heatmaps, recordings)', screens: ['heatmap', 'recordings', 'metrics'], features: [], usual: [] },
  countdown: { label: 'count down to a date', screens: ['countdown'], features: [], usual: [] },
  outreach: { label: 'reach out to people by email or mail', screens: ['automations'], features: [], usual: ['metrics'], things: [THINGS.contact] },
  remind: { label: 'remind people', screens: [], features: ['f.reminders'], usual: [] },
};

/** What the person wrote -> what products like this usually have. word = how the "why" names it. */
export const WORDS = [
  { re: /subscription analytic|saas metric|\bmrr\b|churn|revenue analytic|subscription metric/i, word: 'subscription numbers', parts: ['sources', 'collection', 'alerts'] },
  { re: /budget|expense|spending|personal finance/i, word: 'budget', parts: ['f.ledger', 'f.categories', 'automations', 'connections', 'stats'] },
  { re: /invoice|bookkeep|accounting/i, word: 'invoices', parts: ['f.ledger', 'collection', 'stats'], things: [THINGS.invoice] },
  { re: /\bdeals?\b|discount|lifetime/i, word: 'deals', parts: ['f.reviews', 'f.payment', 'f.order'] },
  { re: /buy and sell|acquir|sell (?:their|your) (?:startup|business)|startups? for sale/i, word: 'buying a business', parts: ['f.approval', 'conversation', 'f.payment', 'collection'] },
  { re: /newsletter|email marketing|grow (?:their |your )?audience|subscribers/i, word: 'newsletter', parts: ['form', 'subscribers', 'automations', 'templates', 'metrics', 'pubposts'] },
  { re: /email template|email design|email builder|html email/i, word: 'email design', parts: ['canvas', 'code', 'collection', 'connections'] },
  { re: /resume|\bcv\b|cover letter/i, word: 'resume', parts: ['generate', 'collection', 'f.apply', 'stats'] },
  { re: /job interview|technical interview|coding interview|interview candidates|candidate|hiring|recruit/i, word: 'hiring', parts: ['code', 'live', 'collection', 'calendar'] },
  { re: /design service|design subscription|done.for.you|agency|agencies/i, word: 'agency', parts: ['board', 'form', 'f.order', 'collection', 'f.subscriptions'], things: [THINGS.client] },
  { re: /content marketing|seo content|blog/i, word: 'content', parts: ['calendar', 'pubposts', 'metrics'] },
  { re: /case stud|founder (?:stories|interviews)|stories of|database of/i, word: 'stories', parts: ['pubposts', 'f.search', 'collection', 'f.subscriptions', 'subscribers'] },
  { re: /chatbot|chat bot|support bot|customer support/i, word: 'chatbot', parts: ['sources', 'widgetpreview', 'connections', 'conversation', 'f.history'] },
  { re: /avatar|video/i, word: 'video', parts: ['collection', 'f.history'] },
  { re: /\bcopy\b|copywrit|marketing text|ads? copy/i, word: 'copywriting', parts: ['templates', 'f.history'] },
  { re: /referral|affiliate/i, word: 'referrals', parts: ['stats', 'collection', 'automations'] },
  { re: /social media|tweets?|twitter|\bposts? to\b|schedul\w* posts/i, word: 'social media', parts: ['calendar', 'connections', 'collection', 'metrics', 'generate'] },
  { re: /user behaviou?r|heatmap|session record|ux research|where (?:people|visitors|users) click/i, word: 'user behavior', parts: ['heatmap', 'recordings', 'form', 'widgetpreview', 'metrics', 'install', 'connections'], phrase: 'behavior' },
  { re: /analytics|traffic|visitors/i, word: 'analytics', parts: ['metrics', 'sources', 'alerts', 'install'] },
  { re: /uptime|monitor|status/i, word: 'monitoring', parts: ['alerts', 'metrics', 'notifications'] },
  { re: /\bhr\b|employee|time.off|people ops/i, word: 'employees', parts: ['calendar', 'f.approval', 'form', 'collection'] },
  { re: /time track|timesheet|hours/i, word: 'time tracking', parts: ['form', 'board', 'f.approval', 'f.reminders', 'stats'] },
  { re: /feedback|feature request|roadmap/i, word: 'feedback', parts: ['board', 'f.reactions', 'f.comments', 'feed'] },
  { re: /\bcrm\b|pipeline|\bleads?\b|sales team/i, word: 'sales', parts: ['board', 'detail', 'conversation', 'f.reminders', 'connections', 'stats'] },
  { re: /meeting|scheduling|calendar|booking/i, word: 'scheduling', parts: ['calendar', 'f.booking', 'connections', 'f.assign'] },
  { re: /course|learn|teach|students?/i, word: 'learning', parts: ['path', 'progress', 'hero', 'f.payment'] },
  { re: /coding (?:interview|challenge|practice)|learn to code|developers? learn|programming course|\bsql\b|python/i, word: 'coding', parts: ['code', 'challenges', 'stats'] },
  { re: /habit|streak|goal/i, word: 'habits', parts: ['progress', 'challenges', 'f.reminders', 'stats'] },
  { re: /workout|gym|fitness/i, word: 'workouts', parts: ['generate', 'progress', 'collection', 'f.reminders'] },
  { re: /book(?:s| club| reading)|reading/i, word: 'books', parts: ['collection', 'f.reviews', 'f.categories', 'feed', 'stats'] },
  { re: /travel|flight|hotel|\btrip/i, word: 'travel', parts: ['f.search', 'f.booking', 'f.payment', 'collection'] },
  { re: /\bcity\b|cities|nomad|remote workers/i, word: 'cities', parts: ['collection', 'f.search', 'calendar', 'conversation', 'feed'] },
  { re: /podcast/i, word: 'podcast', parts: ['voice', 'subscribers', 'metrics', 'pubposts'] },
  { re: /\bblog|publish|writers?\b|newsletter writers/i, word: 'publishing', parts: ['pubposts', 'subscribers', 'f.subscriptions', 'metrics'] },
  { re: /digital products?|sell (?:online|products)|storefront|e-?commerce/i, word: 'online store', parts: ['collection', 'f.payment', 'f.order', 'stats'] },
  { re: /no.?code|website builder|app builder|build (?:apps|websites)/i, word: 'no-code builder', parts: ['canvas', 'collection', 'automations', 'connections', 'generate'] },
  { re: /design tool|graphic design/i, word: 'design', parts: ['canvas', 'collection', 'generate'] },
  { re: /\bautomat(?:e|es|ed|ing|ion|ions)\b(?! consult)|workflow|integrat/i, word: 'automation', parts: ['automations', 'runs', 'connections', 'templates'] },
  { re: /\bapi\b|developers?/i, word: 'developers', parts: ['apidocs', 'apikeys', 'playground', 'apilogs'] },
  { re: /scrap|crawl|headless/i, word: 'scraping', parts: ['playground', 'apidocs', 'apilogs', 'metrics'] },
  { re: /\bform\b|survey|quiz/i, word: 'forms', parts: ['form', 'stats'] },
  { re: /journal|diary|every ?day|daily/i, word: 'daily', parts: ['form', 'calendar', 'f.reminders'] },
  { re: /transcri|notes? from meetings|meeting notes|meeting-to|from meetings|meetings? (?:in)?to/i, word: 'meeting notes', parts: ['voice', 'generate', 'collection', 'connections'], things: [THINGS.meeting] },
  // 27.12: the second things and the new parts
  { re: /white.?label|private.?label|drop.?ship|print.on.demand|under (?:their|your|its) own brand|own.brand(?:ed)? products/i, word: 'own brand', parts: ['storefront', 'f.order'], phrase: 'white_label', things: [THINGS.branded] },
  { re: /follow.?ups?|outreach|cold (?:email|outreach)|prospects?|direct mail|email sequences?|personali[sz]e customer messag/i, word: 'outreach', parts: ['automations'], things: [THINGS.contact] },
  { re: /warehous|inventory|logistic/i, word: 'warehousing', parts: ['map'], things: [THINGS.warehouse] },
  { re: /\bsounds?\b|music|audio|playlist|\bdj\b|meditat|white noise|breathing|sleep sounds|mixable/i, word: 'sound', parts: ['player'], phrase: 'audio' },
  { re: /\bdj\b/i, word: 'DJ', parts: [], things: [THINGS.set] },
  { re: /countdown|count down|days (?:until|till|left)|till (?:xmas|christmas)/i, word: 'countdown', parts: ['countdown'], phrase: 'countdown' },
  { re: /link.in.bio|creator store|one link|storefront|creators? (?:earn|sell)|earn a living/i, word: 'creator store', parts: ['storefront'] },
  { re: /\bmcp\b|plugin|browser extension|\bsdk\b|clipper|for (?:ai )?(?:coding )?agents|for chatgpt|for claude/i, word: 'connects to other tools', parts: ['install', 'connections'] },
  { re: /reward/i, word: 'rewards', parts: ['progress'], things: [THINGS.reward] },
  { re: /share files|files and chat|client files|projects?, clients|files,/i, word: 'files', parts: [], things: [THINGS.file] },
  { re: /manag\w* (?:projects?, )?clients|client (?:portal|work|management)|for (?:marketing )?agencies|many clients/i, word: 'clients', parts: [], things: [THINGS.client] },
];

/** Stage 1 (before the AI names phrases): the actions Gemini already returns, read as phrases. */
export const ACTION_PHRASES = {
  find_book: ['marketplace', 'book'], buy: ['shop'], post_discuss: ['community'], team_track: ['tasks'], personal_log: ['log'],
  run_tool: ['ai_tool'], watch_numbers: ['data'], use_api: ['api'], follow_program: ['course'], automate: ['automate'],
  widget: ['widget'], publish: ['publish'], play: ['game'], device: ['device'], edit_media: ['ai_media'], system_utility: ['desktop'],
};

/** The section types a demo may show at most (25.12 test: 10 loses nothing, under 8 loses a lot). */
export const MAX_SCREENS = 10;
/** The tabs one side of a demo may show at most (26.12 real test: 15 tabs were too many). */
export const MAX_TABS = 10;

/** Tab names for screens the adapter adds. */
export const SCREEN_NAMES = {
  hero: 'Home', collection: '$items', board: 'Board', calendar: 'Calendar', detail: 'Details', form: 'New', stats: 'Numbers', feed: 'Feed',
  conversation: 'Messages', notifications: 'Notifications', profile: 'Profile', generate: 'AI', canvas: 'Editor', desktop: 'App', live: 'Live',
  game: 'Play', code: 'Code', voice: 'Talk', model3d: '3D', map: 'Map', device: 'Device', metrics: 'Analytics', alerts: 'Alerts',
  sources: 'Sources', playground: 'Playground', apilogs: 'Logs', apikeys: 'API keys', webhooks: 'Webhooks', apidocs: 'API docs',
  path: 'Path', progress: 'Progress', checkin: 'Check-in', challenges: 'Challenges', builder: 'Builder', participants: 'Participants',
  automations: 'Automations', runs: 'Runs', templates: 'Templates', connections: 'Connections', widgetpreview: 'Widget', install: 'Install',
  pubhome: 'Publication', archive: 'Archive', pubabout: 'About', pubposts: 'Posts', subscribers: 'Subscribers',
  storefront: 'My store', player: 'Player', heatmap: 'Heatmap', recordings: 'Recordings', countdown: 'Countdown',
};

/** Screens that belong to the provider side (the coach, the writer, the seller) when there are two sides. */
export const PROVIDER_SCREENS = new Set(['builder', 'participants', 'pubposts', 'subscribers', 'apikeys', 'board']);

/** Sections that need a feature to show (runtime sectionOn). */
export const SCREEN_FEATURE = { conversation: 'f.messages', notifications: 'f.notifications', generate: 'f.generate', feed: 'f.posts' };

/** Which phrases the person's own text shows, by the WORDS rules. @param {string} text */
export function wordsIn(text) {
  const t = String(text || '');
  // the word as the person wrote it (26.12: the live builder shows it as the reason)
  return WORDS.filter((w) => w.re.test(t)).map((w) => { const m = t.match(w.re); return { word: m ? m[0].trim().toLowerCase() : w.word, parts: w.parts, phrase: w.phrase || '', things: w.things || [] }; });
}

/** For the prompt (stage 2): the phrase list in short. */
export const phraseList = () => Object.entries(PHRASES).map(([id, p]) => `${id}: ${p.label}`);
