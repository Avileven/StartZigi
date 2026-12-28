// @ts-check
// StartZig Language - screens built from blocks v1
// Created: 2026-12-28. Changed 2026-12-28 noon: empty placeholder pieces are left out, word "changes" on numbers dropped,
// buttons in a piece with no script answer with a short message.
// Changed 2026-12-28 afternoon (general rules, from the sleep demo): a piece whose script is only a note is left out;
// a table or cards that name the app's data ("from") always show the app's real records, not made-up ones.
// Target path in the project: src/engine/compose/plan.js
//
// Founder, 28.12: on a feature request the AI should only TELL the builder what to put on the screen, like the first build,
// not write the whole page. So the AI answers with a short plan (JSON): a list of blocks from the list below, with the
// words and numbers of this app. The engine turns the plan into the page (renderPlan). Only when no block fits a small
// piece, the AI writes that piece alone ("custom", up to 6,000 characters).
// The page still runs in the same closed box as before (app/sections/AiScreen.jsx), so nothing else in the demo changes.

export const PLAN_LIMITS = { json: 24_000, blocks: 14, custom: 6_000 };

/** The blocks the AI may use, as it sees them in the prompt. */
export const BLOCKS = `
header    {"type":"header","title":"…","text":"…"}
stats     {"type":"stats","items":[{"label":"…","value":"1,240","delta":"+12%"}]}
table     {"type":"table","title":"…","from":"<data name>"?, "columns":["…"],"rows":[["…"]]?, "add":true?, "status":"<column>"?}   rows can be added, edited (double-click a cell), deleted, searched
cards     {"type":"cards","title":"…","from":"<data name>"?, "items":[{"title":"…","text":"…","tag":"…","meta":"…"}]?, "action":"Follow"?}
chart     {"type":"chart","title":"…","kind":"bar|line|pie","labels":["…"],"series":[{"name":"…","values":[1,2]}]}
heatmap   {"type":"heatmap","title":"…","rows":["…"],"cols":["…"],"values":[[0-100]]?}   values made up if missing
progress  {"type":"progress","title":"…","items":[{"label":"…","value":0-100}]}
board     {"type":"board","title":"…","columns":[{"name":"…","items":["…"]}]}   cards move between columns
list      {"type":"list","title":"…","items":[{"title":"…","text":"…","time":"…"}]}   a feed or timeline
checklist {"type":"checklist","title":"…","items":["…"]}
form      {"type":"form","title":"…","fields":[{"label":"…","kind":"text|number|date|select|textarea","options":["…"]?}],"submit":"…","to":"<title of a table/cards/list block on this screen>"?}
calendar  {"type":"calendar","title":"…","events":[{"day":1-28,"title":"…"}]}
timer     {"type":"timer","title":"…","seconds":1500?, "mode":"countdown|stopwatch"}
player    {"type":"player","title":"…","tracks":[{"title":"…","length":"3:12"}]}
chat      {"type":"chat","title":"…","messages":[{"from":"…","text":"…"}],"reply":"…"?}
compare   {"type":"compare","title":"…","options":["…"],"rows":[{"label":"…","values":["…"]}]}
steps     {"type":"steps","title":"…","items":[{"title":"…","text":"…"}]}   a wizard, one step at a time
tabs      {"type":"tabs","tabs":[{"name":"…","blocks":[ …blocks… ]}]}
row       {"type":"row","blocks":[ 2-3 blocks side by side ]}
custom    {"type":"custom","title":"…","html":"<div>…</div>","script":"…"}   ONLY when no block above fits; small, plain JS`;

const str = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * The prompt. New screen: spec. Change: spec + current plan + instruction. Fix: + error.
 * @param {{ spec: {name:string, blurb?:string, what:string}, summary:any, data?:any, plan?:any, instruction?:string, error?:string }} x
 */
