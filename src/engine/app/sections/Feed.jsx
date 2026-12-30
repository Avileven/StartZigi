"use client";
// StartZig Language - Feed section v0.3 (posts)
// Changed 2026-12-30 (later): a post shows a picture only if the person added one.
// Changed 2026-12-30: in Edit mode a post has an X that removes it (with Undo; never the last one).
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Feed.jsx
//
// Newest posts first, a box at the top to write one. Likes come with "Reactions", comments with "Comments".

import { useState } from "react";
import { ThumbsUp, MessageCircle, ImagePlus } from "lucide-react";
import { hasPicture, Img, ago, pickPicture, useDemo, Zone, RemoveX } from "../kit";
import { Btn, Empty, FieldValue, nameOfUser } from "./ui";
import { Comments } from "./Detail";
import { roles, val, titleOf, entityOf, mainEntity } from "../runtime.js";

export default function Feed({ section }) {
  const c = useDemo();
  const { data: d, A } = c;
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  const R = roles(entity);
  const body = R.desc || R.title;
  const [text, setText] = useState("");
  const [pic, setPic] = useState(null);
  const [open, setOpen] = useState(null);
  const list = [...(d.records[entity.id] || [])].sort((a, b) => b.createdAt - a.createdAt);
  const post = (e) => {
    e.preventDefault();
    if (!text.trim() || !body) return;
    const v = { [body.id]: text.trim() };
    if (R.title && R.title !== body && /title|name|subject|headline/i.test(R.title.name)) v[R.title.id] = text.trim().slice(0, 60);
    for (const f of entity.fields) if (f.type === "choice" && !v[f.id]) v[f.id] = f.options[0];
    const id = A.saveRecord(entity.id, v);
    if (pic) c.setImage(`rec.${id}`, pic);
    setText(""); setPic(null);
  };
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-6 mb-6 items-start" data-layout="feed">
    <div>
      <form onSubmit={post} className="rounded-2xl border border-zinc-200 bg-white p-4 mb-4">
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={`Write a ${entity.name.toLowerCase()}…`} className="w-full h-20 outline-none resize-none text-sm" />
        {pic && <img src={pic} alt="" className="h-24 rounded-lg object-cover mb-2" />}
        <div className="flex justify-between items-center">
          <button type="button" onClick={async () => { const p = await pickPicture(); if (p) setPic(p); }} className="text-sm text-zinc-500 flex items-center gap-1"><ImagePlus size={16} />Picture</button>
          <Btn type="submit">Post</Btn>
        </div>
      </form>
      {!list.length && <Empty>No {entity.plural.toLowerCase()} yet. Write the first one.</Empty>}
      {list.map((r) => {
        const liked = d.reactions.some((x) => x.recId === r.id && x.userId === c.meId);
        const likes = d.reactions.filter((x) => x.recId === r.id).length;
        const comments = d.comments.filter((x) => x.recId === r.id).length;
        const own = c.demo.images[`rec.${r.id}`];
        const head = R.title && R.title !== body ? val(r, R.title) : "";
        const extra = entity.fields.filter((f) => f !== body && f !== R.title && f.type !== "image" && val(r, f) !== undefined && val(r, f) !== "").slice(0, 3);
        return (
          <article key={r.id} data-rec={r.id} className="relative rounded-2xl border border-zinc-200 bg-white p-4 mb-3">
            <RemoveX count={(d.records[entity.id] || []).length} label="Remove this post" onRemove={() => c.A.deleteRecord(entity.id, r.id)} />
            <div className="flex items-center gap-2 mb-2">
              <Img k={`user.${r.ownerId}`} word="portrait" n={2} round className="w-8 h-8" editable={false} />
              <button type="button" onClick={() => c.go({ screen: "person", id: r.ownerId })} className="text-sm font-bold hover:underline">{nameOfUser(d, r.ownerId)}</button><span className="text-xs text-zinc-400">{ago(r.createdAt)}</span>
            </div>
            {head && <button type="button" onClick={() => c.go({ screen: "record", id: r.id })} className="block text-left text-lg font-bold mb-1 hover:underline">{String(head)}</button>}
            <button type="button" onClick={() => c.go({ screen: "record", id: r.id })} className="text-left w-full whitespace-pre-line">{String(val(r, body) || titleOf(entity, r))}</button>
            {extra.length > 0 && <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">{extra.map((f) => <span key={f.id} className="text-sm text-zinc-500"><span className="text-zinc-400">{f.name}</span> <FieldValue field={f} value={val(r, f)} /></span>)}</div>}
            {hasPicture(c, `rec.${r.id}`) && <Img k={`rec.${r.id}`} word={entity.name} n={r.n} className="h-64 rounded-xl mt-3" />}
            <div className="flex gap-4 mt-3 text-sm text-zinc-500">
              <Zone f="f.reactions" inline><button type="button" onClick={() => A.react(r.id)} className={"flex items-center gap-1 " + (liked ? "text-rose-600 font-semibold" : "")}><ThumbsUp size={15} fill={liked ? "currentColor" : "none"} />{likes} Like</button></Zone>
              <Zone f="f.comments" inline><button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} className="flex items-center gap-1"><MessageCircle size={15} />{comments} Comment</button></Zone>
            </div>
            {open === r.id && <Comments rec={r} />}
          </article>
        );
      })}
    </div>
    <SideColumn entity={entity} list={list} />
    </div>
  );
}

/** Next to the posts: the most active people and the most liked posts, so the wide screen is used. */
function SideColumn({ entity, list }) {
  const c = useDemo();
  const { data: d } = c;
  const R = roles(entity);
  const people = d.users.map((u) => ({ u, n: list.filter((r) => r.ownerId === u.id).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 5);
  const top = [...list].map((r) => ({ r, n: d.reactions.filter((x) => x.recId === r.id).length })).sort((a, b) => b.n - a.n).slice(0, 3);
  const label = (r) => String((R.title && val(r, R.title)) || val(r, R.desc || R.title) || titleOf(entity, r)).slice(0, 60);
  return (
    <aside className="space-y-4 lg:sticky lg:top-4" data-side>
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="font-bold mb-3">Most active</div>
        {people.map(({ u, n }) => (
          <button key={u.id} type="button" onClick={() => c.go({ screen: "person", id: u.id })} className="flex items-center gap-2 w-full py-1.5 text-left hover:opacity-80">
            <Img k={`user.${u.id}`} word="portrait" n={2} round className="w-8 h-8" editable={false} />
            <span className="flex-1 text-sm font-semibold">{u.name}</span><span className="text-xs text-zinc-500">{n} {n === 1 ? entity.name.toLowerCase() : entity.plural.toLowerCase()}</span>
          </button>
        ))}
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="font-bold mb-3">Popular</div>
        {top.map(({ r, n }) => (
          <button key={r.id} type="button" onClick={() => c.go({ screen: "record", id: r.id })} className="block w-full text-left py-1.5 text-sm hover:underline">
            {label(r)} <span className="text-xs text-zinc-500">· {n} likes</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
