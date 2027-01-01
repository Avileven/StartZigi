"use client";
// StartZig Language - Studio v0.3 (the user screen)
// Changed: 2026-12-26: a request that nothing in the app really fits gets a screen the AI builds (and can change on request).
// Changed: 2026-12-27: a request with several things builds each one (tabs first, then screens that can show their records).
// Changed: 2026-12-26: the live builder – while the demo is built, the app is drawn as it is decided (BuildPreview.jsx).
// Created: 2026-12-21. Changed 2026-12-25: Share (a link, the owner's question, email invites, the feedback that came in).
// Changed: 2027-01-01 (evening, founder): free vs Pro. Everything is free except Pro, which is its own tab: the
//   feature request in words, "Try it" on AI ideas that are not in the library, changing an AI screen. Each shows "1 Zig".
//   The counter comes from the server (zigs prop, app/api/lab-zigs). At most 5 demos at the same time (versions count once).
// Changed: 2027-01-01 (later): "For your idea" in the Features panel (the AI's 4-5 ideas for THIS product): Try it adds
//   it (library: free; otherwise the feature request builds it), then Keep or Undo. History button: every real change, Go back.
// Changed: 2027-01-01: while a marketplace is built, one question: how does a deal happen (pay / request / messages only).
//   Unanswered -> asked once at the top of the editor. The answer sets payments, the booking box and the home steps. No AI.
// Changed: 2026-12-31 (later): signed-in people's demos are saved on the server too (cloud prop, app/api/lab-demos):
//   the same "My demos" on every device; demos made before signing in go up on the next visit. Guests stay local.
// Changed: 2026-12-31: directions come from the engine (compose/directions.js): the same idea as other templates, built from the
//   same blueprint with no AI call. The AI directions call is no longer used.
// Changed: 2026-12-30 (later): "More directions for this demo" (3 other ways to build the same idea, a small AI
//   call after the build); building one makes a VERSION of the same venture (version picker, one card in My demos);
//   in Edit mode items of a list can be removed (X), with Undo.
// Changed: 2026-12-30: My demos is one column on a phone (the card no longer spills); on a phone a bar at the bottom
//   has Edit | View and Features (opens the panel); it opens in Edit, as before.
// Changed: 2026-12-29 (later): on a phone the demo takes the whole screen and the panel opens from an "Edit" button
//   as a sheet from the bottom; the header keeps only My demos, Share and Design.
// Changed: 2026-12-29: a Feedback tab next to Features and Modules (FeedbackPanel.jsx), a dot on Share and on that tab when
//   new feedback came, the email link opens a demo on that tab (/lab?demo=<id>&tab=feedback), and the left panel can be made wider.
// Changed: 2026-12-28: a Desktop / Tablet / Phone switch shows the demo at that width (DeviceFrame.jsx).
// Rewritten 2026-12-22 (approved fixes of 22.12):
//   - from the idea straight to the demo; no "This is what we understood" screen, no templates shown
//   - a small "What we understood" link: the words, every fix the validator made, and the gaps
//   - the panel: icon tiles, first what is in the demo, then what can be added; no basic parts, no "Coming later"
//   - after a feature is added the demo moves to it and lights it up
//   - content is edited in place (texts, values, categories, pictures, people)
// My demos -> Idea -> Editor (Edit / Try it, one view per role).
// AI runs once to build the demo (props.interpret). After that only the AI tool section uses AI (props.ask).
// Props:
//   interpret(idea) -> Promise<{ blueprint, log, words }>   (the site passes composeIdea with InvokeLLM)
//   interpretStream(idea, onProgress) -> same, while showing the build steps (24.12). Used when given; if the
//                   site has no streaming route yet (error STREAM_UNAVAILABLE) the Studio falls back to interpret.
//   ask(prompt)     -> Promise<string>                       optional, for the AI tool section of a demo
//   examples        optional [{ label, idea }]                shortcuts under the idea box
//   share           optional, sharing a demo (25.12): { get, save, set, invite, remove, linkOf, signInHref } (see SharePanel.jsx).
//                   Once a demo has a link (demo.share.code), every save also updates the shared copy, a few seconds later.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Plus, Trash2, X, Check, Mail, MessageSquare, Inbox, Puzzle, Boxes, Info,
  User, List, LayoutGrid, Tags, Image, CalendarCheck, Search, Heart, Star, MessageSquareText, UserPlus, MessageCircle, Bell, CalendarDays,
  Lightbulb, Users, CreditCard, Receipt, BarChart3, ListChecks, StickyNote, Share2, ShoppingCart, BadgeCheck, Repeat, Package, UserCheck, AlarmClock,
  Newspaper, ThumbsUp, GraduationCap, Wallet, HeartHandshake, FileSignature, Split, Sparkles, History, Download, Bookmark, ShieldCheck,
  KeyRound, HardDrive, Map, RefreshCw, Bot, Palette, Lock, UsersRound, Wand2, Monitor, Tablet, Smartphone,
  MessageSquareHeart, Eye, Pencil,
} from "lucide-react";
import { RETIRED, FEATURES, MODULES, getPart, levelOf, addPart, removePart, blurbOf } from "../library/library.js";
import { getEntry } from "../dictionary/dictionary.js";
import { STEPS } from "../interpret/progress.js";
import { setIdeaContext } from "../interpret/interpret.js";
import { blueprintFromContent, newDemo, migrateDemo, tools, sidesOf, roleName, pagesFor, IMPLEMENTED, focusTarget, offered as fits } from "./runtime.js";
import DemoApp from "./DemoApp";
import DeviceFrame, { DEVICES } from "./DeviceFrame";
import { applyRecipe, removeRecipe, recipeFromText, recipeFits, demoSummary } from "../compose/recipe.js";
import { applyScreen, screenData, validateScreen } from "../compose/screen.js";
import { checkScreen } from "./sections/AiScreen";
import { DESIGNS, getDesign } from "../library/designs.js";
import { loadFonts } from "./skin.js";
import SharePanel from "./SharePanel";
import FeedbackPanel from "./FeedbackPanel";
import BuildPreview, { addedLines } from "./BuildPreview";
import { shareMeta } from "./shareMeta.js";
import { directionsFor, blueprintForDirection } from "../compose/directions.js";
import { adaptBlueprint } from "../compose/adapt.js";

/* ---------------- storage (this browser) ---------------- */
let dbp = null;
function db() {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (!dbp) dbp = import("dexie").then(({ default: Dexie }) => { const x = new Dexie("startzig_demos"); x.version(1).stores({ demos: "id, updatedAt" }); return x; }).catch(() => null);
  return dbp;
}
// 30.12: versions of one venture, and the names of the templates for the directions
const BASE_LABEL = { "base.marketplace": "Marketplace", "base.community": "Community", "base.personal": "Personal tool", "base.team": "Team tool", "base.ai": "AI tool",
  "base.program": "Program", "base.publication": "Publication", "base.data": "Dashboard", "base.automation": "Automation", "base.devtool": "Developer tool", "base.widget": "Widget" };
const baseLabel = (b) => BASE_LABEL[b] || BASE_LABEL["base." + b] || "Version";
const familyOf = (d) => (d && (d.family || d.id)) || null;
const versionsOf = (list, d) => { const f = familyOf(d); return list.filter((x) => familyOf(x) === f).sort((a, b) => (a.versionNo || 1) - (b.versionNo || 1)); };
const versionName = (d) => `V${d.versionNo || 1} · ${d.versionLabel || baseLabel(d.blueprint && d.blueprint.base)}`;

// 29.12: the left panel can be dragged wider (founder: to read more in it); the demo keeps at least 420px.
const PANEL_MIN = 320, PANEL_KEY = "sz-panel-w";
const clampW = (w) => Math.round(Math.max(PANEL_MIN, Math.min(w, (typeof window !== "undefined" ? window.innerWidth : 1400) - 420, 900)));
const Dot = ({ n }) => <span data-new-feedback aria-hidden="true" title={`${n} new`} className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />;
const loadDemos = async () => { const x = await db(); return x ? (await x.table("demos").orderBy("updatedAt").reverse().toArray()).map(migrateDemo) : []; };
/* 31.12: a signed-in person's demos are kept on the server too (app/api/lab-demos), so "My demos" is the same on
   every computer and phone. The browser stays the working copy; the server gets each saved demo a moment later.
   Guests (not signed in) keep everything in the browser, as before. "syncedAt" = the last copy the server has. */
// 1.1.2027: the server and the share link get the history list without the demo copies (kept in this browser)
const lean = (d) => (d && d.history ? { ...d, history: d.history.map(({ snap, ...h }) => h) } : d); // eslint-disable-line no-unused-vars
let CLOUD = null, CLOUD_OFF = false, WHO = null; // WHO = the signed-in account (from the server)
const upTimers = {};
const putLocal = async (demo) => { const x = await db(); if (x) await x.table("demos").put(demo); };
function upload(demo) {
  if (!CLOUD || CLOUD_OFF || !demo || !demo.id) return;
  clearTimeout(upTimers[demo.id]);
  upTimers[demo.id] = setTimeout(async () => {
    if (demo.syncedBy && WHO && demo.syncedBy !== WHO) return; // another account's demo on this browser: leave it alone
    const { syncedAt, syncedBy, ...clean } = lean(demo); // eslint-disable-line no-unused-vars
    const r = await CLOUD.save(clean).catch(() => ({ error: "FAILED" }));
    if (r && r.error === "SIGN_IN") { CLOUD_OFF = true; return; }
    if (r && r.ok) { if (r.who) WHO = r.who; const x = await db(); const cur = x && (await x.table("demos").get(demo.id)); if (cur && cur.updatedAt === demo.updatedAt) await putLocal({ ...cur, syncedAt: demo.updatedAt, syncedBy: r.who || WHO }); }
  }, 1200);
}
const saveDemo = async (demo) => { await putLocal(demo); upload(demo); };
const deleteDemo = async (id) => { const x = await db(); if (x) await x.table("demos").delete(id); clearTimeout(upTimers[id]); if (CLOUD && !CLOUD_OFF) CLOUD.remove(id).catch(() => {}); };
// bring this device and the server to the same list: newer copies win; a demo deleted on another device goes here too
async function syncCloud() {
  if (!CLOUD || CLOUD_OFF) return false;
  const idx = await CLOUD.list().catch(() => ({ error: "FAILED" }));
  if (!idx || idx.error) { if (idx && idx.error === "SIGN_IN") CLOUD_OFF = true; return false; }
  if (idx.who) WHO = idx.who;
  const x = await db(); if (!x) return false;
  const local = await x.table("demos").toArray();
  const remote = Array.isArray(idx.list) ? idx.list : [];
  let changed = false;
  for (const r of remote) {
    const L = local.find((d) => d.id === r.id);
    if (L && (L.updatedAt || 0) >= r.updatedAt) { if (L.syncedAt !== L.updatedAt && L.updatedAt === r.updatedAt) await putLocal({ ...L, syncedAt: L.updatedAt, syncedBy: WHO }); continue; }
    const got = await CLOUD.get(r.id).catch(() => null);
    if (got && got.demo && got.demo.id === r.id) { await putLocal({ ...got.demo, updatedAt: r.updatedAt, syncedAt: r.updatedAt, syncedBy: WHO }); changed = true; }
  }
  for (const L of local) {
    if (L.syncedBy && L.syncedBy !== WHO) continue; // another account's demo on this browser: leave it alone
    const R = remote.find((r) => r.id === L.id);
    if (!R) {
      if (L.syncedAt) { await x.table("demos").delete(L.id); changed = true; } // the server had it, so it was deleted elsewhere
      else upload(L); // made before signing in, or before this update: send it up
    } else if ((L.updatedAt || 0) > R.updatedAt) upload(L);
  }
  return changed;
}

