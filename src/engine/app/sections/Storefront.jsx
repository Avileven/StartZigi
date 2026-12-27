"use client";
// StartZig Language - Storefront section v1 (27.12)
// Target path in the project: src/engine/app/sections/Storefront.jsx
//
// The store as the business's own customers see it: its brand on top, the products it sells under its own name, a basket,
// and checkout. Built for "sell under your own brand" (BrandForge, 101-idea test) and creator stores (Stan).
// The products are the records of the section's entity (the business's own products); only the ones that are live show
// when the entity has a status like "Live". When a product says what it is "based on" (a maker's product in the catalog),
// the order is sent to that maker: it shows in the maker's Orders, and the maker gets a notification.

import { useMemo, useState } from "react";
import { ShoppingBag, Check, Store, Eye } from "lucide-react";
import { useDemo, Img, money } from "../kit";
import { Btn, Empty } from "./ui";
import { entityOf, mainEntity, roles, titleOf, val } from "../runtime.js";
import { uid } from "../../library/content.js";

export default function Storefront({ section }) {
  const c = useDemo();
  const d = c.data;
  const entity = entityOf(c.bp, section.entity) || mainEntity(c.bp);
  const main = mainEntity(c.bp);
  const R = roles(entity);
  const priceF = R.price;
  const statusF = entity.fields.find((f) => f.type === "choice" && /status|state|stage/i.test(f.name));
  const liveOpt = statusF && (statusF.options || []).find((o) => /live|publish|active|on sale|in store/i.test(o));
  const baseF = entity.fields.find((f) => /based on|from|maker|source|base/i.test(f.name) && f.type === "text");
  const brandF = entity.fields.find((f) => /brand|store|shop/i.test(f.name) && f.type === "text");
  const all = d.records[entity.id] || [];
  const list = liveOpt ? all.filter((r) => val(r, statusF) === liveOpt) : all;
  const hidden = all.length - list.length;
  const brand = (brandF && all.map((r) => val(r, brandF)).find(Boolean)) || (c.texts && c.texts["app.name"]) || c.bp.names.app;
  const [basket, setBasket] = useState([]);
  const [done, setDone] = useState(null);
  const total = basket.reduce((n, id) => n + (Number(val(all.find((r) => r.id === id), priceF)) || 0), 0);

  // the maker's product a branded product is based on (by its title)
  const makerOf = useMemo(() => {
    const mains = main.id === entity.id ? [] : d.records[main.id] || [];
    return (rec) => { const b = baseF && String(val(rec, baseF) || "").toLowerCase(); return b ? mains.find((m) => titleOf(main, m).toLowerCase() === b) : null; };
  }, [d.records, main.id, entity.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const checkout = () => {
    const items = basket.map((id) => all.find((r) => r.id === id)).filter(Boolean);
    let sent = 0;
    c.act((dd, t) => {
      dd.orders = dd.orders || [];
      for (const rec of items) {
        const m = makerOf(rec);
        const amount = Number(val(rec, priceF)) || 0;
        if (m) {
          dd.orders.unshift({ id: uid("o"), itemId: m.id, customerId: t.me, qty: 1, amount, paid: true, status: "placed", createdAt: Date.now(), note: `For ${brand}: ${titleOf(entity, rec)}` });
          if (m.ownerId && m.ownerId !== t.me) t.notify(m.ownerId, "booking", `New order to make and ship for ${brand}: "${titleOf(entity, rec)}"`, { page: "orders" }, `New order: ${titleOf(main, m)}`);
          sent++;
        }
      }
      t.notify(t.me, "task", `A customer bought ${items.length} item${items.length > 1 ? "s" : ""} in your store · ${money(total)}`, { page: section.page || "dashboard" }, "New sale in your store");
    });
    setDone({ n: items.length, sent }); setBasket([]);
  };

  return (
    <div className="mb-6" data-storefront>
      <div className="rounded-3xl overflow-hidden border border-zinc-200 bg-white">
        <div className="px-8 py-10 text-center" style={{ background: "var(--hero)", color: "var(--heroInk, #fff)" }}>
          <div className="text-xs uppercase tracking-widest opacity-80 flex items-center justify-center gap-2"><Eye size={14} />What your customers see</div>
          <div className="text-4xl font-extrabold mt-2" data-store-brand>{brand}</div>
          <div className="opacity-80 mt-1">{list.length} product{list.length === 1 ? "" : "s"} · free shipping over $50</div>
        </div>
        <div className="p-6">
          {done && (
            <div className="mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm flex items-start gap-3" data-store-done>
              <Check size={18} className="text-emerald-700 mt-0.5" />
              <div><b>Order placed.</b> {done.sent ? `${done.sent === done.n ? "It was" : `${done.sent} of ${done.n} were`} sent to the maker to produce and ship under ${brand}.` : "You will see it in your sales."}</div>
            </div>
          )}
          {!list.length ? <Empty>{hidden ? `No product is live yet. Set a product to "${liveOpt}" to show it here.` : `Add ${entity.plural.toLowerCase()} to fill your store.`}</Empty> : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
              {list.map((r, i) => {
                const inB = basket.includes(r.id);
                return (
                  <div key={r.id} className="rounded-2xl border border-zinc-200 overflow-hidden flex flex-col" data-store-item>
                    <Img k={`store.${r.id}`} word={titleOf(entity, r)} n={i} className="h-40 w-full" editable={false} />
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="font-bold">{titleOf(entity, r)}</div>
                      {brandF && val(r, brandF) && <div className="text-xs text-zinc-500 mt-0.5">by {val(r, brandF)}</div>}
                      <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                        <div className="font-extrabold">{priceF ? money(val(r, priceF)) : ""}</div>
                        <Btn kind={inB ? "ghost" : "dark"} onClick={() => setBasket(inB ? basket.filter((x) => x !== r.id) : [...basket, r.id])}>{inB ? "In basket" : "Add to basket"}</Btn>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {basket.length > 0 && (
            <div className="mt-6 flex items-center justify-between rounded-2xl bg-zinc-50 border border-zinc-200 p-4" data-store-basket>
              <div className="flex items-center gap-2"><ShoppingBag size={18} /><b>{basket.length}</b> in basket · <b>{money(total)}</b></div>
              <Btn onClick={checkout}>Checkout</Btn>
            </div>
          )}
          {hidden > 0 && list.length > 0 && <div className="text-xs text-zinc-400 mt-4 flex items-center gap-1"><Store size={12} />{hidden} more not live yet (only "{liveOpt}" products show here)</div>}
        </div>
      </div>
    </div>
  );
}
