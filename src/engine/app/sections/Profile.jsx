"use client";
// StartZig Language - Profile section v0.3, and the public page of a person
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Profile.jsx

import { useState } from "react";
import { ImagePlus, UserPlus, UserCheck, MessageCircle } from "lucide-react";
import { Img, Zone, pickPicture, useDemo } from "../kit";
import { Back, Btn, Card, Empty, Stars } from "./ui";
import { ratingOf, mainEntity, roleName, titleOf } from "../runtime.js";

export default function Profile() {
  const c = useDemo();
  const { data: d, A, side, bp, go } = c;
  const me = d.users.find((u) => u.id === c.meId) || d.users[0];
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio || "");
  const [saved, setSaved] = useState(false);
  const market = bp.base === "base.marketplace";
  const main = mainEntity(bp);
  const r = ratingOf(d, (d.records[main.id] || []).filter((i) => i.ownerId === me.id).map((i) => i.id));
  const role = roleName(bp, side);
  const mine = (d.records[main.id] || []).filter((i) => i.ownerId === me.id);
  const stats = [
    [main.plural, mine.length],
    ["Saved", d.favs.filter((f) => f.userId === me.id).length],
    ...(market ? [["Bookings", d.bookings.filter((b) => b.customerId === me.id).length]] : []),
  ];
  return (
    <div className="grid lg:grid-cols-2 gap-6 items-start" data-layout="profile">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6">
        <h1 className="text-2xl font-extrabold tracking-tight mb-4">Your profile</h1>
        <div className="flex items-center gap-4 mb-4">
          <Img k={`user.${me.id}`} word="portrait" n={2} round className="w-20 h-20" />
          <div>
            <div className="text-sm text-zinc-500">{role}</div>
            {market && side === "provider" && <Zone f="f.reviews" inline>{r ? <span className="flex items-center gap-1 text-sm"><Stars value={r.avg} />{r.avg.toFixed(1)} ({r.n})</span> : <span className="text-sm text-zinc-500">No reviews yet</span>}</Zone>}
            <button type="button" className="text-sm text-rose-600 font-semibold flex items-center gap-1 mt-1" onClick={async () => { const p = await pickPicture(); if (p) c.setImage(`user.${me.id}`, p); }}><ImagePlus size={14} />Change photo</button>
          </div>
        </div>
        <form className="space-y-3 max-w-md" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { A.saveProfile({ name: name.trim(), bio: bio.trim() }); setSaved(true); setTimeout(() => setSaved(false), 1500); } }}>
          <label className="block text-sm font-semibold">Name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full h-10 rounded-xl border border-zinc-200 px-3 font-normal" /></label>
          <label className="block text-sm font-semibold">About<textarea value={bio} onChange={(e) => setBio(e.target.value)} className="mt-1 w-full h-20 rounded-xl border border-zinc-200 p-3 font-normal" /></label>
          <Btn type="submit" kind="dark">{saved ? "Saved" : "Save"}</Btn>
        </form>
        {market && side === "provider" && <button type="button" onClick={() => go({ screen: "person", id: me.id })} className="mt-4 text-sm text-rose-600 font-semibold">See your public page</button>}
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="font-bold mb-4">Your activity</div>
        <div className="grid grid-cols-2 gap-3">
          {stats.map(([k, v]) => <div key={k} className="rounded-xl bg-zinc-50 p-4"><div className="text-xs text-zinc-500">{k}</div><div className="text-2xl font-extrabold mt-1">{v}</div></div>)}
        </div>
        {mine.length > 0 && <div className="mt-5"><div className="text-sm font-semibold mb-2">Your latest</div>{mine.slice(0, 3).map((r) => <button key={r.id} type="button" onClick={() => go({ screen: "record", id: r.id })} className="block w-full text-left text-sm py-1.5 border-t border-zinc-100 hover:underline">{titleOf(main, r)}</button>)}</div>}
      </div>
    </div>
  );
}

export function PersonPage({ id }) {
  const c = useDemo();
  const { data: d, A, bp, go } = c;
  const p = d.users.find((u) => u.id === id);
  if (!p) return <div><Back /><Empty>Not found.</Empty></div>;
  const main = mainEntity(bp);
  const items = (d.records[main.id] || []).filter((i) => i.ownerId === p.id);
  const r = ratingOf(d, items.map((i) => i.id));
  const following = d.follows.some((f) => f.userId === c.meId && f.providerId === p.id);
  const followers = d.follows.filter((f) => f.providerId === p.id).length;
  return (
    <div>
      <Back />
      <div className="flex items-center gap-5 rounded-2xl border border-zinc-200 bg-white p-6 mb-6">
        <Img k={`user.${p.id}`} word="portrait" n={3} round className="w-24 h-24" editable={false} />
        <div className="flex-1">
          <div className="text-sm text-zinc-500">{roleName(bp, p.side)}</div>
          <h1 className="text-2xl font-extrabold">{p.name}</h1>
          {p.bio && <div className="text-zinc-600 mt-1">{p.bio}</div>}
          <div className="flex items-center gap-3 mt-2 text-sm">
            <Zone f="f.reviews" inline>{r ? <span className="flex items-center gap-1"><Stars value={r.avg} />{r.avg.toFixed(1)} · {r.n} reviews</span> : <span className="text-zinc-500">No reviews yet</span>}</Zone>
            <Zone f="f.follow" inline><span className="text-zinc-500">{followers} followers</span></Zone>
          </div>
        </div>
        {p.id !== c.meId && (
          <div className="flex gap-2">
            <Zone f="f.follow" inline><Btn kind={following ? "ghost" : "dark"} onClick={() => A.follow(p.id)}>{following ? <><UserCheck size={16} />Following</> : <><UserPlus size={16} />Follow</>}</Btn></Zone>
            <Zone f="f.messages" inline><Btn kind="ghost" onClick={() => { const t = A.openThread(c.meId, p.id, null); go({ page: "messages", id: t }); }}><MessageCircle size={16} />Message</Btn></Zone>
          </div>
        )}
      </div>
      <div className="font-bold mb-3">{main.plural} by {p.name}</div>
      {items.length ? <div className="grid grid-cols-3 gap-5">{items.map((i) => <Card key={i.id} entity={main} rec={i} />)}</div> : <Empty>Nothing yet.</Empty>}
    </div>
  );
}
