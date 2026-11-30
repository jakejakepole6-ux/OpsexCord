/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "ThemeLibrary";
const API = "https://api.themes.equicord.org";
const BACKDROPS = ["mica", "acrylic", "image", "none"];
const LIST_TTL = 20 * 60 * 1000;
const MAX_CSS = 3e6;
const MAX_TOTAL = 8e6;
const FEATURED = 50;
const PAGE = 30;
const styleId = (id) => `${NAME}-${id}`;
const fileKey = (id) => `theme-${id}`;
const resKey = (id) => `theme-${id}-r`;
const authorOf = (t) => {
  const a = t && t.author;
  if (typeof a === "string" && a.trim()) return a.trim();
  for (const k of ["discord_name", "github_name", "name", "username", "display_name"]) if (a && typeof a[k] === "string" && a[k].trim()) return a[k].trim();
  return "unknown";
};
const REFRESH = Date.parse("2025-03-01");
const DATE_KEYS = ["last_updated", "lastUpdated", "updated_at", "updatedAt", "updated", "release_date", "releaseDate", "created_at", "createdAt", "date"];
const toTime = (v) => {
  if (v == null || v === "") return 0;
  if (typeof v === "number" || /^\d+$/.test(String(v))) { const n = Number(v); return n < 1e12 ? n * 1000 : n; }
  return Date.parse(String(v)) || 0;
};
const updatedAt = (t) => { if (!t) return 0; for (const k of DATE_KEYS) { const d = toTime(t[k]); if (d > 0) return d; } return 0; };
const isOutdated = (t) => {
  const d = updatedAt(t);
  if (d > 0) return d < REFRESH;
  if (t && t._old === undefined && t.content) { try { t._old = isOldTheme(decodeContent(t.content)); } catch { t._old = false; } }
  return !!(t && t._old);
};
const compact = (n) => { try { return new Intl.NumberFormat("en", { notation: "compact" }).format(n); } catch { return String(n); } };

function parseId(s) {
  const m = /^(?:https?:\/\/)?(?:themes\.equicord\.org\/theme\/)?(\d{1,7})\/?$/i.exec(String(s || "").trim());
  return m ? +m[1] : 0;
}

function decodeContent(c) {
  const s = String(c || "");
  if (!s) return "";
  if (/[{@}]/.test(s)) return s;
  try { return new TextDecoder("utf-8").decode(Uint8Array.from(atob(s.replace(/\s/g, "")), (ch) => ch.charCodeAt(0))); } catch { return ""; }
}

const bridge = () => (typeof window !== "undefined" && window.OPSEC && window.OPSEC.themes) || null;
async function getText(url) {
  const b = bridge();
  if (!b) throw new Error("theme bridge missing: update main.js, Preload.js and themes.js, then fully restart");
  const r = await b.get(url, "text");
  if (!r || !r.ok) throw new Error((r && r.error) || "request failed");
  return r.text;
}