export function buildPlanPrompt(x) {
  const s = x.summary || {};
  const recs = x.data && x.data.records ? Object.entries(x.data.records).map(([k, v]) => `"${k}": fields ${Object.keys((Array.isArray(v) && v[0]) || {}).join(', ') || 'none'} (${Array.isArray(v) ? v.length : 0} records)`) : [];
  const head = `You plan one screen (one tab) of an existing app demo. The engine draws it from blocks; you only say which blocks and what they say.
Answer with ONE JSON object only: {"blocks":[ … ]}. No text before or after it, no code fences.

App: ${str(s.app) || 'My app'}. Idea: ${str(s.idea) || 'not given'}.
Its tabs: ${(s.tabs || []).join(', ') || 'none'}.
Its data (use "from":"<data name>" to show these records): ${recs.join('; ') || 'none'}.
The tab: "${x.spec.name}"${x.spec.blurb ? ` - ${x.spec.blurb}` : ''}.
What it must show and do: ${x.spec.what}

Blocks you may use:${BLOCKS}`;
  const rules = `
Rules:
- 3 to 8 blocks. Start with a header. Use the words, names and numbers of THIS app; realistic sample data, never "lorem" or "Item 1".
- Prefer the blocks above. "custom" only for a small piece no block can show, at most one, under 6,000 characters, no libraries, no web addresses.
- English text.`;
  if (x.plan) {
    return `${head}

This is the screen's plan now:
${JSON.stringify(x.plan).slice(0, PLAN_LIMITS.json)}
${x.error ? `\nIt failed with this error: ${str(x.error).slice(0, 300)}\nFix it.` : ''}${x.instruction ? `\nThe person asks to change it: "${str(x.instruction).slice(0, 400)}"\nAnswer with the whole new plan; keep everything else as it is.` : ''}
${rules}`;
  }
  return `${head}
${x.error ? `\nThe last try failed with this error: ${str(x.error).slice(0, 300)}. Avoid it.` : ''}
${rules}`;
}

const TYPES = ['header', 'stats', 'table', 'cards', 'chart', 'heatmap', 'progress', 'board', 'list', 'checklist', 'form', 'calendar', 'timer', 'player', 'chat', 'compare', 'steps', 'tabs', 'row', 'custom'];

/** @param {any} b @param {number} depth @param {{custom:number}} n */
function cleanBlock(b, depth, n) {
  if (!b || typeof b !== 'object' || !TYPES.includes(b.type)) return null;
  if ((b.type === 'tabs' || b.type === 'row') && depth > 1) return null;
  if (b.type === 'tabs') { const tabs = (Array.isArray(b.tabs) ? b.tabs : []).slice(0, 6).map((t) => ({ name: str(t && t.name).slice(0, 40) || 'Tab', blocks: cleanList(t && t.blocks, depth + 1, n) })).filter((t) => t.blocks.length); return tabs.length ? { type: 'tabs', tabs } : null; }
  if (b.type === 'row') { const blocks = cleanList(b.blocks, depth + 1, n).slice(0, 3); return blocks.length ? { type: 'row', blocks } : null; }
  // 28.12: a number's change shows only when it is a change ("+12%", "-3"), not a word ("Adjustment", "Active")
  if (b.type === 'stats') return { ...b, items: (Array.isArray(b.items) ? b.items : []).map((it) => (it && it.delta != null && !/^\s*[+\-\u2212]?\s*[\d.,]+/.test(String(it.delta)) ? { ...it, delta: undefined } : it)) };
  if (b.type === 'custom') {
    // 28.12: a box that only says what should be there ("[ Real-time Waveform Animation ]") is left out
    const seen = str(b.html).replace(/<[^>]*>/g, ' ');
    const code = str(b.script).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').trim();
    // a piece whose script is only a note of what it should do ("// fades as the timer runs") does nothing: left out
    if (str(b.script).trim() && !code) return null;
    if (/\[\s*[^\]]{3,}\]/.test(seen) && !code) return null;
    if (!seen.trim() && !code && !/<(button|input|select|canvas|svg|img)\b/i.test(str(b.html))) return null;
    n.custom++;
    const size = str(b.html).length + str(b.script).length;
    if (n.custom > 2 || size > PLAN_LIMITS.custom || /https?:\/\/|<script\b[^>]*src|import\s|fetch\s*\(/i.test(`${b.html} ${b.script}`)) return null;
  }
  return b;
}
/** @param {any} list @param {number} depth @param {{custom:number}} n */
function cleanList(list, depth, n) { return (Array.isArray(list) ? list : []).map((b) => cleanBlock(b, depth, n)).filter(Boolean).slice(0, PLAN_LIMITS.blocks); }

/**
 * Checks the AI answer: JSON with a list of known blocks.
 * @param {string} text @returns {{ plan: any, error: string|null }}
 */