const ICONS = {
  "f.profiles": User, "f.items": List, "f.catalog": LayoutGrid, "f.categories": Tags, "f.images": Image, "f.booking": CalendarCheck, "f.search": Search,
  "f.favorites": Heart, "f.reviews": Star, "f.comments": MessageSquareText, "f.follow": UserPlus, "f.messages": MessageCircle, "f.notifications": Bell,
  "f.calendar": CalendarDays, "f.capacity": Users, "f.payment": CreditCard, "f.receipts": Receipt, "f.stats": BarChart3, "f.checklist": ListChecks,
  "f.note": StickyNote, "f.share": Share2, "f.cart": ShoppingCart, "f.approval": BadgeCheck, "f.subscriptions": Repeat, "f.order": Package,
  "f.assign": UserCheck, "f.reminders": AlarmClock, "f.posts": Newspaper, "f.community": UsersRound, "f.reactions": ThumbsUp, "f.course": GraduationCap, "f.ledger": Wallet,
  "f.match": HeartHandshake, "f.apply": FileSignature, "f.split": Split, "f.generate": Sparkles, "f.history": History, "f.export": Download,
  "f.presets": Bookmark, "f.confirm": ShieldCheck,
  "mod.auth": KeyRound, "mod.storage": HardDrive, "mod.email": Mail, "mod.sms": MessageSquare, "mod.payments": CreditCard, "mod.search": Search,
  "mod.maps": Map, "mod.calsync": RefreshCw, "mod.ai": Bot,
};
const nameOf = (id) => (getEntry(id) && getEntry(id).name) || id;

