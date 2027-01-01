"use client";
// StartZig Language - Detail section v0.3 (the full page of one record)
// Changed 2027-01-01: the booking box follows how a deal happens: Book (pay), Send a request, or Message only.
// Changed 2027-01-01: the record's photo is bigger, with soft round corners (the modern look, no frame).
// Changed 2026-12-30 (later): no big picture unless the person added one (Add picture in Edit mode).
// Created: 2026-12-22
// Target path in the project: src/engine/app/sections/Detail.jsx
//
// Any entity: all its fields, comments, favorites, share. In a marketplace the right column books it
// (dates, spots, waitlist, payment) and the page shows the provider, what to bring, reviews and questions.

import { useState } from "react";
import { CommunityOnRecord } from "./Community";
import { Heart, Share2, MapPin, Check, Users, Clock, MessageCircle, HelpCircle, Pencil, ThumbsUp, Trash2 } from "lucide-react";
import { AddPicture, hasPicture, Img, Text, Zone, money, ago, useDemo } from "../kit";
import { Back, Btn, Empty, FieldValue, EditableValue, Stars, nameOfUser } from "./ui";
import { roles, val, titleOf, spotsLeft, ratingOf, findRecord, entityOf, mainEntity } from "../runtime.js";
import { RecordBlocks, BuyBlocks } from "./Features";
import { RecordTrend } from "./Metrics";

/** As a section on a page: the first record of the entity. */
export default function DetailSection({ section }) {
  const c = useDemo();
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  const first = (c.data.records[entity.id] || [])[0];
  return first ? <RecordView id={first.id} embedded /> : <Empty>No {entity.plural.toLowerCase()} yet.</Empty>;
}

export function RecordView({ id, embedded = false }) {
  const c = useDemo();
  const found = findRecord(c.data, id);
  if (!found) return <div>{!embedded && <Back />}<Empty>This was removed.</Empty></div>;
  const entity = entityOf(c.bp, found.entity);
  return c.bp.base === "base.marketplace" && entity.id === mainEntity(c.bp).id
    ? <MarketItem entity={entity} item={found.rec} embedded={embedded} />
    : <Plain entity={entity} rec={found.rec} embedded={embedded} />;
}

/* ---------------- any record ---------------- */

