"use client";
// StartZig Language - Publication sections v0.1
// Changed 2026-12-30 (later): articles show a picture only if the person added one.
// Created: 2026-12-25
// Target path in the project: src/engine/app/sections/Publication.jsx
//
// The screens of the Publication template, on what Substack gives every publication:
//   Home         the welcome (name, tagline, writer, subscribe box), the pinned post, the latest posts
//   Archive      every post, filter by tag, search
//   About        about the publication and the writer, subscribe
//   a post       title, subtitle, writer and date, the text; a paid post shows its start, then "Upgrade to paid";
//                like and comment
//   Posts        the writer's side: every post with its opens and clicks, and the editor to write and publish a new one
//   Subscribers  free and paid counts, growth over 90 days, the latest subscribers
// Posts the writer publishes in the demo join the reader's Home and Archive at once.

import { useState } from "react";
import { Heart, MessageCircle, Lock, Pin, Search } from "lucide-react";
import { hasPicture, Text, Img, useDemo } from "../kit";
import { Btn } from "./ui";
import { LineChart } from "./Metrics";
import { daily } from "../series.js";

const card = "rounded-2xl bg-white border border-zinc-200";
const dateOf = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const postsOf = (c) => [...(c.data.newPosts || []), ...c.bp.publication.posts.map((p, i) => ({ ...p, at: c.data.postDates ? c.data.postDates[p.id] : Date.now() - (i + 1) * 6 * 86400e3 }))];

function Subscribe({ compact = false }) {
  const c = useDemo();
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const sub = c.data.subscription;
  if (sub) return <div data-subscribed className="rounded-xl bg-emerald-50 text-emerald-700 text-sm font-semibold px-4 py-3">You're subscribed{sub === "paid" ? " (paid)" : ""}. New posts come to your inbox.</div>;
  return (
    <form data-subscribe onSubmit={(e) => { e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr("Enter your email"); return; } setErr(""); c.act((d, t) => { d.subscription = "free"; d.subscribers = [{ email: email.trim().slice(0, 80), plan: "free", at: Date.now() }, ...(d.subscribers || [])]; t.notify(t.me, "subscribe", `Welcome to ${c.bp.names.app}! New posts will reach you here.`, { page: "home" }, `Welcome to ${c.bp.names.app}`); }); }} className={compact ? "" : "max-w-md mx-auto"}>
      <div className="flex gap-2"><input value={email} onChange={(e) => { setEmail(e.target.value); setErr(""); }} placeholder="Type your email…" aria-describedby="sub-err" className="flex-1 h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white text-zinc-900" /><Btn type="submit">Subscribe</Btn></div>
      <div id="sub-err" aria-live="polite" className="text-sm text-rose-600 mt-1 min-h-[1.25rem]">{err}</div>
    </form>
  );
}

function PostCard({ p, big = false, onOpen, n }) {
  const c = useDemo();
  return (
    <button type="button" data-post={p.id} onClick={() => onOpen(p.id)} className={"text-left w-full group " + (big ? card + " overflow-hidden grid " + (hasPicture(c, `pub.${p.id}`) ? "md:grid-cols-2" : "") : "flex gap-4 py-4 border-b border-zinc-100 last:border-0")}>
      {hasPicture(c, `pub.${p.id}`) && <Img k={`pub.${p.id}`} word={p.tag || p.title} n={n} editable={false} className={big ? "h-64 md:h-full w-full" : "w-28 h-20 rounded-xl shrink-0"} />}
      <div className={big ? "p-6" : "min-w-0"}>
        {big && <div className="text-xs font-bold text-zinc-500 flex items-center gap-1 mb-2"><Pin size={12} />PINNED</div>}
        <div className={(big ? "text-2xl" : "text-lg") + " font-extrabold leading-snug group-hover:underline"}>{(c.demo.texts && c.demo.texts[`pub.title.${p.id}`]) || p.title}</div>
        {p.subtitle && <div className="text-zinc-500 mt-1 line-clamp-2">{p.subtitle}</div>}
        <div className="text-xs text-zinc-400 mt-2 flex items-center gap-2">{p.paid && <span className="inline-flex items-center gap-1 text-amber-700 font-semibold"><Lock size={11} />Paid</span>}{dateOf(p.at)}{p.tag && <> · {p.tag}</>}</div>
      </div>
    </button>
  );
}