export function validatePlan(text) {
  let t = String(text || '').trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  const a = t.indexOf('{'); const z = t.lastIndexOf('}');
  if (a < 0 || z < a) return { plan: null, error: 'Not JSON' };
  if (z - a > PLAN_LIMITS.json) return { plan: null, error: 'Too long' };
  let raw;
  try { raw = JSON.parse(t.slice(a, z + 1)); } catch { return { plan: null, error: 'Not valid JSON' }; }
  const blocks = cleanList(Array.isArray(raw) ? raw : raw.blocks, 0, { custom: 0 });
  if (!blocks.length) return { plan: null, error: 'No known blocks' };
  return { plan: { blocks }, error: null };
}

/** Reads the plan back out of a page made by renderPlan (null for a page the AI wrote whole, before 28.12). @param {string} html */
export function planOf(html) {
  const m = String(html || '').match(/<script type="application\/json" id="sz-plan">([\s\S]*?)<\/script>/);
  if (!m) return null;
  try { return JSON.parse(m[1].replace(/\\u003c/g, '<')); } catch { return null; }
}

/** The page: our style + our block drawer + the plan. Runs in the same closed box as every AI screen. @param {any} plan */
export function renderPlan(plan) {
  // a custom piece's script runs as its own script after the blocks are drawn (the box allows no eval), with root = its piece
  const scripts = [];
  const mark = (list) => (list || []).map((b) => {
    if (b.type === 'tabs') return { ...b, tabs: b.tabs.map((t) => ({ ...t, blocks: mark(t.blocks) })) };
    if (b.type === 'row') return { ...b, blocks: mark(b.blocks) };
    if (b.type !== 'custom') return b;
    const sid = `szc${scripts.length}`;
    // 28.12: buttons in a piece with no script of its own still answer when clicked
    const own = str(b.script).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').trim();
    const code = own || "root.querySelectorAll('button').forEach(function(b){b.onclick=function(){var t=document.createElement('div');t.className='toast';t.textContent=b.textContent.trim()+' \u2713';document.body.appendChild(t);setTimeout(function(){t.remove()},1600)}})";
    scripts.push(`(function(root){${code}\n})(document.getElementById('${sid}'));`);
    return { ...b, sid };
  });
  const drawn = { blocks: mark(plan.blocks) };
  const json = JSON.stringify(drawn).replace(/</g, '\\u003c');
  const own = scripts.map((x) => `<script>${x.replace(/<\/(script)/gi, '<\\/$1')}</script>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body><div id="sz"></div><script type="application/json" id="sz-plan">${json}</script><script>${RUNTIME}</script>${own}</body></html>`;
}

const CSS = `:root{--p:#18181b;--pi:#fff;--a:#6366f1}*{box-sizing:border-box}body{margin:0;padding:20px;font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#18181b;background:#fff}
h1{font-size:24px;margin:0 0 4px}h3{font-size:15px;margin:0 0 10px}.mut{color:#71717a;font-size:13px}.blk{margin:0 0 18px}.box{border:1px solid #e4e4e7;border-radius:14px;padding:16px;background:#fff}
.row{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}.stats{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.stat b{display:block;font-size:24px}.up{color:#16a34a;font-size:12px}.dn{color:#dc2626;font-size:12px}
button{font:inherit;background:var(--p);color:var(--pi);border:0;border-radius:10px;padding:7px 14px;cursor:pointer}button.gh{background:#f4f4f5;color:#18181b}button.sm{padding:3px 9px;font-size:12px}
input,select,textarea{font:inherit;border:1px solid #d4d4d8;border-radius:9px;padding:7px 10px;width:100%;background:#fff}table{width:100%;border-collapse:collapse;font-size:14px}th{text-align:left;color:#71717a;font-weight:500;font-size:12px;text-transform:uppercase;letter-spacing:.03em}th,td{padding:9px 8px;border-bottom:1px solid #f0f0f2}
.tag{display:inline-block;background:#f4f4f5;border-radius:99px;padding:1px 9px;font-size:12px}.cards{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}.bar{height:8px;background:#f0f0f2;border-radius:9px;overflow:hidden}.bar i{display:block;height:100%;background:var(--p)}
.tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap}.tabs button{background:#f4f4f5;color:#18181b}.tabs button.on{background:var(--p);color:var(--pi)}.board{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}.col{background:#fafafa;border-radius:12px;padding:10px;min-height:120px}.it{background:#fff;border:1px solid #e4e4e7;border-radius:9px;padding:8px;margin:0 0 8px;cursor:grab}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.cal div{min-height:58px;border:1px solid #f0f0f2;border-radius:8px;padding:4px;font-size:12px}.cal .ev{background:var(--p);color:var(--pi);border-radius:5px;padding:1px 4px;margin-top:2px;cursor:pointer}
.hm{display:grid;gap:3px}.hm div{border-radius:4px;height:26px}.msg{padding:8px 12px;border-radius:12px;background:#f4f4f5;margin:0 0 8px;max-width:80%}.msg.me{background:var(--p);color:var(--pi);margin-left:auto}.toast{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#18181b;color:#fff;padding:8px 16px;border-radius:10px;font-size:14px}
.fl{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.sp{flex:1}.done{text-decoration:line-through;color:#a1a1aa}`;

// The block drawer: our code, written once. Plain ES5 so it runs anywhere.
const RUNTIME = `(function(){
var D=window.DEMO||{},C=D.colors||{},R=D.records||{},P=JSON.parse(document.getElementById('sz-plan').textContent.replace(/\\\\u003c/g,'<'));
var rs=document.documentElement.style;if(C.primary)rs.setProperty('--p',C.primary);if(C.primaryInk)rs.setProperty('--pi',C.primaryInk);if(C.accent)rs.setProperty('--a',C.accent);
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=String(x);return e}
function ap(p){for(var i=1;i<arguments.length;i++)if(arguments[i])p.appendChild(arguments[i]);return p}
function A(v){return Array.isArray(v)?v:[]}function S(v){return v==null?'':String(v)}
function toast(t){var e=el('div','toast',t);document.body.appendChild(e);setTimeout(function(){e.remove()},1600)}
function title(b,box){if(b.title)ap(box,el('h3','',b.title))}
var named={};
function recs(b){var r=b.from&&R[b.from];return Array.isArray(r)?r:null}
var DRAW={
header:function(b){var d=el('div','blk');ap(d,el('h1','',b.title||''),b.text?el('div','mut',b.text):null);return d},
stats:function(b){var d=el('div','stats blk');A(b.items).forEach(function(s){var x=el('div','box stat');ap(x,el('div','mut',s.label),el('b','',s.value),s.delta?el('span',/^-/.test(S(s.delta))?'dn':'up',s.delta):null);ap(d,x)});return d},
table:function(b){var box=el('div','box blk'),cols=A(b.columns).map(S),rows=A(b.rows).map(function(r){return A(r).map(S)});var rr=recs(b);
 if(rr&&rr.length){var ks={};rr.forEach(function(o){for(var k in o)ks[k]=1});cols=cols.filter(function(c){return ks[c]});if(!cols.length)cols=Object.keys(ks).slice(0,5);rows=rr.map(function(o){return cols.map(function(c){return S(o[c])})})}
 if(!cols.length&&rows[0])cols=rows[0].map(function(_,i){return 'Column '+(i+1)});
 var head=el('div','fl');ap(head,b.title?el('h3','',b.title):null,el('div','sp'));var q=el('input');q.placeholder='Search';q.style.width='180px';ap(head,q);
 var add=el('button','sm','+ Add');if(b.add!==false)ap(head,add);ap(box,head);var t=el('table'),th=el('tr');cols.forEach(function(c){ap(th,el('th','',c))});ap(th,el('th'));ap(t,ap(el('thead'),th));var tb=el('tbody');ap(t,tb);
 var wrap=el('div');wrap.style.overflowX='auto';ap(box,ap(wrap,t));var si=cols.indexOf(b.status);
 function draw(){tb.innerHTML='';var f=q.value.toLowerCase();rows.forEach(function(r,ri){if(f&&r.join(' ').toLowerCase().indexOf(f)<0)return;var tr=el('tr');cols.forEach(function(_,ci){var td=el('td');var v=S(r[ci]);if(ci===si){var g=el('span','tag',v||'New');g.style.cursor='pointer';g.title='Click to change';g.onclick=function(){var all=[];rows.forEach(function(x){if(all.indexOf(x[ci])<0&&x[ci])all.push(x[ci])});if(all.length<2)all=['New','In progress','Done'];r[ci]=all[(all.indexOf(r[ci])+1)%all.length];draw()};ap(td,g)}else{td.textContent=v;td.title='Double-click to edit';td.ondblclick=function(){var i=el('input');i.value=v;td.textContent='';ap(td,i);i.focus();i.onblur=function(){r[ci]=i.value;draw()};i.onkeydown=function(e){if(e.key==='Enter')i.blur()}}}ap(tr,td)});var del=el('button','gh sm','Delete');del.onclick=function(){rows.splice(ri,1);draw();toast('Deleted')};ap(tr,ap(el('td'),del));ap(tb,tr)});if(!tb.children.length)ap(tb,ap(el('tr'),el('td','mut','Nothing here yet')))}
 q.oninput=draw;add.onclick=function(){var r=cols.map(function(c,i){return i===0?'New '+c.toLowerCase():''});rows.unshift(r);draw();var c=tb.querySelector('td');if(c&&c.ondblclick)c.ondblclick()};
 box.addRow=function(vals){rows.unshift(cols.map(function(c){return S(vals[c]!=null?vals[c]:'')}));draw()};draw();return box},
cards:function(b){var box=el('div','blk');title(b,box);var items=A(b.items);var rr=recs(b);if(rr&&rr.length)items=rr.map(function(o){var k=Object.keys(o);return{title:o[k[0]],text:S(o[k[1]]),meta:S(o[k[2]])}});var g=el('div','cards');ap(box,g);
 function one(c){var x=el('div','box');ap(x,c.tag?el('span','tag',c.tag):null,el('div','',''),el('b','',c.title||''),c.text?el('div','mut',c.text):null,c.meta?el('div','mut',c.meta):null);if(b.action){var on=false,bt=el('button','sm',b.action);bt.style.marginTop='8px';bt.onclick=function(){on=!on;bt.textContent=on?'\\u2713 '+b.action:b.action;bt.className=on?'gh sm':'sm';toast(on?b.action+': '+(c.title||''):'Undone')};ap(x,bt)}return x}
 items.forEach(function(c){ap(g,one(c))});box.addRow=function(v){var k=Object.keys(v);g.insertBefore(one({title:v[k[0]],text:S(v[k[1]]),meta:S(v[k[2]])}),g.firstChild)};return box},
chart:function(b){var box=el('div','box blk');title(b,box);var L=A(b.labels).map(S),SS=A(b.series),W=560,H=220,cv=['var(--p)','var(--a)','#f59e0b','#10b981','#ef4444','#06b6d4'];var ns='http://www.w3.org/2000/svg';var svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+W+' '+(H+30));svg.style.width='100%';
 function sv(t,a){var e=document.createElementNS(ns,t);for(var k in a)e.setAttribute(k,a[k]);svg.appendChild(e);return e}
 var all=[];SS.forEach(function(s){A(s.values).forEach(function(v){all.push(+v||0)})});var mx=Math.max.apply(null,all.concat([1]));
 if(b.kind==='pie'){var vals=A((SS[0]||{}).values).map(function(v){return +v||0}),tot=vals.reduce(function(a,c){return a+c},0)||1,a0=-Math.PI/2;vals.forEach(function(v,i){var a1=a0+v/tot*Math.PI*2,cx=110,cy=115,r=100,lg=a1-a0>Math.PI?1:0;var p=sv('path',{d:'M'+cx+' '+cy+'L'+(cx+r*Math.cos(a0))+' '+(cy+r*Math.sin(a0))+'A'+r+' '+r+' 0 '+lg+' 1 '+(cx+r*Math.cos(a1))+' '+(cy+r*Math.sin(a1))+'Z'});p.style.fill=cv[i%6];var tx=sv('text',{x:240,y:30+i*24,'font-size':13});tx.textContent=(L[i]||'')+' \\u2014 '+Math.round(v/tot*100)+'%';sv('rect',{x:222,y:19+i*24,width:12,height:12,rx:3}).style.fill=cv[i%6];a0=a1})}
 else{var n=Math.max(L.length,1),bw=W/n;L.forEach(function(l,i){var tx=sv('text',{x:i*bw+bw/2,y:H+20,'font-size':12,'text-anchor':'middle',fill:'#71717a'});tx.textContent=l});
  SS.forEach(function(s,si){var v=A(s.values).map(function(x){return +x||0});if(b.kind==='line'){var d=v.map(function(x,i){return(i?'L':'M')+(i*bw+bw/2)+' '+(H-x/mx*(H-10))}).join('');var p=sv('path',{d:d,fill:'none','stroke-width':3});p.style.stroke=cv[si%6];v.forEach(function(x,i){var c=sv('circle',{cx:i*bw+bw/2,cy:H-x/mx*(H-10),r:4});c.style.fill=cv[si%6];var tt=document.createElementNS(ns,'title');tt.textContent=(s.name||'')+' '+L[i]+': '+x;c.appendChild(tt)})}
  else{var w=bw*0.7/Math.max(SS.length,1);v.forEach(function(x,i){var r=sv('rect',{x:i*bw+bw*0.15+si*w,y:H-x/mx*(H-10),width:w-2,height:x/mx*(H-10),rx:4});r.style.fill=cv[si%6];var tt=document.createElementNS(ns,'title');tt.textContent=(s.name||'')+' '+L[i]+': '+x;r.appendChild(tt)})}})}
 ap(box,svg);if(SS.length>1&&b.kind!=='pie'){var lg=el('div','fl mut');SS.forEach(function(s,i){var k=el('span','tag',s.name||'');k.style.borderLeft='10px solid';k.style.borderLeftColor=['#18181b','#6366f1','#f59e0b','#10b981'][i%4];ap(lg,k)});ap(box,lg)}return box},
heatmap:function(b){var box=el('div','box blk');title(b,box);var rows=A(b.rows).map(S),cols=A(b.cols).map(S);if(!rows.length)rows=['Mon','Tue','Wed','Thu','Fri'];if(!cols.length)cols=['9','11','13','15','17','19'];var g=el('div','hm');g.style.gridTemplateColumns='90px repeat('+cols.length+',1fr)';
 function draw(){g.innerHTML='';ap(g,el('div'));cols.forEach(function(c){ap(g,el('span','mut',c))});rows.forEach(function(r,ri){ap(g,el('span','mut',r));cols.forEach(function(c,ci){var v=b.values&&b.values[ri]&&b.values[ri][ci]!=null?+b.values[ri][ci]:Math.round(Math.random()*100);var x=el('div');x.style.background='rgba(239,68,68,'+(0.08+v/110)+')';x.title=r+' / '+c+': '+v;ap(g,x)})})}
 draw();var bt=el('button','gh sm','Refresh');bt.style.marginTop='10px';bt.onclick=function(){b.values=null;draw()};ap(box,g,bt);return box},
progress:function(b){var box=el('div','box blk');title(b,box);A(b.items).forEach(function(p){var v=Math.max(0,Math.min(100,+p.value||0));var r=el('div');r.style.margin='0 0 10px';var bar=el('div','bar'),i=el('i');i.style.width=v+'%';ap(bar,i);ap(r,ap(el('div','fl'),el('span','',p.label),el('div','sp'),el('span','mut',v+'%')),bar);ap(box,r)});return box},
board:function(b){var box=el('div','blk');title(b,box);var g=el('div','board'),drag=null;A(b.columns).forEach(function(c){var col=el('div','col');ap(col,el('b','',c.name||''));col.ondragover=function(e){e.preventDefault()};col.ondrop=function(){if(drag){col.appendChild(drag);toast('Moved to '+c.name)}};A(c.items).forEach(function(t){var it=el('div','it',typeof t==='string'?t:(t&&t.title)||'');it.draggable=true;it.ondragstart=function(){drag=it};ap(col,it)});var ad=el('button','gh sm','+ Add');ad.onclick=function(){var it=el('div','it','New card');it.draggable=true;it.ondragstart=function(){drag=it};col.insertBefore(it,ad)};ap(col,ad);ap(g,col)});ap(box,g);return box},
list:function(b){var box=el('div','box blk');title(b,box);var l=el('div');ap(box,l);function one(x){var r=el('div');r.style.cssText='padding:10px 0;border-bottom:1px solid #f0f0f2';ap(r,ap(el('div','fl'),el('b','',x.title||''),el('div','sp'),x.time?el('span','mut',x.time):null),x.text?el('div','mut',x.text):null);return r}A(b.items).forEach(function(x){ap(l,one(x))});box.addRow=function(v){var k=Object.keys(v);l.insertBefore(one({title:v[k[0]],text:S(v[k[1]]),time:'Just now'}),l.firstChild)};return box},
checklist:function(b){var box=el('div','box blk');title(b,box);var items=A(b.items),cnt=el('div','mut');function upd(){cnt.textContent=box.querySelectorAll('input:checked').length+' of '+items.length+' done'}items.forEach(function(t){var r=el('label','fl');r.style.margin='0 0 8px';var c=el('input');c.type='checkbox';c.style.width='auto';var s=el('span','',typeof t==='string'?t:(t&&t.title)||'');c.onchange=function(){s.className=c.checked?'done':'';upd()};ap(box,ap(r,c,s))});upd();ap(box,cnt);return box},
form:function(b){var box=el('div','box blk');title(b,box);var ins={};A(b.fields).forEach(function(f){var lab=el('label');lab.style.cssText='display:block;margin:0 0 10px';ap(lab,el('div','mut',f.label));var i;if(f.kind==='select'){i=el('select');A(f.options).forEach(function(o){ap(i,el('option','',o))})}else if(f.kind==='textarea'){i=el('textarea');i.rows=3}else{i=el('input');i.type=f.kind==='number'||f.kind==='date'?f.kind:'text'}ins[f.label]=i;ap(box,ap(lab,i))});
 var bt=el('button','',b.submit||'Save');bt.onclick=function(){var v={},any=false;for(var k in ins){v[k]=ins[k].value;if(ins[k].value)any=true}if(!any){toast('Fill in the form first');return}var t=b.to&&named[b.to];if(t&&t.addRow)t.addRow(v);for(var k2 in ins)if(ins[k2].tagName!=='SELECT')ins[k2].value='';toast(t?'Added to '+b.to:'Saved')};ap(box,bt);return box},
calendar:function(b){var box=el('div','box blk');title(b,box);var g=el('div','cal');['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach(function(d){ap(g,el('span','mut',d))});var ev={};A(b.events).forEach(function(e){var d=Math.max(1,Math.min(28,+e.day||1));(ev[d]=ev[d]||[]).push(e.title||'')});for(var d=1;d<=28;d++){(function(d){var c=el('div');ap(c,el('span','mut',d));(ev[d]||[]).forEach(function(t){var e=el('div','ev',t);e.onclick=function(x){x.stopPropagation();toast(t)};ap(c,e)});c.ondblclick=function(){var e=el('div','ev','New event');ap(c,e)};c.title='Double-click to add';ap(g,c)})(d)}ap(box,g);return box},
timer:function(b){var box=el('div','box blk');title(b,box);var cd=b.mode!=='stopwatch',start=cd?(+b.seconds||1500):0,t=start,run=null;var big=el('div');big.style.cssText='font-size:44px;font-weight:700;font-variant-numeric:tabular-nums';function f(){var m=Math.floor(t/60),s=t%60;big.textContent=(m<10?'0':'')+m+':'+(s<10?'0':'')+s}f();var go=el('button','','Start'),rs=el('button','gh','Reset');go.onclick=function(){if(run){clearInterval(run);run=null;go.textContent='Start';return}go.textContent='Pause';run=setInterval(function(){t+=cd?-1:1;if(t<=0&&cd){t=0;clearInterval(run);run=null;go.textContent='Start';toast('Time is up')}f()},1000)};rs.onclick=function(){t=start;f()};ap(box,big,ap(el('div','fl'),go,rs));return box},
player:function(b){var box=el('div','box blk');title(b,box);var tr=A(b.tracks);if(!tr.length)tr=[{title:'Track 1',length:'3:00'}];var cur=0,pos=0,run=null;var now=el('b'),bar=el('div','bar'),fill=el('i');ap(bar,fill);var go=el('button','','\\u25B6 Play');function len(){var p=S(tr[cur].length).split(':');return(+p[0]||0)*60+(+p[1]||0)||180}function sh(){now.textContent=tr[cur].title||'';fill.style.width=(pos/len()*100)+'%'}go.onclick=function(){if(run){clearInterval(run);run=null;go.textContent='\\u25B6 Play';return}go.textContent='\\u275A\\u275A Pause';run=setInterval(function(){pos+=1;if(pos>=len()){pos=0;cur=(cur+1)%tr.length}sh()},250)};bar.style.cursor='pointer';bar.onclick=function(e){pos=Math.round(e.offsetX/bar.clientWidth*len());sh()};ap(box,now,el('div'),bar);var c=el('div','fl');c.style.marginTop='10px';ap(c,go);ap(box,c);tr.forEach(function(x,i){var r=el('div','fl');r.style.cssText='padding:6px 0;cursor:pointer';ap(r,el('span','',x.title),el('div','sp'),el('span','mut',x.length||''));r.onclick=function(){cur=i;pos=0;sh()};ap(box,r)});sh();return box},
chat:function(b){var box=el('div','box blk');title(b,box);var l=el('div');ap(box,l);A(b.messages).forEach(function(m){ap(l,el('div','msg',(m.from?m.from+': ':'')+S(m.text)))});var i=el('input');i.placeholder='Write a message';var s=el('button','','Send');function send(){if(!i.value)return;ap(l,el('div','msg me',i.value));i.value='';if(b.reply)setTimeout(function(){ap(l,el('div','msg',b.reply))},700)}s.onclick=send;i.onkeydown=function(e){if(e.key==='Enter')send()};ap(box,ap(el('div','fl'),i,s));return box},
compare:function(b){var box=el('div','box blk');title(b,box);var t=el('table'),h=el('tr'),pick=-1;ap(h,el('th'));A(b.options).forEach(function(o,i){var th=el('th','',o);th.style.cursor='pointer';th.title='Click to pick';th.onclick=function(){pick=i;Array.prototype.forEach.call(t.querySelectorAll('td,th'),function(c){c.style.background=''});Array.prototype.forEach.call(t.rows,function(r){if(r.cells[i+1])r.cells[i+1].style.background='#f4f4ff'});toast('Picked '+o)};ap(h,th)});ap(t,h);A(b.rows).forEach(function(r){var tr=el('tr');ap(tr,el('td','mut',r.label));A(r.values).forEach(function(v){ap(tr,el('td','',v))});ap(t,tr)});ap(box,t);return box},
steps:function(b){var box=el('div','box blk');title(b,box);var it=A(b.items),i=0,body=el('div'),bar=el('div','bar'),fill=el('i');ap(bar,fill);var back=el('button','gh','Back'),next=el('button','','Next');function sh(){fill.style.width=((i+1)/Math.max(it.length,1)*100)+'%';body.innerHTML='';var s=it[i]||{};ap(body,el('div','mut','Step '+(i+1)+' of '+it.length),el('b','',s.title||''),s.text?el('div','',s.text):null);back.disabled=i===0;next.textContent=i>=it.length-1?'Finish':'Next'}back.onclick=function(){if(i>0){i--;sh()}};next.onclick=function(){if(i<it.length-1){i++;sh()}else toast('Done')};ap(box,bar,el('div'),body,ap(el('div','fl'),back,next));body.style.margin='12px 0';sh();return box},
custom:function(b){var box=el('div','blk');title(b,box);var h=el('div');h.id=S(b.sid);h.innerHTML=S(b.html);ap(box,h);return box},
tabs:function(b){var box=el('div','blk'),bar=el('div','tabs'),body=el('div');ap(box,bar,body);var panes=[];A(b.tabs).forEach(function(t,i){var bt=el('button','',t.name);var p=el('div');A(t.blocks).forEach(function(x){var e=draw(x);if(e)ap(p,e)});panes.push([bt,p]);bt.onclick=function(){panes.forEach(function(q){q[0].className='';q[1].style.display='none'});bt.className='on';p.style.display=''};ap(bar,bt);ap(body,p)});if(panes[0])panes[0][0].onclick();return box},
row:function(b){var d=el('div','row blk');A(b.blocks).forEach(function(x){var e=draw(x);if(e){e.style.margin='0';ap(d,e)}});return d}
};
function draw(b){var f=b&&DRAW[b.type];if(!f)return null;var e=f(b);if(e&&b.title)named[b.title]=e;return e}
var root=document.getElementById('sz');A(P.blocks).forEach(function(b){var e=draw(b);if(e)ap(root,e)});
})();`;