function Plain({ entity, rec, embedded }) {
  const c = useDemo();
  const { data: d, A, go, has } = c;
  const R = roles(entity);
  const [confirm, setConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const fav = d.favs.some((f) => f.userId === c.meId && f.itemId === rec.id);
  const liked = d.reactions.some((r) => r.recId === rec.id && r.userId === c.meId);
  const likes = d.reactions.filter((r) => r.recId === rec.id).length;
  const shown = entity.fields.filter((f) => f !== R.title && f.type !== "image");
  return (
    <div className={embedded ? "" : "max-w-6xl"}>
      {!embedded && <Back />}
      {hasPicture(c, `rec.${rec.id}`) ? <Img k={`rec.${rec.id}`} word={entity.name} n={rec.n} className="h-64 sm:h-80 rounded-[28px] mb-6" />
        : <div className="mb-3"><AddPicture k={`rec.${rec.id}`} word={entity.name} /></div>}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm text-zinc-500">{entity.name} · {nameOfUser(d, rec.ownerId)} · {ago(rec.createdAt)}</div>
          <h1 className="text-4xl font-extrabold tracking-tight">{R.title ? <EditableValue entityId={entity.id} rec={rec} field={R.title}>{titleOf(entity, rec)}</EditableValue> : titleOf(entity, rec)}</h1>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          <Zone f="f.reactions" inline><Btn kind="ghost" onClick={() => A.react(rec.id)}><ThumbsUp size={16} fill={liked ? "currentColor" : "none"} />{likes || ""} Like</Btn></Zone>
          <Zone f="f.favorites" inline><Btn kind="ghost" onClick={() => A.toggleFav(rec.id)}><Heart size={16} fill={fav ? "currentColor" : "none"} className="text-rose-600" />{fav ? "Saved" : "Save"}</Btn></Zone>
          <Zone f="f.share" inline><Btn kind="ghost" onClick={() => { try { navigator.clipboard.writeText(`https://demo.startzig.com/r/${rec.id}`); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1800); }}><Share2 size={16} />{copied ? "Link copied" : "Share"}</Btn></Zone>
          <Btn kind="dark" onClick={() => go({ screen: "edit", entity: entity.id, id: rec.id })}><Pencil size={16} />Edit</Btn>
          {confirm ? <><Btn kind="danger" onClick={() => { A.deleteRecord(entity.id, rec.id); c.back(); }}>Yes, delete</Btn><Btn kind="ghost" onClick={() => setConfirm(false)}>Keep</Btn></>
            : <Btn kind="ghost" label="Delete" onClick={() => setConfirm(true)}><Trash2 size={16} /></Btn>}
        </div>
      </div>
      <div className="mt-5 grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start" data-layout="record">
      <div>
      {c.bp.data && entity.id === mainEntity(c.bp).id && <RecordTrend index={Math.max(0, (d.records[entity.id] || []).findIndex((x) => x.id === rec.id))} />}
      <div className="rounded-2xl border border-zinc-200 bg-white divide-y divide-zinc-100">
        {shown.map((f) => (
          <div key={f.id} className="flex gap-4 px-5 py-3">
            <span className="w-40 text-sm text-zinc-500">{f.name}</span>
            <span className={"flex-1 " + (f.type === "longtext" ? "whitespace-pre-line" : "")}>
              {f.type === "person" && has("f.assign") ? (
                <Zone f="f.assign" inline><select aria-label={f.name} value={val(rec, f) || ""} onChange={(e) => A.setValue(entity.id, rec.id, f.id, e.target.value)} className="h-9 rounded-lg border border-zinc-200 px-2 text-sm">
                  <option value="">Nobody</option>{d.users.map((u) => <option key={u.id}>{u.name}</option>)}</select></Zone>
              ) : f.type === "choice" ? (
                <select aria-label={f.name} value={val(rec, f) || ""} onChange={(e) => A.setValue(entity.id, rec.id, f.id, e.target.value)} className="h-9 rounded-lg border border-zinc-200 px-2 text-sm">
                  {(f.options || []).map((o) => <option key={o}>{o}</option>)}</select>
              ) : <EditableValue entityId={entity.id} rec={rec} field={f} />}
            </span>
          </div>
        ))}
      </div>
      <RecordBlocks entity={entity} rec={rec} />
      </div>
      <div className="[&>*:first-child]:mt-0">
        <Comments rec={rec} />
        <CommunityOnRecord rec={rec} />
      </div>
      </div>
    </div>
  );
}

export function Comments({ rec }) {
  const c = useDemo();
  const { data: d, A } = c;
  const [text, setText] = useState("");
  const list = d.comments.filter((x) => x.recId === rec.id);
  return (
    <Zone f="f.comments" className="mt-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="font-bold mb-3">Comments</div>
        {list.map((x) => <div key={x.id} className="py-2 border-t border-zinc-100 first:border-0 text-sm"><b>{nameOfUser(d, x.authorId)}:</b> {x.text} <span className="text-zinc-400 text-xs">{ago(x.createdAt)}</span></div>)}
        {!list.length && <div className="text-sm text-zinc-500 mb-2">No comments yet.</div>}
        <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { A.comment(rec.id, text.trim()); setText(""); } }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment" className="flex-1 min-w-0 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
          <Btn type="submit" kind="dark">Comment</Btn>
        </form>
      </div>
    </Zone>
  );
}

/* ---------------- marketplace listing ---------------- */