function Reader({ p, back }) {
  const c = useDemo();
  const P = c.bp.publication;
  const d = c.data;
  const locked = p.paid && d.subscription !== "paid";
  const likes = (d.postLikes2 || []).filter((x) => x === p.id).length + 18;
  const liked = (d.postLikes2 || []).includes(p.id);
  const comments = (d.postComments2 || []).filter((x) => x.postId === p.id);
  const [txt, setTxt] = useState("");
  return (
    <article data-reader={p.id} className="max-w-2xl mx-auto">
      <button type="button" onClick={back} className="text-sm font-semibold text-zinc-500 mb-4">← All posts</button>
      <h1 className="text-4xl font-extrabold leading-tight"><Text p={`pub.title.${p.id}`} d={p.title} /></h1>
      {p.subtitle && <p className="text-xl text-zinc-500 mt-2">{p.subtitle}</p>}
      <div className="text-sm text-zinc-500 mt-4 pb-4 border-b border-zinc-200">{P.author} · {dateOf(p.at)}{p.tag && ` · ${p.tag}`}</div>
      <div className="mt-6 space-y-4 text-lg leading-relaxed text-zinc-800">
        {(locked ? p.body.slice(0, 1) : p.body).map((t, i) => <p key={i}>{t}</p>)}
      </div>
      {locked && (
        <div data-paywall className="mt-6 rounded-2xl border border-zinc-200 p-6 text-center bg-white">
          <Lock className="mx-auto text-amber-600" /><div className="font-extrabold text-xl mt-2">This post is for paid subscribers</div>
          <div className="text-zinc-500 mt-1">Upgrade to read the rest and every paid post.</div>
          <Btn className="mt-4" onClick={() => c.act((x, t) => { x.subscription = "paid"; t.notify(t.me, "subscribe", `You're now a paid subscriber of ${c.bp.names.app}. Thank you!`, { page: "home" }, "Upgraded to paid"); })}>Upgrade to paid</Btn>
        </div>
      )}
      <div className="mt-8 flex items-center gap-4 text-sm">
        <button type="button" aria-pressed={liked} onClick={() => c.act((x) => { x.postLikes2 = liked ? (x.postLikes2 || []).filter((y) => y !== p.id) : [...(x.postLikes2 || []), p.id]; })} className={"inline-flex items-center gap-1.5 font-semibold " + (liked ? "text-rose-600" : "text-zinc-500")}><Heart size={18} fill={liked ? "currentColor" : "none"} />{likes}</button>
        <span className="inline-flex items-center gap-1.5 text-zinc-500"><MessageCircle size={18} />{comments.length}</span>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); const t = txt.trim(); if (!t) return; c.act((x) => { x.postComments2 = [...(x.postComments2 || []), { postId: p.id, text: t.slice(0, 500), at: Date.now(), by: c.meId }]; }); setTxt(""); }} className="mt-4 flex gap-2">
        <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Write a comment" className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" /><Btn type="submit" kind="ghost">Post</Btn>
      </form>
      <div className="mt-3 space-y-2">{comments.map((x, i) => <div key={i} data-comment className="rounded-xl bg-zinc-50 p-3 text-sm"><span className="font-semibold">You</span> {x.text}</div>)}</div>
    </article>
  );
}

function useOpen() {
  const c = useDemo();
  const open = c.data.openPost;
  const set = (id) => c.act((d) => { d.openPost = id; });
  return [open, set];
}

export function PubHome() {
  const c = useDemo();
  const P = c.bp.publication;
  const posts = postsOf(c);
  const [open, setOpen] = useOpen();
  const p = posts.find((x) => x.id === open);
  if (p) return <Reader p={p} back={() => setOpen(null)} />;
  const [pin, ...rest] = posts;
  return (
    <div data-section="pubhome">
      <div className="text-center py-8">
        <div className="text-3xl font-extrabold">{c.bp.names.app}</div>
        <div className="text-zinc-500 mt-2 max-w-xl mx-auto"><Text p="pub.tagline" d={P.tagline} /></div>
        <div className="text-sm text-zinc-400 mt-1">By {P.author} · {(1200 + (c.data.subscribers || []).length).toLocaleString("en-US")} subscribers</div>
        <div className="mt-5"><Subscribe /></div>
      </div>
      {pin && <PostCard p={pin} big onOpen={setOpen} n={0} />}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-8 mt-6">
        <div><div className="text-sm font-bold text-zinc-500 mb-1">Latest</div>{rest.map((x, i) => <PostCard key={x.id} p={x} onOpen={setOpen} n={i + 1} />)}</div>
        <aside className={card + " p-4 h-fit"}><div className="text-sm font-semibold mb-2">Topics</div><div className="flex flex-wrap gap-2">{P.tags.map((t) => <span key={t} className="rounded-full bg-zinc-100 px-3 py-1 text-sm">{t}</span>)}</div></aside>
      </div>
    </div>
  );
}