const thumbs = (() => {
  const cache = new Map(), queue = [];
  let active = 0, bytes = 0;
  const LIMIT = 60e6;
  const pump = () => {
    while (active < 4 && queue.length) {
      const job = queue.shift();
      active++;
      Promise.resolve().then(() => bridge().get(job.url, "image"))
        .then((r) => job.done(r && r.ok ? r.dataUrl : ""), () => job.done(""))
        .finally(() => { active--; pump(); });
    }
  };
  return {
    peek: (url) => cache.get(url) && cache.get(url).value,
    load(url) {
      if (!bridge() || !/^https:\/\//i.test(url || "")) return Promise.resolve("");
      const hit = cache.get(url);
      if (hit) return hit.promise;
      const entry = { value: "", promise: null };
      entry.promise = new Promise((resolve) => queue.push({
        url,
        done: (v) => {
          entry.value = v; bytes += v.length;
          while (bytes > LIMIT && cache.size > 1) { const [k, e] = cache.entries().next().value; cache.delete(k); bytes -= e.value.length; }
          resolve(v);
        }
      }));
      cache.set(url, entry);
      pump();
      return entry.promise;
    }
  };
})();

function absolutize(css, base) {
  return css
    .replace(/url\(\s*(["']?)(?!data:|https?:|\/\/|#|blob:)([^"')]+)\1\s*\)/gi, (m, q, p) => {
      try { return `url("${new URL(p.trim(), base).href}")`; } catch { return m; }
    })
    .replace(/@import\s+(["'])(?!https?:|\/\/|data:)([^"']+)\1/gi, (m, q, p) => {
      try { return `@import "${new URL(p.trim(), base).href}"`; } catch { return m; }
    });
}

async function inlineImports(css, base, budget, depth) {
  budget = budget || { left: MAX_TOTAL };
  depth = depth || 0;
  if (depth > 6) return css;
  const re = /@import\s+(?:url\(\s*(["']?)([^"')\s]+)\1\s*\)|(["'])([^"']+)\3)\s*([^;]*);/gi;
  const ms = [...css.matchAll(re)];
  const reps = await Promise.all(ms.map(async (m) => {
    const raw = m[2] || m[4], cond = (m[5] || "").trim();
    let url = null;
    try { url = new URL(raw.startsWith("//") ? "https:" + raw : raw, base || undefined); } catch {}
    if (!url || url.protocol !== "https:" || /fonts\.googleapis\.com|fonts\.bunny\.net/i.test(url.hostname)) return m[0];
    try {
      const sub = await getText(url.href);
      if (sub.length > MAX_CSS || budget.left - sub.length <= 0) return m[0];
      budget.left -= sub.length;
      let body = absolutize(await inlineImports(sub, url.href, budget, depth + 1), url.href);
      if (cond) {
        const layer = /^layer(?:\(([^)]*)\))?\s*/i.exec(cond);
        let rest = cond;
        if (layer) { body = `@layer ${layer[1] || ""}{\n${body}\n}`; rest = cond.slice(layer[0].length); }
        const sup = /^supports\(([^)]*)\)\s*/i.exec(rest);
        if (sup) { body = `@supports (${sup[1]}){\n${body}\n}`; rest = rest.slice(sup[0].length); }
        if (rest.trim()) body = `@media ${rest.trim()}{\n${body}\n}`;
      }
      return body;
    } catch { return m[0]; }
  }));
  let out = "", at = 0;
  ms.forEach((m, k) => { out += css.slice(at, m.index) + reps[k]; at = m.index + m[0].length; });
  return out + css.slice(at);
}

function boost(css) {
  return String(css)
    .replace(/(^|[\s,{};>+~(])(:root)(?![\w-])/g, "$1:root:root:root")
    .replace(/(^|[\s,{};>+~(])(\.theme-(?:dark|light|darker|midnight))(?![\w-])/g, "$1$2$2$2");
}

const LEGACY = {
  "--background-primary": ["--chat-background-default", "--bg-base-primary", "--background-base-lower"],
  "--background-secondary": ["--background-base-low", "--bg-base-secondary"],
  "--background-tertiary": ["--background-base-lowest", "--bg-base-tertiary"],
  "--background-secondary-alt": ["--background-surface-high"],
  "--background-floating": ["--background-surface-higher", "--background-surface-highest"],
  "--channeltextarea-background": ["--chat-input-background", "--input-background"],
  "--text-normal": ["--text-default"],
  "--header-primary": ["--text-strong"],
  "--header-secondary": ["--text-secondary"],
  "--interactive-normal": ["--interactive-text-default"],
  "--interactive-hover": ["--interactive-text-hover"],
  "--interactive-active": ["--interactive-text-active"],
  "--brand-experiment": ["--brand-500"]
};
function legacyShim(css) {
  const out = [];
  for (const m of String(css).replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}@;]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim(), body = m[2];
    if (!sel || !/--/.test(body)) continue;
    const set = new Set(body.match(/--[\w-]+(?=\s*:)/g) || []);
    const decl = [];
    for (const [old, news] of Object.entries(LEGACY)) {
      if (!set.has(old)) continue;
      for (const n of news) if (!set.has(n)) decl.push(`${n}:var(${old})`);
    }
    if (decl.length) out.push(`${boost(sel)}{${decl.join(";")}}`);
  }
  return out.length ? `\n\n${out.join("\n")}\n` : "";
}
function hoistImports(css) {
  const found = [];
  const body = String(css).replace(/@charset\s+["'][^"']*["']\s*;/gi, "").replace(/@import\s+(?:url\([^)]*\)|["'][^"']*["'])[^;{}]*;/gi, (m) => { found.push(m); return ""; });
  return found.length ? found.join("\n") + "\n" + body : body;
}
const OLD_CLASS = /\.([a-zA-Z][a-zA-Z0-9]*)-(?=[a-zA-Z0-9_]{6}(?![\w-]))([a-zA-Z0-9_]*[A-Z0-9][a-zA-Z0-9_]*)/g;
function oldClassStats(css) {
  const old = new Set(), now = new Set();
  for (const m of String(css).matchAll(OLD_CLASS)) old.add(m[0]);
  for (const m of String(css).matchAll(/\.[a-zA-Z][a-zA-Z0-9]*_{1,2}[a-f0-9]{5,6}(?![\w-])|\[class[*^]=["'][a-zA-Z]+_/g)) now.add(m[0]);
  return { old: old.size, now: now.size };
}
const isOldTheme = (css) => { const t = oldClassStats(css); return t.old >= 30 && t.old > t.now * 4; };
function translateOld(css) {
  return String(css).replace(/(url\([^)]*\)|"[^"\n]*"|'[^'\n]*')|\.([a-zA-Z][a-zA-Z0-9]*)-(?=[a-zA-Z0-9_]{6}(?![\w-]))([a-zA-Z0-9_]*[A-Z0-9][a-zA-Z0-9_]*)/g,
    (m, keep, word) => keep ? keep : `:is([class^="${word}_"],[class*=" ${word}_"])`);
}
const finalCss = (css, item) => {
  const c = item && item.fixOld ? translateOld(css) : css;
  return boost(hoistImports(c)) + legacyShim(c);
};

const UI_CSS = `
.opx-tl{flex:1;min-width:0;display:flex;flex-direction:column;overflow:hidden;color:#e9eaf0;font-size:14px}
.opx-tl *{box-sizing:border-box}
.opx-top{flex:none;display:flex;align-items:center;gap:14px;padding:14px 24px 0;flex-wrap:wrap}
.opx-seg{display:inline-flex;gap:2px;padding:3px;border-radius:11px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07)}
.opx-seg button{border:0;background:transparent;color:#9a9ba6;font:inherit;font-size:13px;font-weight:600;padding:6px 14px;border-radius:8px;cursor:pointer;transition:background .15s,color .15s}
.opx-seg button:hover{color:#fff}
.opx-seg button.on{background:rgba(255,255,255,.14);color:#fff;box-shadow:0 1px 6px rgba(0,0,0,.35)}
.opx-pillnum{margin-left:6px;font-size:11px;padding:1px 7px;border-radius:99px;background:rgba(255,255,255,.1)}
.opx-grow{flex:1}
.opx-scroll{flex:1;min-height:0;overflow:auto;padding:14px 24px 26px;scrollbar-gutter:stable}
.opx-scroll::-webkit-scrollbar{width:8px}.opx-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.16);border-radius:8px}
.opx-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.opx-in{background:rgba(0,0,0,.3);color:inherit;border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:8px 12px;font:inherit;font-size:13px;outline:none;transition:border-color .15s,box-shadow .15s}
.opx-in:focus{border-color:rgba(124,140,255,.8);box-shadow:0 0 0 3px rgba(124,140,255,.18)}
.opx-in.grow{flex:1;min-width:170px}
select.opx-in{cursor:pointer}select.opx-in option{background:#0d0d10}
.opx-btn{border:0;border-radius:9px;padding:8px 14px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;color:#fff;background:linear-gradient(180deg,#6f82ff,#4f63e8);box-shadow:0 2px 10px rgba(79,99,232,.35);transition:filter .15s,transform .1s,opacity .15s}
.opx-btn:hover{filter:brightness(1.12)}.opx-btn:active{transform:scale(.97)}.opx-btn:disabled{opacity:.5;cursor:default;filter:none}
.opx-btn.alt{background:rgba(255,255,255,.09);box-shadow:none;color:#e9eaf0}
.opx-btn.ok{background:rgba(70,200,120,.16);color:#7be0a5;box-shadow:none}
.opx-btn.danger{background:rgba(237,66,69,.2);color:#ff8d8f;box-shadow:none}
.opx-btn.sm{padding:6px 11px;font-size:12px}
.opx-chips{display:flex;gap:6px;flex-wrap:wrap}
.opx-chip{border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#b6b8c4;font:inherit;font-size:12px;font-weight:600;padding:5px 12px;border-radius:99px;cursor:pointer;transition:all .15s}
.opx-chip:hover{color:#fff;background:rgba(255,255,255,.09)}
.opx-chip.on{color:#fff;background:rgba(111,130,255,.28);border-color:rgba(124,140,255,.6)}
.opx-sub{color:#7e7e87;font-size:12.5px;margin:2px 0 12px}
.opx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:14px}
.opx-card{position:relative;display:flex;flex-direction:column;border-radius:10px;overflow:hidden;background:#1a1e30;border:1px solid #272c45;transition:transform .18s,border-color .18s,box-shadow .18s;animation:opx-in .3s ease both}
.opx-card:hover{transform:translateY(-3px);border-color:rgba(255,255,255,.2);box-shadow:0 12px 30px rgba(0,0,0,.45)}
@keyframes opx-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.opx-imgwrap{position:relative;aspect-ratio:16/9;overflow:hidden;display:grid;place-items:center;font-size:44px;font-weight:800;color:rgba(255,255,255,.55)}
.opx-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s,transform .4s}
.opx-img.on{opacity:1}.opx-card:hover .opx-img{transform:scale(1.04)}
.opx-imgwrap::after{content:"";position:absolute;inset:auto 0 0 0;height:45%;background:linear-gradient(transparent,rgba(5,5,8,.7));pointer-events:none}
.opx-badge{position:absolute;z-index:2;top:8px;left:8px;font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:3px 8px;border-radius:99px;background:rgba(0,0,0,.55);backdrop-filter:blur(6px);color:#dfe1ea}
.opx-badge.in{left:auto;right:8px;background:rgba(40,170,100,.85);color:#fff}
.opx-body{display:flex;flex-direction:column;gap:3px;padding:11px 13px 6px;flex:1;min-width:0}
.opx-name{font-weight:700;font-size:13.5px;color:#7aa2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.opx-by{font-size:12px;color:#7e7e87;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.opx-desc{font-size:12.5px;color:#b0b2be;line-height:1.4;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:35px}
.opx-tags{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}
.opx-tag{font-size:10.5px;font-weight:600;padding:2px 8px;border-radius:99px;background:rgba(124,140,255,.14);color:#aab4ff}
.opx-foot{display:flex;align-items:center;gap:10px;padding:8px 13px 12px;font-size:12px;color:#9a9ba6}
.opx-stat{display:inline-flex;align-items:center;gap:4px}
.opx-foot .opx-btn{margin-left:auto}
.opx-skel{aspect-ratio:16/12.5;border-radius:14px;background:linear-gradient(100deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.09) 50%,rgba(255,255,255,.04) 70%);background-size:300% 100%;animation:opx-sh 1.3s linear infinite}
@keyframes opx-sh{from{background-position:100% 0}to{background-position:-100% 0}}
.opx-empty{text-align:center;color:#7e7e87;padding:44px 0}
.opx-err{display:flex;flex-direction:column;gap:10px;align-items:flex-start;padding:16px 18px;border-radius:12px;background:rgba(237,66,69,.09);border:1px solid rgba(237,66,69,.28);color:#ffb0b2}
.opx-more{display:block;margin:18px auto 0}
.opx-list{display:flex;flex-direction:column;gap:8px}
.opx-row{display:flex;align-items:center;gap:12px;padding:10px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07)}
.opx-row .opx-imgwrap{width:96px;aspect-ratio:16/10;border-radius:8px;flex:none;font-size:22px}
.opx-row .opx-imgwrap::after{display:none}
.opx-rmain{flex:1;min-width:0}
.opx-rbtns{display:flex;gap:6px;flex:none}
.opx-h{font-size:12px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#7e7e87;margin:20px 0 8px}
.opx-h:first-child{margin-top:4px}
.opx-prev{width:100%;aspect-ratio:21/7;border-radius:14px;border:1px dashed rgba(255,255,255,.18);background:rgba(255,255,255,.03) center/cover no-repeat;display:grid;place-items:center;color:#7e7e87;font-size:13px;margin-bottom:12px}
.opx-prev.has{border-style:solid;border-color:rgba(255,255,255,.14);color:transparent}
.opx-range{display:flex;align-items:center;gap:12px;width:300px;max-width:58%}
.opx-range input{flex:1;min-width:0;accent-color:#7c8cff;cursor:pointer}
.opx-range span{min-width:34px;text-align:right;color:#9a9ba6;font-size:12.5px;font-variant-numeric:tabular-nums}
`;

module.exports = class ThemeLibrary {
  constructor() {
    const saved = BdApi.Data.load(NAME, "settings");
    this.s = { backdrop: BACKDROPS.includes(saved && saved.backdrop) ? saved.backdrop : "mica" };
    const inst = BdApi.Data.load(NAME, "installed");
    this.installed = Array.isArray(inst) ? inst.filter((i) => i && i.id != null && typeof i.name === "string") : [];
    this.list = null;
    this.listAt = 0;
    this.tokens = {};
    this.running = false;
    this.refresh = () => {};
    this.ui = { view: "browse", chip: "all", sort: "popular", q: "", shown: PAGE };
    this.io = null;
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  saveInstalled() { BdApi.Data.save(NAME, "installed", this.installed.map(({ css, ...meta }) => meta)); }
  toast(m, t) { BdApi.UI.showToast(m, { type: t || "info" }); }

  start() {
    this.running = true;
    BdApi.DOM.addStyle(NAME + "-ui", UI_CSS);
    this.syncMode();
    const legacy = this.installed.filter((i) => i.css);
    if (legacy.length) Promise.all(legacy.map((i) => this.storeCss(i).catch(() => {}))).then(() => this.saveInstalled());
    for (const i of this.installed) if (i.enabled) this.apply(i);
    this.mo = new MutationObserver((muts) => {
      if (this.moT) return;
      const foreign = muts.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && n.tagName === "STYLE" && !String(n.id).startsWith("nitro-style-" + NAME + "-")));
      if (foreign) this.moT = setTimeout(() => { this.moT = 0; this.floatThemes(); }, 80);
    });
    this.mo.observe(document.head, { childList: true });
  }
  stop() {
    this.running = false;
    try { this.mo && this.mo.disconnect(); clearTimeout(this.moT); this.moT = 0; clearTimeout(this.imgT); } catch {}
    this.syncMode();
    BdApi.DOM.removeStyle(NAME + "-backdrop");
    try { this.io && this.io.disconnect(); } catch {}
    BdApi.DOM.removeStyle(NAME + "-ui");
    for (const i of this.installed) { this.tokens[i.id] = (this.tokens[i.id] || 0) + 1; BdApi.DOM.removeStyle(styleId(i.id)); }
  }

  async storeCss(item) {
    await BdApi.Files.save(fileKey(item.id), new Blob([item.css], { type: "text/css" }));
    try { await BdApi.Files.delete(resKey(item.id)); } catch {}
  }
  async loadCss(item) {
    if (item.css) return item.css;
    try { const b = await BdApi.Files.getBlob(fileKey(item.id)); item.css = b ? await b.text() : ""; } catch { item.css = ""; }
    return item.css;
  }
  dropCss(id) { for (const k of [fileKey(id), resKey(id)]) { try { BdApi.Files.delete(k).catch(() => {}); } catch {} } }

  async apply(item) {
    const token = (this.tokens[item.id] = (this.tokens[item.id] || 0) + 1);
    const stale = () => this.tokens[item.id] !== token || !this.running || !item.enabled;
    const css = await this.loadCss(item);
    if (stale()) return;
    if (!css) { this.toast(`${item.name}: its saved CSS is missing. Remove it and download it again.`, "warning"); return; }
    let shown = "";
    try { const b = await BdApi.Files.getBlob(resKey(item.id)); shown = b ? await b.text() : ""; } catch {}
    if (stale()) return;
    shown = shown || css;
    if (item.fixOld === undefined) { item.fixOld = isOldTheme(shown); if (item.fixOld) this.saveInstalled(); }
    BdApi.DOM.addStyle(styleId(item.id), finalCss(shown, item));
    this.syncMode();
    let fresh = "";
    try { fresh = await inlineImports(css); } catch {}
    if (stale() || !fresh || fresh === css || fresh === shown) return;
    if (!item.fixOldSet && isOldTheme(fresh) && !item.fixOld) { item.fixOld = true; this.saveInstalled(); }
    BdApi.DOM.addStyle(styleId(item.id), finalCss(fresh, item));
    try { await BdApi.Files.save(resKey(item.id), new Blob([fresh], { type: "text/css" })); } catch {}
  }
  unapply(item) {
    this.tokens[item.id] = (this.tokens[item.id] || 0) + 1;
    BdApi.DOM.removeStyle(styleId(item.id));
    this.syncMode();
  }
  exclusive(item) {
    const off = [];
    if (item.type === "snippet") return off;
    for (const o of this.installed) {
      if (o.id === item.id || !o.enabled || o.type === "snippet") continue;
      o.enabled = false; this.unapply(o); off.push(o.name);
    }
    return off;
  }

  async setBackdrop(mode, announce) {
    const native = ["mica", "acrylic"].includes(mode) ? mode : "none";
    const key = native + "|" + (mode === "image");
    if (!announce && this.lastBackdrop === key) return;
    this.lastBackdrop = key;
    let res = { ok: true };
    try { const o = window.OPSEC && window.OPSEC.themes; if (o && o.backdrop) res = await o.backdrop(native); } catch (e) { res = { ok: false, error: String((e && e.message) || e) }; }
    if (announce && res && !res.ok) this.toast(res.error || "That backdrop isn't available here.", "warning");
    let url = "";
    if (mode === "image") {
      try { const n = this.nitro(); if (n) { await n.refreshLocal(); url = n.localUrl(n.s.backgroundUrl) || ""; } } catch {}
      if (!url) {
        if (announce) this.toast("Set a background image first (Background & avatar tab).", "warning");
        else if ((this.imgTries = (this.imgTries || 0) + 1) < 6 && this.running) { this.lastBackdrop = null; clearTimeout(this.imgT); this.imgT = setTimeout(() => this.setBackdrop(mode, false), 1500); }
      }
    }
    if (url && this.running) {
      this.imgTries = 0;
      BdApi.DOM.addStyle(NAME + "-backdrop",
        `html{background:#05060a !important;}html body,html #app-mount{background:transparent !important;}` +
        `body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:url("${String(url).replace(/"/g, "%22")}") center/cover no-repeat;}`);
    } else BdApi.DOM.removeStyle(NAME + "-backdrop");
  }
  floatThemes() {
    for (const i of this.installed) {
      const el = i.enabled && document.getElementById("nitro-style-" + styleId(i.id));
      if (el && el !== document.head.lastElementChild) document.head.append(el);
    }
  }
  darkBase(on) {
    const EXTRA = ["theme-midnight", "theme-darker"];
    const html = document.documentElement;
    if (on) {
      if (this.dbObs) return;
      this.dbSaved = EXTRA.filter((c) => html.classList.contains(c));
      const strip = () => {
        for (const c of EXTRA) if (html.classList.contains(c)) { if (!this.dbSaved.includes(c)) this.dbSaved.push(c); html.classList.remove(c); }
        for (const el of document.querySelectorAll(".theme-midnight,.theme-darker")) el.classList.remove("theme-midnight", "theme-darker");
      };
      strip();
      this.dbObs = new MutationObserver(strip);
      this.dbObs.observe(html, { attributes: true, attributeFilter: ["class"] });
      this.dbObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      this.dbT = setInterval(strip, 1000);
    } else {
      if (!this.dbObs) return;
      this.dbObs.disconnect(); this.dbObs = null; clearInterval(this.dbT);
      for (const c of this.dbSaved || []) html.classList.add(c);
      this.dbSaved = [];
    }
  }
  syncMode() {
    const b = document.body;
    const on = this.running && this.installed.some((i) => i.enabled && i.type !== "snippet");
    const was = b.classList.contains("opx-theme-on");
    b.classList.toggle("opx-theme-on", on);
    this.darkBase(on);
    this.setBackdrop(on ? this.s.backdrop : "none", false);
    if (this.lastBase !== on) { this.lastBase = on; try { const o = window.OPSEC && window.OPSEC.themes; o && o.baseCss && o.baseCss(on); } catch {} }
    if (was !== on) { try { const n = this.nitro(); n && n.applyCss(); n && n.applyTextColor && n.applyTextColor(); } catch (e) { console.warn(NAME, "couldn't refresh the background", e); } }
  }

  async cachedList() {
    if (this.list) return this.list;
    try {
      const b = await BdApi.Files.getBlob("tl-list");
      const d = b ? JSON.parse(await b.text()) : null;
      if (d && Array.isArray(d.list) && d.list.length > 5) { this.list = d.list; this.featured = null; this.listAt = 0; }
    } catch {}
    return this.list;
  }
  async fetchList(force) {
    if (!force && this.list && Date.now() - this.listAt < LIST_TTL) return this.list;
    const data = JSON.parse(await getText(API + "/themes"));
    if (!Array.isArray(data)) throw new Error("Unexpected answer from the theme library.");
    const ok = [];
    for (const t of data) {
      if (!t || typeof t !== "object") continue;
      if (typeof t.id === "string" && /^\d+$/.test(t.id)) t.id = Number(t.id);
      if (t.id == null) continue;
      if (typeof t.name !== "string" || !t.name) t.name = String(t.title || "Theme " + t.id);
      ok.push(t);
    }
    if (!ok.length) throw new Error("the library answered with " + data.length + " entries but none looked like themes" + (data[0] ? " (fields: " + Object.keys(data[0]).slice(0, 8).join(", ") + ")" : ""));
    this.list = ok;
    this.featured = null;
    this.listAt = Date.now();
    try {
      const slim = this.list.map((t) => { isOutdated(t); const { content, ...rest } = t; return rest; });
      await BdApi.Files.save("tl-list", new Blob([JSON.stringify({ list: slim })], { type: "application/json" }));
    } catch {}
    return this.list;
  }
  featuredSet() {
    if (!this.featured) {
      const themes = (this.list || []).filter((t) => t.type !== "snippet");
      const withPic = themes.filter((t) => typeof t.thumbnail_url === "string" && t.thumbnail_url.startsWith("https://"));
      const pool = withPic.length >= 10 ? withPic : themes;
      const fresh = pool.filter((t) => !isOutdated(t));
      const byLikes = (a, b) => (b.likes || 0) - (a.likes || 0);
      this.featured = [...fresh.sort(byLikes), ...pool.filter(isOutdated).sort(byLikes)].slice(0, FEATURED);
    }
    return this.featured;
  }

  async cssOf(t) {
    let css = decodeContent(t.content);
    if (!css.trim()) {
      const d = JSON.parse(await getText(`${API}/get/${t.id}`));
      css = decodeContent((d && d.theme ? d.theme : d || {}).content);
    }
    return css;
  }
  async install(t) {
    const css = await this.cssOf(t);
    if (!css.trim()) throw new Error("That theme has no CSS.");
    if (css.length > MAX_CSS) throw new Error("That theme is too large.");
    const item = {
      id: t.id,
      name: String(t.name || "Theme " + t.id).slice(0, 80),
      type: t.type === "snippet" ? "snippet" : "theme",
      author: authorOf(t).slice(0, 60),
      thumb: typeof t.thumbnail_url === "string" && t.thumbnail_url.startsWith("https://") ? t.thumbnail_url : "",
      css,
      updated: updatedAt(t) ? new Date(updatedAt(t)).toISOString().slice(0, 10) : "",
      enabled: true
    };
    try { await this.storeCss(item); } catch (e) { throw new Error("Couldn't save the theme on this computer (" + String((e && e.message) || e).slice(0, 60) + ")."); }
    const at = this.installed.findIndex((i) => i.id === item.id);
    if (at >= 0) this.unapply(this.installed[at]);
    const off = this.exclusive(item);
    if (at >= 0) this.installed[at] = item; else this.installed.push(item);
    this.saveInstalled();
    this.apply(item);
    this.syncMode();
    item.switchedOff = off;
    return item;
  }
  async installById(id) {
    const d = JSON.parse(await getText(`${API}/get/${id}`));
    const t = d && d.theme ? d.theme : d;
    if (!t || typeof t !== "object") throw new Error("That theme wasn't found.");
    if (!Number.isInteger(t.id)) t.id = id;
    return this.install(t);
  }
  remove(id) {
    const i = this.installed.find((x) => x.id === id);
    if (i) this.unapply(i);
    this.installed = this.installed.filter((x) => x.id !== id);
    this.dropCss(id);
    this.saveInstalled();
    this.syncMode();
  }
  toggle(id) {
    const i = this.installed.find((x) => x.id === id);
    if (!i) return [];
    i.enabled = !i.enabled;
    let off = [];
    if (i.enabled) { off = this.exclusive(i); this.apply(i); } else this.unapply(i);
    this.saveInstalled();
    this.syncMode();
    return off;
  }
  turnAllOff() {
    for (const i of this.installed) if (i.enabled) { i.enabled = false; this.unapply(i); }
    this.saveInstalled();
    this.syncMode();
  }
  async checkUpdates() {
    const list = await this.fetchList(true);
    let n = 0;
    for (const i of this.installed) {
      const t = list.find((x) => x.id === i.id);
      const css = t && decodeContent(t.content);
      if (!css || css.length > MAX_CSS) continue;
      await this.loadCss(i);
      if (css === i.css) continue;
      i.css = css;
      i.updated = updatedAt(t) ? new Date(updatedAt(t)).toISOString().slice(0, 10) : "";
      try { await this.storeCss(i); } catch { continue; }
      n++;
      if (i.enabled) this.apply(i);
    }
    if (n) this.saveInstalled();
    return n;
  }

  async diagnose() {
    const out = [];
    const b = document.body;
    out.push(`theme mode on: ${b.classList.contains("opx-theme-on")}   backdrop: ${this.s.backdrop}`);
    const n = this.nitro();
    out.push(`NitroShield background mode: ${n && n.s ? (n.s.backgroundUrl ? "has a background image" : "no image") : "not running"}  (bg-on class: ${b.classList.contains("ns-bg-on")})`);
    const html = document.documentElement;
    out.push(`Discord page classes: ${[...html.classList].filter((c) => /theme|refresh|custom|density|font/i.test(c)).join(" ") || "(none)"}`);
    if (this.dbSaved && this.dbSaved.length) out.push(`  -> Discord is set to Onyx/Ash (${this.dbSaved.join(", ")}); running it as plain Dark while the theme is on.`);
    else if (html.classList.contains("theme-midnight") || html.classList.contains("theme-darker")) out.push("  -> Discord is on Onyx/Ash and it wasn't switched off. Discord Settings > Appearance > Dark.");
    if ([...html.classList].some((c) => /custom-theme/i.test(c))) out.push("  -> A Discord Nitro colour theme is on and paints over themes: Discord Settings > Appearance > pick plain Dark.");
    try {
      const chat = document.querySelector('[class*="chatContent"]') || document.querySelector("main") || document.body;
      const cs = getComputedStyle(chat);
      const v = (k) => cs.getPropertyValue(k).trim() || "-";
      out.push(`colours on the chat: bg=${cs.backgroundColor}  --background-base-lower=${v("--background-base-lower")}  --background-primary=${v("--background-primary")}  --text-default=${v("--text-default")}`);
    } catch {}
    const on = this.installed.filter((i) => i.enabled);
    if (!on.length) out.push("No theme is enabled.");
    for (const i of on) {
      const css = await this.loadCss(i);
      const imports = (css.match(/@import\s+(?:url\()?\s*["']?[^"')\s;]+/gi) || []).length;
      const el = document.getElementById("nitro-style-" + styleId(i.id));
      let rules = "?", left = "?";
      try { rules = el && el.sheet ? el.sheet.cssRules.length : "no sheet"; } catch (e) { rules = "unreadable"; }
      const txt = el ? el.textContent : "";
      left = (txt.match(/@import/gi) || []).length;
      let resolved = 0;
      try { const r = await BdApi.Files.getBlob(resKey(i.id)); resolved = r ? (await r.text()).length : 0; } catch {}
      out.push(`\n#${i.id} ${i.name}`,
        `  saved CSS: ${css.length} chars, ${imports} @import line(s)`,
        `  inlined copy: ${resolved ? resolved + " chars" : "none yet"}`,
        `  on page: ${el ? txt.length + " chars, " + rules + " rules, " + left + " @import still unresolved" : "NOT ON PAGE"}`,
        `  uses :root / .theme-dark: ${/:root/.test(txt) ? "yes" : "no"} / ${/\.theme-dark/.test(txt) ? "yes" : "no"}`,
        `  old colour names mapped: ${legacyShim(txt) ? "yes" : "no"}`,
        (() => { const t = oldClassStats(css.length > 2000 ? css : (txt || css)); return `  class names: ${t.old} old-style (pre-2023), ${t.now} current-style${i.fixOld ? "  -> old-Discord fix is ON" : ""}`; })());
      const bad = [...new Set((css.match(/@import\s+(?:url\()?\s*["']?(https?:[^"')\s;]+)/gi) || []).map((x) => x.replace(/^@import\s+(?:url\()?\s*["']?/i, "")))];
      for (const u of bad.slice(0, 5)) {
        try { const r = await getText(u); out.push(`  import OK (${r.length} chars): ${u.slice(0, 90)}`); }
        catch (e) { out.push(`  import FAILED (${String((e && e.message) || e).slice(0, 60)}): ${u.slice(0, 90)}`); }
      }
    }
    return out.join("\n");
  }

  nitro() {
    const L = window.NitroLoader;
    const n = L && L.instances && L.instances.find((i) => i && i.constructor && i.constructor.name === "NitroShield");
    return n && typeof n.applyCss === "function" && n.s ? n : null;
  }

  h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === false || v == null) continue;
      if (k === "class") e.className = v;
      else if (k === "style") e.style.cssText = v;
      else if (k === "value" || k === "checked") e[k] = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  }

  getSettingsPanel() {
    const h = this.h.bind(this);
    const ui = this.ui;
    try { this.io && this.io.disconnect(); } catch {}
    const scroll = h("div", { class: "opx-scroll" });
    const cards = new Map();

    const guard = (btn, fn) => async () => {
      btn.disabled = true;
      try { await fn(); } catch (e) { this.toast("Theme Library: " + String((e && e.message) || e).slice(0, 140), "error"); }
      btn.disabled = false;
    };
    const hue = (s) => { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) % 360; return x; };

    const imgBox = (name, url, cls) => {
      const wrap = h("div", { class: cls || "opx-imgwrap", style: `background:linear-gradient(135deg,hsl(${hue(name)} 45% 24%),hsl(${(hue(name) + 50) % 360} 50% 14%))` },
        String(name).trim().charAt(0).toUpperCase());
      if (bridge() && url) {
        const img = h("img", { class: "opx-img", alt: "", draggable: "false" });
        const show = (src) => { if (src) { img.src = src; img.onload = () => img.classList.add("on"); } };
        wrap.append(img);
        const have = thumbs.peek(url);
        if (have) show(have);
        else if (this.io) { wrap._load = () => thumbs.load(url).then(show); this.io.observe(wrap); }
        else thumbs.load(url).then(show);
      }
      return wrap;
    };
    this.io = typeof IntersectionObserver === "function"
      ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { this.io.unobserve(e.target); e.target._load && e.target._load(); } }, { root: scroll, rootMargin: "320px" })
      : null;

    const themeCard = (t, idx) => {
      const tags = (Array.isArray(t.tags) ? t.tags : []).filter((x) => typeof x === "string").slice(0, 3);
      const dl = t.downloads ?? t.download_count ?? t.downloadCount;
      const art = imgBox(t.name, t.thumbnail_url);
      const badge = h("span", { class: "opx-badge" }, t.type === "snippet" ? "snippet" : "theme");
      const inBadge = h("span", { class: "opx-badge in", style: "display:none" }, "Installed");
      art.append(badge, inBadge);
      if (isOutdated(t)) art.append(h("span", { class: "opx-badge", style: "top:auto;bottom:8px;left:8px;right:8px;text-align:center;white-space:normal;line-height:1.25;background:rgba(200,130,20,.9);color:#fff", title: "Last updated before Discord's 2025 redesign. Many still work fine, but some parts may look off." }, "USE WITH CAUTION (MAYBE NOT WORKING)"));
      const btn = h("button", { class: "opx-btn sm" }, "Download");
      const sync = () => {
        const have = this.installed.find((i) => i.id === t.id);
        inBadge.style.display = have && have.enabled ? "" : "none";
        btn.className = "opx-btn sm" + (have ? (have.enabled ? " ok" : " alt") : "");
        btn.textContent = have ? (have.enabled ? "Enabled \u2713" : "Enable") : "Download";
      };
      btn.addEventListener("click", guard(btn, async () => {
        const have = this.installed.find((i) => i.id === t.id);
        if (have) { this.toggle(t.id); this.toast(`${have.enabled ? "Enabled" : "Disabled"} ${t.name}`); }
        else { const it = await this.install(t); this.toast(`Installed ${t.name}` + (it.switchedOff && it.switchedOff.length ? ` (turned off ${it.switchedOff.join(", ")})` : ""), "success"); }
        this.refresh();
      }));
      cards.set(t.id, sync);
      sync();
      const card = h("div", { class: "opx-card", style: `animation-delay:${Math.min(idx, 14) * 22}ms`, title: t.description ? String(t.description).slice(0, 300) : "" },
        art,
        h("div", { class: "opx-body" },
          h("div", { class: "opx-name" }, t.name),
          h("div", { class: "opx-by" }, "by " + (authorOf(t) || "unknown")),
          h("div", { class: "opx-desc" }, t.description ? String(t.description) : ""),
          tags.length ? h("div", { class: "opx-tags" }, tags.map((x) => h("span", { class: "opx-tag" }, x))) : null),
        h("div", { class: "opx-foot" },
          h("span", { class: "opx-stat" }, "\u2665 " + compact(t.likes || 0)),
          dl != null ? h("span", { class: "opx-stat" }, "\u2193 " + compact(dl)) : null,
          btn));
      return card;
    };

    const browseGrid = h("div", {});
    const status = { loading: false, error: "" };
    const resultsOf = () => {
      const q = ui.q.trim().toLowerCase();
      const list = this.list || [];
      let rows;
      if (q) {
        const want = ui.chip === "snippets" ? (t) => t.type === "snippet" : ui.chip === "themes" ? (t) => t.type !== "snippet" : () => true;
        rows = list.filter((t) => want(t) && [t.name, t.description, (t.tags || []).join(" "), authorOf(t)]
          .some((v) => typeof v === "string" && v.toLowerCase().includes(q)));
      } else if (ui.chip === "featured") rows = this.featuredSet().slice();
      else if (ui.chip === "snippets") rows = list.filter((t) => t.type === "snippet");
      else if (ui.chip === "themes") rows = list.filter((t) => t.type !== "snippet");
      else rows = list.slice();
      const when = updatedAt;
      const dls = (t) => Number(t.downloads ?? t.download_count ?? t.downloadCount) || 0;
      rows.sort(ui.sort === "newest" ? (a, b) => when(b) - when(a) : ui.sort === "downloads" ? (a, b) => dls(b) - dls(a) : (a, b) => (b.likes || 0) - (a.likes || 0));
      return rows;
    };
    const renderBrowse = () => {
      cards.clear();
      if (status.loading) {
        return browseGrid.replaceChildren(...[
          status.slow ? h("div", { class: "opx-sub" }, "Still loading. The first load downloads the whole library and can take a minute; after that it opens instantly.") : null,
          h("div", { class: "opx-grid" }, Array.from({ length: 9 }, () => h("div", { class: "opx-skel" })))].filter(Boolean));
      }
      if (status.error) {
        return browseGrid.replaceChildren(h("div", { class: "opx-err" },
          h("div", {}, status.error),
          h("button", { class: "opx-btn sm", onclick: () => load(true) }, "Try again")));
      }
      const rows = resultsOf();
      const featured = ui.chip === "featured" && !ui.q.trim();
      const page = featured ? rows : rows.slice(0, ui.shown);
      const parts = [];
      const label = ui.q.trim() ? `${rows.length} result${rows.length === 1 ? "" : "s"} for \u201c${ui.q.trim()}\u201d`
        : featured ? `The ${rows.length} most liked themes on themes.equicord.org`
        : (ui.chip === "all" ? `All ${rows.length} themes and snippets on themes.equicord.org` : `${rows.length} ${ui.chip === "snippets" ? "snippets" : "themes"}`);
      parts.push(h("div", { class: "opx-sub" }, label));
      if (!page.length) parts.push(h("div", { class: "opx-empty" }, "Nothing matches that."));
      else parts.push(h("div", { class: "opx-grid" }, page.map((t, i) => themeCard(t, i))));
      if (!featured && rows.length > page.length) {
        parts.push(h("button", { class: "opx-btn alt opx-more", onclick: () => { ui.shown += PAGE; renderBrowse(); } }, `Show more (${rows.length - page.length} left)`));
      }
      browseGrid.replaceChildren(...parts);
    };
    const load = async (force) => {
      status.error = "";
      const cached = !force && await this.cachedList();
      status.loading = !cached; renderBrowse();
      const slow = setTimeout(() => { if (status.loading) { status.slow = true; renderBrowse(); } }, 6000);
      try { await this.fetchList(force); }
      catch (e) {
        if (!this.list) {
          const m = String((e && e.message) || e).slice(0, 120);
          status.error = "Couldn't load the theme library (" + m + ")." + (/bridge/.test(m) ? "" : " Check your connection, then try again.");
        }
      }
      clearTimeout(slow);
      status.loading = false; status.slow = false; renderBrowse();
    };

    const importInput = h("input", { class: "opx-in grow", type: "text", placeholder: "Paste a theme link or number, e.g. https://themes.equicord.org/theme/102" });
    const importBtn = h("button", { class: "opx-btn" }, "Import");
    importBtn.addEventListener("click", guard(importBtn, async () => {
      const id = parseId(importInput.value);
      if (!id) return this.toast("Paste a themes.equicord.org theme link or its number.", "warning");
      const it = await this.installById(id);
      importInput.value = "";
      this.toast(`Installed ${it.name}`, "success");
      this.refresh();
    }));
    const search = h("input", { class: "opx-in grow", type: "text", placeholder: "Search every theme and snippet\u2026", value: ui.q });
    search.addEventListener("input", () => { ui.q = search.value; ui.shown = PAGE; renderBrowse(); });
    const chipBox = h("div", { class: "opx-chips" });
    const drawChips = () => chipBox.replaceChildren(...[["all", "Everything"], ["featured", "\u2605 Top 50"], ["themes", "Themes"], ["snippets", "Snippets"]].map(([id, l]) =>
      h("button", { class: "opx-chip" + (ui.chip === id ? " on" : ""), onclick: () => { ui.chip = id; ui.shown = PAGE; drawChips(); renderBrowse(); } }, l)));
    drawChips();
    const sortSel = h("select", { class: "opx-in" }, h("option", { value: "popular" }, "Most liked"), h("option", { value: "newest" }, "Newest"), h("option", { value: "downloads" }, "Most downloaded"));
    sortSel.value = ui.sort;
    sortSel.addEventListener("change", () => { ui.sort = sortSel.value; renderBrowse(); });

    const browse = h("div", {},
      h("div", { class: "opx-bar" }, importInput, importBtn),
      h("div", { class: "opx-bar" }, search, sortSel),
      h("div", { class: "opx-bar" }, chipBox),
      browseGrid);

    const installedBox = h("div", {});
    const diag = h("pre", { class: "opx-err", style: "display:none;white-space:pre-wrap;user-select:text;font-size:12px;margin-top:10px;text-align:left" });
    const renderInstalled = () => {
      const upd = h("button", { class: "opx-btn alt sm" }, "Check for updates");
      upd.addEventListener("click", guard(upd, async () => {
        const n = await this.checkUpdates();
        this.toast(n ? `Updated ${n} theme(s)` : "Everything is up to date", n ? "success" : "info");
        this.refresh();
      }));
      const rows = this.installed.length ? this.installed.map((i) => {
        const tg = h("button", { class: "opx-btn alt sm", onclick: () => { const off = this.toggle(i.id); if (off.length) this.toast("Turned off " + off.join(", ") + " (one theme at a time)", "info"); this.refresh(); } }, i.enabled ? "Disable" : "Enable");
        return h("div", { class: "opx-row" },
          imgBox(i.name, i.thumb),
          h("div", { class: "opx-rmain" },
            h("div", { class: "opx-name" }, i.name, " ", h("span", { class: "opx-tag" }, i.type)),
            h("div", { class: "opx-by" }, "by " + i.author + (i.enabled ? " \u00b7 active" : " \u00b7 off"))),
          h("div", { class: "opx-rbtns" },
            (() => {
              const b = h("button", { class: "opx-btn alt sm", title: "This theme was made for Discord before 2023 and uses old class names. On translates them so most of it shows; turn off if it looks worse." },
                i.fixOld ? "Old-Discord fix: on" : "Old-Discord fix: off");
              b.addEventListener("click", () => { i.fixOld = !i.fixOld; i.fixOldSet = true; this.saveInstalled(); if (i.enabled) this.apply(i); this.refresh(); });
              return (i.fixOld || i.fixOldSet) ? b : null;
            })(),
            tg, h("button", { class: "opx-btn danger sm", onclick: () => { this.remove(i.id); this.refresh(); } }, "Remove")));
      }) : [h("div", { class: "opx-empty" }, "Nothing installed yet. Pick something in Browse.")];
      installedBox.replaceChildren(
        h("div", { class: "opx-bar" }, h("div", { class: "opx-sub", style: "margin:0;flex:1" }, `${this.installed.length} installed`), upd),
        h("div", { class: "opx-list" }, rows),
        h("div", { class: "opx-h" }, "Backdrop"),
        h("div", { class: "nsx-rows" },
          (() => {
            const sel = h("select", { class: "nsx-input" }, ...[["mica", "Windows Mica (Windows 11)"], ["acrylic", "Windows Acrylic (Windows 11)"], ["image", "My background image"], ["none", "Plain grey"]].map(([v, l]) => h("option", { value: v }, l)));
            sel.value = this.s.backdrop;
            sel.addEventListener("change", () => { this.s.backdrop = sel.value; this.save(); this.setBackdrop(sel.value, true); });
            return h("div", { class: "nsx-row" }, h("div", { class: "nsx-label" }, h("div", { class: "nsx-name" }, "Backdrop for see-through themes"),
              h("div", { class: "nsx-note" }, "Themes like Discord Mica make Discord's panels transparent and expect something behind them, otherwise you just see grey. Pick what shows through.")), sel);
          })()),
        h("div", { class: "opx-bar", style: "margin-top:12px" },
          h("button", { class: "opx-btn danger sm", onclick: () => { this.turnAllOff(); this.refresh(); } }, "Turn all themes off"),
          (() => {
            const btn = h("button", { class: "opx-btn alt sm" }, "Diagnose themes");
            btn.addEventListener("click", guard(btn, async () => { diag.textContent = "Checking\u2026"; diag.style.display = ""; diag.textContent = await this.diagnose(); try { await navigator.clipboard.writeText(diag.textContent); this.toast("Report copied, paste it in the chat", "success"); } catch {} }));
            return btn;
          })()),
        diag);
    };

    const appearance = h("div", {});
    const renderAppearance = () => {
      const N = this.nitro();
      if (!N) return appearance.replaceChildren(h("div", { class: "opx-empty" }, "The General plugin (NitroShield) isn't running, so the background and avatar can't be changed right now."));
      const preview = h("div", { class: "opx-prev" }, "No background set");
      const paintPreview = () => {
        const u = N.localUrl(N.s.backgroundUrl);
        if (u) { preview.style.backgroundImage = `url("${String(u).replace(/"/g, "%22")}")`; preview.classList.add("has"); preview.textContent = ""; }
        else { preview.style.backgroundImage = ""; preview.classList.remove("has"); preview.textContent = "No background set"; }
      };
      let applyT = null;
      const set = (id, value, soft) => {
        N.s[id] = value;
        N.save();
        if (id === "avatarUrl" || id === "backgroundUrl") N.refreshLocal().then(() => { N.applyCss(); paintPreview(); });
        else if (soft) { clearTimeout(applyT); applyT = setTimeout(() => N.applyCss(), 120); }
        else N.applyCss();
      };
      const row = (label, note, ctrl) => h("div", { class: "nsx-row" }, h("div", { class: "nsx-label" }, h("div", { class: "nsx-name" }, label), note ? h("div", { class: "nsx-note" }, note) : null), ctrl);
      const fileRow = (label, note, key, id) => {
        const shown = (v) => (typeof v === "string" && v.startsWith("local:") ? "File: " + (v.split(":").slice(2).join(":") || "chosen file") : (v || ""));
        const text = h("input", { type: "text", class: "nsx-input", spellcheck: "false", value: shown(N.s[id]), placeholder: "Paste a URL, or browse for a file" });
        text.addEventListener("change", () => { const v = text.value.trim(); if (v.startsWith("File: ")) return; set(id, v); });
        const picker = h("input", { type: "file", accept: "image/*", style: "display:none" });
        picker.addEventListener("change", async () => {
          const f = picker.files && picker.files[0];
          picker.value = "";
          if (!f) return;
          if (f.size > 25 * 1024 * 1024) return this.toast("That file is over 25 MB. Pick a smaller one.", "error");
          try {
            await BdApi.Files.save(key, f);
            const v = `local:${key}:${f.name}`;
            text.value = shown(v);
            set(id, v);
          } catch (e) { console.error(NAME, "couldn't save file", e); this.toast("Couldn't save that file.", "error"); }
        });
        const browseBtn = h("button", { class: "nsx-btn", onclick: () => picker.click() }, "Browse\u2026");
        const clear = h("button", { class: "nsx-btn is-ghost", title: "Clear", onclick: () => { text.value = ""; set(id, ""); } }, "\u2715");
        return row(label, note, h("div", { class: "nsx-filectl" }, text, browseBtn, clear, picker));
      };
      const slider = (label, note, id) => {
        const val = h("span", {}, String(N.s[id] ?? 0));
        const inp = h("input", { type: "range", min: 0, max: 100, step: 1, value: N.s[id] ?? 0 });
        inp.addEventListener("input", () => { const v = Math.round(Number(inp.value)); val.textContent = String(v); set(id, v, true); });
        return row(label, note, h("div", { class: "opx-range" }, inp, val));
      };
      const fit = h("select", { class: "nsx-input" },
        ...[["fit", "Fit: show the whole image"], ["fill", "Fill: zoom to cover (crops)"], ["stretch", "Stretch to window"]].map(([v, l]) => h("option", { value: v }, l)));
      fit.value = N.s.bgFit || "fit";
      fit.addEventListener("change", () => set("bgFit", fit.value));
      const sharpBox = h("input", { type: "checkbox", checked: N.s.bgSharp !== false });
      sharpBox.addEventListener("change", () => set("bgSharp", sharpBox.checked));
      const sharpRow = h("div", { class: "nsx-row is-toggle" }, h("div", { class: "nsx-label" }, h("div", { class: "nsx-name" }, "Sharp background rendering"),
        h("div", { class: "nsx-note" }, "Uses a high-quality scaler so small or low-resolution GIFs look much less blurry. Switches itself off if your graphics can't do it.")),
        h("label", { class: "nsx-switch" }, sharpBox, h("span", { class: "nsx-knob" })));
      sharpRow.querySelector(".nsx-label").addEventListener("click", () => sharpBox.click());
      paintPreview();
      const paused = document.body.classList.contains("opx-theme-on");
      appearance.replaceChildren(
        paused ? h("div", { class: "opx-err", style: "margin-bottom:12px;background:rgba(255,190,60,.09);border-color:rgba(255,190,60,.3);color:#ffd68a" },
          h("div", {}, this.s.backdrop === "image" ? "A theme is on, so this image is used as the backdrop behind it instead of as the app background." : "A theme is on, so your background image is paused to let the theme look right. Turn the theme off in Installed to get it back."),
          this.s.backdrop === "image" ? null : h("button", { class: "opx-btn sm alt", onclick: () => { this.s.backdrop = "image"; this.save(); this.setBackdrop("image", true); renderAppearance(); } }, "Use it as the backdrop behind the theme")) : null,
        h("div", { class: "opx-sub" }, "Your own picture or GIF behind the whole app. Only you see it."),
        preview,
        h("div", { class: "nsx-rows" },
          fileRow("App background (image or GIF)", "Covers the whole app, behind all icons and text.", "background", "backgroundUrl"),
          row("Background fit", "Fit shows the whole image, Fill zooms in and crops the edges, Stretch squashes it to the window.", fit),
          sharpRow,
          slider("Background smoothing", "How smooth an enlarged image looks. Higher is silkier but softer. 35 is a good start.", "bgSmooth"),
          slider("Background sharpening", "Adds a little edge detail back after smoothing. Keep it low (0 to 30).", "bgSharpen")),
        h("div", { class: "opx-h" }, "Avatar"),
        h("div", { class: "nsx-rows" }, fileRow("Your avatar (image or GIF)", "Only you see it. Leave blank to disable.", "avatar", "avatarUrl")));
    };

    const seg = h("div", { class: "opx-seg" });
    const views = { browse, installed: installedBox, look: appearance };
    const drawView = () => {
      seg.replaceChildren(...[["browse", "Browse"], ["installed", "Installed"], ["look", "Background & avatar"]].map(([id, l]) =>
        h("button", { class: ui.view === id ? "on" : "", onclick: () => { ui.view = id; drawView(); } }, l,
          id === "installed" && this.installed.length ? h("span", { class: "opx-pillnum" }, this.installed.length) : null)));
      scroll.replaceChildren(views[ui.view] || browse);
      if (ui.view === "installed") renderInstalled();
      if (ui.view === "look") renderAppearance();
      scroll.scrollTop = 0;
    };

    this.refresh = () => {
      for (const fn of cards.values()) fn();
      if (ui.view === "installed") renderInstalled();
      drawView2();
    };
    const drawView2 = () => {
      const b = seg.children[1];
      if (!b) return;
      const n = b.querySelector(".opx-pillnum");
      if (this.installed.length) { if (n) n.textContent = this.installed.length; else b.append(h("span", { class: "opx-pillnum" }, this.installed.length)); }
      else if (n) n.remove();
    };

    const root = h("div", { class: "opx-tl" },
      h("div", { class: "opx-top" }, seg, h("div", { class: "opx-grow" })),
      scroll);

    drawView();
    renderBrowse();
    load(false);
    return root;
  }
};
module.exports.displayName = "Theme Library";