function MarketItem({ entity, item, embedded }) {
  const c = useDemo();
  const { data: d, has, go, A, bp } = c;
  const R = roles(entity);
  const [dateId, setDateId] = useState(null);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState({});
  const [copied, setCopied] = useState(false);
  const prov = d.users.find((u) => u.id === item.ownerId) || d.users[0];
  const mine = item.ownerId === c.meId;
  const useDates = has("f.calendar") && item.dates.length > 0;
  const chosenDate = useDates ? (dateId || item.dates[0].id) : null;
  const left = has("f.capacity") ? spotsLeft(d, item, chosenDate) : 99;
  const maxQty = Math.max(1, Math.min(6, left));
  const myWait = d.waitlist.find((w) => w.itemId === item.id && w.userId === c.meId && (w.dateId || null) === chosenDate);
  const reviews = d.reviews.filter((r) => r.itemId === item.id);
  const r = ratingOf(d, [item.id]);
  const qs = d.questions.filter((x) => x.itemId === item.id);
  const fav = d.favs.some((f) => f.userId === c.meId && f.itemId === item.id);
  const price = Number(val(item, R.price)) || 0;
  const title = titleOf(entity, item);
  // 1.1.2027: how a deal happens (asked while building): pay in the app / request then approve / messages only
  const deal = (c.demo && c.demo.deal) || null;
  const actionLabel = deal === "request" ? "Send a request" : bp.names.action || "Book";
  const proceed = () => {
    const draft = { dateId: chosenDate, qty, note };
    if (has("f.payment")) go({ screen: "checkout", id: item.id, draft });
    else { const bid = A.book(item, { ...draft, pay: false }); go({ screen: "done", id: bid }); }
  };
  const other = entity.fields.filter((f) => ![R.title, R.desc, R.price, R.place, R.cat, R.image].includes(f));
  return (
    <div>
      {!embedded && <Back />}
      <div className="grid grid-cols-[1fr_340px] gap-8">
        <div>
          {hasPicture(c, `rec.${item.id}`) ? <Img k={`rec.${item.id}`} word={entity.name} n={item.n} className="h-72 sm:h-[26rem] rounded-[28px]" /> : <AddPicture k={`rec.${item.id}`} word={entity.name} />}
          <div className="flex items-start justify-between mt-5 gap-4">
            <div>
              {R.cat && <div className="text-sm text-zinc-500"><EditableValue entityId={entity.id} rec={item} field={R.cat}>{val(item, R.cat)}</EditableValue></div>}
              <h1 className="text-4xl font-extrabold tracking-tight">{R.title ? <EditableValue entityId={entity.id} rec={item} field={R.title}>{title}</EditableValue> : title}</h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-zinc-600">
                {R.place && <span className="flex items-center gap-1"><MapPin size={14} /><EditableValue entityId={entity.id} rec={item} field={R.place}>{val(item, R.place) || "Add a place"}</EditableValue></span>}
                <Zone f="f.reviews" inline>{r ? <span className="flex items-center gap-1"><Stars value={r.avg} /> {r.avg.toFixed(1)} · {r.n} reviews</span> : <span>No reviews yet</span>}</Zone>
              </div>
            </div>
            <div className="flex gap-2">
              <Zone f="f.favorites" inline><Btn kind="ghost" onClick={() => A.toggleFav(item.id)}><Heart size={16} fill={fav ? "currentColor" : "none"} className="text-rose-600" />{fav ? "Saved" : "Save"}</Btn></Zone>
              <Zone f="f.share" inline><Btn kind="ghost" onClick={() => { try { navigator.clipboard.writeText(`https://${(c.demo.texts["app.name"] || bp.names.app).toLowerCase().replace(/\W/g, "")}.demo.startzig.com/l/${item.id}`); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1800); }}><Share2 size={16} />{copied ? "Link copied" : "Share"}</Btn></Zone>
            </div>
          </div>
          {R.desc && <p className="mt-4 text-zinc-700 leading-relaxed"><EditableValue entityId={entity.id} rec={item} field={R.desc}>{val(item, R.desc) || (c.mode === "edit" ? "Add a description" : "")}</EditableValue></p>}
          {other.length > 0 && <div className="mt-4 grid grid-cols-2 gap-2 text-sm">{other.map((f) => <div key={f.id}><span className="text-zinc-500">{f.name}: </span><EditableValue entityId={entity.id} rec={item} field={f} /></div>)}</div>}

          <button type="button" onClick={() => go({ screen: "person", id: prov.id })} className="mt-6 flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 w-full text-left hover:bg-zinc-50">
            <Img k={`user.${prov.id}`} word="portrait" n={3} round className="w-12 h-12" editable={false} />
            <div className="flex-1"><div className="text-xs text-zinc-500">{bp.names.roles[1]}</div><div className="font-bold">{prov.name}</div></div>
            <span className="text-sm text-rose-600 font-semibold">View profile</span>
          </button>

          <RecordBlocks entity={entity} rec={item} />

          <Zone f="f.checklist" className="mt-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <div className="font-bold mb-2"><Text p="label.bring" d="What to bring" /></div>
              {item.bring.length ? <ul className="space-y-1">{item.bring.map((x, i) => <li key={i} className="flex items-center gap-2 text-sm"><Check size={14} className="text-emerald-600" />{x}</li>)}</ul> : <div className="text-sm text-zinc-500">Nothing needed.</div>}
            </div>
          </Zone>

          <Zone f="f.reviews" className="mt-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <div className="font-bold mb-3">Reviews</div>
              {reviews.length ? reviews.map((rv) => (
                <div key={rv.id} className="py-3 border-t border-zinc-100 first:border-0">
                  <div className="flex items-center gap-2 text-sm"><Stars value={rv.stars} /><b>{nameOfUser(d, rv.authorId)}</b><span className="text-zinc-400">{ago(rv.createdAt)}</span></div>
                  {rv.text && <div className="text-sm text-zinc-700 mt-1">{rv.text}</div>}
                </div>
              )) : <div className="text-sm text-zinc-500">No reviews yet. Customers can rate after their booking is completed.</div>}
            </div>
          </Zone>

          <Zone f="f.comments" className="mt-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <div className="font-bold mb-3">Questions</div>
              {qs.map((x) => (
                <div key={x.id} className="py-3 border-t border-zinc-100 first:border-0 text-sm">
                  <div><b>{nameOfUser(d, x.authorId)}:</b> {x.text}</div>
                  {x.answer ? <div className="mt-1 ml-4 text-zinc-700"><b>{prov.name}:</b> {x.answer}</div>
                    : mine ? (
                      <form className="flex gap-2 mt-2 ml-4" onSubmit={(e) => { e.preventDefault(); if (answers[x.id]?.trim()) A.answer(x, answers[x.id].trim()); }}>
                        <input value={answers[x.id] || ""} onChange={(e) => setAnswers({ ...answers, [x.id]: e.target.value })} placeholder="Write an answer" className="flex-1 h-9 rounded-lg border border-zinc-200 px-3" />
                        <Btn type="submit" kind="dark">Answer</Btn>
                      </form>) : <div className="mt-1 ml-4 text-zinc-400">Waiting for an answer</div>}
                </div>
              ))}
              {!mine && (
                <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); if (question.trim()) { A.ask(item, question.trim()); setQuestion(""); } }}>
                  <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={`Ask ${prov.name} a question`} className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-sm" />
                  <Btn type="submit" kind="dark"><HelpCircle size={16} />Ask</Btn>
                </form>
              )}
            </div>
          </Zone>
        </div>

        <aside className="self-start sticky top-4 rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
          {R.price && <div className="text-2xl font-extrabold"><EditableValue entityId={entity.id} rec={item} field={R.price}>{money(price)}</EditableValue> <span className="text-sm font-normal text-zinc-500">{item.unit}</span></div>}
          {mine ? (
            <div className="space-y-2">
              <div className="text-sm text-zinc-600">This is your {entity.name.toLowerCase()}.</div>
              <Btn kind="dark" className="w-full" onClick={() => go({ screen: "edit", entity: entity.id, id: item.id })}><Pencil size={16} />Edit</Btn>
            </div>
          ) : (
            <>
              <Zone f="f.calendar">
                {useDates && (
                  <div>
                    <div className="text-sm font-semibold mb-2">Choose a date</div>
                    <div className="flex flex-wrap gap-2">
                      {item.dates.map((x) => {
                        const l = has("f.capacity") ? spotsLeft(d, item, x.id) : null;
                        return <button key={x.id} type="button" onClick={() => { setDateId(x.id); setQty(1); }}
                          className={"rounded-xl border px-3 py-2 text-sm text-left " + (chosenDate === x.id ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200")}>
                          <div className="font-semibold">{x.label}</div>{l !== null && <div className="text-xs opacity-70">{l ? `${l} left` : "Full"}</div>}</button>;
                      })}
                    </div>
                  </div>
                )}
              </Zone>
              {deal === "messages" ? (
                <div className="space-y-2" data-deal-messages>
                  <div className="text-sm text-zinc-600">Write to {prov.name} to ask anything and arrange the details and payment between you.</div>
                  <Btn className="w-full h-12" onClick={() => { const t = A.openThread(c.meId, prov.id, item.id); go({ page: "messages", id: t }); }}><MessageCircle size={16} />Message {prov.name}</Btn>
                </div>
              ) : left > 0 ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold flex items-center gap-1"><Users size={14} />How many</span>
                    <select value={qty} onChange={(e) => setQty(Number(e.target.value))} className="h-9 rounded-lg border border-zinc-200 px-2">{Array.from({ length: maxQty }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
                  </div>
                  <Zone f="f.capacity"><div className="text-xs text-zinc-500">{left} of {item.spots} spots left</div></Zone>
                  <Zone f="f.note"><textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Note for ${prov.name} (optional)`} className="w-full h-20 rounded-xl border border-zinc-200 p-3 text-sm" /></Zone>
                  {R.price && <div className="flex justify-between text-sm"><span>Total</span><b>{money(price * qty)}</b></div>}
                  <Btn className="w-full h-12" onClick={proceed}><Text p="label.action" d={actionLabel} dbl /></Btn>
                  <div className="text-xs text-zinc-500 text-center">{deal === "request" ? `${prov.name} approves the request · you settle the payment directly` : `${prov.name} confirms the booking`}</div>
                  <Zone f="f.payment"><div className="text-xs text-zinc-500 text-center">You pay now by card · refunded if declined</div></Zone>
                  <Zone f="f.receipts"><div className="text-xs text-zinc-500 text-center">You get a receipt for every booking, in My bookings</div></Zone>
                </>
              ) : (
                <Zone f="f.capacity">
                  <div className="rounded-xl bg-rose-50 text-rose-800 p-3 text-sm font-semibold">Full on this date</div>
                  {myWait ? <div className="mt-3 space-y-2"><div className="text-sm">You are #{d.waitlist.filter((w) => w.itemId === item.id && (w.dateId || null) === chosenDate).sort((a, b) => a.createdAt - b.createdAt).indexOf(myWait) + 1} on the waitlist.</div><Btn kind="ghost" className="w-full" onClick={() => A.leaveWaitlist(myWait)}>Leave waitlist</Btn></div>
                    : <Btn kind="dark" className="w-full mt-3" onClick={() => A.joinWaitlist(item, chosenDate)}><Clock size={16} />Join waitlist</Btn>}
                </Zone>
              )}
              <BuyBlocks item={item} />
              {deal !== "messages" && <Zone f="f.messages"><Btn kind="ghost" className="w-full" onClick={() => { const t = A.openThread(c.meId, prov.id, item.id); go({ page: "messages", id: t }); }}><MessageCircle size={16} />Message {prov.name}</Btn></Zone>}
            </>
          )}
        </aside>
      </div>
      <CommunityOnRecord rec={item} />
    </div>
  );
}
