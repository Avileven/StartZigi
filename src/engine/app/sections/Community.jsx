"use client";
// StartZig Language - Community feature v0.4
// Created: 2026-12-24
// Target path in the project: src/engine/app/sections/Community.jsx
//
// Founder 24.12: a community, like almost every product has today, in any kind of venture.
// Changed 2026-12-30: in Edit mode a post has an X that removes it (with Undo; never the last one).
// A Community tab: people write posts, like them and comment. A post can be about one item of the demo,
// and the item's page shows the posts about it ("From the community"). The starting posts come from the AI.

import { useState } from "react";
import { Heart, MessageCircle, Send } from "lucide-react";
import { Img, Zone, ago, useDemo, RemoveX } from "../kit";
import { Btn, nameOfUser } from "./ui";
import { communityOf, mainEntity, roles, val } from "../runtime.js";

function usePosts() {
  const c = useDemo();
  const posts = c.data.posts || communityOf(c.demo);
  const likes = c.data.postLikes || [];
  const comments = c.data.postComments || [];
  const act = (fn) => c.act((d) => {
    d.posts = (d.posts || communityOf(c.demo)).map((p) => ({ ...p }));
    d.postLikes = d.postLikes || [];
    d.postComments = d.postComments || [];
    fn(d);
  });
  return { c, posts, likes, comments, act };
}

function Post({ p, showAbout = true }) {
  const { c, posts, likes, comments, act } = usePosts();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const main = mainEntity(c.bp);
  const R = roles(main);
  const rec = p.recId ? (c.data.records[main.id] || []).find((r) => r.id === p.recId) : null;
  const mine = likes.some((l) => l.postId === p.id && l.userId === c.meId);
  const nLikes = likes.filter((l) => l.postId === p.id).length;
  const list = comments.filter((x) => x.postId === p.id);
  return (
    <article data-post={p.id} className="relative rounded-2xl border border-zinc-200 bg-white p-4 mb-3">
      <RemoveX count={posts.length} label="Remove this post" onRemove={() => act((d) => { d.posts = d.posts.filter((x) => x.id !== p.id); })} />
      <div className="flex items-center gap-2 mb-2">
        <Img k={`user.${p.userId}`} word="portrait" n={3} round className="w-8 h-8" editable={false} />
        <button type="button" onClick={() => c.go({ screen: "person", id: p.userId })} className="text-sm font-bold hover:underline">{nameOfUser(c.data, p.userId)}</button>
        <span className="text-xs text-zinc-400">{ago(p.createdAt)}</span>
      </div>
      <p className="whitespace-pre-line">{p.text}</p>
      {showAbout && rec && (
        <button type="button" onClick={() => c.go({ screen: "record", id: rec.id })} className="mt-2 inline-flex items-center gap-2 rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-200">
          About: {String((R.title && val(rec, R.title)) || main.name)}
        </button>
      )}
      <div className="flex items-center gap-4 mt-3 text-sm text-zinc-500">
        <button type="button" aria-label={mine ? "Unlike" : "Like"} onClick={() => act((d) => { const i = d.postLikes.findIndex((l) => l.postId === p.id && l.userId === c.meId); if (i >= 0) d.postLikes.splice(i, 1); else d.postLikes.push({ postId: p.id, userId: c.meId }); })}
          className={"flex items-center gap-1 " + (mine ? "text-rose-600" : "hover:text-zinc-900")}><Heart size={16} fill={mine ? "currentColor" : "none"} />{nLikes}</button>
        <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1 hover:text-zinc-900"><MessageCircle size={16} />{list.length}</button>
      </div>
      {open && (
        <div className="mt-3 border-t border-zinc-100 pt-3">
          {list.map((x, i) => <div key={i} className="text-sm py-1"><b>{nameOfUser(c.data, x.userId)}:</b> {x.text}</div>)}
          <form className="flex gap-2 mt-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; act((d) => { d.postComments.push({ postId: p.id, userId: c.meId, text: text.trim(), createdAt: Date.now() }); }); setText(""); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment" className="flex-1 min-w-0 h-9 rounded-xl border border-zinc-200 px-3 text-sm" />
            <Btn type="submit" kind="dark">Send</Btn>
          </form>
        </div>
      )}
    </article>
  );
}

function Composer({ recId = null, placeholder }) {
  const { c, act } = usePosts();
  const [text, setText] = useState("");
  const send = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    act((d) => { d.posts.unshift({ id: `post${Date.now()}`, userId: c.meId, recId, text: text.trim(), createdAt: Date.now() }); });
    setText("");
  };
  return (
    <form onSubmit={send} className="rounded-2xl border border-zinc-200 bg-white p-3 mb-4 flex gap-2 items-start">
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} rows={2} className="flex-1 outline-none resize-none text-sm p-1" />
      <Btn type="submit"><Send size={14} className="inline -mt-0.5 mr-1" />Post</Btn>
    </form>
  );
}

/** The Community tab. */
export function CommunityPage() {
  const { c, posts } = usePosts();
  const sorted = [...posts].sort((a, b) => b.createdAt - a.createdAt);
  return (
    <Zone f="f.community">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start" data-layout="community">
        <div>
          <Composer placeholder={`Share something with the ${c.demo.texts["app.name"] || c.bp.names.app} community…`} />
          {sorted.map((p) => <Post key={p.id} p={p} />)}
        </div>
        <aside className="rounded-2xl border border-zinc-200 bg-white p-4 lg:sticky lg:top-4">
          <div className="font-bold mb-3">Members</div>
          {c.data.users.map((u) => {
            const n = posts.filter((p) => p.userId === u.id).length;
            return (
              <button key={u.id} type="button" onClick={() => c.go({ screen: "person", id: u.id })} className="flex items-center gap-2 w-full py-1.5 text-left hover:opacity-80">
                <Img k={`user.${u.id}`} word="portrait" n={3} round className="w-8 h-8" editable={false} />
                <span className="flex-1 text-sm font-semibold">{u.name}</span><span className="text-xs text-zinc-500">{n} {n === 1 ? "post" : "posts"}</span>
              </button>
            );
          })}
        </aside>
      </div>
    </Zone>
  );
}

/** On an item's page: the posts about it, and a box to write one. */
export function CommunityOnRecord({ rec }) {
  const { c, posts } = usePosts();
  if (!c.has("f.community")) return null;
  const about = posts.filter((p) => p.recId === rec.id).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <Zone f="f.community" className="mt-6">
      <div className="font-bold mb-3">From the community</div>
      <Composer recId={rec.id} placeholder="Write about this…" />
      {about.map((p) => <Post key={p.id} p={p} showAbout={false} />)}
    </Zone>
  );
}
