/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

(() => {
  if (window.BdApi && window.BdApi.__nitro) return;

  let cachedReq = null;
  const getReq = () => {
    if (cachedReq && cachedReq.c) return cachedReq;
    const chunk = window.webpackChunkdiscord_app;
    if (!chunk) return null;
    const all = [];
    chunk.push([[Symbol("nitro")], {}, (r) => { all.push(r); }]);
    chunk.pop();
    let best = null, bestCount = 0;
    for (const r of all) {
      if (!r || !r.c) continue;
      const n = Object.keys(r.c).length;
      if (n > bestCount) { best = r; bestCount = n; }
    }
    if (bestCount < 1000) return null;
    cachedReq = best;
    return cachedReq;
  };

  const isObj = (v) => v && (typeof v === "object" || typeof v === "function");

  const members = (e) => {
    const out = [e];
    try {
      for (const k of Object.keys(e)) {
        const v = e[k];
        if (isObj(v)) out.push(v);
      }
    } catch {}
    return out;
  };

  function* allMembers() {
    const req = getReq();
    if (!req || !req.c) return;
    for (const id in req.c) {
      let e;
      try { e = req.c[id]?.exports; } catch { continue; }
      if (!isObj(e) || e === window) continue;
      yield* members(e);
    }
  }

  const cache = new Map();
  const find = (cacheKey, test) => {
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const { warn, error, log } = console;
    console.warn = console.error = console.log = () => {};
    try {
      for (const m of allMembers()) {
        try {
          if (test(m)) { cache.set(cacheKey, m); return m; }
        } catch {}
      }
    } finally {
      console.warn = warn; console.error = error; console.log = log;
    }
    return undefined;
  };

  let storeIndex = null, indexedCount = 0;
  const buildStoreIndex = () => {
    const req = getReq();
    if (!req) return null;
    const count = Object.keys(req.c).length;
    const idx = new Map();
    const { warn, error, log } = console;
    console.warn = console.error = console.log = () => {};
    try {
      for (const m of allMembers()) {
        try {
          if (typeof m.getName === "function") {
            const n = m.getName();
            if (typeof n === "string" && !idx.has(n)) idx.set(n, m);
          }
        } catch {}
      }
    } finally {
      console.warn = warn; console.error = error; console.log = log;
    }
    storeIndex = idx; indexedCount = count;
    return idx;
  };
  const getStore = (name) => {
    const key = `store:${name}`;
    if (cache.has(key)) return cache.get(key);
    const req = getReq();
    if (!req) return undefined;
    const count = Object.keys(req.c).length;
    if (!storeIndex || (!storeIndex.has(name) && count !== indexedCount)) buildStoreIndex();
    const hit = storeIndex && storeIndex.get(name);
    if (hit) cache.set(key, hit);
    return hit;
  };

  const Webpack = {
    getStore: (name) => getStore(name),
    getByKeys: (...keys) => find(`keys:${keys.join(",")}`, (m) => keys.every((k) => k in m)),
    getModule: (filter) => find(`fn:${filter}`, filter)
  };

  const patches = new Map();

  const addPatch = (caller, obj, method, mode, fn) => {
    const original = obj?.[method];
    if (typeof original !== "function") {
      console.warn("[NitroAPI] can't patch", method);
      return () => {};
    }

    const wrapped = function (...args) {
      if (mode === "instead") return fn(this, args, original);
      if (mode === "before") { fn(this, args); return original.apply(this, args); }
      const ret = original.apply(this, args);
      const out = fn(this, args, ret);
      return out === undefined ? ret : out;
    };

    obj[method] = wrapped;
    const list = patches.get(caller) || [];
    list.push({ obj, method, original, wrapped });
    patches.set(caller, list);

    return () => { if (obj[method] === wrapped) obj[method] = original; };
  };

  const Patcher = {
    before: (c, o, m, f) => addPatch(c, o, m, "before", f),
    after: (c, o, m, f) => addPatch(c, o, m, "after", f),
    instead: (c, o, m, f) => addPatch(c, o, m, "instead", f),
    unpatchAll: (caller) => {
      for (const p of (patches.get(caller) || []).reverse()) {
        if (p.obj[p.method] === p.wrapped) p.obj[p.method] = p.original;
      }
      patches.delete(caller);
    }
  };

  const memory = new Map();
  let ls = null;
  try {
    const frame = document.createElement("iframe");
    frame.style.display = "none";
    document.body.append(frame);
    ls = frame.contentWindow.localStorage;
  } catch {}

  const storeKey = (plugin, key) => `NitroAPI:${plugin}:${key}`;
  const Data = {
    save(plugin, key, value) {
      const raw = JSON.stringify(value);
      try { ls ? ls.setItem(storeKey(plugin, key), raw) : memory.set(storeKey(plugin, key), raw); } catch {}
      if (key === "settings") { try { window.dispatchEvent(new CustomEvent("opsex-keys-changed", { detail: { plugin } })); } catch {} }
    },
    load(plugin, key) {
      try {
        const raw = ls ? ls.getItem(storeKey(plugin, key)) : memory.get(storeKey(plugin, key));
        return raw == null ? undefined : JSON.parse(raw);
      } catch { return undefined; }
    },
    delete(plugin, key) {
      try { ls ? ls.removeItem(storeKey(plugin, key)) : memory.delete(storeKey(plugin, key)); } catch {}
    }
  };

  const Files = (() => {
    let dbPromise = null;
    const urls = new Map();
    const open = () => dbPromise || (dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open("NitroAPI", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("files");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }));
    const run = async (mode, fn) => {
      const db = await open();
      return new Promise((resolve, reject) => {
        const t = db.transaction("files", mode);
        const r = fn(t.objectStore("files"));
        t.oncomplete = () => resolve(r?.result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      });
    };
    return {
      async save(key, blob) {
        await run("readwrite", (store) => store.put(blob, key));
        const old = urls.get(key);
        if (old) URL.revokeObjectURL(old);
        urls.delete(key);
      },
      async delete(key) {
        await run("readwrite", (store) => store.delete(key));
        const old = urls.get(key);
        if (old) URL.revokeObjectURL(old);
        urls.delete(key);
      },
      async getBlob(key) {
        return (await run("readonly", (store) => store.get(key))) || null;
      },
      async getUrl(key) {
        if (urls.has(key)) return urls.get(key);
        const blob = await run("readonly", (store) => store.get(key));
        if (!blob) return "";
        const url = URL.createObjectURL(blob);
        urls.set(key, url);
        return url;
      }
    };
  })();

  const DOM = {
    addStyle(id, css) {
      DOM.removeStyle(id);
      const el = document.createElement("style");
      el.id = `nitro-style-${id}`;
      el.textContent = css;
      document.head.append(el);
    },
    removeStyle(id) {
      document.getElementById(`nitro-style-${id}`)?.remove();
    }
  };

  const COLORS = { info: "#7c5cff", success: "#3ba55d", warning: "#faa61a", error: "#ed4245" };

  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else n[k] = v;
    }
    for (const kid of kids) if (kid) n.append(kid);
    return n;
  };

  const FALLBACK_LOGO = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="none" stroke="#f4f4f5" stroke-width="3"/><rect x="21" y="29" width="22" height="17" rx="3" fill="#f4f4f5"/><path d="M25 29v-5a7 7 0 0114 0v5" fill="none" stroke="#f4f4f5" stroke-width="3.5" stroke-linecap="round"/></svg>');

  const SETTINGS_CSS = `
.nsx-overlay { position: fixed; inset: 0; z-index: 100001; display: flex; align-items: center; justify-content: center;
  background: rgba(4,5,9,.62); backdrop-filter: blur(10px) saturate(130%); animation: nsx-fade .18s ease both; }
.nsx-modal { --nsx-accent: #f4f4f5; --nsx-line: rgba(255,255,255,.08); --nsx-muted: #7e7e87;
  width: min(1040px, 95vw); height: min(700px, 90vh); display: flex; flex-direction: column; overflow: hidden;
  border-radius: 18px; color: #f4f4f5; font: 14px/1.45 "gg sans", "Segoe UI", system-ui, sans-serif;
  background: radial-gradient(720px 240px at 50% -22%, rgba(255,255,255,.07), transparent 70%), #050506;
  border: 1px solid rgba(255,255,255,.11);
  box-shadow: 0 40px 90px rgba(0,0,0,.85), 0 0 0 1px #000, 0 0 50px rgba(255,255,255,.035);
  animation: nsx-pop .26s cubic-bezier(.2,.9,.3,1.08) both; }
.nsx-modal *, .nsx-modal *::before, .nsx-modal *::after { box-sizing: border-box; }
@keyframes nsx-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes nsx-pop { from { opacity: 0; transform: translateY(10px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes nsx-slide { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

.nsx-head { display: flex; align-items: center; gap: 14px; padding: 18px 22px; border-bottom: 1px solid var(--nsx-line); }
.nsx-logo { width: 42px; height: 42px; flex: none; border-radius: 50%; object-fit: contain; display: block;
  box-shadow: 0 0 0 1px rgba(255,255,255,.2), 0 6px 20px rgba(0,0,0,.7), 0 0 24px rgba(255,255,255,.09); }
.nsx-logo.spin { width: 46px; height: 46px; border-radius: 0; box-shadow: none; filter: drop-shadow(0 4px 10px rgba(0,0,0,.8)); animation: nsx-spin 4s linear infinite; transition: opacity .18s; }
@keyframes nsx-spin { to { transform: rotate(360deg); } }
.nsx-titles { flex: 1; min-width: 0; }
.nsx-h1 { font-size: 16px; font-weight: 700; letter-spacing: .01em; }
.nsx-sub { color: var(--nsx-muted); font-size: 12px; margin-top: 1px; }
.nsx-tabs { display: flex; gap: 4px; padding: 8px 18px 0; border-bottom: 1px solid var(--nsx-line); overflow-x: auto; flex: none; scrollbar-width: none; }
.nsx-tabs::-webkit-scrollbar { display: none; }
.nsx-pill { flex: none; white-space: nowrap; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--nsx-muted); padding: 8px 14px 9px; font-size: 13px; font-weight: 600; cursor: pointer; border-radius: 8px 8px 0 0; transition: color .15s, background .15s, border-color .15s; }
.nsx-pill:hover { color: #fff; background: rgba(255,255,255,.05); }
.nsx-pill.is-active { color: #fff; border-bottom-color: var(--nsx-accent); background: rgba(255,255,255,.06); }
.nsx-close { width: 32px; height: 32px; display: grid; place-items: center; border: 0; border-radius: 9px; background: rgba(255,255,255,.05);
  color: #c9ccd6; font-size: 15px; cursor: pointer; transition: background .15s, color .15s; }
.nsx-close:hover { background: rgba(237,66,69,.22); color: #fff; }

.nsx-body { flex: 1; min-height: 0; display: flex; }
.nsx { flex: 1; min-width: 0; display: flex; }
.nsx-side { width: 230px; flex: none; display: flex; flex-direction: column; gap: 10px; padding: 16px 12px; border-right: 1px solid var(--nsx-line); background: rgba(255,255,255,.022); }
.nsx-search { width: 100%; padding: 9px 12px; color: inherit; font: inherit; font-size: 13px; background: rgba(255,255,255,.05);
  border: 1px solid var(--nsx-line); border-radius: 10px; outline: none; transition: border-color .15s, box-shadow .15s; }
.nsx-search::placeholder { color: var(--nsx-muted); }
.nsx-search:focus, .nsx-input:focus { border-color: var(--nsx-accent); box-shadow: 0 0 0 3px rgba(255,255,255,0.125); }
.nsx-nav { display: flex; flex-direction: column; gap: 3px; overflow: auto; }
.nsx-tab { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; text-align: left;
  padding: 9px 12px; border: 0; border-radius: 9px; background: transparent; color: #aeb3c2; font: inherit; font-size: 13.5px; font-weight: 500; cursor: pointer;
  transition: background .15s, color .15s; }
.nsx-tab:hover { background: rgba(255,255,255,.05); color: #fff; }
.nsx-tab.is-active { background: rgba(255,255,255,0.1); color: #fff; }
.nsx-tab.is-active::before { content: ""; position: absolute; left: -12px; top: 9px; bottom: 9px; width: 3px; border-radius: 0 3px 3px 0; background: var(--nsx-accent); }
.nsx-count { font-size: 11px; font-weight: 600; color: var(--nsx-muted); background: rgba(255,255,255,.06); padding: 1px 7px; border-radius: 999px; }
.nsx-tab.is-active .nsx-count { color: #fff; background: rgba(255,255,255,0.225); }

.nsx-content { flex: 1; min-width: 0; overflow: auto; padding: 8px 26px 26px; scrollbar-gutter: stable; }
.nsx-section { animation: nsx-slide .22s ease both; }
.nsx-sec-head { display: flex; align-items: baseline; gap: 10px; padding: 18px 0 8px; position: sticky; top: 0; z-index: 1;
  background: linear-gradient(#050506 70%, transparent); }
.nsx-sec-head h2 { margin: 0; font-size: 12px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: var(--nsx-muted); }
.nsx-rows { border: 1px solid var(--nsx-line); border-radius: 14px; background: rgba(255,255,255,.022); overflow: hidden; }
.nsx-row { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 14px 18px; transition: background .15s; }
.nsx-row + .nsx-row { border-top: 1px solid var(--nsx-line); }
.nsx-row:hover { background: rgba(255,255,255,.03); }
.nsx-row.is-toggle { cursor: pointer; }
.nsx-label { flex: 1; min-width: 0; }
.nsx-name { font-weight: 600; font-size: 14px; color: #f1f2f6; }
.nsx-note { color: var(--nsx-muted); font-size: 12.5px; margin-top: 3px; line-height: 1.4; }

.nsx-switch { position: relative; width: 44px; height: 25px; flex: none; }
.nsx-switch input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 1; }
.nsx-knob { position: absolute; inset: 0; border-radius: 999px; background: rgba(255,255,255,.13); transition: background .22s; }
.nsx-knob::after { content: ""; position: absolute; top: 3px; left: 3px; width: 19px; height: 19px; border-radius: 50%; background: #fff;
  box-shadow: 0 2px 6px rgba(0,0,0,.45); transition: transform .24s cubic-bezier(.3,.9,.3,1.25); }
.nsx-switch input:checked + .nsx-knob { background: var(--nsx-accent); box-shadow: 0 0 12px rgba(255,255,255,.22); }
.nsx-switch input:checked + .nsx-knob::after { transform: translateX(19px); background: #050506; }
.nsx-switch input:focus-visible + .nsx-knob { outline: 2px solid var(--nsx-accent); outline-offset: 2px; }

.nsx-input { width: 280px; max-width: 48%; padding: 8px 11px; color: inherit; font: inherit; font-size: 13px; background: rgba(0,0,0,.28);
  border: 1px solid var(--nsx-line); border-radius: 9px; outline: none; transition: border-color .15s, box-shadow .15s; }
select.nsx-input { cursor: pointer; }
select.nsx-input option { background: #0d0d10; }
.nsx-filectl { display: flex; gap: 6px; width: 360px; max-width: 58%; }
.nsx-filectl .nsx-input { flex: 1; min-width: 0; width: auto; max-width: none; }
.nsx-btn { flex: none; padding: 8px 14px; color: #fff; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
  background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.325);
  border-radius: 9px; transition: background .15s, transform .1s; }
.nsx-btn:hover { background: rgba(255,255,255,0.25); }
.nsx-btn:active { transform: scale(.97); }
.nsx-btn.is-ghost { background: rgba(255,255,255,.05); border-color: var(--nsx-line); color: #c9ccd6; padding: 8px 11px; }
.nsx-btn.is-ghost:hover { background: rgba(237,66,69,.22); color: #fff; }
.nsx-colorctl { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; max-width: 58%; }
.nsx-color { width: 38px; height: 34px; padding: 2px; cursor: pointer; border-radius: 8px; border: 1px solid var(--nsx-line); background: rgba(0,0,0,.28); }
.nsx-colorctl .nsx-hex { width: 96px; max-width: none; font-family: monospace; }
.nsx-dot { flex: none; width: 20px; height: 20px; padding: 0; cursor: pointer; border-radius: 50%; border: 2px solid rgba(255,255,255,.2); transition: transform .12s, border-color .12s; }
.nsx-dot:hover { transform: scale(1.18); border-color: #fff; }
.nsx-empty { text-align: center; color: var(--nsx-muted); padding: 60px 0; }
.nsx-navlabel { margin: 14px 10px 6px; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--nsx-muted); }
.nsx-subsection { margin-top: 14px; }
.nsx-subsection .nsx-sec-head h2 { font-size: 11px; opacity: .8; }

.nsx-foot { display: flex; justify-content: space-between; padding: 10px 22px; border-top: 1px solid var(--nsx-line); color: var(--nsx-muted); font-size: 12px; background: rgba(255,255,255,.022); }
.nsx-foot kbd { font: inherit; font-size: 11px; padding: 1px 6px; border-radius: 5px; background: rgba(255,255,255,.08); border: 1px solid var(--nsx-line); }
.nsx-content::-webkit-scrollbar, .nsx-nav::-webkit-scrollbar { width: 8px; }
.nsx-content::-webkit-scrollbar-thumb, .nsx-nav::-webkit-scrollbar-thumb { background: rgba(255,255,255,.16); border-radius: 8px; }
.nsx-content::-webkit-scrollbar-thumb:hover, .nsx-nav::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,.3); }
`;

