"use client";
// StartZig Language - Feed section v0.3 (posts)
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Feed.jsx
//
// Newest posts first, a box at the top to write one. Likes come with "Reactions", comments with "Comments".

import { useState } from "react";
import { ThumbsUp, MessageCircle, ImagePlus } from "lucide-react";
import { Img, ago, pickPicture, useDemo, Zone } from "../kit";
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
    <div className="max-w-2xl mb-6">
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
        const extra = entity.fields.filter((f) => f !== body && f.type !== "image" && val(r, f) !== undefined && val(r, f) !== "").slice(0, 3);
        return (
          <article key={r.id} data-rec={r.id} className="rounded-2xl border border-zinc-200 bg-white p-4 mb-3">
            <div className="flex items-center gap-2 mb-2">
              <Img k={`user.${r.ownerId}`} word="portrait" n={2} round className="w-8 h-8" editable={false} />
              <button type="button" onClick={() => c.go({ screen: "person", id: r.ownerId })} className="text-sm font-bold hover:underline">{nameOfUser(d, r.ownerId)}</button><span className="text-xs text-zinc-400">{ago(r.createdAt)}</span>
            </div>
            <button type="button" onClick={() => c.go({ screen: "record", id: r.id })} className="text-left w-full whitespace-pre-line">{String(val(r, body) || titleOf(entity, r))}</button>
            {extra.map((f) => <div key={f.id} className="text-sm text-zinc-500 mt-1">{f.name}: <FieldValue field={f} value={val(r, f)} /></div>)}
            {(own || R.image) && <Img k={`rec.${r.id}`} word={entity.name} n={r.n} className="h-56 rounded-xl mt-3" />}
            <div className="flex gap-4 mt-3 text-sm text-zinc-500">
              <Zone f="f.reactions" inline><button type="button" onClick={() => A.react(r.id)} className={"flex items-center gap-1 " + (liked ? "text-rose-600 font-semibold" : "")}><ThumbsUp size={15} fill={liked ? "currentColor" : "none"} />{likes} Like</button></Zone>
              <Zone f="f.comments" inline><button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} className="flex items-center gap-1"><MessageCircle size={15} />{comments} Comment</button></Zone>
            </div>
            {open === r.id && <Comments rec={r} />}
          </article>
        );
      })}
    </div>
  );
}
