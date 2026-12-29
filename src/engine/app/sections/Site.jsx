"use client";
// StartZig Language - FAQ and Contact pages v0.4
// Created: 2026-12-23
// Changed 2026-12-29: the questions are a feature (f.faq) shown on the home page (FaqList); the footer link goes there.
// Target path in the project: src/engine/app/sections/Site.jsx
//
// Founder 23.12: every demo has an FAQ page and a Contact page, like real apps (Calendly, Notion, Airbnb).
// They open from the footer at the bottom of the demo. The questions and the contact details come from the AI
// for this idea. In Edit mode every word can be changed, and questions can be added and removed.

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Mail, Phone, Clock, Plus, Trash2, Check } from "lucide-react";
import { Text, useDemo, glow } from "../kit";
import { siteOf } from "../runtime.js";

/** A word or a few lines that can be changed in place in Edit mode. */
function Edit({ value, onSave, label, long = false, className = "" }) {
  const c = useDemo();
  const [on, setOn] = useState(false);
  const shown = useRef(null);
  const [saved, setSaved] = useState(0);
  useEffect(() => { if (saved) glow(shown.current); }, [saved]);
  if (c.mode !== "edit") return <span className={className}>{value}</span>;
  if (on) {
    const done = (e) => { setOn(false); const v = e.target.value.trim(); if (v && v !== value) { onSave(v); setSaved((n) => n + 1); if (c.saved) c.saved(); } };
    const keys = (e) => { e.stopPropagation(); if (e.key === "Enter" && !long) e.currentTarget.blur(); if (e.key === "Escape") setOn(false); };
    const cls = "w-full bg-white text-zinc-900 outline outline-2 outline-rose-400 rounded px-2 py-1 font-normal";
    return long
      ? <textarea autoFocus aria-label={label} defaultValue={value} rows={3} onBlur={done} onKeyDown={keys} onClick={(e) => e.stopPropagation()} className={cls} />
      : <input autoFocus aria-label={label} defaultValue={value} onBlur={done} onKeyDown={keys} onClick={(e) => e.stopPropagation()} className={cls} />;
  }
  return (
    <span ref={shown} role="button" tabIndex={0} title="Click to edit" data-edit={label}
      onClick={(e) => { e.stopPropagation(); setOn(true); }} onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setOn(true); } }}
      className={className + " cursor-text rounded hover:outline hover:outline-2 hover:outline-dashed hover:outline-rose-400"}>{value}</span>
  );
}

function Head({ eyebrow, title, p }) {
  return (
    <div className="mb-6">
      <div className="sz-eyebrow flex items-center gap-2 text-xs font-semibold mb-1"><span className="inline-block w-6 h-px" style={{ background: "currentColor" }} />{eyebrow}</div>
      <h1 className="text-4xl tracking-tight"><Text p={p} d={title} /></h1>
    </div>
  );
}

/** 29.12: the questions themselves (open, edit, add, remove), on the home page and on the FAQ page. */
export function FaqList() {
  const c = useDemo();
  const edit = c.mode === "edit";
  const faq = c.data.faq || siteOf(c.bp).faq;
  const [open, setOpen] = useState(0);
  const save = (fn) => { c.act((d) => { const list = (d.faq || siteOf(c.bp).faq).map((x) => ({ ...x })); fn(list); d.faq = list; }); };
  return (
    <div>
      <div className="rounded-2xl border border-zinc-200 bg-white divide-y divide-zinc-100" data-faq>
        {faq.map((x, i) => (
          <div key={i} className="px-5">
            <div className="flex items-center gap-3">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex-1 flex items-center justify-between gap-3 py-4 text-left font-semibold">
                <Edit label="Question" value={x.q} onSave={(v) => save((l) => { l[i].q = v; })} />
                <ChevronDown size={18} className={"shrink-0 text-zinc-400 transition " + (open === i ? "rotate-180" : "")} />
              </button>
              {edit && faq.length > 1 && <button type="button" aria-label={`Remove question ${i + 1}`} onClick={() => { save((l) => { l.splice(i, 1); }); if (c.saved) c.saved(); }} className="text-zinc-400 hover:text-rose-600"><Trash2 size={15} /></button>}
            </div>
            {open === i && <div className="pb-4 text-zinc-600 leading-relaxed"><Edit long label="Answer" value={x.a} onSave={(v) => save((l) => { l[i].a = v; })} /></div>}
          </div>
        ))}
      </div>
      {edit && faq.length < 10 && (
        <button type="button" onClick={() => { save((l) => { l.push({ q: "A new question?", a: "The answer, in a sentence or two." }); }); setOpen(faq.length); if (c.saved) c.saved(); }}
          className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-600 hover:border-zinc-400"><Plus size={15} />Add question</button>
      )}
    </div>
  );
}