const KB_CSS = `
.nsx-kb{min-width:190px;height:38px;padding:0 14px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#f4f4f5;
  font:600 13.5px "gg sans","Segoe UI",system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:border-color .15s,background .15s,box-shadow .15s}
.nsx-kb:hover{border-color:rgba(255,255,255,.3);background:rgba(255,255,255,.07)}
.nsx-kb kbd{font:inherit;font-size:12.5px;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.12);border-bottom-width:2px;color:#fff}
.nsx-kb .plus{color:#7e7e87;font-size:11px}
.nsx-kb .none{color:#7e7e87;font-weight:500}
.nsx-kb.rec{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.12);animation:nsx-kb-pulse 1.1s ease-in-out infinite}
.nsx-kb.rec .hint{color:#c9c9d1;font-weight:500}
@keyframes nsx-kb-pulse{50%{box-shadow:0 0 0 5px rgba(255,255,255,.06)}}
`;
const KB_NAMES = { Control: "Ctrl", Meta: "Win", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Escape: "Esc", Backquote: "`", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/" };
function keybindControl(value, fire) {
  if (!document.getElementById("nsx-kb-css")) { const st = document.createElement("style"); st.id = "nsx-kb-css"; st.textContent = KB_CSS; document.head.append(st); }
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "nsx-kb";
  let cur = String(value || ""), rec = false, onKey = null, onOut = null;
  const show = (accel) => {
    btn.replaceChildren();
    const parts = String(accel || "").split("+").filter(Boolean);
    if (!parts.length) { const n = document.createElement("span"); n.className = "none"; n.textContent = "Not set (click to set)"; btn.append(n); return; }
    parts.forEach((k, i) => {
      if (i) { const p = document.createElement("span"); p.className = "plus"; p.textContent = "+"; btn.append(p); }
      const kb = document.createElement("kbd"); kb.textContent = KB_NAMES[k] || k; btn.append(kb);
    });
  };
  const stop = () => {
    rec = false; btn.classList.remove("rec");
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("keyup", swallow, true);
    document.removeEventListener("mousedown", onOut, true);
    show(cur);
  };
  const swallow = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const liveMods = (e) => [e.ctrlKey && "Control", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Meta"].filter(Boolean);
  btn.addEventListener("click", () => {
    if (rec) return stop();
    rec = true; btn.classList.add("rec");
    btn.replaceChildren(); const h = document.createElement("span"); h.className = "hint"; h.textContent = "Press your keys…"; btn.append(h);
    onKey = (e) => {
      swallow(e);
      const mods = liveMods(e);
      if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) { if (mods.length) show(mods.join("+") + "+"); return; }
      if (e.key === "Escape" && !mods.length) return stop();
      if ((e.key === "Backspace" || e.key === "Delete") && !mods.length) { cur = ""; fire(""); return stop(); }
      const code = e.code || e.key;
      const key = /^Key[A-Z]$/.test(code) ? code.slice(3) : /^Digit\d$/.test(code) ? code.slice(5) : code === " " ? "Space" : code;
      cur = [...mods, key].join("+");
      fire(cur);
      stop();
    };
    onOut = (e) => { if (e.target !== btn && !btn.contains(e.target)) stop(); };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("keyup", swallow, true);
    setTimeout(() => document.addEventListener("mousedown", onOut, true), 0);
  });
  btn.setValue = (v) => { cur = String(v || ""); if (!rec) show(cur); };
  show(cur);
  return btn;
}

const kbLive = new Set();
const kbLiveSweep = () => { for (const e of kbLive) { const box = e.ref.deref(); if (!box || (!box.isConnected && Date.now() - e.at > 3000)) kbLive.delete(e); } };
window.addEventListener("opsex-keys-changed", () => {
  kbLiveSweep();
  for (const e of kbLive) { const box = e.ref.deref(); if (box && box.isConnected) { try { box.setValue(e.live()); } catch {} } }
});
const kbLiveAdd = (box, live) => { kbLiveSweep(); kbLive.add({ ref: new WeakRef(box), live, at: Date.now() }); };

const buildSettingsPanel = ({ settings = [], onChange = () => {} } = {}) => {
    DOM.addStyle("settings", SETTINGS_CSS);

    const groups = [];
    const loose = settings.filter((i) => i.type !== "category");
    if (loose.length) groups.push({ id: null, name: "General", items: loose });
    for (const c of settings) if (c.type === "category") groups.push({ id: c.id, name: c.name || c.id, items: c.settings || [] });

    const search = el("input", { class: "nsx-search", type: "text", placeholder: "Search settings" });
    const nav = el("nav", { class: "nsx-nav" });
    const content = el("div", { class: "nsx-content" });
    const empty = el("div", { class: "nsx-empty", text: "No settings match your search." });
    empty.style.display = "none";
    const root = el("div", { class: "nsx" },
      el("aside", { class: "nsx-side" }, search, nav),
      content
    );

    let active = groups[0];

    const makeRow = (group, item) => {
      const fire = (value) => {
        try { onChange(group.id, item.id, value); }
        catch (err) { console.error("[NitroAPI] settings onChange failed:", item.id, err); }
      };
      const label = el("div", { class: "nsx-label" }, el("div", { class: "nsx-name", text: item.name || item.id }));
      if (item.note) label.append(el("div", { class: "nsx-note", text: item.note }));

      const row = el("div", { class: "nsx-row" }, label);
      let control;
      if (item.type === "switch") {
        const input = el("input", { type: "checkbox", checked: !!item.value, onchange: (e) => {
          item.value = e.target.checked; updateCount(group); fire(e.target.checked);
        } });
        control = el("label", { class: "nsx-switch" }, input, el("span", { class: "nsx-knob" }));
        row.classList.add("is-toggle");
        label.addEventListener("click", () => input.click());
      } else if (item.type === "number") {
        control = el("input", { type: "number", class: "nsx-input", value: item.value ?? "",
          onchange: (e) => { const n = Number(e.target.value); fire(Number.isFinite(n) ? n : item.value); } });
      } else if (item.type === "keybind" || (item.type === "text" && /(hotkey|Key)$/.test(item.id || "") && !/api/i.test(item.id || ""))) {
        control = keybindControl(item.value ?? "", fire);
        if (typeof item.live === "function") kbLiveAdd(control, item.live);
      } else if (item.type === "text") {
        control = el("input", { type: "text", class: "nsx-input", value: item.value ?? "", spellcheck: false,
          onchange: (e) => fire(e.target.value) });
      } else if (item.type === "file") {
        const key = item.fileKey || item.id;
        const shown = (v) => (typeof v === "string" && v.startsWith("local:")
          ? "File: " + (v.split(":").slice(2).join(":") || "chosen file") : (v || ""));
        const text = el("input", { type: "text", class: "nsx-input", value: shown(item.value), spellcheck: false,
          placeholder: "Paste a URL, or browse for a file",
          onchange: (e) => { const v = e.target.value.trim(); if (v.startsWith("File: ")) return; item.value = v; fire(v); } });
        const picker = el("input", { type: "file", accept: item.accept || "image/*" });
        picker.style.display = "none";
        picker.addEventListener("change", async () => {
          const f = picker.files && picker.files[0];
          picker.value = "";
          if (!f) return;
          if (f.size > 25 * 1024 * 1024) return UI.showToast("That file is over 25 MB. Pick a smaller one.", { type: "error" });
          try {
            await Files.save(key, f);
            const v = `local:${key}:${f.name}`;
            item.value = v; text.value = shown(v); fire(v);
          } catch (err) {
            console.error("[NitroAPI] couldn't save file:", err);
            UI.showToast("Couldn't save that file.", { type: "error" });
          }
        });
        const browse = el("button", { class: "nsx-btn", text: "Browse\u2026", onclick: () => picker.click() });
        const clear = el("button", { class: "nsx-btn is-ghost", text: "\u2715", title: "Clear",
          onclick: () => { item.value = ""; text.value = ""; fire(""); } });
        control = el("div", { class: "nsx-filectl" }, text, browse, clear, picker);
      } else if (item.type === "color") {
        const HEX = /^#[0-9a-f]{6}$/i;
        const norm = (v) => {
          let s = String(v || "").trim().toLowerCase();
          if (/^#?[0-9a-f]{3}$/.test(s)) s = "#" + s.replace("#", "").replace(/./g, "$&$&");
          else if (/^[0-9a-f]{6}$/.test(s)) s = "#" + s;
          return HEX.test(s) ? s : null;
        };
        const first = norm(item.value) || "#ffffff";
        const swatch = el("input", { type: "color", class: "nsx-color", value: first, title: "Pick a color" });
        const hex = el("input", { type: "text", class: "nsx-input nsx-hex", value: first, maxLength: 7, spellcheck: false, placeholder: "#rrggbb" });
        const set = (v) => { item.value = v; swatch.value = v; hex.value = v; fire(v); };
        let t = null;
        swatch.addEventListener("input", () => {
          hex.value = swatch.value; clearTimeout(t);
          t = setTimeout(() => { item.value = swatch.value; fire(swatch.value); }, 100);
        });
        swatch.addEventListener("change", () => { clearTimeout(t); set(swatch.value); });
        hex.addEventListener("change", () => {
          const v = norm(hex.value);
          if (v) set(v);
          else { hex.value = item.value || first; UI.showToast("Use a hex color like #ff8800", { type: "error" }); }
        });
        control = el("div", { class: "nsx-colorctl" });
        for (const c of item.colors || []) {
          const v = norm(c);
          if (!v) continue;
          const dot = el("button", { class: "nsx-dot", title: v, onclick: () => set(v) });
          dot.style.background = v;
          control.append(dot);
        }
        control.append(swatch, hex);
      } else if (item.type === "dropdown") {
        control = el("select", { class: "nsx-input", onchange: (e) => fire(e.target.value) });
        for (const o of item.options || []) {
          const opt = el("option", { value: o.value, text: o.label });
          opt.selected = o.value === item.value;
          control.append(opt);
        }
      } else if (item.type === "button") {
        control = el("button", { class: "nsx-btn", text: item.label || "Run", onclick: () => {
          try { item.onClick?.(); } catch (err) { console.error("[NitroAPI] settings button failed:", item.id, err); }
        } });
      } else {
        return null;
      }
      row.append(control);
      return { node: row, text: `${item.name || ""} ${item.note || ""} ${group.name}`.toLowerCase() };
    };

    const updateCount = (g) => {
      const sw = g.items.filter((i) => i.type === "switch");
      g.counter.textContent = `${sw.filter((i) => i.value).length}/${sw.length}`;
      g.counter.style.display = sw.length ? "" : "none";
      if (g.mergedInto && g.mergedInto.update) g.mergedInto.update();
    };

    for (const g of groups) {
      g.counter = el("span", { class: "nsx-count" });
      g.tab = el("button", { class: "nsx-tab", onclick: () => { search.value = ""; active = g; render(); } },
        el("span", { text: g.name }), g.counter);
      nav.append(g.tab);

      const list = el("div", { class: "nsx-rows" });
      g.rows = g.items.map((it) => makeRow(g, it)).filter(Boolean);
      for (const r of g.rows) list.append(r.node);
      g.section = el("section", { class: "nsx-section" }, el("div", { class: "nsx-sec-head" }, el("h2", { text: g.name })), list);
      content.append(g.section);
      updateCount(g);
    }
    content.append(empty);

    const render = () => {
      const q = search.value.trim().toLowerCase();
      let any = false;
      for (const g of groups) {
        let shown = 0;
        for (const r of g.rows) {
          const ok = !q || r.text.includes(q);
          r.node.style.display = ok ? "" : "none";
          if (ok) shown++;
        }
        const showSection = q ? shown > 0 : g === active;
        g.section.style.display = showSection ? "" : "none";
        g.tab.classList.toggle("is-active", !q && g === active);
        if (showSection) any = true;
      }
      empty.style.display = any ? "none" : "";
      content.scrollTop = 0;
    };
    search.addEventListener("input", render);

    root.__groups = groups;
    let pluginsLabel = null;
    root.__merge = (name, other) => {
      if (!pluginsLabel) { pluginsLabel = el("div", { class: "nsx-navlabel", text: "Plugins" }); nav.append(pluginsLabel); }
      const g = { id: "plugin:" + name, name, items: [], rows: [] };
      const list = el("div", { class: "nsx-rows-wrap" });
      const og = other && other.__groups;
      if (og) {
        for (const x of og) {
          g.items.push(...x.items);
          g.rows.push(...x.rows);
          const h = x.section.querySelector(".nsx-sec-head");
          if (h && og.length === 1 && x.id == null) h.remove();
          x.section.classList.add("nsx-subsection");
          x.section.style.display = "";
          list.append(x.section);
        }
      } else if (other) {
        g.rows.push({ node: other, text: name.toLowerCase() });
        list.append(other);
      }
      g.counter = el("span", { class: "nsx-count" });
      g.tab = el("button", { class: "nsx-tab", onclick: () => { search.value = ""; active = g; render(); } }, el("span", { text: name }), g.counter);
      nav.append(g.tab);
      g.section = el("section", { class: "nsx-section" }, el("div", { class: "nsx-sec-head" }, el("h2", { text: name })), list);
      content.insertBefore(g.section, empty);
      updateCount(g);
      if (og) { g.update = () => updateCount(g); for (const x of og) x.mergedInto = g; }
      groups.push(g);
      render();
    };
    root.__mergeInto = (target, name, other) => {
      const g = groups.find((x) => String(x.name).toLowerCase() === String(target).toLowerCase());
      const og = other && other.__groups;
      if (!g || !og) return root.__merge(name, other);
      for (const x of og) {
        g.items.push(...x.items);
        g.rows.push(...x.rows.map((r) => ({ node: r.node, text: r.text + " " + name.toLowerCase() })));
        const h = x.section.querySelector(".nsx-sec-head h2");
        if (h) h.textContent = og.length === 1 && x.id == null ? name : `${name}: ${x.name}`;
        x.section.classList.add("nsx-subsection");
        x.section.style.display = "";
        x.mergedInto = g;
        g.section.append(x.section);
      }
      g.update = () => updateCount(g);
      updateCount(g);
      render();
    };
    render();
    return root;
  };

  const UI = {
    showToast(message, options = {}) {
      if (!document.getElementById("opx-toast-css")) {
        const st = document.createElement("style"); st.id = "opx-toast-css";
        st.textContent = `
#opx-toasts{position:fixed;left:50%;bottom:28px;translate:-50% 0;z-index:2147483000;display:flex;flex-direction:column-reverse;align-items:center;gap:8px;pointer-events:none}
.opx-toast{display:flex;align-items:center;gap:10px;max-width:min(560px,90vw);padding:10px 16px 10px 12px;border-radius:14px;pointer-events:auto;
  background:rgba(12,12,14,.92);backdrop-filter:blur(10px) saturate(140%);border:1px solid rgba(255,255,255,.1);box-shadow:0 12px 34px rgba(0,0,0,.5);
  color:#eceef1;white-space:pre-line;font:500 14px/1.35 "gg sans","Segoe UI",system-ui,sans-serif;animation:opx-toast-in .34s cubic-bezier(.34,1.45,.64,1) backwards}
.opx-toast .d{width:8px;height:8px;flex:none;border-radius:50%;background:var(--c);box-shadow:0 0 10px var(--c)}
.opx-toast.out{animation:opx-toast-out .22s cubic-bezier(.4,0,1,1) forwards}
@keyframes opx-toast-in{from{opacity:0;translate:0 14px;scale:.94}to{opacity:1;translate:0 0;scale:1}}
@keyframes opx-toast-out{to{opacity:0;translate:0 8px;scale:.96}}
@media (prefers-reduced-motion: reduce){.opx-toast,.opx-toast.out{animation-duration:1ms}}`;
        document.head.append(st);
      }
      let box = document.getElementById("opx-toasts");
      if (!box) { box = document.createElement("div"); box.id = "opx-toasts"; document.body.append(box); }
      const toast = document.createElement("div");
      toast.className = "opx-toast ns-toast-v2";
      toast.style.setProperty("--c", COLORS[options.type] || COLORS.info);
      const dot = document.createElement("span"); dot.className = "d";
      const txt = document.createElement("span"); txt.textContent = message;
      toast.append(dot, txt);
      box.append(toast);
      while (box.children.length > 4) box.firstElementChild.remove();
      const leave = () => { if (toast.classList.contains("out")) return; toast.classList.add("out"); setTimeout(() => toast.remove(), 240); };
      toast.addEventListener("click", leave);
      setTimeout(leave, options.timeout || 3000);
    },
    buildSettingsPanel
  };

  const Opsex = { newUser: false };
  try {
    let p = Data.load("OpsexCord", "profile");
    if (!p || typeof p !== "object") {
      p = { newUser: Data.load("NitroShield", "settings") === undefined, since: Date.now() };
      Data.save("OpsexCord", "profile", p);
    }
    Opsex.newUser = !!p.newUser;
  } catch {}

  window.BdApi = { __nitro: true, Webpack, Patcher, Data, DOM, UI, Files, Opsex };

  const instances = [];
  const pending = [];
  const FIRST = ["NitroShield.plugin.js", "ThemeLibrary.plugin.js", "Motion.plugin.js"];
  let waitT = 0, waitTries = 0, draining = false;
  const startOne = ({ PluginClass, filename }) => {
    try {
      const plugin = new PluginClass();
      plugin.start();
      instances.push(plugin);
      console.log("[NitroAPI] started", filename);
    } catch (err) {
      console.error("[NitroAPI] plugin failed:", filename, err);
    }
  };
  const drain = () => {
    if (draining) return;
    draining = true;
    pending.sort((a, b) => (FIRST.includes(b.filename) ? 1 : 0) - (FIRST.includes(a.filename) ? 1 : 0));
    const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 16));
    const step = (dl) => {
      do { const p = pending.shift(); if (!p) { draining = false; return; } startOne(p); } while (pending.length && dl && dl.timeRemaining() > 6);
      idle(step, { timeout: 120 });
    };
    while (pending.length && FIRST.includes(pending[0].filename)) startOne(pending.shift());
    idle(step, { timeout: 120 });
  };
  const waitForDiscord = () => {
    if (waitT) return;
    const check = () => {
      waitT = 0;
      let ready = false;
      try { ready = !!Webpack.getStore("UserStore")?.getCurrentUser?.(); } catch {}
      if (ready) return drain();
      if (++waitTries > 6000) return console.error("[NitroAPI] gave up waiting for Discord");
      waitT = setTimeout(check, 100);
    };
    check();
  };
  window.NitroLoader = {
    instances,
    register(PluginClass, filename) {
      try { PluginClass.early?.(); }
      catch (err) { console.error("[NitroAPI] early hook failed:", filename, err); }
      pending.push({ PluginClass, filename });
      waitForDiscord();
    },
    stopAll() {
      while (instances.length) { try { instances.pop().stop(); } catch {} }
    },
    openSettings() { openSettingsModal(); },
    closeSettings() { closeSettingsModal(); }
  };

  let settingsOverlay = null;
  let settingsKeyHandler = null;
  const PANE_LABELS = { NitroShield: "General" };

  let iconCache = null, logoTimer = null;
  const loadLogoIcons = async () => {
    if (iconCache) return iconCache;
    try {
      const list = await (window.OPSEC && window.OPSEC.lockIcons && window.OPSEC.lockIcons());
      iconCache = Array.isArray(list) ? list.filter((s) => typeof s === "string" && s.startsWith("data:image/")) : [];
    } catch { iconCache = []; }
    return iconCache;
  };
  function stopLogoCycle() { clearInterval(logoTimer); logoTimer = null; }
  function startLogoCycle(img) {
    stopLogoCycle();
    loadLogoIcons().then((icons) => {
      if (!icons.length || !img.isConnected) return;
      img.classList.add("spin");
      let bag = [];
      const next = () => {
        if (!img.isConnected) return stopLogoCycle();
        if (!bag.length) bag = icons.slice().sort(() => Math.random() - 0.5);
        const src = bag.pop();
        img.style.opacity = 0;
        setTimeout(() => { img.src = src; img.style.opacity = 1; }, 180);
      };
      next();
      logoTimer = setInterval(next, 3000);
    });
  }

  const DD_CSS = `
.nsx-dd { display: inline-flex; align-items: center; justify-content: space-between; gap: 10px; cursor: pointer; text-align: left; box-sizing: border-box;
  color: #e9eaf0; transition: border-color .15s, background .15s, box-shadow .15s; }
.nsx-dd:hover { border-color: rgba(255,255,255,.22) !important; background: rgba(255,255,255,.05) !important; }
.nsx-dd.is-open { border-color: rgba(124,140,255,.75) !important; box-shadow: 0 0 0 3px rgba(124,140,255,.18); }
.nsx-dd-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nsx-dd-chev { flex: none; width: 14px; height: 14px; opacity: .65; transition: transform .18s; }
.nsx-dd.is-open .nsx-dd-chev { transform: rotate(180deg); opacity: 1; }
.nsx-dd-menu { position: fixed; z-index: 2147483000; box-sizing: border-box; padding: 5px; border-radius: 12px; max-height: 320px; overflow: auto;
  background: rgba(18,18,23,.97); backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,.1);
  box-shadow: 0 18px 44px rgba(0,0,0,.6), 0 0 0 1px rgba(0,0,0,.4); animation: nsx-dd-in .13s ease-out; transform-origin: top center; }
.nsx-dd-menu.up { transform-origin: bottom center; }
@keyframes nsx-dd-in { from { opacity: 0; transform: translateY(-4px) scale(.98); } to { opacity: 1; transform: none; } }
.nsx-dd-menu::-webkit-scrollbar { width: 8px; } .nsx-dd-menu::-webkit-scrollbar-thumb { background: rgba(255,255,255,.16); border-radius: 8px; }
.nsx-dd-opt { display: flex; align-items: center; gap: 9px; padding: 8px 10px; border-radius: 8px; cursor: pointer; color: #c9cad3;
  font: 500 13px/1.3 "gg sans","Segoe UI",system-ui,sans-serif; white-space: nowrap; }
.nsx-dd-opt.is-hot { background: rgba(255,255,255,.08); color: #fff; }
.nsx-dd-opt.is-sel { color: #fff; font-weight: 600; }
.nsx-dd-tick { width: 14px; height: 14px; flex: none; color: #8c9bff; visibility: hidden; }
.nsx-dd-opt.is-sel .nsx-dd-tick { visibility: visible; }
.nsx-dd-opt.is-dis { opacity: .4; cursor: default; }
`;
  const SVG = (d, cls) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", cls);
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "2.4"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round"); s.append(p); return s; };
  let ddOpen = null;
  const closeDropdown = () => { if (ddOpen) { ddOpen.menu.remove(); ddOpen.btn.classList.remove("is-open"); document.removeEventListener("mousedown", ddOpen.outside, true); window.removeEventListener("resize", closeDropdown); document.removeEventListener("scroll", ddOpen.onScroll, true); ddOpen = null; } };
  const sleekSelect = (sel) => {
    if (sel.__sleek || sel.multiple || sel.size > 1) return;
    sel.__sleek = true;
    const label = el("span", { class: "nsx-dd-label" });
    const btn = el("button", { type: "button", class: "nsx-dd " + sel.className });
    btn.append(label, SVG("M6 9l6 6 6-6", "nsx-dd-chev"));
    if (sel.title) btn.title = sel.title;
    sel.style.display = "none";
    sel.after(btn);
    const sync = () => { const o = sel.options[sel.selectedIndex]; label.textContent = o ? o.text : ""; btn.disabled = sel.disabled; };
    sync();
    sel.addEventListener("change", sync);
    const pick = (i) => {
      if (sel.options[i] && !sel.options[i].disabled && sel.selectedIndex !== i) { sel.selectedIndex = i; sel.dispatchEvent(new Event("change", { bubbles: true })); sel.dispatchEvent(new Event("input", { bubbles: true })); }
      sync(); closeDropdown(); btn.focus();
    };
    const open = () => {
      if (ddOpen && ddOpen.btn === btn) return closeDropdown();
      closeDropdown();
      sync();
      const menu = el("div", { class: "nsx-dd-menu", role: "listbox" });
      let hot = Math.max(0, sel.selectedIndex);
      const items = [...sel.options].map((o, i) => {
        const it = el("div", { class: "nsx-dd-opt" + (i === sel.selectedIndex ? " is-sel" : "") + (o.disabled ? " is-dis" : ""), role: "option" });
        it.append(SVG("M5 12.5l4.5 4.5L19 7.5", "nsx-dd-tick"), el("span", { text: o.text }));
        it.addEventListener("mouseenter", () => setHot(i));
        it.addEventListener("mousedown", (e) => { e.preventDefault(); pick(i); });
        menu.append(it);
        return it;
      });
      const setHot = (i) => { items[hot] && items[hot].classList.remove("is-hot"); hot = i; items[hot] && (items[hot].classList.add("is-hot"), items[hot].scrollIntoView({ block: "nearest" })); };
      document.body.append(menu);
      const r = btn.getBoundingClientRect();
      menu.style.minWidth = r.width + "px";
      menu.style.left = Math.min(r.left, innerWidth - menu.offsetWidth - 8) + "px";
      const below = innerHeight - r.bottom - 10, h = menu.offsetHeight;
      if (h > below && r.top > below) { menu.classList.add("up"); menu.style.top = Math.max(8, r.top - h - 6) + "px"; }
      else menu.style.top = (r.bottom + 6) + "px";
      setHot(hot);
      btn.classList.add("is-open");
      const outside = (e) => { if (!menu.contains(e.target) && !btn.contains(e.target)) closeDropdown(); };
      const onScroll = (e) => { if (!menu.contains(e.target)) closeDropdown(); };
      ddOpen = { btn, menu, outside, onScroll, key: (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); setHot(Math.min(items.length - 1, hot + 1)); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setHot(Math.max(0, hot - 1)); }
        else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(hot); }
        else if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); closeDropdown(); btn.focus(); }
      } };
      document.addEventListener("mousedown", outside, true);
      document.addEventListener("scroll", onScroll, true);
      window.addEventListener("resize", closeDropdown);
    };
    btn.addEventListener("click", open);
    btn.addEventListener("keydown", (e) => {
      if (ddOpen && ddOpen.btn === btn) return ddOpen.key(e);
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); open(); }
    });
  };
  const sleekAll = (root) => { for (const s of root.querySelectorAll("select")) sleekSelect(s); };
  let ddObserver = null;

  function closeSettingsModal() {
    closeDropdown();
    try { ddObserver && ddObserver.disconnect(); } catch {}
    ddObserver = null;
    stopLogoCycle();
    settingsOverlay?.remove();
    settingsOverlay = null;
    if (settingsKeyHandler) document.removeEventListener("keydown", settingsKeyHandler, true);
    settingsKeyHandler = null;
  }

  function openSettingsModal() {
    closeSettingsModal();
    DOM.addStyle("settings", SETTINGS_CSS);

    const panes = [];
    const failed = {};
    for (const inst of instances) {
      if (typeof inst.getSettingsPanel !== "function") continue;
      let content;
      try { content = inst.getSettingsPanel(); }
      catch (err) {
        console.error("[NitroAPI] getSettingsPanel failed:", err);
        failed[inst.constructor?.displayName || inst.constructor?.name || "Plugin"] = String(err && err.stack || err).slice(0, 400);
        continue;
      }
      if (!(content instanceof Node)) continue;
      const raw = inst.constructor?.displayName || inst.constructor?.name || "Plugin";
      panes.push({ name: PANE_LABELS[raw] || raw, content });
    }
    const MAIN = ["General", "Ambience", "Theme Library", "Shop", "Updates"];
    if (!panes.some((p) => p.name === "Theme Library")) {
      const why = failed["Theme Library"];
      panes.push({ name: "Theme Library", content: el("div", { class: "nsx-empty", style: "flex:1;white-space:pre-wrap;text-align:left;padding:24px", text: why
        ? "Theme Library crashed while opening:\n\n" + why
        : "Theme Library isn't loaded. Check that ThemeLibrary.plugin.js is in your plugins folder, that it has no error in DevTools (Ctrl+Shift+I, Console, search \"NitroAPI\"), and that you've fully restarted." }) });
    }
    const rank = (n) => MAIN.indexOf(n);
    let tops = panes.filter((p) => rank(p.name) >= 0).sort((a, b) => rank(a.name) - rank(b.name));
    const extras = panes.filter((p) => rank(p.name) < 0);
    const gen = tops.find((p) => p.name === "General");
    if (extras.length) {
      const PRIVACY = ["Secure Chat", "Self Destruct", "Leak Guard", "Link Guard", "App Lock", "Link Checker"];
      if (gen && typeof gen.content.__merge === "function") {
        for (const x of extras.sort((a, b) => a.name.localeCompare(b.name))) {
          if (PRIVACY.includes(x.name) && gen.content.__mergeInto) gen.content.__mergeInto("Privacy", x.name, x.content);
          else gen.content.__merge(x.name, x.content);
        }
      } else {
        const host = { name: "General", content: buildSettingsPanel({ settings: [] }) };
        if (gen) host.content.__merge("Main", gen.content);
        for (const x of extras.sort((a, b) => a.name.localeCompare(b.name))) host.content.__merge(x.name, x.content);
        tops = [host, ...tops.filter((p) => p.name !== "General")];
      }
    }
    panes.length = 0;
    panes.push(...tops);

    const body = el("div", { class: "nsx-body" });
    const logo = el("img", { class: "nsx-logo", src: FALLBACK_LOGO, alt: "" });
    const sub = el("div", { class: "nsx-sub" });
    const pills = el("div", { class: "nsx-tabs" });

    const show = (pane) => {
      body.textContent = "";
      sub.textContent = "Settings";
      if (pane) body.append(pane.content);
      else body.append(el("div", { class: "nsx-empty", style: "flex:1", text: "No running plugin has settings. Log in first, then try again." }));
      pills.querySelectorAll(".nsx-pill").forEach((b) => b.classList.toggle("is-active", b.textContent === pane?.name));
    };
    if (panes.length > 1) for (const p of panes) pills.append(el("button", { class: "nsx-pill", text: p.name, onclick: () => show(p) }));

    const head = el("div", { class: "nsx-head" },
      logo,
      el("div", { class: "nsx-titles" }, el("div", { class: "nsx-h1", text: "OpsexCord" }), sub),
      el("button", { class: "nsx-close", text: "\u2715", title: "Close (Esc)", onclick: closeSettingsModal })
    );
    const foot = el("div", { class: "nsx-foot" },
      el("span", { text: "Changes save automatically" }),
      (() => { const s = el("span", {}); s.append("Press ", el("kbd", { text: "Esc" }), " to close \u00b7 ", el("kbd", { text: "Ctrl+Alt+S" }), " to toggle"); return s; })()
    );

    const modal = el("div", { class: "nsx-modal" }, head, ...(panes.length > 1 ? [pills] : []), body, foot);
    show(panes[0]);

    settingsOverlay = el("div", { class: "nsx-overlay", onmousedown: (e) => { if (e.target === settingsOverlay) closeSettingsModal(); } }, modal);
    document.body.append(settingsOverlay);
    DOM.addStyle("dropdown", DD_CSS);
    sleekAll(settingsOverlay);
    ddObserver = new MutationObserver(() => sleekAll(settingsOverlay));
    ddObserver.observe(settingsOverlay, { childList: true, subtree: true });
    startLogoCycle(logo);

    settingsKeyHandler = (e) => { if (e.key === "Escape") { e.stopPropagation(); if (ddOpen) { const b = ddOpen.btn; closeDropdown(); b.focus(); } else closeSettingsModal(); } };
    document.addEventListener("keydown", settingsKeyHandler, true);
  }

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.altKey && e.key.toLowerCase() === "s") {
      e.preventDefault();
      settingsOverlay ? closeSettingsModal() : openSettingsModal();
    }
  }, true);

  console.log("[NitroAPI] ready");
})();