export function Archive() {
  const c = useDemo();
  const P = c.bp.publication;
  const [tag, setTag] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useOpen();
  const all = postsOf(c);
  const p = all.find((x) => x.id === open);
  if (p) return <Reader p={p} back={() => setOpen(null)} />;
  const list = all.filter((x) => (!tag || x.tag === tag) && (!q || `${x.title} ${x.subtitle}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div data-section="archive" className="max-w-3xl">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button type="button" aria-pressed={!tag} onClick={() => setTag("")} className={"h-8 px-3 rounded-full text-sm font-semibold " + (!tag ? "bg-zinc-900 text-white" : "bg-zinc-100")}>All</button>
        {P.tags.map((t) => <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(t)} className={"h-8 px-3 rounded-full text-sm font-semibold " + (tag === t ? "bg-zinc-900 text-white" : "bg-zinc-100")}>{t}</button>)}
        <label className="ml-auto relative"><Search size={14} className="absolute left-3 top-3 text-zinc-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts" aria-label="Search posts" className="h-10 w-56 rounded-xl border border-zinc-200 pl-8 pr-3 text-sm" /></label>
      </div>
      {list.map((x, i) => <PostCard key={x.id} p={x} onOpen={setOpen} n={i} />)}
      {!list.length && <div className="text-zinc-500 py-8 text-center">No posts match.</div>}
    </div>
  );
}

export function PubAbout() {
  const c = useDemo();
  const P = c.bp.publication;
  return (
    <div data-section="pubabout" className="max-w-2xl mx-auto">
      <div className={card + " p-8 text-center"}>
        <Img k="pub.author" word="portrait" round className="w-20 h-20 mx-auto" />
        <div className="font-extrabold text-xl mt-3">{P.author}</div>
        <p className="text-zinc-600 mt-3 leading-relaxed"><Text p="pub.about" d={P.about} /></p>
        <div className="mt-6"><Subscribe compact /></div>
      </div>
    </div>
  );
}

export function PubPosts() {
  const c = useDemo();
  const P = c.bp.publication;
  const posts = postsOf(c);
  const [f, setF] = useState({ title: "", subtitle: "", tag: P.tags[0] || "", paid: false, body: "" });
  const [err, setErr] = useState("");
  const subs = 1200 + (c.data.subscribers || []).length;
  function publish(e) {
    e.preventDefault();
    if (!f.title.trim() || !f.body.trim()) { setErr("Write a title and the text"); return; }
    setErr("");
    c.act((d, t) => {
      d.newPosts = [{ id: `n${Date.now()}`, title: f.title.trim().slice(0, 100), subtitle: f.subtitle.trim().slice(0, 180), tag: f.tag, paid: f.paid, body: f.body.split(/\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 12), at: Date.now() }, ...(d.newPosts || [])];
      t.notify(d.me.customer, "post", `New post from ${c.bp.names.app}: ${f.title.trim()}`, { page: "home" }, `New: ${f.title.trim()}`);
    });
    setF({ title: "", subtitle: "", tag: P.tags[0] || "", paid: false, body: "" });
  }
  return (
    <div data-section="pubposts" className="grid lg:grid-cols-[minmax(0,1fr)_420px] gap-6 items-start">
      <div className={card + " overflow-hidden"}>
        <div className="grid grid-cols-[minmax(0,1fr)_70px_70px_80px] gap-2 px-4 py-2 text-xs font-semibold text-zinc-500 border-b border-zinc-100"><span>Post</span><span className="text-right">Opens</span><span className="text-right">Clicks</span><span className="text-right">Sent</span></div>
        {posts.map((p, i) => (
          <div key={p.id} data-writer-post={p.id} className="grid grid-cols-[minmax(0,1fr)_70px_70px_80px] gap-2 px-4 py-3 border-b border-zinc-100 last:border-0 items-center">
            <div className="min-w-0"><div className="font-semibold truncate">{p.title}</div><div className="text-xs text-zinc-400">{dateOf(p.at)}{p.paid ? " · Paid" : ""}</div></div>
            <span className="text-right text-sm">{p.at > Date.now() - 3600e3 ? "—" : `${[52, 48, 61, 44, 57, 39][i % 6]}%`}</span>
            <span className="text-right text-sm">{p.at > Date.now() - 3600e3 ? "—" : `${[6, 9, 4, 11, 7, 5][i % 6]}%`}</span>
            <span className="text-right text-sm text-zinc-500">{subs.toLocaleString("en-US")}</span>
          </div>
        ))}
      </div>
      <form onSubmit={publish} className={card + " p-4"} data-editor-post>
        <div className="font-semibold mb-3">New post</div>
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Title" aria-label="Title" className="w-full h-11 rounded-xl border border-zinc-200 px-3 font-semibold mb-2" />
        <input value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} placeholder="Subtitle" aria-label="Subtitle" className="w-full h-10 rounded-xl border border-zinc-200 px-3 text-sm mb-2" />
        <textarea value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} rows={7} placeholder="Write your post…" aria-label="Text" className="w-full rounded-xl border border-zinc-200 p-3 text-sm mb-2" />
        <div className="flex items-center gap-3 mb-3">
          <select value={f.tag} onChange={(e) => setF({ ...f, tag: e.target.value })} aria-label="Tag" className="h-10 rounded-xl border border-zinc-200 px-2 text-sm">{P.tags.map((t) => <option key={t}>{t}</option>)}</select>
          <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={f.paid} onChange={(e) => setF({ ...f, paid: e.target.checked })} className="w-4 h-4" />Paid subscribers only</label>
        </div>
        <div className="flex items-center gap-3"><Btn type="submit">Publish and send</Btn><span aria-live="polite" className="text-sm text-rose-600">{err}</span></div>
        <div className="text-xs text-zinc-500 mt-2">Goes to {subs.toLocaleString("en-US")} subscribers by email.</div>
      </form>
    </div>
  );
}

export function Subscribers() {
  const c = useDemo();
  const list = c.data.subscribers || [];
  const growth = daily({ name: "Subscribers", unit: "level", good: "up", typical: 1100 }, c.bp.names.app).map((v, i, a) => 900 + i * 3.4 + (v - 1100) * 0.05);
  const total = 1200 + list.length;
  const paid = Math.round(total * 0.08) + list.filter((x) => x.plan === "paid").length + (c.data.subscription === "paid" ? 1 : 0);
  return (
    <div data-section="subscribers" className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <div className={card + " p-4"}><div className="text-xs text-zinc-500">Subscribers</div><div className="text-3xl font-extrabold">{total.toLocaleString("en-US")}</div></div>
        <div className={card + " p-4"}><div className="text-xs text-zinc-500">Paid</div><div className="text-3xl font-extrabold">{paid.toLocaleString("en-US")}</div></div>
        <div className={card + " p-4"}><div className="text-xs text-zinc-500">New this month</div><div className="text-3xl font-extrabold">{94 + list.length}</div></div>
      </div>
      <div className={card + " p-4"}><div className="text-sm font-semibold mb-2">Subscribers, last 90 days</div><LineChart cur={growth} unit="level" days={90} height={200} /></div>
      <div className={card + " overflow-hidden"}>
        <div className="px-4 py-2 text-xs font-semibold text-zinc-500 border-b border-zinc-100">Latest subscribers</div>
        {list.slice(0, 10).map((s, i) => <div key={i} data-subscriber className="flex items-center gap-3 px-4 py-2.5 border-b border-zinc-100 last:border-0 text-sm"><span className="flex-1">{s.email}</span><span className={"text-xs font-bold rounded-full px-2 py-0.5 " + (s.plan === "paid" ? "bg-amber-50 text-amber-800" : "bg-zinc-100 text-zinc-600")}>{s.plan === "paid" ? "Paid" : "Free"}</span><span className="text-xs text-zinc-400 w-24 text-right">{dateOf(s.at)}</span></div>)}
      </div>
    </div>
  );
}