export function FaqPage() {
  const c = useDemo();
  return (
    <div className="max-w-3xl">
      <Head eyebrow="Questions & answers" title="Frequently asked questions" p="title.faq" />
      <FaqList />
      <div className="mt-8 text-sm text-zinc-600">Still have a question? <button type="button" onClick={() => c.go({ screen: "contact" })} className="font-semibold underline">Contact us</button></div>
    </div>
  );
}

export function ContactPage() {
  const c = useDemo();
  const { data: d } = c;
  const ct = d.contact || siteOf(c.bp).contact;
  const me = d.users.find((u) => u.id === d.me.customer) || d.users[0];
  const [form, setForm] = useState({ name: me ? me.name : "", email: me ? `${me.name.toLowerCase().replace(/\W/g, "")}@example.com` : "", message: "" });
  const [sent, setSent] = useState(false);
  const setCt = (k) => (v) => c.act((dd) => { dd.contact = { ...(dd.contact || siteOf(c.bp).contact), [k]: v }; });
  const send = (e) => {
    e.preventDefault();
    if (!form.message.trim()) return;
    c.act((dd, t) => {
      dd.contactMsgs = dd.contactMsgs || [];
      dd.contactMsgs.push({ ...form, createdAt: Date.now() });
      t.notify(dd.me.customer, "contact", "We got your message and will answer within one working day.", { screen: "contact" }, "We got your message", `Thanks for writing to us. We will answer within one working day.\n\nYour message:\n${form.message.trim()}`, true);
    });
    setSent(true);
  };
  const field = "w-full h-11 rounded-xl border border-zinc-200 px-3 bg-white";
  return (
    <div className="max-w-4xl">
      <Head eyebrow="Get in touch" title="Contact us" p="title.contact" />
      <div className="grid grid-cols-[1fr_280px] gap-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">
          {sent ? (
            <div className="py-10 text-center" data-sent>
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3"><Check size={22} /></div>
              <div className="text-lg font-bold">Thanks, {form.name || "there"}!</div>
              <div className="text-zinc-600 mt-1">We got your message and will answer within one working day.</div>
              <button type="button" onClick={() => { setSent(false); setForm((f) => ({ ...f, message: "" })); }} className="mt-5 text-sm font-semibold underline">Send another message</button>
            </div>
          ) : (
            <form onSubmit={send} className="space-y-4">
              <label className="block text-sm font-semibold">Name<input className={field + " mt-1 font-normal"} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label className="block text-sm font-semibold">Email<input type="email" className={field + " mt-1 font-normal"} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
              <label className="block text-sm font-semibold">Message<textarea rows={5} className="w-full rounded-xl border border-zinc-200 px-3 py-2 mt-1 font-normal bg-white" placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
              <button type="submit" className="sz-btn rounded-xl px-5 h-11 font-semibold text-white" style={{ background: "var(--primary, #18181b)" }}>Send message</button>
            </form>
          )}
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 self-start space-y-4 text-sm" data-contact>
          <div className="flex items-start gap-3"><Mail size={17} className="mt-0.5 text-zinc-500 shrink-0" /><Edit label="Email" value={ct.email} onSave={setCt("email")} /></div>
          <div className="flex items-start gap-3"><Phone size={17} className="mt-0.5 text-zinc-500 shrink-0" /><Edit label="Phone" value={ct.phone} onSave={setCt("phone")} /></div>
          <div className="flex items-start gap-3"><Clock size={17} className="mt-0.5 text-zinc-500 shrink-0" /><Edit label="Hours" value={ct.hours} onSave={setCt("hours")} /></div>
        </div>
      </div>
    </div>
  );
}

/** The footer at the bottom of every demo: FAQ and Contact, like on real apps. */
export function Footer() {
  const c = useDemo();
  const app = c.demo.texts["app.name"] || c.bp.names.app;
  const link = "group hover:underline";
  return (
    <footer className="border-t border-zinc-200 px-6 py-5 flex items-center justify-between text-sm text-zinc-500 bg-white" data-footer>
      <span>© {new Date().getFullYear()} {app}</span>
      <nav className="flex items-center gap-5">
        {(!c.has || c.has("f.faq")) && <button type="button" className={link} onClick={() => c.switchTo("customer", { screen: "home", at: "faq" })}><Text p="footer.faq" d="FAQ" dbl /></button>}
        <button type="button" className={link} onClick={() => c.switchTo("customer", { screen: "contact" })}><Text p="footer.contact" d="Contact" dbl /></button>
      </nav>
    </footer>
  );
}