// requestFeature({ text, summary, ready }) -> { id, use, recipe, screen }   (the server: app/api/feature-request)
// generateScreen({ spec, summary, look, data, html?, instruction?, error? }) -> { html } (the server: app/api/feature-screen, 26.12)
// loadApproved() -> [{ id, recipe }]   (recipes the founder approved for the library)
export default function Studio({ interpret, interpretStream = null, ask = null, examples = [], requestFeature = null, generateScreen = null, loadApproved = null, share = null, directions = null, cloud = null, zigs = null }) {
  CLOUD = cloud; // 31.12: demos on the server for signed-in people
  const [screen, setScreen] = useState("loading");
  const [demos, setDemos] = useState([]);
  const [idea, setIdea] = useState("");
  const ideaRef = useRef(""); ideaRef.current = idea; // 31.12: read by the background sync
  const screenRef = useRef("loading"); screenRef.current = screen;
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  // 1.1.2027 (founder): one question while a marketplace is being built: how does a deal happen?
  const [deal, setDealState] = useState(null);
  const dealRef = useRef(null);
  const setDeal = (v) => { dealRef.current = v; setDealState(v); };
  const [error, setError] = useState("");
  const [demo, setDemoState] = useState(null);
  const demoRef = useRef(null);
  const saveTimer = useRef(null);
  const shareTimer = useRef(null);
  const [mode, setMode] = useState("edit");
  // 28.12: the demo seen as on a computer, a tablet or a phone (founder: "like Figma")
  const [device, setDevice] = useState("desktop");
  const [side, setSide] = useState("customer");
  const [tab, setTab] = useState("features");
  const [dragging, setDragging] = useState(null);
  const [toast, setToast] = useState("");
  const [drawer, setDrawer] = useState(null); // "outbox" | "understood"
  const [confirmDel, setConfirmDel] = useState(null);
  const [focus, setFocus] = useState(null); // { link, n }
  const [flashF, setFlashF] = useState(null);
  const [reqText, setReqText] = useState("");
  const [reqBusy, setReqBusy] = useState(false);
  const [reqNote, setReqNote] = useState("");
  const [approved, setApproved] = useState([]);
  // 1.1.2027 (founder): everything is free except Pro. zig = { plan, left, limit, renews, openDemos, plans } from the server
  const [zig, setZigState] = useState(null);
  const setZig = (z) => { if (z && typeof z === "object") setZigState((o) => ({ ...(o || {}), ...z })); };
  const [proNote, setProNote] = useState("");
  const [wanted, setWanted] = useState("");
  const proStop = useRef("");
  const refreshZig = () => { if (zigs) zigs.get().then((r) => { if (r && !r.error) setZig(r); }).catch(() => {}); };
  // 29.12: how many answers came since the owner last opened the Feedback tab, and the left panel's width
  const [unseen, setUnseen] = useState(0);
  // 29.12: a phone (below 768px): the panel is a sheet, opened by the Edit button
  const [phone, setPhone] = useState(false);
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    let m; try { m = window.matchMedia("(max-width: 767px)"); } catch { return undefined; }
    const on = () => setPhone(m.matches); on();
    if (m.addEventListener) m.addEventListener("change", on); else m.addListener(on);
    return () => { if (m.removeEventListener) m.removeEventListener("change", on); else m.removeListener(on); };
  }, []);
  const [panelW, setPanelW] = useState(PANEL_MIN);
  const reqRef = useRef(null);
  const sideRef = useRef("customer");
  const timers = useRef({});
  sideRef.current = side;

  useEffect(() => { refreshZig(); }, [screen === "editor"]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loadFonts(); (async () => {
    let list = await loadDemos(); setDemos(list);
    // the link in the "new feedback" email: /lab?demo=<id>&tab=feedback
    let want = null, wantTab = null;
    try { const q = new URLSearchParams(window.location.search); want = q.get("demo"); wantTab = q.get("tab"); } catch {}
    const openWanted = (l) => {
      const hit = want && l.find((d) => d.id === want);
      if (!hit) return false;
      openDemo(hit);
      if (wantTab === "feedback" && share) setTab("feedback");
      try { window.history.replaceState(null, "", window.location.pathname); } catch {}
      want = null; return true;
    };
    if (!openWanted(list)) setScreen(list.length ? "demos" : "idea");
    // 31.12: then, in the background, the demos from the person's other devices. The screen changes only if the
    // person has not started anything yet (an empty idea page becomes My demos; the email's demo opens).
    if (cloud && (await syncCloud())) {
      list = await loadDemos(); setDemos(list);
      if (want && (screenRef.current === "demos" || screenRef.current === "idea")) openWanted(list);
      else if (list.length && screenRef.current === "idea" && !ideaRef.current.trim()) setScreen("demos");
    }
  })(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { const w = Number(localStorage.getItem(PANEL_KEY)); if (w) setPanelW(clampW(w)); } catch {} }, []);
  // the dot: asked when a shared demo is opened, and every 2 minutes while it is open
  const sharedCode = demo && demo.share && demo.share.code;
  useEffect(() => {
    setUnseen(0);
    if (!share || !sharedCode || screen !== "editor") return undefined;
    const id = demo.id;
    let stop = false;
    const look = () => share.get(id).then((r) => { if (!stop && r && typeof r.unseen === "number") setUnseen(r.unseen); }).catch(() => {});
    look();
    const t = setInterval(look, 120000);
    return () => { stop = true; clearInterval(t); };
  }, [demo && demo.id, sharedCode, screen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loadApproved) loadApproved().then((l) => setApproved(Array.isArray(l) ? l.filter((x) => x && x.recipe && x.recipe.id) : [])).catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (m) => { setToast(m); setUndo(null); clearTimeout(timers.current.toast); timers.current.toast = setTimeout(() => setToast(""), 2000); };
  // 30.12: a removal can be taken back for a few seconds
  const [undo, setUndo] = useState(null);
  const removeWithUndo = (fn, text = "Removed") => {
    const before = typeof structuredClone === "function" ? structuredClone(demoRef.current) : JSON.parse(JSON.stringify(demoRef.current));
    remember(text === "Removed" ? "Removed an item" : text);
    fn();
    setToast(text); setUndo(() => () => { setDemo({ ...before }); setToast(""); setUndo(null); });
    clearTimeout(timers.current.toast); timers.current.toast = setTimeout(() => { setToast(""); setUndo(null); }, 6000);
  };
  const setDemo = (next) => {
    demoRef.current = next; setDemoState(next);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveDemo({ ...next, updatedAt: Date.now() }), 250);
    // a shared demo: the link shows the latest version (25.12)
    if (share && next && next.share && next.share.code) {
      clearTimeout(shareTimer.current);
      shareTimer.current = setTimeout(() => { const d = demoRef.current; if (d && d.id === next.id) share.save(d.id, lean(d), shareMeta(d)).catch(() => {}); }, 2500);
    }
  };
  const mutate = (fn) => {
    const next = typeof structuredClone === "function" ? structuredClone(demoRef.current) : JSON.parse(JSON.stringify(demoRef.current));
    const out = fn(next);
    setDemo(next);
    return out;
  };
  /* 1.1.2027: the history of a demo - each real change (a feature added or removed, an item removed, the design,
     the deal answer) keeps the demo as it was before it, so the person can go back to any point. Kept in this
     browser only (the server and the share link get the list without the copies). Last 15 changes. */
  const snapOf = (d) => { const { history, ...rest } = d; return typeof structuredClone === "function" ? structuredClone(rest) : JSON.parse(JSON.stringify(rest)); }; // eslint-disable-line no-unused-vars
  const remember = (label) => {
    const cur = demoRef.current; if (!cur) return;
    demoRef.current = { ...cur, history: [...(cur.history || []), { at: Date.now(), label, snap: snapOf(cur) }].slice(-15) };
  };
  function goBack(i) {
    const cur = demoRef.current; const h = cur.history || []; const e = h[i]; if (!e || !e.snap) return;
    setDemo({ ...e.snap, id: cur.id, family: cur.family, versionNo: cur.versionNo, versionLabel: cur.versionLabel, share: cur.share, history: h.slice(0, i) });
    setHistOpen(false); setTrial(null); say(`Back to before: ${e.label}`);
  }
  // an idea the person is trying: the demo before it, so Undo puts it back exactly
  const [trial, setTrial] = useState(null);
  const [histOpen, setHistOpen] = useState(false);
  const [tryBusy, setTryBusy] = useState("");
  async function tryIdea(idea) {
    const d = demoRef.current; if (!d || tryBusy) return;
    const before = snapOf(d); const hist = d.history || [];
    const ready = FEATURES.filter((p) => fits(d, p.id) && !d.parts.includes(p.id)).map((p) => p.id);
    if (idea.part && ready.includes(idea.part)) add(idea.part);
    else { setTryBusy(idea.name); await requestNew(`${idea.name}: ${idea.line}`, idea.name); setTryBusy(""); }
    if ((demoRef.current.changes || 0) !== (d.changes || 0)) setTrial({ name: idea.name, before, hist });
  }
  function keepTrial() { if (!trial) return; mutate((x) => { x.ideasDone = { ...(x.ideasDone || {}), [trial.name]: "kept" }; }); setTrial(null); }
  function undoTrial() {
    if (!trial) return; const cur = demoRef.current;
    setDemo({ ...trial.before, id: cur.id, family: cur.family, versionNo: cur.versionNo, versionLabel: cur.versionLabel, share: cur.share, history: trial.hist });
    setTrial(null); say(`Took back: ${trial.name}`);
  }

  /* ---------------- idea -> demo ---------------- */
  async function build(opts = {}) {
    // 30.12: opts.text / opts.family / opts.label / opts.no / opts.idea: a new VERSION of a venture, built from a direction
    const text = (opts.text || idea).trim();
    if (!text) { setError("Write your idea first"); return; }
    if (!opts.family && atDemoLimit()) return; // 1.1.2027: at most 5 demos at the same time
    setBusy(true); setError(""); setProgress(interpretStream ? { at: 0, details: {} } : null); setDeal(null);
    // the AI is told the names of the other demos, so it does not give this one the same name
    setIdeaContext({ avoidNames: demos.map((d) => (d.texts && d.texts["app.name"]) || (d.blueprint && d.blueprint.names && d.blueprint.names.app)).filter(Boolean) });
    try {
      let r; let streamed = false;
      if (interpretStream) {
        try {
          r = await interpretStream(text, (p) => setProgress(p));
          streamed = true;
        } catch (e) {
          if (!(e && e.message === "STREAM_UNAVAILABLE")) throw e;
          setProgress(null);
          r = await interpret(text);
        }
      } else r = await interpret(text);
      const built = r.blueprint ? r : { ...blueprintFromContent(r.content, r.words), words: r.words };
      const d = newDemo({ ...built, idea: opts.idea || text });
      // the answer to "how does a deal happen?" (a marketplace only): given while building, or asked in the editor
      if (d.blueprint.base === "base.marketplace") { if (dealRef.current && dealRef.current !== "skip") applyDeal(d, dealRef.current); else if (!dealRef.current) d.dealAsk = true; }
      if (opts.family) { d.family = opts.family; d.versionNo = opts.no; d.versionLabel = opts.label; d.direction = opts.direction || null; }
      else { d.family = d.id; d.versionNo = 1; d.versionLabel = baseLabel(d.blueprint.base); }
      if (streamed) {
        // the live builder's last step (26.12): the real tabs, and what the engine added, one line at a time
        const fin = { tabs: pagesFor(d, "customer").map((p) => p.name), added: addedLines(d.blueprint) };
        setProgress((p) => (p ? { ...p, at: STEPS.length - 1, final: fin } : p));
        await new Promise((ok) => setTimeout(ok, Math.min(2800, 1000 + fin.added.length * 350)));
      }
      setFocus(null); setFlashF(null);
      setDemo(d); setMode("edit"); setSide("customer"); setTab("features"); setScreen("editor");
      await saveDemo({ ...d, updatedAt: Date.now() }); setDemos(await loadDemos());
    } catch (e) {
      setError(e && e.message === "BUILD_LIMIT" ? "You built many demos today. You can build again tomorrow." : e && e.message === "NO_CREDITS" ? "You have no credits left." : e && e.message === "AI_LIMIT" ? "The AI limit for this month was reached." : (e && e.message) || "Something went wrong. Try again.");
    } finally { setBusy(false); setProgress(null); }
  }
  // 31.12 (founder): a direction is the SAME idea as another kind of product. No AI: the engine builds it from
  // the first version's blueprint (same things, records, brand, FAQ and plans), as a new version of the venture.
  async function buildVersion(dir) {
    const cur = demoRef.current; if (!cur || busy) return;
    const fam = familyOf(cur);
    if (!cur.family) mutate((x) => { x.family = x.id; x.versionNo = 1; x.versionLabel = x.versionLabel || baseLabel(x.blueprint.base); });
    await saveDemo({ ...demoRef.current, updatedAt: Date.now() });
    const all = await loadDemos();
    const vs = versionsOf(all, demoRef.current);
    const first = vs[0] || demoRef.current;
    const no = Math.max(...vs.map((v) => v.versionNo || 1)) + 1;
    setBusy(true); setError("");
    try {
      const { blueprint, log } = adaptBlueprint(blueprintForDirection(first.blueprint, dir.base), { idea: first.idea, words: first.words || {} });
      const d = newDemo({ blueprint, log, words: first.words || {}, idea: first.idea });
      d.aiCalls = 0;
      d.texts = { ...(first.texts || {}) };
      d.family = fam; d.versionNo = no; d.versionLabel = dir.title; d.direction = { base: dir.base, title: dir.title, line: dir.line };
      setDemo(d); setMode("edit"); setSide("customer"); setTab("features"); setScreen("editor");
      await saveDemo({ ...d, updatedAt: Date.now() }); setDemos(await loadDemos());
    } catch (e) { setError((e && e.message) || "Something went wrong. Try again."); }
    finally { setBusy(false); }
  }
  async function switchVersion(id) {
    if (demoRef.current) await saveDemo({ ...demoRef.current, updatedAt: Date.now() });
    const all = await loadDemos(); setDemos(all);
    const t = all.find((x) => x.id === id); if (t) openDemo(t);
  }
  async function deleteVersion() {
    const cur = demoRef.current; if (!cur) return;
    const vs = versionsOf(demos, cur); if (vs.length < 2) return;
    await deleteDemo(cur.id);
    const all = await loadDemos(); setDemos(all);
    const next = versionsOf(all, cur)[0]; if (next) openDemo(next);
    say("Version deleted");
  }
  function openDemo(d) { setFocus(null); setFlashF(null); const m0 = migrateDemo(d); const m = m0 && m0.parts.some((p) => RETIRED.has(p)) ? { ...m0, parts: m0.parts.filter((p) => !RETIRED.has(p)) } : m0; demoRef.current = m; setDemoState(m); setMode("edit"); setSide("customer"); setScreen("editor"); }
  // pay: payments on; request: no payment, the owner approves; messages: no booking, only messages
  function applyDeal(x, v) {
    x.deal = v; x.dealAsk = false;
    const keep = (list) => list.filter((p) => IMPLEMENTED.has(p) || p.startsWith("c.") || p.startsWith("s."));
    if (v === "pay") { const r = addPart(x.parts, "f.payment", x.base); if (!r.error) x.parts = keep(r.list); }
    else { if (x.parts.includes("f.payment")) { const r = removePart(x.parts, "f.payment", x.base); if (!r.error) x.parts = keep(r.list); } }
    if (v === "messages" && !x.parts.includes("f.messages")) { const r = addPart(x.parts, "f.messages", x.base); if (!r.error) x.parts = keep(r.list); }
    x.changes = (x.changes || 0) + 1;
  }
  function answerDeal(v) { if (v !== "skip") remember("How a deal happens"); mutate((x) => { if (v === "skip") x.dealAsk = false; else applyDeal(x, v); }); }

  // 1.1.2027 (founder): at most 5 demos at the same time, so the system is not loaded; the versions of one count once
  const openLimit = () => (zig && zig.openDemos) || 5;
  const demoCount = () => new Set(demos.map((x) => familyOf(x))).size;
  const atDemoLimit = () => !(zig && zig.plan === "owner") && demoCount() >= openLimit();

  async function backToDemos() {
    if (demoRef.current) await saveDemo({ ...demoRef.current, updatedAt: Date.now() });
    setDemos(await loadDemos()); setScreen("demos");
    if (await syncCloud()) setDemos(await loadDemos()); // 31.12: changes from other devices
  }

  /* ---------------- parts ---------------- */
  function show(id) {
    const t = focusTarget(demoRef.current, id, sideRef.current);
    setFlashF(id); clearTimeout(timers.current.flash); timers.current.flash = setTimeout(() => setFlashF(null), 4000);
    if (!t) return;
    if (t.side !== sideRef.current) setSide(t.side);
    setMode("edit");
    setFocus((f) => ({ link: t.link, n: (f ? f.n : 0) + 1 }));
  }
  function add(id) {
    setSheet(false); // on a phone: back to the demo, to see what was added
    const d = demoRef.current;
    const r = addPart(d.parts, id, d.base);
    if (r.error) { say(r.error); return; }
    if (!r.added.length) { show(id); return; }
    remember(`Added ${getPart(id)?.name || id}`);
    mutate((x) => {
      x.parts = r.list.filter((p) => IMPLEMENTED.has(p) || p.startsWith("c.") || p.startsWith("s.")); x.changes = (x.changes || 0) + 1;
      // Email / SMS: everyone in the demo gets a first message at once, so the inbox has something real in it
      if (id === "mod.email" || id === "mod.sms") {
        const app = x.texts["app.name"] || x.blueprint.names.app;
        x.data.outbox = x.data.outbox || [];
        for (const u of x.data.users) {
          if (id === "mod.email") x.data.outbox.unshift({ id: `o${Math.random().toString(36).slice(2, 9)}`, channel: "email", userId: u.id, to: `${u.name.toLowerCase().replace(/\W/g, "")}@example.com`, subject: `Welcome to ${app}, ${u.name}`, body: `Hi ${u.name},\n\nYour ${app} account is ready. We will email you here when something needs you.`, link: { page: "" }, read: false, createdAt: Date.now() });
          else x.data.outbox.unshift({ id: `o${Math.random().toString(36).slice(2, 9)}`, channel: "sms", userId: u.id, to: u.name, subject: "", body: `${app}: welcome, ${u.name}! We will text you here when something needs you.`, link: { page: "" }, read: false, createdAt: Date.now() });
        }
      }
    });
    show(id);
  }
  function remove(id) {
    const d = demoRef.current;
    const r = removePart(d.parts, id, d.base);
    if (r.error) { say(`${getPart(id).name}: ${r.error}`); return; }
    remember(`Removed ${getPart(id)?.name || id}`);
    mutate((x) => { x.parts = r.list; if (x.why) delete x.why[id]; x.changes = (x.changes || 0) + 1; });
  }

  /* ---------------- Pro (1.1.2027): what the server says when a Pro call cannot run ---------------- */
  const PRO_CODES = ["NO_ZIGS", "SIGN_IN", "ZIGS_UNAVAILABLE"];
  function proBlocked(e) {
    const code = e && e.message;
    if (!PRO_CODES.includes(code)) return false;
    proStop.current = code;
    if (e.zigs) setZig(e.zigs);
    const z = { ...(zig || {}), ...(e.zigs || {}) };
    const when = z.renews ? new Date(z.renews).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "next month";
    setProNote(code === "SIGN_IN" ? "Pro needs an account. Sign in to get 3 free Zigs every month."
      : code === "ZIGS_UNAVAILABLE" ? "Pro is not available right now. Try again later."
      : z.plan === "pro" ? `You used all ${z.limit || ""} Zigs this month. They renew on ${when}.`
      : `You used your ${z.limit || 3} free Zigs this month. They renew on ${when}, or go Pro for more.`);
    setTab("pro"); setSheet(true);
    return true;
  }

  /* ---------------- features the person asked for (24.12) ---------------- */
  function addRecipe(recipe) {
    remember(`Added ${recipe.name || "a feature"}`);
    const kept = mutate((x) => { const k = applyRecipe(x, recipe); x.changes = (x.changes || 0) + 1; return k; });
    say(`Added: ${kept.name}`);
    show(kept.id);
  }
  function removeCustom(id) { const r0 = (demoRef.current.custom || []).find((x) => x.id === id); remember(`Removed ${(r0 && r0.name) || "a feature"}`); mutate((x) => { removeRecipe(x, id); x.changes = (x.changes || 0) + 1; }); }
  async function requestNew(asked, label) {
    const text = (typeof asked === "string" ? asked : reqText).trim();
    if (!text || reqBusy) return;
    const d = demoRef.current;
    const ready = FEATURES.filter((p) => levelOf(p.id, d.base) === "advanced" && fits(d, p.id) && !d.parts.includes(p.id)).map((p) => ({ id: p.id, name: p.name, blurb: blurbOf(p.id, d.base) }));
    setReqBusy(true); proStop.current = ""; setProNote("");
    let out = null;
    try { if (requestFeature) out = await requestFeature({ text, summary: demoSummary(d, pagesFor(d, "customer")), ready }); } catch (e) { out = null; if (proBlocked(e)) { setReqBusy(false); return; } }
    setReqBusy(false); if (typeof asked !== "string") setReqText("");
    if (out && out.zigs) setZig(out.zigs);
    const pass = (out && out.pass) || "";
    if (out) remember(`Added ${label || text.slice(0, 40)}`); // 1.1.2027: one step back takes the whole request back
    // 27.12: one request can ask for several things – each part in order: ready features and tabs first, then screens
    // (a screen sees the records of a tab made for the same request, e.g. a store page that shows "my branded products")
    if (out && Array.isArray(out.parts) && out.parts.length > 1) {
      const names = []; let first = null;
      const order = [...out.parts.filter((p) => p.kind !== "screen"), ...out.parts.filter((p) => p.kind === "screen")];
      for (const p of order) {
        if (p.kind === "use" && ready.some((r) => r.id === p.use)) { add(p.use); names.push(getPart(p.use).name); continue; }
        if (p.kind === "recipe" && p.recipe) { const k = mutate((x) => { const kk = applyRecipe(x, p.recipe); x.changes = (x.changes || 0) + 1; return kk; }); names.push(k.name); first = first || k.id; continue; }
        if (p.kind === "screen" && p.screen) {
          let made = null;
          if (generateScreen) {
            setReqBusy(true); setReqNote(`Building a new screen for "${p.screen.name}" – a few seconds…`);
            made = await makeScreen({ spec: p.screen, pass });
            setReqBusy(false); setReqNote("");
          }
          const k = made
            ? mutate((x) => { const kk = applyScreen(x, { ...p.screen, html: made, request: text }); x.changes = (x.changes || 0) + 1; return kk; })
            : mutate((x) => { const kk = applyRecipe(x, recipeFromText(p.asked || p.screen.name)); x.changes = (x.changes || 0) + 1; return kk; });
          names.push(k.name); first = first || k.id;
        }
      }
      if (names.length) { say(`Added: ${names.join(", ")}`); if (first) show(first); return; }
    }
    if (out && out.use && ready.some((p) => p.id === out.use)) { add(out.use); say(`Added: ${getPart(out.use).name}`); return; }
    // 26.12: nothing in the app really fits -> the AI builds this screen (founder: after the first build, it makes it itself)
    if (out && out.screen && generateScreen) {
      setReqBusy(true); setReqNote("Building a new screen for it – a few seconds…");
      const made = await makeScreen({ spec: out.screen, pass });
      setReqBusy(false); setReqNote("");
      if (made) {
        const kept = mutate((x) => { const k = applyScreen(x, { ...out.screen, html: made, request: text }); x.changes = (x.changes || 0) + 1; return k; });
        say(`Added: ${kept.name}`); show(kept.id); return;
      }
    }
    // no answer from the AI: still a working tab, never "doesn't exist"
    addRecipe(out && out.recipe ? out.recipe : recipeFromText(text));
  }
  /** Asks the AI for a screen, checks it loads in the box, and gives it one more try with the error. html or null. */
  async function makeScreen({ spec, html = "", instruction = "", pass = "" }) {
    const d = demoRef.current;
    const look = getDesign(d.blueprint.design).c;
    const data = screenData(d, look);
    const summary = demoSummary(d, pagesFor(d, "customer"));
    let ask = { spec, summary, look, data, html, instruction, pass };
    for (let i = 0; i < 2; i++) {
      let out = null;
      try { out = await generateScreen(ask); } catch (e) { out = null; if (proBlocked(e)) return null; }
      if (out && out.zigs) setZig(out.zigs);
      if (out && out.pass) ask = { ...ask, pass: out.pass }; // its second try is part of the same Zig
      const v = validateScreen(out && out.html);
      if (!v.html) { ask = { ...ask, error: v.error || "No answer" }; continue; }
      const st = await checkScreen(v.html, data);
      if (st.ok) return v.html;
      // it came back but failed in the box: the second try fixes that page
      ask = { spec, summary, look, data, html: v.html, instruction: "", error: st.message || "It did not load", pass: ask.pass };
    }
    return null;
  }
  async function changeScreen(id, instruction) {
    const d = demoRef.current;
    const sc = (d.custom || []).find((x) => x.id === id);
    if (!sc || !generateScreen) return;
    proStop.current = "";
    const made = await makeScreen({ spec: { name: sc.name, blurb: sc.blurb, what: sc.what }, html: sc.html, instruction });
    if (!made && proStop.current) return;
    if (!made) { say("Could not change it – the screen stays as it was"); return; }
    mutate((x) => { applyScreen(x, { id, name: sc.name, what: sc.what, html: made, request: instruction }); x.changes = (x.changes || 0) + 1; });
    say("Changed");
  }

  /* ---------------- the context the demo app runs with ---------------- */
  const ctx = useMemo(() => {
    if (!demo) return null;
    const d = demo.data;
    return {
      demo, data: d, mode, side, meId: d.me[side], has: (id) => demo.parts.includes(id), levelOf: (id) => levelOf(id, demo.base),
      // every edit of words, values or pictures says "Saved", so the person knows it was kept
      act: (fn) => mutate((x) => fn(x.data, tools(x, side))), ask, focus, flash: flashF,
      saved: () => say("Saved"),
      setText: (p, v) => { mutate((x) => { x.texts[p] = v; x.changes = (x.changes || 0) + 1; }); say("Saved"); },
      setImage: (k, v) => { mutate((x) => { x.images[k] = v; x.changes = (x.changes || 0) + 1; }); say("Saved"); },
      setOptions: (entityId, fieldId, options, from, to) => { say("Saved"); return mutate((x) => {
        const f = x.blueprint.entities.find((e) => e.id === entityId)?.fields.find((y) => y.id === fieldId);
        if (!f) return;
        f.options = options;
        if (from) for (const r of x.data.records[entityId] || []) if (r.v[fieldId] === from) r.v[fieldId] = to || options[0];
        x.changes = (x.changes || 0) + 1;
      }); },
      removePart: remove,
      // 30.12: an item of a list (a home step, a quote, a highlight...) can be removed in Edit mode, with Undo
      hidden: demo.hiddenItems || {},
      hideItem: (k) => removeWithUndo(() => mutate((x) => { x.hiddenItems = { ...(x.hiddenItems || {}), [k]: true }; x.changes = (x.changes || 0) + 1; })),
      removeWithUndo,
      changeScreen: generateScreen ? changeScreen : null,
      zigLabel: zig && zig.plan === "owner" ? "" : "1 Zig", // 1.1.2027: changing an AI screen is Pro
      setSide,
    };
  }, [demo, mode, side, focus, flashF, zig && zig.plan]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ===================================== screens ===================================== */

  if (screen === "loading") return <Frame />;

  if (screen === "demos") {
    // 30.12: one card per venture; it opens the version worked on last
    const families = [];
    for (const x of demos) {
      const f = familyOf(x);
      if (families.some((g) => g.f === f)) continue;
      const vs = versionsOf(demos, x);
      families.push({ f, d: vs[0] || x, latest: x, n: vs.length });
    }
    return (
      <Frame>
        <div className="max-w-4xl mx-auto pt-8 md:pt-14 px-4 md:px-6">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">My demos</h1>
              {!(zig && zig.plan === "owner") && <div className="text-sm text-zinc-500 mt-1" data-demo-count>{families.length} of {openLimit()} demos · free</div>}
            </div>
            <button type="button" onClick={() => { setIdea(""); setError(""); setScreen("idea"); }} className="h-11 md:h-12 px-4 md:px-6 rounded-2xl bg-zinc-900 text-white font-bold flex items-center gap-2 whitespace-nowrap shrink-0"><Plus size={18} />New idea</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-demo-list>
            {families.map(({ d, latest, n }) => (
              <div key={d.id} className="rounded-2xl bg-white border border-zinc-200 p-5 min-w-0" data-demo-card>
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => openDemo(latest)} className="text-left flex-1 min-w-0">
                    <div className="text-xl font-extrabold break-words">{(d.texts && d.texts["app.name"]) || d.blueprint.names.app}</div>
                    <div className="text-sm text-zinc-500 mt-1 line-clamp-2">{d.idea}</div>
                    <div className="text-xs text-zinc-400 mt-2">{n > 1 ? <span className="font-semibold text-zinc-600" data-versions-count>{n} versions</span> : `${d.parts.filter((p) => !p.startsWith("mod.")).length} features`}</div>
                  </button>
                  {confirmDel === d.id ? (
                    <span className="flex flex-wrap justify-end items-center gap-2 text-sm">
                      <button type="button" onClick={async () => { for (const v of versionsOf(demos, d)) await deleteDemo(v.id); setConfirmDel(null); const l = await loadDemos(); setDemos(l); if (!l.length) setScreen("idea"); }} className="rounded-lg bg-rose-600 text-white px-3 py-1 font-semibold">{n > 1 ? `Delete all ${n} versions` : "Delete for good"}</button>
                      <button type="button" onClick={() => setConfirmDel(null)} className="rounded-lg border border-zinc-300 px-3 py-1">Keep</button>
                    </span>
                  ) : <button type="button" aria-label="Delete demo" onClick={() => setConfirmDel(d.id)} className="shrink-0 text-zinc-400 hover:text-rose-600"><Trash2 size={18} /></button>}
                </div>
                <button type="button" onClick={() => openDemo(latest)} className="mt-4 h-10 px-4 rounded-xl border border-zinc-300 font-semibold text-sm">Continue</button>
              </div>
            ))}
          </div>
        </div>
      </Frame>
    );
  }

  if (screen === "idea" && busy && progress) {
    return (
      <Frame>
        <div className="flex flex-col items-center pt-12 md:pt-16 px-4 md:px-6 pb-10">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Building your demo</h1>
          <p className="text-zinc-500 mt-2 max-w-xl text-center truncate w-full">{idea}</p>
          <div className="mt-8 w-full max-w-6xl grid grid-cols-1 md:grid-cols-[320px_minmax(0,1fr)] gap-6 md:gap-8 items-start">
          <div className="md:order-2 min-w-0"><BuildPreview live={progress.live} final={progress.final} /></div>
          <ol className="md:order-1 w-full space-y-2.5" data-progress>
            {STEPS.map((st, i) => {
              const state = i < progress.at ? "done" : i === progress.at ? "now" : "wait";
              const detail = progress.details[st.id];
              return (
                <li key={st.id} data-step={st.id} data-state={state}
                  className={"flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors duration-300 " + (state === "wait" ? "border-zinc-100 bg-white opacity-40" : state === "now" ? "border-zinc-900 bg-white shadow-sm" : "border-emerald-200 bg-emerald-50/50")}>
                  <span className="w-8 h-8 shrink-0 flex items-center justify-center">
                    {state === "done" ? <span className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center sz-pop"><Check size={16} strokeWidth={3} /></span>
                      : state === "now" ? <span className="w-6 h-6 rounded-full border-[3px] border-zinc-200 border-t-zinc-900 animate-spin" />
                      : <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold">{st.label}{state === "now" && <span className="sz-dots" />}</span>
                    {detail && <span key={detail} className="block text-sm text-zinc-500 truncate sz-fade">{detail}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          </div>
          {progress.live && progress.live.base === "base.marketplace" && (
            <div className="mt-6 w-full max-w-6xl"><DealQuestion value={deal} onPick={setDeal} note="Answer while we build, or skip" /></div>
          )}
          <style>{`
            @keyframes szPop { 0% { transform: scale(0.4); opacity: 0 } 70% { transform: scale(1.15) } 100% { transform: scale(1); opacity: 1 } }
            .sz-pop { animation: szPop 0.35s ease-out }
            @keyframes szFade { from { opacity: 0; transform: translateY(3px) } to { opacity: 1; transform: none } }
            .sz-fade { animation: szFade 0.4s ease-out }
            @keyframes szDots { 0% { content: "" } 25% { content: "." } 50% { content: ".." } 75% { content: "..." } }
            .sz-dots::after { content: ""; animation: szDots 1.2s steps(1) infinite }
          `}</style>
        </div>
      </Frame>
    );
  }
  if (screen === "idea") {
    return (
      <Frame>
        <div className="flex flex-col items-center pt-28 px-6">
          {demos.length > 0 && <button type="button" onClick={() => setScreen("demos")} className="self-start ml-10 -mt-16 mb-10 text-zinc-500 flex items-center gap-1"><ArrowLeft size={16} />My demos</button>}
          <h1 className="text-5xl font-extrabold tracking-tight">What's your idea?</h1>
          <p className="text-lg text-zinc-500 mt-3">Write it in your own words. We'll build a demo you can click.</p>
          <textarea value={idea} onChange={(e) => { setIdea(e.target.value); setError(""); }} aria-label="Your idea"
            placeholder="For example: people rent out their camping gear to others for a weekend"
            className="w-full max-w-3xl h-40 mt-9 rounded-2xl border-2 border-zinc-900 p-5 text-lg outline-none resize-none" />
          {examples.length > 0 && (
            <div className="w-full max-w-3xl mt-3">
              <div className="text-sm text-zinc-500 mb-2">Or try one of these:</div>
              <div className="flex flex-wrap gap-2">{examples.map((x) => <button key={x.label} type="button" onClick={() => { setIdea(x.idea); setError(""); }} className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm hover:border-zinc-900">{x.label}</button>)}</div>
            </div>
          )}
          {error && <div className="text-rose-700 mt-3">{error}</div>}
          {atDemoLimit() && (
            <div className="w-full max-w-3xl mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center gap-3" data-demo-limit>
              <div className="flex-1 min-w-[200px] text-sm"><b>You have {openLimit()} demos.</b> Delete one to build a new one. Versions of a demo count as one.</div>
              <button type="button" onClick={() => setScreen("demos")} className="h-10 px-4 rounded-xl border border-zinc-300 bg-white font-semibold text-sm">Go to My demos</button>
            </div>
          )}
          <button type="button" disabled={busy || atDemoLimit()} onClick={build} className="mt-6 h-14 px-9 rounded-2xl bg-zinc-900 text-white text-lg font-bold disabled:opacity-60">{busy ? "Building your demo…" : "Build my demo →"}</button>
        </div>
      </Frame>
    );
  }

  /* ---------------- editor ---------------- */
  if (!demo || !ctx) return <Frame />;
  const base = demo.base;
  const outCount = demo.data.outbox.length;
  const offered = (all) => all.filter((p) => levelOf(p.id, base) === "advanced" && fits(demo, p.id));
  const tile = (p, on) => {
    const Icon = ICONS[p.id] || Puzzle;
    return (
      <div key={p.id} draggable={!on} title={blurbOf(p.id, base)} data-tile={p.id}
        onDragStart={(e) => { e.dataTransfer.setData("text/plain", p.id); e.dataTransfer.effectAllowed = "copy"; setDragging(p.id); }}
        onDragEnd={() => setDragging(null)}
        className={"relative group rounded-xl border p-3 flex flex-col items-center text-center gap-1.5 " + (on ? "border-emerald-300 bg-emerald-50" : "border-zinc-200 bg-white hover:border-zinc-900 cursor-grab")}>
        <button type="button" aria-label={on ? `Show ${p.name}` : `Add ${p.name}`} onClick={() => (on ? show(p.id) : add(p.id))} className="flex flex-col items-center gap-1.5 w-full">
          <span className={"w-10 h-10 rounded-xl flex items-center justify-center " + (on ? "bg-emerald-600 text-white" : "bg-zinc-100 text-zinc-700")}><Icon size={20} /></span>
          <span className="text-xs font-semibold leading-tight">{p.name}</span>
        </button>
        {on && <button type="button" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)} className="absolute top-1 right-1 w-5 h-5 rounded-full bg-white border border-zinc-200 text-zinc-500 hover:text-rose-600 opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center justify-center"><X size={12} /></button>}
      </div>
    );
  };
  // the fixed parts of the template (its pages and Admin): shown too, so the list matches what is on the screen
  const userPages = pagesFor(demo, "customer");
  const userIds = new Set(userPages.map((p) => p.id));
  const adminFirst = sidesOf(demo.blueprint).length > 1 ? pagesFor(demo, "provider").find((p) => !userIds.has(p.id) && !p.sections.some((x) => x.type === "profile")) : null;
  const core = [
    ...userPages.filter((p) => !p.feature).map((p) => ({ id: `page.${p.id}`, name: demo.texts[`nav.customer.${p.id}`] || p.name, side: "customer", page: p.id })),
    ...(adminFirst ? [{ id: "page.admin", name: demo.texts["nav.admin"] || `${roleName(demo.blueprint, "provider")} side`, side: "provider", page: adminFirst.id }] : []),
  ];
  const openPage = (x) => { setMode("edit"); if (x.side !== sideRef.current) setSide(x.side); setFocus((f) => ({ link: { page: x.page }, n: (f ? f.n : 0) + 1 })); };
  const coreTile = (x) => (
    <div key={x.id} data-tile={x.id} title="Part of the template. It stays in the demo." className="relative rounded-xl border border-zinc-200 bg-zinc-50 p-3 flex flex-col items-center text-center gap-1.5">
      <button type="button" aria-label={`Show ${x.name}`} onClick={() => openPage(x)} className="flex flex-col items-center gap-1.5 w-full">
        <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-zinc-200 text-zinc-700">{x.id === "page.admin" ? <ShieldCheck size={20} /> : <LayoutGrid size={20} />}</span>
        <span className="text-xs font-semibold leading-tight">{x.name}</span>
      </button>
      <Lock size={10} className="absolute top-1.5 right-1.5 text-zinc-400" />
    </div>
  );
  const customTile = (r, on) => (
    <div key={r.id} title={r.blurb} data-tile={r.id} data-custom
      className={"relative group rounded-xl border p-3 flex flex-col items-center text-center gap-1.5 " + (on ? "border-emerald-300 bg-emerald-50" : "border-zinc-200 bg-white hover:border-zinc-900")}>
      <button type="button" aria-label={on ? `Show ${r.name}` : `Add ${r.name}`} onClick={() => (on ? show(r.id) : r.kind === "screen" ? (mutate((x) => { if (!x.parts.includes(r.id)) x.parts.push(r.id); x.changes = (x.changes || 0) + 1; }), show(r.id)) : addRecipe(r))} className="flex flex-col items-center gap-1.5 w-full">
        <span className={"w-10 h-10 rounded-xl flex items-center justify-center " + (on ? "bg-emerald-600 text-white" : "bg-zinc-100 text-zinc-700")}><Wand2 size={20} /></span>
        <span className="text-xs font-semibold leading-tight">{r.name}</span>
      </button>
      <span className="text-[9px] font-bold tracking-wide text-violet-600 -mt-1">CUSTOM</span>
      {on && <button type="button" aria-label={`Remove ${r.name}`} onClick={() => removeCustom(r.id)} className="absolute top-1 right-1 w-5 h-5 rounded-full bg-white border border-zinc-200 text-zinc-500 hover:text-rose-600 opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center justify-center"><X size={12} /></button>}
    </div>
  );
  const mineCustom = demo.custom || [];
  const customOn = mineCustom.filter((r) => demo.parts.includes(r.id));
  const customOff = [...mineCustom.filter((r) => !demo.parts.includes(r.id)), ...approved.map((a) => a.recipe).filter((r) => !mineCustom.some((m) => m.id === r.id || m.name.toLowerCase() === r.name.toLowerCase()) && recipeFits(demo, r))];
  function keepW(w) { const x = clampW(w); setPanelW(x); try { localStorage.setItem(PANEL_KEY, String(x)); } catch {} }
  function startResize(e) {
    e.preventDefault();
    const x0 = e.clientX, w0 = panelW;
    let last = w0;
    const move = (ev) => { last = clampW(w0 + ev.clientX - x0); setPanelW(last); };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.cursor = ""; document.body.style.userSelect = ""; keepW(last); };
    document.body.style.cursor = "col-resize"; document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  }
  // 1.1.2027: the AI's ideas for THIS product, minus the ones kept or already in the demo
  const ideasLeft = ((demo.blueprint && demo.blueprint.ideas) || []).filter((x) => !(demo.ideasDone || {})[x.name] && !(x.part && demo.parts.includes(x.part)) && !(trial && trial.name === x.name));
  // 1.1.2027: ideas the library already has are free (Features); ideas the AI must build are Pro
  const readyIds = new Set(FEATURES.filter((p) => fits(demo, p.id) && !demo.parts.includes(p.id)).map((p) => p.id));
  const ideasFree = ideasLeft.filter((x) => x.part && readyIds.has(x.part));
  const ideasPro = ideasLeft.filter((x) => !(x.part && readyIds.has(x.part)));
  const owner = !!(zig && zig.plan === "owner");
  const proReady = owner || !!(zig && zig.plan !== "guest" && !zig.unavailable && zig.left > 0);
  const zigTag = owner ? "" : " · 1 Zig";
  const ideaCard = (x, pro) => (
    <div key={x.name} className="rounded-xl border border-zinc-200 bg-white p-3" data-idea={x.name}>
      <div className="flex items-start gap-2">
        {pro ? <Sparkles size={16} className="text-violet-500 mt-0.5 shrink-0" /> : <Lightbulb size={16} className="text-amber-500 mt-0.5 shrink-0" />}
        <div className="flex-1 min-w-0"><div className="font-semibold text-sm">{x.name}</div><div className="text-xs text-zinc-500 mt-0.5">{x.line}</div></div>
      </div>
      <button type="button" disabled={!!tryBusy || !!trial || (pro && !proReady)} onClick={() => tryIdea(x)} className="mt-2 w-full h-8 rounded-lg bg-zinc-900 text-white text-xs font-semibold disabled:opacity-50" data-try>
        {tryBusy === x.name ? "Building it…" : pro ? `Try it${zigTag}` : "Try it · Free"}
      </button>
    </div>
  );
  const requestBox = (
    <div data-request className="mt-6 rounded-2xl border border-dashed border-zinc-300 p-3">
      <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-1">Describe a feature</div>
      <div className="text-xs text-zinc-500 mb-2">The AI builds it into your demo, even if it is not in the library.</div>
      <form onSubmit={(e) => { e.preventDefault(); requestNew(); }}>
        <textarea ref={reqRef} value={reqText} onChange={(e) => setReqText(e.target.value.slice(0, 300))} disabled={reqBusy || !proReady} rows={3} placeholder="e.g. Let friends split the costs of a trip"
          className="w-full rounded-xl border border-zinc-200 p-2 text-sm resize-none outline-none focus:border-zinc-900" />
        <button type="submit" disabled={!reqText.trim() || reqBusy || !proReady} className="mt-2 w-full h-10 rounded-xl bg-zinc-900 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40">
          {reqBusy ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Building your feature…</> : <><Wand2 size={16} />Build it{zigTag}</>}
        </button>
        {reqNote && <div data-req-note className="mt-2 text-xs text-zinc-500">{reqNote}</div>}
      </form>
    </div>
  );
  const panel = (all, withCore = false) => {
    const list = offered(all);
    const on = list.filter((p) => demo.parts.includes(p.id));
    const off = list.filter((p) => !demo.parts.includes(p.id));
    if (withCore) return (
      <>
        <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">In your demo</div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2 mb-5">{core.map(coreTile)}{on.map((p) => tile(p, true))}{customOn.map((r) => customTile(r, true))}</div>
        {ideasFree.length > 0 && (
          <div className="mb-5" data-ideas>
            <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">For your idea</div>
            <div className="space-y-2">{ideasFree.map((x) => ideaCard(x, false))}</div>
          </div>
        )}
        <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">Add · drag or click</div>
        {off.length || customOff.length ? <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">{off.map((p) => tile(p, false))}{customOff.map((r) => customTile(r, false))}</div> : <div className="text-sm text-zinc-500">Everything is in your demo.</div>}
        {requestFeature && <button type="button" onClick={() => setTab("pro")} className="mt-5 w-full text-left text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1.5" data-to-pro><Sparkles size={13} className="text-violet-500" />Need a feature that is not here? The AI builds it in <b>Pro</b></button>}
      </>
    );
    return (
      <>
        {(on.length > 0 || withCore) && <><div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">In your demo</div><div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2 mb-5">{withCore && core.map(coreTile)}{on.map((p) => tile(p, true))}</div></>}
        <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">Add · drag or click</div>
        {off.length ? <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">{off.map((p) => tile(p, false))}</div> : <div className="text-sm text-zinc-500">Everything is in your demo.</div>}
      </>
    );
  };

  // 1.1.2027 (founder): Pro is its own tab. Everything outside it is free; here every AI build says what it costs.
  const renewsOn = zig && zig.renews ? new Date(zig.renews).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
  const proPanel = (
    <div data-pro>
      <div className="rounded-2xl bg-zinc-900 text-white p-4">
        <div className="flex items-center gap-2 font-bold"><Sparkles size={16} className="text-violet-300" />Pro</div>
        <div className="text-xs text-zinc-300 mt-1">The AI builds new features made for your idea, even ones that are not in the library. Everything else in StartZig is free.</div>
        <div className="mt-3 rounded-xl bg-white/10 px-3 py-2.5" data-zig-counter>
          {!zig ? <div className="text-sm text-zinc-300">Loading…</div>
            : owner ? <div className="text-sm font-semibold">Unlimited · owner</div>
            : zig.plan === "guest" ? (
              <div className="text-sm"><div className="font-semibold">Sign in to get {zig.limit || 3} free Zigs every month</div>
                {share && share.signInHref && <a href={share.signInHref} className="mt-2 inline-flex h-8 px-3 rounded-lg bg-white text-zinc-900 text-xs font-bold items-center" data-pro-signin>Sign in</a>}</div>
            ) : (
              <div className="flex items-baseline gap-2"><span className="text-3xl font-extrabold" data-zig-left>{zig.left}</span>
                <span className="text-sm text-zinc-300">of {zig.limit} Zigs left this month<br /><span className="text-xs text-zinc-400">{zig.plan === "pro" ? "Pro plan" : "Free plan"}{renewsOn ? ` · renews ${renewsOn}` : ""}</span></span></div>
            )}
        </div>
        <div className="text-[11px] text-zinc-400 mt-2">1 Zig = one feature the AI builds. It is taken only when the feature is built.</div>
      </div>
      {proNote && <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm" data-pro-note>{proNote}</div>}
      {ideasPro.length > 0 && (
        <div className="mt-5" data-ideas-pro>
          <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">Ideas the AI can build for you</div>
          <div className="space-y-2">{ideasPro.map((x) => ideaCard(x, true))}</div>
        </div>
      )}
      {requestBox}
      {zig && (zig.plan === "free") && (
        <div className="mt-6" data-upgrade>
          <div className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-2">Go Pro{zig.proZigs ? ` · ${zig.proZigs} Zigs a month` : ""}</div>
          <div className="space-y-2">
            {(zig.plans || []).map((pl) => (
              <div key={pl.id} className="rounded-xl border border-zinc-200 bg-white p-3 flex items-center gap-3" data-plan={pl.id}>
                <div className="flex-1 min-w-0"><div className="font-semibold text-sm">{pl.name}{pl.note && <span className="ml-2 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5">{pl.note}</span>}</div>
                  <div className="text-xs text-zinc-500"><b className="text-zinc-900">{pl.price}</b> {pl.per}</div></div>
                <button type="button" disabled={!!wanted} onClick={async () => { const r = await zigs.want(pl.id); if (r && !r.error) setWanted(pl.id); else say("Could not save. Try again."); }}
                  className="h-9 px-3 rounded-lg bg-zinc-900 text-white text-xs font-bold disabled:opacity-40" data-choose>{wanted === pl.id ? "Saved" : "Choose"}</button>
              </div>
            ))}
          </div>
          {wanted && <div className="mt-2 text-xs text-zinc-600" data-wanted>Thanks. Pro payments open soon. We saved your choice.</div>}
          <div className="mt-2 text-[11px] text-zinc-400">No yearly commitment.</div>
        </div>
      )}
    </div>
  );

  // 30.12: the versions of this venture, and the directions not built yet (kept on the first version)
  const fam = versionsOf(demos.filter((x) => x.id !== demo.id).concat(demo), demo);
  // 31.12: the engine's directions (same idea, other templates), minus templates already built in this venture
  const dirs = directionsFor((fam[0] || demo).blueprint).filter((dd) => !fam.some((v) => v.blueprint && v.blueprint.base === dd.base));

  // the panel's content: beside the demo on a computer, in the Edit sheet on a phone
  const panelBody = (
    <>
            <div className="flex gap-1 bg-zinc-100 rounded-xl p-1 mb-4">
              {[["features", "Features", Puzzle], ["modules", "Modules", Boxes], ...(share ? [["feedback", "Feedback", MessageSquareHeart]] : []), ...(requestFeature ? [["pro", "Pro", Sparkles]] : [])].map(([k, l, Icon]) => (
                <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={"relative flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 " + (tab === k ? "bg-white shadow-sm" : "text-zinc-500")}><Icon size={14} />{l}{k === "feedback" && unseen > 0 && <Dot n={unseen} />}</button>
              ))}
            </div>
            {tab === "features" && panel(FEATURES, true)}
            {tab === "pro" && proPanel}
            {tab === "modules" && <><div className="text-xs text-zinc-500 mb-3">How the app reaches people outside it.</div>{panel(MODULES.filter((m) => m.id === "mod.email" || m.id === "mod.sms"))}</>}
            {tab === "feedback" && share && (
              <FeedbackPanel demo={demo} api={share} say={say} onSeen={() => setUnseen(0)} openShare={() => setDrawer("share")}
                onAddFeature={(t) => { setReqText(t.slice(0, 300)); setReqNote(""); setTab("pro"); setSheet(true); setTimeout(() => { const el = reqRef.current; if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.focus(); } }, 50); }} />
            )}
    </>
  );

  return (
    <div className="h-screen flex flex-col bg-zinc-100 text-zinc-900" dir="ltr">
      <header className="h-16 shrink-0 bg-white border-b border-zinc-200 flex items-center px-3 md:px-5 gap-2 md:gap-3">
        <button type="button" onClick={backToDemos} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft size={16} />{phone && fam.length > 1 ? "" : "My demos"}</button>
        <span className="font-extrabold hidden md:inline">Start<span className="text-rose-600">Zig</span></span>
        {fam.length > 1 && (
          <span className="flex items-center gap-1" data-versions>
            <select aria-label="Version" value={demo.id} onChange={(e) => switchVersion(e.target.value)} className="h-9 max-w-[7.5rem] md:max-w-[14rem] rounded-xl border border-zinc-300 bg-white px-2 text-sm font-semibold truncate">
              {fam.map((v) => <option key={v.id} value={v.id}>{versionName(v)}</option>)}
            </select>
            {confirmDel === "version" ? (
              <span className="flex items-center gap-1 text-xs"><button type="button" onClick={() => { setConfirmDel(null); deleteVersion(); }} className="rounded-lg bg-rose-600 text-white px-2 py-1 font-semibold">Delete version</button><button type="button" onClick={() => setConfirmDel(null)} className="rounded-lg border border-zinc-300 px-2 py-1">Keep</button></span>
            ) : <button type="button" aria-label="Delete this version" title="Delete this version" onClick={() => setConfirmDel("version")} className="w-8 h-8 rounded-lg text-zinc-400 hover:text-rose-600 flex items-center justify-center"><Trash2 size={16} /></button>}
          </span>
        )}
        <button type="button" onClick={() => setDrawer("understood")} className="text-xs text-zinc-500 hover:text-zinc-900 hidden md:flex items-center gap-1 ml-2"><Info size={14} />What we understood</button>
        <div className="flex-1" />
        {!phone && <Seg value={mode} onChange={setMode} options={[["edit", "Edit"], ["try", "Preview"]]} />}

        <div className="hidden md:flex bg-zinc-100 rounded-xl p-1" data-device-switch>
          {DEVICES.map((x) => { const I = { desktop: Monitor, tablet: Tablet, phone: Smartphone }[x.id]; return (
            <button key={x.id} type="button" aria-pressed={device === x.id} title={x.name} aria-label={x.name} onClick={() => setDevice(x.id)}
              className={"px-2.5 py-1.5 rounded-lg " + (device === x.id ? "bg-white shadow-sm" : "text-zinc-500")}><I size={16} /></button>
          ); })}
        </div>
        <div className="flex-1" />
        {(demo.history || []).length > 0 && (
          <div className="relative">
            <button type="button" onClick={() => setHistOpen((v) => !v)} aria-label="History" aria-expanded={histOpen} data-history-open
              className="h-10 px-3 rounded-xl border border-zinc-300 bg-white font-semibold text-sm flex items-center gap-2"><History size={16} />{phone ? null : "History"}</button>
            {histOpen && (
              <div className="absolute right-0 top-12 z-50 w-80 max-h-96 overflow-auto rounded-2xl border border-zinc-200 bg-white shadow-xl p-2" data-history>
                <div className="px-2 py-1.5 text-xs font-bold text-zinc-500 uppercase tracking-wide">Changes · newest first</div>
                {[...(demo.history || [])].map((h, i) => ({ ...h, i })).reverse().map((h) => (
                  <div key={h.at + "-" + h.i} className="flex items-center gap-2 rounded-xl px-2 py-2 hover:bg-zinc-50" data-history-item>
                    <div className="flex-1 min-w-0"><div className="text-sm font-semibold truncate">{h.label}</div><div className="text-xs text-zinc-400">{new Date(h.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div></div>
                    {h.snap && <button type="button" onClick={() => goBack(h.i)} className="shrink-0 rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-semibold" data-go-back>Go back</button>}
                  </div>
                ))}
                <div className="px-2 pt-1 text-[11px] text-zinc-400">Go back returns the demo to just before that change.</div>
              </div>
            )}
          </div>
        )}
        {share
          ? <button type="button" onClick={() => setDrawer("share")} aria-label="Share" className="relative h-10 px-3 md:px-4 rounded-xl border border-zinc-300 bg-white font-semibold text-sm flex items-center gap-2"><Share2 size={16} />{phone && fam.length > 1 ? null : "Share"}{unseen > 0 && <Dot n={unseen} />}</button>
          : <button type="button" onClick={() => say("Sharing is coming soon")} className="h-10 px-4 rounded-xl border border-zinc-300 bg-white font-semibold text-sm flex items-center gap-2">Share <Soon /></button>}
        <button type="button" onClick={() => setDrawer("design")} aria-label={phone ? "Design" : undefined} className="h-10 px-3 md:px-4 rounded-xl bg-zinc-900 text-white font-semibold text-sm flex items-center gap-2"><Palette size={16} />{phone ? null : <>Design · {getDesign(demo.blueprint.design).name}</>}</button>
      </header>

      <div className="flex-1 flex min-h-0">
        {mode === "edit" && !phone && (
          <>
          <aside data-panel className="shrink-0 bg-white p-4 overflow-y-auto" style={{ width: panelW }}>
            {panelBody}
          </aside>
          <div role="separator" aria-orientation="vertical" aria-label="Panel width" title="Drag to make the panel wider" tabIndex={0} data-panel-handle
            onPointerDown={startResize} onDoubleClick={() => keepW(PANEL_MIN)}
            onKeyDown={(e) => { if (e.key === "ArrowRight") keepW(panelW + 40); if (e.key === "ArrowLeft") keepW(panelW - 40); }}
            className="w-1.5 shrink-0 cursor-col-resize bg-zinc-200 hover:bg-zinc-400 active:bg-zinc-500 transition-colors" />
          </>
        )}
        <main className={"flex-1 overflow-y-auto " + (phone ? "p-0" : "p-5 ") + (!phone && mode === "try" && device === "desktop" ? "px-16" : "")}
          onDragOver={(e) => { if (dragging) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } }}
          onDrop={(e) => { if (!dragging) return; e.preventDefault(); const id = e.dataTransfer.getData("text/plain") || dragging; setDragging(null); if (id) add(id); }}>
          <div className={"rounded-2xl transition " + (dragging ? "outline outline-[3px] outline-dashed outline-rose-500 outline-offset-4" : "")}>
            {trial && (
              <div className={"max-w-5xl mx-auto mb-4 rounded-2xl bg-zinc-900 text-white px-4 py-3 flex items-center gap-3 " + (phone ? "mx-3 mt-3" : "")} data-trial>
                <Lightbulb size={18} className="text-amber-300 shrink-0" />
                <div className="flex-1 min-w-0 text-sm"><b>Trying: {trial.name}</b><span className="text-zinc-400"> · keep it in the demo, or take it back</span></div>
                <button type="button" onClick={undoTrial} className="rounded-lg bg-white/15 hover:bg-white/25 px-3 py-1.5 text-sm font-semibold" data-trial-undo>Undo</button>
                <button type="button" onClick={keepTrial} className="rounded-lg bg-white text-zinc-900 px-3 py-1.5 text-sm font-semibold" data-trial-keep>Keep</button>
              </div>
            )}
            {demo.dealAsk && mode === "edit" && demo.blueprint.base === "base.marketplace" && (
              <div className={"max-w-5xl mx-auto mb-4 " + (phone ? "px-3 pt-3" : "")}><DealQuestion value={null} onPick={answerDeal} note="One question to fit the demo to your idea" onSkip={() => answerDeal("skip")} /></div>
            )}
            {dragging && <div className="text-center text-sm font-semibold text-rose-600 mb-2">Drop here to add {getPart(dragging)?.name}</div>}
            {phone ? <DemoApp ctx={ctx} /> : <DeviceFrame device={device}><DemoApp ctx={ctx} /></DeviceFrame>}
          </div>
          {mode === "edit" && dirs.length > 0 && (
            <section className={"max-w-5xl mx-auto " + (phone ? "px-4 py-6" : "mt-8 mb-4")} data-directions>
              <div className="flex items-baseline justify-between gap-3 mb-3">
                <h2 className="text-lg font-extrabold">More directions for this demo</h2>
                <span className="text-xs text-zinc-500">The same idea as another kind of product, built as a new version</span>
              </div>
              {(
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {dirs.map((dd) => (
                    <div key={dd.title} className="rounded-2xl bg-white border border-zinc-200 p-4 flex flex-col" data-direction={dd.title}>
                      <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">{baseLabel(dd.base)}</span>
                      <div className="font-extrabold mt-1">{dd.title}</div>
                      <div className="text-sm text-zinc-600 mt-1 flex-1">{dd.line}</div>
                      <button type="button" onClick={() => buildVersion(dd)} disabled={busy} className="mt-3 h-10 rounded-xl bg-zinc-900 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"><Wand2 size={15} />Build this version</button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
          {phone && <div className="h-20" />}
        </main>
      </div>

      {/* 30.12 (founder): on a phone, one bar at the bottom: Edit | View, and Features (in Edit) */}
      {phone && !sheet && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-full bg-zinc-900 p-1.5 shadow-xl" data-phone-bar>
          <div className="flex rounded-full bg-zinc-800 p-0.5" role="group" aria-label="Mode">
            {[["edit", "Edit", Pencil], ["try", "View", Eye]].map(([k, l, I]) => (
              <button key={k} type="button" aria-pressed={mode === k} data-mode={k} onClick={() => setMode(k)}
                className={"h-9 px-3.5 rounded-full text-sm font-semibold flex items-center gap-1.5 " + (mode === k ? "bg-white text-zinc-900" : "text-zinc-300")}><I size={14} />{l}</button>
            ))}
          </div>
          {mode === "edit" && (
            <button type="button" onClick={() => setSheet(true)} data-edit-open
              className="relative h-9 px-4 rounded-full bg-white/10 text-white text-sm font-semibold flex items-center gap-1.5"><Puzzle size={14} />Features{unseen > 0 && <Dot n={unseen} />}</button>
          )}
        </div>
      )}
      {phone && sheet && (
        <div className="fixed inset-0 z-40 bg-black/40 flex items-end" onClick={() => setSheet(false)}>
          <div data-sheet className="w-full h-[82vh] bg-white rounded-t-2xl flex flex-col" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit your demo">
            <div className="flex items-center justify-between px-4 pt-3 pb-2 shrink-0">
              <button type="button" onClick={() => { setSheet(false); setDrawer("understood"); }} className="text-xs text-zinc-500 flex items-center gap-1"><Info size={14} />What we understood</button>
              <button type="button" aria-label="Close" onClick={() => setSheet(false)} className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-6" data-panel-phone>{panelBody}</div>
          </div>
        </div>
      )}

      {drawer && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={() => setDrawer(null)}>
          <div className="w-full max-w-[480px] h-full bg-white p-5 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-1"><h2 className="text-xl font-extrabold">{drawer === "outbox" ? "Outbox" : drawer === "design" ? "Design" : drawer === "share" ? "Share your demo" : "What we understood"}</h2><button type="button" aria-label="Close" onClick={() => setDrawer(null)}><X size={20} /></button></div>
            {drawer === "share" ? (
              <div className="mt-4"><SharePanel demo={demo} api={share} say={say} onShared={(code) => mutate((x) => { x.share = { code }; })} /></div>
            ) : drawer === "design" ? (
              <>
                <div className="text-xs text-zinc-500 mb-4">A starting look for the whole demo. Switch any time; your content stays.</div>
                {DESIGNS.map((x) => <DesignCard key={x.id} d={x} on={getDesign(demo.blueprint.design).id === x.id} pick={() => { remember(`Design: ${x.name}`); mutate((y) => { y.blueprint.design = x.id; y.changes = (y.changes || 0) + 1; }); say(`Design changed to ${x.name}`); }} />)}
              </>
            ) : drawer === "outbox" ? (
              <>
                <div className="text-xs text-zinc-500 mb-4">What the demo would have sent. Nothing is sent for real.</div>
                {demo.data.outbox.length ? demo.data.outbox.map((o) => (
                  <div key={o.id} className="rounded-xl border border-zinc-200 p-3 mb-2 text-sm">
                    <div className="flex items-center gap-2 text-xs text-zinc-500">{o.channel === "email" ? <Mail size={13} /> : <MessageSquare size={13} />}{o.channel === "email" ? "Email" : "SMS"} to {o.to}</div>
                    {o.subject && <div className="font-semibold mt-1">{o.subject}</div>}
                    <div className="whitespace-pre-line text-zinc-700 mt-1">{o.body}</div>
                  </div>
                )) : <div className="text-sm text-zinc-500">Nothing sent yet.</div>}
              </>
            ) : <Understood demo={demo} />}
          </div>
        </div>
      )}
      {toast && <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-zinc-900 text-white px-4 py-2.5 text-sm z-50 flex items-center gap-2"><Check size={14} />{toast}{undo && <button type="button" onClick={undo} className="ml-2 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1 font-semibold" data-undo>Undo</button>}</div>}
    </div>
  );
}

/** The small "What we understood" drawer: the idea's words, the fixes the validator made, and the gaps. */
function Understood({ demo }) {
  const w = demo.words || {};
  const bp = demo.blueprint;
  const log = demo.log || [];
  const row = (k, v) => <div className="flex gap-3 py-2 border-b border-zinc-100 text-sm"><span className="w-28 text-zinc-500 shrink-0">{k}</span><span className="flex-1">{v || <span className="text-zinc-400">Not stated</span>}</span></div>;
  return (
    <div className="text-sm">
      <div className="text-xs text-zinc-500 mb-3 line-clamp-3">“{demo.idea}”</div>
      {row("Who is inside", w.structure ? nameOf(w.structure) : "")}
      {row("What it does", (w.jobs || []).map(nameOf).join(", "))}
      {row("Facts", (w.traits || []).map(nameOf).join(", "))}
      {row("Roles", bp.names.roles.join(", "))}
      {row("Things it keeps", bp.entities.map((e) => e.plural).join(", "))}
      <div className="font-bold mt-5 mb-2">What we fixed while building</div>
      {log.length ? log.map((l, i) => <div key={i} className="py-1.5 border-b border-zinc-100"><span className={"text-[10px] font-bold rounded px-1 mr-2 " + (l.act === "dropped" ? "bg-rose-50 text-rose-700" : l.act === "added" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>{l.act}</span>{l.message}</div>)
        : <div className="text-zinc-500">Nothing needed fixing.</div>}
      <div className="font-bold mt-5 mb-2">Not in the library yet</div>
      {bp.gaps && bp.gaps.length ? bp.gaps.map((g, i) => <div key={i} className="py-1">• {g}</div>) : <div className="text-zinc-500">Nothing.</div>}
    </div>
  );
}

/** A card in the Design gallery: a small picture of the design. */
function DesignCard({ d, on, pick }) {
  const c = d.c;
  return (
    <button type="button" aria-label={`Use design ${d.name}`} aria-pressed={on} onClick={pick} className={"w-full text-left rounded-2xl border-2 mb-3 overflow-hidden " + (on ? "border-zinc-900" : "border-transparent hover:border-zinc-300")}>
      <div style={{ background: c.bg, fontFamily: d.fonts.body }}>
        <div className="flex items-center gap-2 px-3 h-9" style={{ background: c.head, color: c.headInk }}><span className="w-5 h-5 rounded-full" style={{ background: c.primary }} /><span className="text-sm" style={{ fontFamily: d.fonts.display, fontWeight: 700 }}>{d.name}</span></div>
        <div className="px-4 py-4" style={{ background: c.hero, color: c.heroInk }}>
          <div className="text-[10px] font-semibold tracking-widest" style={{ color: c.heroAccent, fontFamily: d.fonts.eyebrow, textTransform: d.upper ? "uppercase" : "none" }}>A starting look</div>
          <div className="text-2xl leading-tight mt-1" style={{ fontFamily: d.fonts.display, fontWeight: d.id === "design.editorial" ? 400 : 800 }}>Make it yours. <span style={{ color: c.heroAccent, fontStyle: d.italic ? "italic" : "normal" }}>Try it now.</span></div>
          <span className="inline-block mt-3 px-3 py-1 text-xs font-semibold" style={{ background: c.primary, color: c.primaryInk, borderRadius: d.r.btn }}>Get started</span>
        </div>
        <div className="flex gap-2 p-3">{[0, 1].map((i) => <div key={i} className="flex-1 h-12" style={{ background: c.surface, border: `1px solid ${c.line}`, borderRadius: d.r.card }} />)}</div>
      </div>
      <div className="px-3 py-2 bg-white flex items-center justify-between"><span className="font-bold text-sm">{d.name}</span><span className="text-xs text-zinc-500">{on ? "In use" : d.mood.split(":")[0]}</span></div>
    </button>
  );
}

function Frame({ children }) {
  return <div className="min-h-screen bg-zinc-100 text-zinc-900" dir="ltr"><header className="h-16 bg-white border-b border-zinc-200 flex items-center px-7"><span className="font-extrabold text-lg">Start<span className="text-rose-600">Zig</span></span></header>{children}</div>;
}
function Seg({ value, onChange, options }) {
  return <div className="flex bg-zinc-100 rounded-xl p-1">{options.map(([k, l]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={"px-4 py-1.5 rounded-lg font-bold text-sm whitespace-nowrap " + (value === k ? "bg-white shadow-sm" : "text-zinc-500")}>{l}</button>)}</div>;
}
function Soon({ dark }) { return <span className={"text-[10px] font-bold px-1.5 py-0.5 rounded " + (dark ? "bg-zinc-700 text-zinc-300" : "bg-zinc-100 text-zinc-500")}>SOON</span>; }

// 1.1.2027: the one question that changes how a marketplace works
const DEALS = [
  { k: "pay", label: "Book and pay in the app", line: "People pick dates and pay online; the other side is paid automatically" },
  { k: "request", label: "Request, then approve", line: "People send a request; the owner approves; money is settled in person" },
  { k: "messages", label: "Listings and messages only", line: "People browse and message; they arrange everything between themselves" },
];
function DealQuestion({ value, onPick, note, onSkip }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 md:p-5" data-deal-question>
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <div className="font-bold">How should a deal happen?</div>
        {note && <div className="text-xs text-zinc-500">{note}</div>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {DEALS.map((x) => (
          <button key={x.k} type="button" onClick={() => onPick(x.k)} aria-pressed={value === x.k} data-deal={x.k}
            className={"text-left rounded-xl border p-3 transition-colors " + (value === x.k ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 hover:border-zinc-400")}>
            <div className="font-semibold text-sm flex items-center gap-2">{value === x.k && <Check size={14} />}{x.label}</div>
            <div className={"text-xs mt-1 " + (value === x.k ? "text-zinc-300" : "text-zinc-500")}>{x.line}</div>
          </button>
        ))}
      </div>
      <div className="mt-3 text-right"><button type="button" onClick={() => (onSkip ? onSkip() : onPick("skip"))} className={"text-sm " + (value === "skip" ? "font-semibold text-zinc-900" : "text-zinc-500 hover:text-zinc-900")} data-deal="skip">Skip</button></div>
    </div>
  );
}
