"use client";
// StartZig Demo Lab - device view in the Studio (Desktop / Tablet / Phone)
// Created: 2026-12-28
// Target path in the project: src/engine/app/DeviceFrame.jsx
//
// Founder, 28.12: "like Figma, switch the view between screens". Tablet and Phone show the demo inside a frame
// that is a page of that width (an iframe). The demo is the same React tree (a portal), so editing, clicks and the
// Studio's panels keep working; and because the frame is a page of that width, the demo's own phone layout
// (DemoApp NARROW_CSS, the bottom menu) shows exactly as on a real phone.
// The page's styles (Tailwind, fonts, the design skin) are copied into the frame, and new ones follow as they load.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export const DEVICES = [
  { id: "desktop", name: "Desktop", w: null, h: null },
  { id: "tablet", name: "Tablet", w: 768, h: 1024 },
  { id: "phone", name: "Phone", w: 390, h: 844 },
];

export default function DeviceFrame({ device, children }) {
  const d = DEVICES.find((x) => x.id === device);
  if (!d || !d.w) return children;
  return <Frame key={d.id} d={d}>{children}</Frame>;
}

function Frame({ d, children }) {
  const ref = useRef(null);
  const [mount, setMount] = useState(null);
  useEffect(() => {
    const frame = ref.current;
    if (!frame) return undefined;
    let observer = null;
    const ready = () => {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      const copy = (n) => {
        if (!(n instanceof HTMLElement)) return;
        const tag = n.tagName;
        if (tag === "STYLE" || (tag === "LINK" && /stylesheet|preload/i.test(n.getAttribute("rel") || ""))) doc.head.appendChild(n.cloneNode(true));
      };
      document.head.querySelectorAll("style, link").forEach(copy);
      observer = new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(copy)));
      observer.observe(document.head, { childList: true });
      doc.documentElement.className = document.documentElement.className;
      doc.body.className = document.body.className;
      // a real phone or tablet shows no grey scrollbars; the frame on a computer would
      const st = doc.createElement("style");
      st.textContent = "html,body{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}";
      doc.head.appendChild(st);
      doc.body.style.margin = "0";
      doc.body.style.background = "#fff";
      setMount(doc.body);
    };
    // the frame starts empty (no src); write its page now, so no later load replaces it under the demo
    const doc0 = frame.contentDocument;
    doc0.open();
    doc0.write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body></body></html>');
    doc0.close();
    ready();
    return () => { if (observer) observer.disconnect(); };
  }, []);
  return (
    <div className="flex justify-center py-2" data-device={d.id}>
      <div className="bg-zinc-900 shadow-2xl" style={{ padding: d.id === "phone" ? 12 : 14, borderRadius: d.id === "phone" ? 44 : 28 }}>
        <iframe
          ref={ref}
          title={`${d.name} view`}
          style={{ width: d.w, height: Math.min(d.h, 900), border: 0, display: "block", background: "#fff", borderRadius: d.id === "phone" ? 32 : 16 }}
          data-device-frame={d.id}
        />
      </div>
      {mount && createPortal(children, mount)}
    </div>
  );
}
