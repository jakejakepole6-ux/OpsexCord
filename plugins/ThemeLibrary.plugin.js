/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "ThemeLibrary";
const API = "https://api.themes.equicord.org";
const LIST_TTL = 20 * 60 * 1000;
const MAX_CSS = 3e6;
const MAX_TOTAL = 8e6;
const FEATURED = 50;
const PAGE = 30;
const BD_SITE = "https://betterdiscord.app";
const BD_APIS = ["https://api.betterdiscord.app/v3/store/addons", "https://api.betterdiscord.app/v2/store/addons", "https://api.betterdiscord.app/v1/store/themes"];
const normName = (n) => String(n || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const SB_URL = "https://yasevwbhkmmdckbpyhvc.supabase.co";
const SB_KEY = "sb_publishable_iuxRJgBsw-KZOrTJUtgvWA_O-S7u-ix";
const COLS = "id,owner,name,description,tags,preview_url,source_url,author_name,version,downloads,likes,hidden,created_at,updated_at";
const CATBOX = /^https:\/\/files\.catbox\.moe\/[a-z0-9]{6}\.(png|jpe?g|gif|webp)$/i;
const SBIMG = /^https:\/\/yasevwbhkmmdckbpyhvc\.supabase\.co\/storage\/v1\/object\/public\/previews\/[0-9a-f-]{36}\/[a-z0-9]{6,20}\.(png|jpe?g|gif|webp)$/i;
const GH = /^https:\/\/(github\.com|gist\.github\.com|raw\.githubusercontent\.com)\//i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sbErr = (d, st) => {
  const m = String((d && (d.message || d.msg || d.error_description || d.hint)) || "");
  if (/themes_preview_url/.test(m)) return "Preview has to be an uploaded image.";
  if (/themes_source_url/.test(m)) return "The source link has to be a GitHub link.";
  if (/themes_name/.test(m)) return "Name has to be 2 to 60 characters.";
  if (/themes_author_name/.test(m)) return "Author name has to be 1 to 40 characters.";
  if (/themes_css/.test(m)) return "CSS is too short or over 1.5 MB.";
  if (/themes_description/.test(m)) return "Description is over 600 characters.";
  if (/themes_tags/.test(m)) return "Up to 6 tags.";
  if (/does not exist|Could not find the (table|function)/i.test(m)) return "Supabase isn't set up yet: run opsex-community.sql.";
  if (/anonymous/i.test(m)) return "Turn on anonymous sign-ins in Supabase.";
  if (st === 429) return "Too many requests, wait a moment.";
  return m.slice(0, 140) || "Request failed (" + st + ").";
};
const day = (s) => { const t = Date.parse(s); return t ? new Date(t).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "-"; };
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
const DATE_KEYS = ["latest_release_date", "last_updated", "lastUpdated", "updated_at", "updatedAt", "updated", "release_date", "releaseDate", "created_at", "createdAt", "date"];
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

const SAFE_HOST = /^(?:files\.catbox\.moe|i\.imgur\.com|imgur\.com|raw\.githubusercontent\.com|[\w-]+\.github\.io|github\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|fonts\.bunny\.net|cdn\.discordapp\.com|media\.discordapp\.net)$/i;
const safeUrl = (u) => {
  u = String(u || "").trim();
  if (/^data:image\//i.test(u) || /^#/.test(u) || /^\/assets\/[\w./-]+$/.test(u)) return true;
  try { const x = new URL(u.startsWith("//") ? "https:" + u : u); return x.protocol === "https:" && !x.username && !x.password && SAFE_HOST.test(x.hostname); } catch { return false; }
};
function unescapeCss(css) {
  return String(css)
    .replace(/\\([0-9a-fA-F]{1,6})[ \t\n\r\f]?/g, (m, h) => { const c = String.fromCodePoint(Math.min(parseInt(h, 16) || 0xfffd, 0x10ffff)); return /[A-Za-z0-9:/.%@?#=&_~+(),'"-]/.test(c) ? c : m; })
    .replace(/\\([g-zG-Z:/.%@?#=&_~+(),'"-])/g, "$1");
}
function sanitizeCss(css) {
  let s = unescapeCss(css);
  s = s.replace(/@import\s+(?:url\(\s*)?(["']?)([^"')\s;]+)\1\s*\)?[^;{}]*;?/gi, (m, q, u) => (safeUrl(u) && /fonts\.(googleapis|bunny)|fonts\.gstatic/i.test(u) ? m : ""));
  s = s.replace(/url\(\s*(["']?)([^"')]*)\1\s*\)/gi, (m, q, u) => (safeUrl(u) ? m : "url()"));
  s = s.replace(/(["'])((?:https?:)?\/\/[^"'\s]*)\1/gi, (m, q, u) => (safeUrl(u) ? m : q + q));
  s = s.replace(/\b(?:image-set|-webkit-image-set|src)\(\s*(?!["'#]|data:|url\()([^)\s]+)/gi, (m, u) => (safeUrl(u) ? m : m.replace(u, "\"\"")));
  return s;
}

async function inlineImports(css, base, budget, depth, allow) {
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
    if (allow && !allow(url.href)) return "";
    try {
      const sub = await getText(url.href);
      if (sub.length > MAX_CSS || budget.left - sub.length <= 0) return m[0];
      budget.left -= sub.length;
      let body = absolutize(await inlineImports(sub, url.href, budget, depth + 1, allow), url.href);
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

const BG_TIERS = [
  ["--background-tertiary", "--background-base-lowest", "--bg-base-tertiary", "--app-frame-background"],
  ["--background-primary", "--background-base-lower", "--chat-background", "--chat-background-default", "--channel-background-default", "--bg-base-primary"],
  ["--background-secondary", "--background-base-low", "--bg-base-secondary", "--panel-bg"],
  ["--background-secondary-alt", "--background-surface-high", "--bg-surface-raised"],
  ["--background-floating", "--background-surface-higher", "--background-surface-highest", "--modal-background"]
];
const FAMILIES = [
  ["--channeltextarea-background", "--chat-input-background", "--input-background"],
  ["--text-normal", "--text-default"],
  ["--header-primary", "--text-strong"],
  ["--header-secondary", "--text-secondary"],
  ["--text-muted", "--text-subtle", "--channels-default"],
  ["--interactive-normal", "--interactive-text-default", "--interactive-icon-default"],
  ["--interactive-hover", "--interactive-text-hover", "--interactive-icon-hover"],
  ["--interactive-active", "--interactive-text-active", "--interactive-icon-active"],
  ["--background-modifier-hover", "--interactive-background-hover", "--background-mod-subtle"],
  ["--background-modifier-selected", "--interactive-background-selected", "--background-mod-normal"],
  ["--background-modifier-active", "--interactive-background-active"],
  ["--brand-experiment", "--brand-500"]
];
function legacyShim(css) {
  const set = new Set();
  for (const m of String(css).replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}@;]+)\{([^{}]*)\}/g)) {
    if (!/(:root|\.theme-|html|body)/.test(m[1]) || !/--/.test(m[2])) continue;
    for (const v of m[2].match(/--[\w-]+(?=\s*:)/g) || []) set.add(v);
  }
  if (!set.size) return "";
  const decl = [];
  const pick = (tier) => tier.find((v) => set.has(v));
  const own = BG_TIERS.map(pick);
  if (own.some(Boolean)) {
    BG_TIERS.forEach((tier, i) => {
      let src = own[i];
      for (let d = 1; !src && d < BG_TIERS.length; d++) src = own[i - d] || own[i + d];
      for (const v of tier) if (!set.has(v)) decl.push(`${v}:var(${src})`);
    });
  }
  for (const fam of FAMILIES) {
    const src = pick(fam);
    if (src) for (const v of fam) if (!set.has(v)) decl.push(`${v}:var(${src})`);
  }
  let out = decl.length ? `\n\n${boost(":root, .theme-dark, .theme-darker, .theme-midnight, .theme-light")}{${decl.join(";")}}\n` : "";
  const side = own[2] || own[1] || own[0];
  if (side) out += `\nbody.opx-theme-on :is([class*="sidebarList_"], nav[class*="privateChannels_"], [class*="privateChannels_"] > [class*="scroller"], [class*="sidebar_"] > nav[class*="container_"], [class*="sidebar_"] > [class*="container_"]:has(> [class*="scroller"])){background-color:var(${side}) !important;}\n`;
  return out;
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
const CLS_RE = /(url\([^)]*\)|"[^"\n]*"|'[^'\n]*')|\.([a-zA-Z][a-zA-Z0-9]*)(_{1,2}[a-f0-9]{5,6})(?![\w-])/g;
const TOK = /^([a-zA-Z][a-zA-Z0-9]*)(_{1,2}[\w-]{4,10})$/;
let clsIdx = null;
let wpReq = null;
function webpackReq() {
  if (wpReq) return wpReq;
  const w = window.webpackChunkdiscord_app;
  if (!w || typeof w.push !== "function") return null;
  const all = [];
  try { w.push([[Symbol("opx")], {}, (x) => { all.push(x); }]); w.pop(); } catch {}
  let best = null, n = 0;
  for (const r of all) { let c = 0; try { c = r && r.c ? Object.keys(r.c).length : 0; } catch {} if (c > n) { best = r; n = c; } }
  if (n < 1000) return null;
  return (wpReq = best);
}
function classIndex() {
  const req = webpackReq();
  if (!req) return clsIdx;
  const ids = Object.keys(req.c);
  if (clsIdx && clsIdx.count === ids.length) return clsIdx;
  const mods = [], sizes = [], byName = new Map(), tokens = new Set();
  const seen = new WeakSet();
  const take = (o) => {
    if (!o || typeof o !== "object" || seen.has(o)) return;
    seen.add(o);
    let keys;
    try { keys = Object.keys(o); } catch { return; }
    if (!keys.length || keys.length > 3000) return;
    const map = {};
    let ok = 0;
    for (const k of keys) {
      const d = Object.getOwnPropertyDescriptor(o, k);
      let v = d && d.value;
      if (d && d.get) { try { v = d.get.call(o); } catch { return; } }
      if (typeof v !== "string") return;
      const t = v.split(" ")[0];
      const m = TOK.exec(t);
      if (m) { map[m[1]] = t; ok++; }
    }
    if (ok < keys.length * 0.6) return;
    const at = mods.push(map) - 1;
    sizes.push(ok);
    for (const k in map) { tokens.add(map[k]); const l = byName.get(k); if (l) l.push(at); else byName.set(k, [at]); }
  };
  for (const id of ids) {
    let e;
    try { e = req.c[id] && req.c[id].exports; } catch { continue; }
    if (!e || typeof e !== "object") continue;
    take(e);
    try { const d = Object.getOwnPropertyDescriptor(e, "default"); const v = d && (d.get ? d.get.call(e) : d.value); if (v) take(v); } catch {}
  }
  clsIdx = { count: ids.length, mods, sizes, byName, tokens, plans: new Map() };
  return clsIdx;
}
function classPlan(css, idx) {
  const groups = new Map();
  let total = 0, stale = 0;
  css.replace(CLS_RE, (m, keep, name, suf) => {
    if (keep) return m;
    total++;
    if (idx.tokens.has(name + suf)) return m;
    stale++;
    const g = groups.get(suf);
    if (g) g.add(name); else groups.set(suf, new Set([name]));
    return m;
  });
  const plan = new Map(), left = [];
  for (const [suf, names] of groups) {
    const score = new Map();
    for (const n of names) for (const mi of idx.byName.get(n) || []) score.set(mi, (score.get(mi) || 0) + 1);
    let best = -1, bs = 0, second = 0;
    for (const [mi, s] of score) {
      if (s > bs) { second = bs; best = mi; bs = s; }
      else if (s > second) second = s;
    }
    const sure = best >= 0 && bs > second && bs >= Math.max(2, Math.ceil(names.size * 0.25));
    for (const n of names) {
      let to = sure && idx.mods[best][n];
      if (!to) { const l = idx.byName.get(n); if (l && l.length === 1) to = idx.mods[l[0]][n]; }
      if (to) plan.set(n + suf, to); else left.push(n + suf);
    }
  }
  return { plan, total, stale, left };
}
function planFor(css, idx) {
  const key = css.length + ":" + css.slice(0, 200) + css.slice(-200);
  let p = idx.plans.get(key);
  if (!p) { p = classPlan(css, idx); idx.plans.set(key, p); }
  return p;
}
function fixClasses(css, item) {
  const idx = classIndex();
  if (!idx || !idx.mods.length) return css;
  const p = planFor(css, idx);
  if (item) item.clsStat = { total: p.total, stale: p.stale, mapped: p.plan.size, left: p.left.length, sample: p.left.slice(0, 40) };
  if (!p.plan.size) return css;
  return css.replace(CLS_RE, (m, keep, name, suf) => keep || (p.plan.has(name + suf) ? "." + p.plan.get(name + suf) : m));
}
const needsClassFix = (css) => {
  const idx = classIndex();
  if (!idx || idx.mods.length < 50) return undefined;
  const p = planFor(css, idx);
  return p.total >= 30 && p.stale > p.total * 0.25;
};
const finalCss = (css, item) => {
  const c0 = item && item.fixOld ? translateOld(item.com ? sanitizeCss(css) : css) : (item && item.com ? sanitizeCss(css) : css);
  const c = item && item.fixCls ? fixClasses(c0, item) : c0;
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
.opx-cgrid .opx-card{cursor:pointer;background:#111114;border-color:rgba(255,255,255,.08)}
.opx-back{display:inline-flex;align-items:center;gap:6px;border:0;background:none;color:#9a9ba6;font:inherit;font-size:13px;font-weight:600;cursor:pointer;padding:4px 0;margin-bottom:12px}
.opx-back:hover{color:#fff}
.opx-det{display:flex;gap:22px;flex-wrap:wrap;align-items:flex-start}
.opx-dmain{flex:1 1 460px;min-width:0;display:flex;flex-direction:column;gap:14px}
.opx-dside{flex:1 1 240px;max-width:340px;display:flex;flex-direction:column;gap:10px;position:sticky;top:0}
.opx-dtitle{font-size:30px;font-weight:800;color:#fff;line-height:1.15;margin:0;word-break:break-word}
.opx-dby{color:#8a8b96;font-size:13px;margin-top:4px}
.opx-ddesc{color:#c4c6d0;line-height:1.55;white-space:pre-wrap;word-break:break-word}
.opx-dshot{aspect-ratio:16/9;border-radius:12px;border:1px solid rgba(255,255,255,.08);font-size:64px}
.opx-dshot::after{display:none}
.opx-box{background:#0f0f12;border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:14px 16px}
.opx-box h4{margin:0 0 10px;font-size:14px;color:#fff;font-weight:700;display:flex;align-items:center;gap:8px}
.opx-box h4 .opx-btn{margin-left:auto}
.opx-srow{display:flex;justify-content:space-between;gap:10px;padding:7px 0;font-size:13px;color:#8a8b96;border-top:1px solid rgba(255,255,255,.06)}
.opx-srow:first-of-type{border-top:0}
.opx-srow b{color:#fff;font-weight:600;font-variant-numeric:tabular-nums}
.opx-code{max-height:440px;overflow:auto;margin:0;padding:12px 14px;background:#08080a;border:1px solid rgba(255,255,255,.06);border-radius:9px;font:12px/1.55 Consolas,"Cascadia Code",monospace;color:#cfd3e0;white-space:pre;user-select:text;tab-size:2}
.opx-code::-webkit-scrollbar{width:8px;height:8px}.opx-code::-webkit-scrollbar-thumb{background:rgba(255,255,255,.14);border-radius:8px}
.opx-big{width:100%;padding:12px 14px;font-size:14px}
.opx-btn.liked{background:rgba(237,66,110,.18);color:#ff8fb0;box-shadow:none}
.opx-btn.ghost{background:none;box-shadow:none;color:#7e7e87;font-weight:500}
.opx-btn.ghost:hover{color:#ff8d8f;filter:none}
.opx-hid{background:rgba(200,130,20,.9)!important;color:#fff!important}
.opx-form{display:flex;flex-direction:column;gap:14px;max-width:720px}
.opx-f{display:flex;flex-direction:column;gap:6px}
.opx-fl{font-size:11.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#8a8b96;display:flex;justify-content:space-between}
.opx-fl span{font-weight:500;letter-spacing:0;text-transform:none}
.opx-frow{display:flex;gap:12px;flex-wrap:wrap}.opx-frow>.opx-f{flex:1 1 200px}
textarea.opx-in{resize:vertical;min-height:84px;line-height:1.45}
textarea.opx-in.mono{min-height:220px;font:12px/1.5 Consolas,"Cascadia Code",monospace;white-space:pre}
.opx-pshot{aspect-ratio:16/9;max-width:420px;border-radius:12px;border:1px dashed rgba(255,255,255,.18);background:rgba(255,255,255,.03) center/cover no-repeat;display:grid;place-items:center;color:#7e7e87;font-size:13px;cursor:pointer}
.opx-pshot.has{border-style:solid;color:transparent}
#opx-tray{position:fixed;right:0;bottom:0;height:var(--opx-tray-h,48px);z-index:95;display:flex;align-items:center;gap:2px;padding:0 6px;color:var(--opx-tray-fg,#1a1a1a);font:12px/1.3 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;user-select:none}
#opx-tray svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
#opx-tray .tb{display:flex;align-items:center;gap:12px;height:40px;padding:0 9px;border:0;border-radius:5px;background:none;color:inherit;font:inherit;cursor:default}
#opx-tray .tb:hover{background:var(--opx-tray-hover,rgba(0,0,0,.06))}
#opx-tray .clock{flex-direction:column;justify-content:center;align-items:flex-end;gap:1px;padding:0 10px}
#opx-qs{position:fixed;right:12px;bottom:calc(var(--opx-tray-h,48px) + 12px);z-index:96;width:360px;padding:18px 16px 12px;border-radius:8px;background:rgba(243,245,249,.92);backdrop-filter:blur(40px) saturate(180%);border:1px solid rgba(0,0,0,.08);box-shadow:0 16px 48px rgba(0,0,0,.28);color:#1b1b1b;font:13px/1.35 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;animation:opx-qs-in .18s cubic-bezier(.1,.9,.2,1);user-select:none}
@keyframes opx-qs-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
#opx-qs svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
#opx-qs .tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px 12px;margin-bottom:16px}
#opx-qs .tile{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}
#opx-qs .tile span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}
#opx-qs .tb2{width:100%;height:48px;border-radius:6px;border:1px solid rgba(0,0,0,.08);background:rgba(255,255,255,.75);color:#1b1b1b;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .12s,filter .12s}
#opx-qs .tb2:hover{background:#fff}
#opx-qs .tb2.on{background:#0067c0;border-color:#0067c0;color:#fff}
#opx-qs .tb2.on:hover{filter:brightness(1.08)}
#opx-qs .row{display:flex;align-items:center;gap:10px;height:40px}
#opx-qs .row .ico{width:28px;height:28px;display:grid;place-items:center;border-radius:5px;cursor:pointer;background:none;border:0;color:inherit}
#opx-qs .row .ico:hover,#opx-qs .chev:hover{background:rgba(0,0,0,.06)}
#opx-qs input[type=range]{flex:1;min-width:0;accent-color:#0067c0;cursor:pointer;height:20px}
#opx-qs .val{width:30px;text-align:right;font-variant-numeric:tabular-nums;color:#444}
#opx-qs .chev{height:28px;padding:0 6px;border:0;border-radius:5px;background:none;color:inherit;display:flex;align-items:center;gap:2px;cursor:pointer}
#opx-qs .dev{font-size:11.5px;color:#555;margin:-4px 0 6px 38px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#opx-qs .foot{display:flex;justify-content:space-between;align-items:center;margin-top:8px;padding-top:10px;border-top:1px solid rgba(0,0,0,.08);color:#555;font-size:12px}
#opx-qs .head{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;margin-bottom:10px}
#opx-qs .list{display:flex;flex-direction:column;gap:2px;max-height:300px;overflow:auto}
#opx-qs .opt{position:relative;display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:5px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
#opx-qs .opt:hover{background:rgba(0,0,0,.05)}
#opx-qs .opt.sel{background:rgba(0,0,0,.06)}
#opx-qs .opt.sel::before{content:"";position:absolute;left:0;top:50%;width:3px;height:16px;margin-top:-8px;border-radius:3px;background:#0067c0}
#opx-tray .tb.open{background:var(--opx-tray-hover,rgba(0,0,0,.06))}
#opx-menubar{position:fixed;top:0;left:0;right:0;height:var(--opx-mb-h,32px);z-index:95;display:flex;align-items:center;justify-content:space-between;padding:0 var(--opx-mb-right,230px) 0 10px;color:var(--opx-mb-fg,#fff);font:13px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",system-ui,sans-serif;text-shadow:0 1px 2px rgba(0,0,0,.25);pointer-events:none;user-select:none}
#opx-menubar .mb-l,#opx-menubar .mb-r{display:flex;align-items:center;gap:2px;height:100%}
#opx-menubar .mb-l b,#opx-menubar .mb-l span,#opx-menubar .mb-i{pointer-events:auto;-webkit-app-region:no-drag;padding:5px 9px;border-radius:5px;cursor:default}
#opx-menubar .mb-l b{font-weight:700;margin-right:2px}
#opx-menubar .mb-l b:hover,#opx-menubar .mb-l span:hover,#opx-menubar .mb-i:hover,#opx-menubar .mb-i.open{background:rgba(255,255,255,.18)}
#opx-menubar .mb-i{display:flex;align-items:center;height:22px;padding:0 8px}
#opx-menubar svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
#opx-menubar .mb-clock{font-variant-numeric:tabular-nums;white-space:nowrap}
#opx-qs[data-style=mac]{top:calc(var(--opx-mb-h,32px) + 6px);bottom:auto;right:calc(var(--opx-mb-right,230px) - 10px);width:330px;padding:12px;border-radius:16px;background:rgba(40,40,46,.62);backdrop-filter:blur(40px) saturate(180%);border:1px solid rgba(255,255,255,.14);box-shadow:0 20px 50px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);color:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",system-ui,sans-serif;animation:opx-qs-drop .16s ease-out}
@keyframes opx-qs-drop{from{opacity:0;transform:translateY(-8px) scale(.98)}to{opacity:1;transform:none}}
#opx-qs[data-style=mac] .tiles{grid-template-columns:repeat(3,1fr);gap:8px;padding:10px;border-radius:12px;background:rgba(255,255,255,.07);margin-bottom:10px}
#opx-qs[data-style=mac] .tile{flex-direction:column;gap:6px;text-align:center}
#opx-qs[data-style=mac] .tile span{font-size:11.5px;color:#f5f5f7}
#opx-qs[data-style=mac] .tile small{color:rgba(245,245,247,.6);font-size:10.5px}
#opx-qs[data-style=mac] .tb2{width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff}
#opx-qs[data-style=mac] .tb2:hover{background:rgba(255,255,255,.24)}
#opx-qs[data-style=mac] .tb2.on{background:#0a84ff;color:#fff}
#opx-qs[data-style=mac] .row{padding:0 10px;border-radius:12px;background:rgba(255,255,255,.07);height:46px;margin-bottom:6px}
#opx-qs[data-style=mac] .dev{margin:-4px 0 8px 14px;color:rgba(245,245,247,.6)}
#opx-qs[data-style=mac] .val{color:rgba(245,245,247,.75)}
#opx-qs[data-style=mac] input[type=range]{accent-color:#fff}
#opx-qs[data-style=mac] .row .ico:hover,#opx-qs[data-style=mac] .chev:hover,#opx-qs[data-style=mac] .opt:hover{background:rgba(255,255,255,.1)}
#opx-qs[data-style=mac] .opt.sel{background:rgba(10,132,255,.35)}
#opx-qs[data-style=mac] .opt.sel::before{display:none}
#opx-qs[data-style=mac] .foot{border-top-color:rgba(255,255,255,.1);color:rgba(245,245,247,.6)}
`;

module.exports = class ThemeLibrary {
  constructor() {
    const saved = BdApi.Data.load(NAME, "settings");
    this.s = { backdrop: "none" };
    const inst = BdApi.Data.load(NAME, "installed");
    this.installed = Array.isArray(inst) ? inst.filter((i) => i && i.id != null && typeof i.name === "string") : [];
    this.list = null;
    this.listAt = 0;
    this.tokens = {};
    this.running = false;
    this.refresh = () => {};
    this.ui = { view: "browse", chip: "all", sort: "popular", q: "", shown: PAGE };
    this.io = null;
    this.health = BdApi.Data.load(NAME, "health") || {};
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  saveInstalled() { BdApi.Data.save(NAME, "installed", this.installed.map(({ css, _src, clsStat, ...meta }) => meta)); }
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
    this.clsT = setInterval(() => this.reclass(), 20000);
    this.clsT0 = setTimeout(() => this.reclass(), 4000);
  }
  stop() {
    this.running = false;
    clearInterval(this.clsT); clearTimeout(this.clsT0); clearInterval(this.trayT);
    this.closeQuick();
    if (this.tray) { this.tray.remove(); this.tray = null; }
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
    { const v = needsClassFix(shown); if (v !== undefined && v !== item.fixCls) { item.fixCls = v; this.saveInstalled(); } }
    this.paint(item, shown);
    this.syncMode();
    let fresh = "";
    try { fresh = await inlineImports(css, undefined, undefined, 0, item.com ? safeUrl : null); } catch {}
    if (stale() || !fresh || fresh === css || fresh === shown) return;
    if (!item.fixOldSet && isOldTheme(fresh) && !item.fixOld) { item.fixOld = true; this.saveInstalled(); }
    { const v = needsClassFix(fresh); if (v !== undefined && v !== item.fixCls) { item.fixCls = v; this.saveInstalled(); } }
    this.paint(item, fresh);
    try { await BdApi.Files.save(resKey(item.id), new Blob([fresh], { type: "text/css" })); } catch {}
  }
  paint(item, src) {
    item._src = src;
    BdApi.DOM.addStyle(styleId(item.id), finalCss(src, item));
    requestAnimationFrame(() => this.syncTray());
  }
  closeQuick() {
    if (!this.qs) return;
    this.qs.remove();
    this.qs = null;
    try { this.qsStore && this.qsStore.removeChangeListener(this.qsRender); } catch {}
    document.removeEventListener("mousedown", this.qsOutside, true);
    document.removeEventListener("keydown", this.qsKey, true);
    if (this.qsBtn) this.qsBtn.classList.remove("open");
  }
  toggleQuick(btn, style) {
    if (this.qs) { const same = this.qsBtn === btn; this.closeQuick(); if (same) return; }
    const W = BdApi.Webpack;
    const store = W.getStore("MediaEngineStore");
    const act = W.getByKeys("setOutputDevice", "setInputDevice") || W.getByKeys("toggleSelfMute");
    if (!store || !act) return this.toast("Couldn't reach Discord's audio settings.", "error");
    const SVG = {
      wifi: '<svg viewBox="0 0 16 16"><path d="M1.5 6a9.5 9.5 0 0 1 13 0"/><path d="M3.8 8.4a6.3 6.3 0 0 1 8.4 0"/><path d="M6 10.8a3 3 0 0 1 4 0"/><circle cx="8" cy="13" r=".6" fill="currentColor"/></svg>',
      mic: '<svg viewBox="0 0 16 16"><rect x="5.5" y="1.5" width="5" height="8" rx="2.5"/><path d="M3 7.5a5 5 0 0 0 10 0M8 12.5V15"/></svg>',
      micOff: '<svg viewBox="0 0 16 16"><rect x="5.5" y="1.5" width="5" height="8" rx="2.5"/><path d="M3 7.5a5 5 0 0 0 10 0M8 12.5V15M2 2l12 12"/></svg>',
      head: '<svg viewBox="0 0 16 16"><path d="M2.5 11V8a5.5 5.5 0 0 1 11 0v3"/><rect x="1.5" y="9.5" width="3" height="4.5" rx="1"/><rect x="11.5" y="9.5" width="3" height="4.5" rx="1"/></svg>',
      headOff: '<svg viewBox="0 0 16 16"><path d="M2.5 11V8a5.5 5.5 0 0 1 11 0v3"/><rect x="1.5" y="9.5" width="3" height="4.5" rx="1"/><rect x="11.5" y="9.5" width="3" height="4.5" rx="1"/><path d="M2 2l12 12"/></svg>',
      vol: '<svg viewBox="0 0 16 16"><path d="M2 6h2.5L8 3v10L4.5 10H2z"/><path d="M10.5 5.5a3.5 3.5 0 0 1 0 5"/><path d="M12.5 3.5a6.3 6.3 0 0 1 0 9"/></svg>',
      chev: '<svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg>',
      back: '<svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg>',
      gear: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/></svg>'
    };
    const call = (fn, ...a) => { try { if (typeof act[fn] === "function") act[fn](...a); } catch (e) { console.warn(NAME, fn, e); } };
    const get = (fn, d) => { try { return typeof store[fn] === "function" ? store[fn]() : d; } catch { return d; } };
    const devs = (fn) => Object.values(get(fn, {}) || {}).filter((x) => x && x.id != null && !x.disabled);
    const nameOf = (list, id) => { const d = list.find((x) => x.id === id); return d ? d.name : "Default"; };
    const qs = document.createElement("div");
    qs.id = "opx-qs";
    if (style) qs.dataset.style = style;
    qs.addEventListener("mousedown", (e) => e.stopPropagation());
    let view = "main";
    const render = () => {
      if (!this.qs) return;
      const muted = get("isSelfMute", false), deaf = get("isSelfDeaf", false);
      const outs = devs("getOutputDevices"), ins = devs("getInputDevices");
      if (view !== "main") {
        const isOut = view === "out";
        const list = isOut ? outs : ins, cur = get(isOut ? "getOutputDeviceId" : "getInputDeviceId", "default");
        qs.innerHTML = `<div class="head"><button class="chev" data-a="back">${SVG.back}</button>${isOut ? "Sound output" : "Sound input"}</div><div class="list"></div>`;
        const box = qs.querySelector(".list");
        for (const d of list) {
          const b = document.createElement("button");
          b.className = "opt" + (d.id === cur ? " sel" : "");
          b.innerHTML = isOut ? SVG.vol : SVG.mic;
          b.append(document.createTextNode(d.name || d.id));
          b.addEventListener("click", () => { call(isOut ? "setOutputDevice" : "setInputDevice", d.id, "Quick Settings"); view = "main"; setTimeout(render, 60); });
          box.append(b);
        }
        if (!list.length) box.textContent = "No devices found.";
        qs.querySelector('[data-a="back"]').addEventListener("click", () => { view = "main"; render(); });
        return;
      }
      const outV = Math.round(get("getOutputVolume", 100)), inV = Math.round(get("getInputVolume", 100));
      qs.innerHTML =
        `<div class="tiles">` +
        (style === "mac" ? `<div class="tile"><button class="tb2 on" data-a="wifi">${SVG.wifi}</button><span>Wi-Fi<br><small>OpsexWifi</small></span></div>` : `<div class="tile"><button class="tb2 on" data-a="wifi">${SVG.wifi}</button><span>OpsexWifi</span></div>`) +
        `<div class="tile"><button class="tb2${muted ? "" : " on"}" data-a="mute">${muted ? SVG.micOff : SVG.mic}</button><span>${muted ? "Mic muted" : "Microphone"}</span></div>` +
        `<div class="tile"><button class="tb2${deaf ? "" : " on"}" data-a="deaf">${deaf ? SVG.headOff : SVG.head}</button><span>${deaf ? "Deafened" : "Sound"}</span></div>` +
        `</div>` +
        `<div class="row"><button class="ico" data-a="deaf">${SVG.vol}</button><input type="range" min="0" max="200" step="1" data-r="out"><span class="val">${outV}</span><button class="chev" data-a="out" title="Sound output">${SVG.chev}</button></div>` +
        `<div class="dev"></div>` +
        `<div class="row"><button class="ico" data-a="mute">${SVG.mic}</button><input type="range" min="0" max="100" step="1" data-r="in"><span class="val">${inV}</span><button class="chev" data-a="in" title="Sound input">${SVG.chev}</button></div>` +
        `<div class="dev"></div>` +
        `<div class="foot"><span>OpsexCord</span><button class="chev" data-a="settings" title="Voice settings">${SVG.gear}</button></div>`;
      const [devOut, devIn] = qs.querySelectorAll(".dev");
      devOut.textContent = nameOf(outs, get("getOutputDeviceId", "default"));
      devIn.textContent = nameOf(ins, get("getInputDeviceId", "default"));
      const [rOut, rIn] = qs.querySelectorAll("input[type=range]");
      rOut.value = String(outV); rIn.value = String(inV);
      rOut.addEventListener("input", () => { rOut.nextElementSibling.textContent = rOut.value; call("setOutputVolume", Number(rOut.value)); });
      rIn.addEventListener("input", () => { rIn.nextElementSibling.textContent = rIn.value; call("setInputVolume", Number(rIn.value)); });
      for (const b of qs.querySelectorAll("[data-a]")) b.addEventListener("click", () => {
        const a = b.dataset.a;
        if (a === "mute") call("toggleSelfMute");
        else if (a === "deaf") call("toggleSelfDeaf");
        else if (a === "out" || a === "in") { view = a; render(); }
        else if (a === "settings") { this.closeQuick(); try { const U = W.getByKeys("open", "updateAccount") || W.getByKeys("open", "setSection"); U && U.open("Voice & Video"); } catch {} }
      });
    };
    this.qs = qs;
    this.qsBtn = btn;
    btn.classList.add("open");
    document.body.append(qs);
    this.qsStore = store;
    this.qsRender = () => { if (view === "main" && !(document.activeElement && document.activeElement.type === "range" && qs.contains(document.activeElement))) render(); };
    try { store.addChangeListener(this.qsRender); } catch {}
    this.qsOutside = (e) => { if (this.qs && !this.qs.contains(e.target) && !btn.contains(e.target)) this.closeQuick(); };
    this.qsKey = (e) => { if (e.key === "Escape") this.closeQuick(); };
    document.addEventListener("mousedown", this.qsOutside, true);
    document.addEventListener("keydown", this.qsKey, true);
    render();
  }
  syncTray() {
    const mode = this.running && document.body.classList.contains("opx-theme-on") ? getComputedStyle(document.documentElement).getPropertyValue("--opx-tray").trim().replace(/["']/g, "") : "";
    const want = mode === "1" || mode === "mac" ? mode : "";
    if (this.tray && (!want || this.tray.dataset.mode !== want || !this.tray.isConnected)) { this.closeQuick(); this.tray.remove(); this.tray = null; clearInterval(this.trayT); }
    if (!want || this.tray) return;
    const WIFI = '<svg viewBox="0 0 16 16"><path d="M1.5 6a9.5 9.5 0 0 1 13 0"/><path d="M3.8 8.4a6.3 6.3 0 0 1 8.4 0"/><path d="M6 10.8a3 3 0 0 1 4 0"/><circle cx="8" cy="13" r=".6" fill="currentColor"/></svg>';
    const tray = document.createElement("div");
    tray.dataset.mode = want;
    let tick;
    if (want === "mac") {
      tray.id = "opx-menubar";
      tray.innerHTML = '<div class="mb-l"><b>OpsexCord</b><span>File</span><span>Edit</span><span>View</span><span>Window</span><span>Help</span></div>' +
        '<div class="mb-r"><div class="mb-i q">' + WIFI + '</div><div class="mb-i q"><svg viewBox="0 0 16 16"><rect x="1.5" y="3" width="13" height="4" rx="2"/><rect x="1.5" y="9" width="13" height="4" rx="2"/><circle cx="12.5" cy="5" r="1" fill="currentColor"/><circle cx="3.5" cy="11" r="1" fill="currentColor"/></svg></div><div class="mb-i mb-clock"></div></div>';
      document.body.append(tray);
      const clock = tray.querySelector(".mb-clock");
      tick = () => { const n = new Date(); clock.textContent = n.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }).replace(/,/g, "") + "\u2003" + n.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
      for (const q of tray.querySelectorAll(".q")) q.addEventListener("click", (e) => { e.stopPropagation(); this.toggleQuick(q, "mac"); });
    } else {
      tray.id = "opx-tray";
      tray.innerHTML = '<div class="tb"><svg viewBox="0 0 16 16"><path d="M4 10l4-4 4 4"/></svg></div>' +
        '<div class="tb">' + WIFI + '<svg viewBox="0 0 16 16"><path d="M2 6h2.5L8 3v10L4.5 10H2z"/><path d="M10.5 5.5a3.5 3.5 0 0 1 0 5"/><path d="M12.5 3.5a6.3 6.3 0 0 1 0 9"/></svg></div>' +
        '<div class="tb clock"><span></span><span></span></div>';
      document.body.append(tray);
      const grp = tray.children[1];
      grp.style.cursor = "pointer";
      grp.addEventListener("click", (e) => { e.stopPropagation(); this.toggleQuick(grp); });
      const [t, d] = tray.querySelectorAll(".clock span");
      tick = () => { const n = new Date(); t.textContent = n.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); d.textContent = n.toLocaleDateString(); };
    }
    tick();
    clearInterval(this.trayT);
    this.trayT = setInterval(tick, 5000);
    this.tray = tray;
  }
  reclass() {
    const on = this.installed.filter((i) => i.enabled && i._src);
    const req = on.length && webpackReq();
    if (!req) return;
    if (clsIdx && clsIdx.mods.length && Object.keys(req.c).length - clsIdx.count < 100) return;
    let changed = false;
    for (const i of on) {
      const v = needsClassFix(i._src);
      if (v !== undefined && v !== i.fixCls) { i.fixCls = v; changed = true; }
      if (i.fixCls || changed) BdApi.DOM.addStyle(styleId(i.id), finalCss(i._src, i));
    }
    if (changed) this.saveInstalled();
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
    this.setBackdrop("none", false);
    requestAnimationFrame(() => this.syncTray());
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
  async fetchEq() {
    const data = JSON.parse(await getText(API + "/themes"));
    if (!Array.isArray(data)) throw new Error("Unexpected answer from the theme library.");
    const ok = [];
    for (const t of data) {
      if (!t || typeof t !== "object") continue;
      if (typeof t.id === "string" && /^\d+$/.test(t.id)) t.id = Number(t.id);
      if (t.id == null) continue;
      if (typeof t.name !== "string" || !t.name) t.name = String(t.title || "Theme " + t.id);
      t.src = "eq";
      ok.push(t);
    }
    if (!ok.length) throw new Error("the library answered with " + data.length + " entries but none looked like themes");
    return ok;
  }
  async fetchBd() {
    let data = null, err = null;
    for (const u of BD_APIS) {
      try {
        const d = JSON.parse(await getText(u));
        const arr = Array.isArray(d) ? d : d && (d.addons || d.data || d.results || d.themes);
        if (Array.isArray(arr) && arr.length) { data = arr; break; }
      } catch (e) { err = e; }
    }
    if (!data) throw err || new Error("BetterDiscord store unavailable");
    const out = [];
    for (const a of data) {
      if (!a || typeof a !== "object") continue;
      const type = String(a.type || "theme").toLowerCase();
      if (type !== "theme") continue;
      const id = a.id ?? a.addon_id;
      if (id == null || !/^\d+$/.test(String(id))) continue;
      let thumb = a.thumbnail_url || a.thumbnail || "";
      if (typeof thumb === "string" && thumb.startsWith("/")) thumb = BD_SITE + thumb;
      const au = a.author;
      out.push({
        id: "bd-" + id, bdId: String(id), src: "bd", type: "theme",
        name: String(a.name || "Theme " + id),
        description: typeof a.description === "string" ? a.description : "",
        author: typeof au === "string" ? au : (au && (au.display_name || au.github_name || au.discord_name || au.name)) || "unknown",
        tags: Array.isArray(a.tags) ? a.tags.map((x) => (typeof x === "string" ? x : x && x.name)).filter((x) => typeof x === "string") : [],
        likes: Number(a.likes) || 0,
        downloads: Number(a.downloads) || 0,
        thumbnail_url: typeof thumb === "string" && /^https:\/\//.test(thumb) ? thumb : "",
        latest_release_date: a.latest_release_date || a.release_date || a.updated_at || a.initial_release_date || "",
        version: typeof a.version === "string" ? a.version : "",
        source_url: typeof a.latest_source_url === "string" ? a.latest_source_url : ""
      });
    }
    return out;
  }
  async fetchList(force) {
    if (!force && this.list && Date.now() - this.listAt < LIST_TTL) return this.list;
    const [eq, bd] = await Promise.allSettled([this.fetchEq(), this.fetchBd(), this.loadRemoteHealth()]);
    this.bdError = bd.status === "rejected" ? String((bd.reason && bd.reason.message) || bd.reason).slice(0, 100) : "";
    if (eq.status === "rejected" && bd.status === "rejected") throw eq.reason;
    const byName = new Map();
    for (const t of [...(eq.value || []), ...(bd.value || [])]) {
      const k = normName(t.name) + "|" + normName(authorOf(t));
      const have = byName.get(k);
      if (!have || updatedAt(t) > updatedAt(have)) {
        if (have) { t.likes = Math.max(t.likes || 0, have.likes || 0); t.downloads = Math.max(Number(t.downloads) || 0, Number(have.downloads ?? have.download_count) || 0); t.alt = have; }
        byName.set(k, t);
      } else have.alt = t;
    }
    this.list = [...byName.values()];
    this.featured = null;
    this.listAt = Date.now();
    try {
      const slim = this.list.map((t) => { isOutdated(t); const { content, alt, ...rest } = t; return rest; });
      await BdApi.Files.save("tl-list", new Blob([JSON.stringify({ list: slim })], { type: "application/json" }));
    } catch {}
    return this.list;
  }
  featuredSet() {
    if (!this.featured) {
      const themes = (this.list || []).filter((t) => t.type !== "snippet" && !this.isBroken(t));
      const withPic = themes.filter((t) => typeof t.thumbnail_url === "string" && t.thumbnail_url.startsWith("https://"));
      const pool = withPic.length >= 10 ? withPic : themes;
      const fresh = pool.filter((t) => !isOutdated(t));
      const byLikes = (a, b) => (b.likes || 0) - (a.likes || 0);
      this.featured = [...fresh.sort(byLikes), ...pool.filter(isOutdated).sort(byLikes)].slice(0, FEATURED);
    }
    return this.featured;
  }

  async cssOf(t) {
    if (t.src === "bd") {
      const urls = [`${BD_SITE}/Download?id=${t.bdId}`];
      const m = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/(.+)$/.exec(t.source_url || "");
      if (m) urls.push(`https://raw.githubusercontent.com/${m[1]}/${m[2]}`);
      let last = null;
      for (const u of urls) {
        try { const txt = await getText(u); if (/[{@]/.test(txt) && !/^\s*<(!doctype|html)/i.test(txt)) return txt; last = new Error("not CSS"); } catch (e) { last = e; }
      }
      if (t.alt) return this.cssOf(t.alt);
      throw last || new Error("Couldn't download that theme.");
    }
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
    if (t.com) item.com = t.com;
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
    const coms = this.installed.filter((i) => i.com);
    let list = [], fail = null, n = 0;
    try { list = await this.fetchList(true); } catch (e) { if (this.installed.some((i) => !i.com)) fail = e; }
    if (coms.length && this.sbOn()) {
      let rows = [];
      try { rows = await this.sb(`themes?id=in.(${coms.map((i) => i.com).join(",")})&select=id,name,css,version,preview_url,updated_at`, { auth: !!this.sbSession() }); } catch (e) { fail = e; }
      for (const r of rows || []) {
        const i = coms.find((x) => x.com === r.id);
        if (!i || typeof r.css !== "string" || r.css.length > MAX_CSS) continue;
        await this.loadCss(i);
        if (r.css === i.css && r.version === i.version) continue;
        Object.assign(i, { css: r.css, name: r.name, version: r.version, thumb: r.preview_url || i.thumb, updated: String(r.updated_at || "").slice(0, 10) });
        try { await this.storeCss(i); } catch { continue; }
        n++;
        if (i.enabled) this.apply(i);
      }
    }
    if (fail && !n) throw fail;
    for (const i of this.installed) {
      if (i.com) continue;
      const t = list.find((x) => x.id === i.id);
      let css = t && decodeContent(t.content);
      if (t && t.src === "bd") css = updatedAt(t) > (Date.parse(i.updated) || 0) ? await this.cssOf(t).catch(() => "") : "";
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
    out.push(`theme mode on: ${b.classList.contains("opx-theme-on")}`);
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
        (() => { const seen = [...new Set([...document.querySelectorAll("[class]")].slice(0, 400).flatMap((e) => [...e.classList]))].filter((c) => /_/.test(c)).slice(0, 14); return `  classes on page: ${seen.join(" ") || "-"}`; })(),
        `  class fix: ${i.fixCls ? "on" : "off"}${i.clsStat ? ` (${i.clsStat.total} uses, ${i.clsStat.mapped} names updated, ${i.clsStat.left} not found)` : ""}${(() => { const x = classIndex(); return x ? `, ${x.tokens.size} current Discord classes found in ${x.mods.length} groups (${x.count} modules)` : ", Discord's modules not reachable"; })()}`,
        ...(() => {
          if (!el || !el.sheet) return [];
          const rules = [];
          const walk = (list) => { for (const r of list) { if (r.selectorText && r.style) rules.push(r); else if (r.cssRules) { try { walk(r.cssRules); } catch {} } } };
          try { walk(el.sheet.cssRules); } catch { return []; }
          const HIDE = (st) => {
            const out = [];
            for (const k of ["display", "visibility", "opacity", "width", "max-width", "height", "max-height", "transform", "clip-path", "color", "font-size"]) {
              const v = st.getPropertyValue(k);
              if (!v) continue;
              if ((k === "display" && v === "none") || (k === "visibility" && v === "hidden") || (k === "opacity" && parseFloat(v) === 0) || (/width|height/.test(k) && /^0(px)?$/.test(v)) || (k === "font-size" && /^0/.test(v)) || (k === "color" && /transparent/.test(v)) || (k === "clip-path" && v !== "none") || (k === "transform" && /scale\(0/.test(v))) out.push(k + ":" + v);
            }
            return out;
          };
          const hidden = rules.map((r) => [r, HIDE(r.style)]).filter((x) => x[1].length);
          const probe = (label, root) => {
            if (!root) return [`  ${label}: not on screen`];
            const els = [root, ...root.querySelectorAll("*")].slice(0, 60);
            let a = root.parentElement; for (let k = 0; k < 5 && a; k++) { els.push(a); a = a.parentElement; }
            const cs = getComputedStyle(root), r = root.getBoundingClientRect();
            const hits = [];
            for (const [rule, props] of hidden) {
              let m = null;
              for (const e of els) { try { if (e.matches(rule.selectorText)) { m = e; break; } } catch { break; } }
              if (m) hits.push(`    ${rule.selectorText.slice(0, 160)} { ${props.join("; ")} }  -> ${String(m.className && m.className.baseVal !== undefined ? m.className.baseVal : m.className).slice(0, 50)}`);
              if (hits.length >= 8) break;
            }
            return [`  ${label}: ${Math.round(r.width)}x${Math.round(r.height)} display=${cs.display} opacity=${cs.opacity} visibility=${cs.visibility}`, ...(hits.length ? hits : ["    no hiding rules from this theme"])];
          };
          const nav = document.querySelector('[data-list-id="guildsnav"]') || document.querySelector("nav[class*=guilds]");
          const friends = document.querySelector('a[href="/channels/@me"]') || document.querySelector('[data-list-item-id*="friends"]');
          const icon = nav && (nav.querySelector('[data-list-item-id^="guildsnav___"]:not([data-list-item-id$="home"])') || nav.querySelector("[data-list-item-id]"));
          const look = (e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} color=${c.color} font=${c.fontSize} op=${c.opacity} vis=${c.visibility} disp=${c.display} indent=${c.textIndent} clip=${c.clipPath} bg=${c.backgroundColor}`; };
          const label = friends && [...friends.querySelectorAll("*")].find((e) => !e.children.length && /\S/.test(e.textContent));
          const iconParts = icon ? [icon, ...icon.querySelectorAll("*")].slice(0, 12).map((e) => `      ${e.tagName.toLowerCase()}.${String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).split(" ")[0].slice(0, 40)} ${look(e)}`) : ["      none"];
          const boxes = [];
          const walk2 = (e, d) => {
            if (d > 11 || boxes.length > 45) return;
            for (const c of e.children) {
              const r = c.getBoundingClientRect();
              if (r.width < 120 || r.height < 120) continue;
              const cs = getComputedStyle(c);
              const name = String(c.className && c.className.baseVal !== undefined ? c.className.baseVal : c.className).split(" ").slice(0, 2).join(".");
              boxes.push(`    ${"  ".repeat(Math.min(d, 8))}${c.tagName.toLowerCase()}.${name.slice(0, 60)} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} bg=${cs.backgroundColor}${cs.backgroundImage !== "none" ? " img" : ""}`);
              walk2(c, d + 1);
            }
          };
          const mount = document.getElementById("app-mount");
          if (mount) walk2(mount, 0);
          const rootCs = getComputedStyle(document.documentElement);
          const vars = [];
          for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } for (const r of rs) { if (!r.style || !/theme-dark|:root|visual-refresh/.test(r.selectorText || "")) continue; for (const k of r.style) if (/^--(background|bg-base|bg-surface|text|chat|interactive|channel|app|panel|border|input|modal)/.test(k) && !/hsl$|gradient/.test(k) && !vars.includes(k)) vars.push(k); } if (vars.length > 140) break; }
          const onTop = (label, e) => {
            if (!e) return `    on top of ${label}: -`;
            const r = e.getBoundingClientRect();
            const at = `at ${Math.round(r.left)},${Math.round(r.top)} (window ${innerWidth}x${innerHeight})`;
            const hid = [];
            for (const x of document.querySelectorAll(".nsx-modal,.nsx-backdrop,.nsx-overlay,[class*=layerContainer] [role=dialog],[class*=backdrop_]")) { if (x.contains(e)) continue; hid.push(x); x.dataset.opxVis = x.style.visibility; x.style.visibility = "hidden"; }
            const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            for (const x of hid) { x.style.visibility = x.dataset.opxVis || ""; delete x.dataset.opxVis; }
            if (!top) return `    on top of ${label}: nothing, it's off screen ${at}`;
            if (top === e || e.contains(top) || top.contains(e) && top === e.parentElement) return `    on top of ${label}: nothing, it's showing ${at}`;
            const c = getComputedStyle(top), b = getComputedStyle(top, "::before"), a = getComputedStyle(top, "::after");
            const chain = []; let x = top; for (let k = 0; k < 3 && x; k++) { chain.push(String(x.className && x.className.baseVal !== undefined ? x.className.baseVal : x.className).split(" ").slice(0, 2).join(".") || x.tagName.toLowerCase()); x = x.parentElement; }
            return `    on top of ${label}: ${chain.join(" < ")} pos=${c.position} z=${c.zIndex} bg=${c.backgroundColor}${c.backgroundImage !== "none" ? " img" : ""} before=${b.content !== "none" ? b.position + "/" + b.backgroundColor : "-"} after=${a.content !== "none" ? a.position + "/" + a.backgroundColor : "-"} contains=${top.contains(e)} ${at}`;
          };
          const whoPaints = (label, e0) => {
            if (!e0) return [`  ${label}: not on screen`];
            const out = [];
            let e = e0;
            for (let k = 0; k < 6 && e && e !== document.body; k++, e = e.parentElement) {
              const c = getComputedStyle(e).backgroundColor;
              if (/rgba\(0, 0, 0, 0\)|transparent/.test(c)) continue;
              const hits = [];
              const scan = (list, sheet) => { for (const r of list) { if (r.cssRules && !r.selectorText) { try { scan(r.cssRules, sheet); } catch {} continue; } if (!r.style || !r.selectorText) continue; const v = r.style.getPropertyValue("background-color") || r.style.getPropertyValue("background"); if (!v) continue; try { if (e.matches(r.selectorText)) hits.push(`${r.selectorText.slice(0, 90)} { ${v.slice(0, 70)} } [${sheet}]`); } catch {} } };
              for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } scan(rs, (sh.ownerNode && sh.ownerNode.id) || (sh.href || "inline").split("/").pop().slice(0, 30)); }
              out.push(`    ${String(e.className).split(" ").slice(0, 2).join(".").slice(0, 60)} bg=${c}${e.style.backgroundColor ? " inline=" + e.style.backgroundColor : ""}`, ...hits.slice(-3).map((x) => "      " + x));
              if (out.length > 14) break;
            }
            return [`  ${label} painted by:`, ...(out.length ? out : ["    nothing opaque"])];
          };
          const dmList = document.querySelector('nav[class*="privateChannels"] [class*="scroller"]') || document.querySelector('[class*="sidebarList_"]');
          return [...whoPaints("DM/channel list", dmList), ...probe("server list", nav), "    first server icon:", ...iconParts, onTop("server icon", icon && (icon.querySelector("img,svg") || icon)), onTop("Friends text", label), ...probe("Friends row", friends), `    Friends text: ${label ? `"${label.textContent.trim().slice(0, 20)}" ${look(label)}` : "not found"}`,
            "  layout:", ...boxes,
            `  discord colour names (${vars.length}): ${vars.slice(0, 140).map((k) => k + "=" + rootCs.getPropertyValue(k).trim().slice(0, 28)).join("  ")}`];
        })(),
        i.clsStat && i.clsStat.sample.length ? `  not found: ${i.clsStat.sample.join(" ")}` : "  not found: -",
        `  unresolved imports: ${[...new Set((txt.match(/@import\s+(?:url\()?\s*["']?[^"')\s;]+/gi) || []).map((x) => x.replace(/^@import\s+(?:url\()?\s*["']?/i, "")))].join("  ") || "none"}`,
        (() => { const t = oldClassStats(css.length > 2000 ? css : (txt || css)); return `  class names: ${t.old} old-style (pre-2023), ${t.now} current-style${i.fixOld ? "  -> old-Discord fix is ON" : ""}`; })());
      const bad = [...new Set((css.match(/@import\s+(?:url\()?\s*["']?(https?:[^"')\s;]+)/gi) || []).map((x) => x.replace(/^@import\s+(?:url\()?\s*["']?/i, "")))];
      for (const u of bad.slice(0, 5)) {
        try { const r = await getText(u); out.push(`  import OK (${r.length} chars): ${u.slice(0, 90)}`); }
        catch (e) { out.push(`  import FAILED (${String((e && e.message) || e).slice(0, 60)}): ${u.slice(0, 90)}`); }
      }
    }
    return out.join("\n");
  }

  sbOn() { return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SB_URL) && SB_KEY.length > 20; }
  sbSession() { if (this.sbSess === undefined) { const s = BdApi.Data.load(NAME, "sb"); this.sbSess = s && s.refresh ? s : null; } return this.sbSess; }
  async sbToken(force) {
    const s = this.sbSession();
    if (!force && s && s.access && s.exp - 60 > Date.now() / 1000) return s.access;
    if (this.sbPend) return this.sbPend;
    this.sbPend = (async () => {
      const call = (path, body) => fetch(SB_URL + "/auth/v1/" + path, { method: "POST", headers: { apikey: SB_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      let r = null;
      if (s && s.refresh) {
        r = await call("token?grant_type=refresh_token", { refresh_token: s.refresh });
        if (r.status === 429 || r.status >= 500) throw new Error(sbErr(null, r.status));
      }
      if (!r || !r.ok) r = await call("signup", { data: {} });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.access_token) throw new Error(sbErr(d, r.status));
      this.sbSess = { access: d.access_token, refresh: d.refresh_token, exp: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600), uid: (d.user && d.user.id) || (s && s.uid) || "" };
      BdApi.Data.save(NAME, "sb", this.sbSess);
      return this.sbSess.access;
    })().finally(() => { this.sbPend = null; });
    return this.sbPend;
  }
  async sb(path, o) {
    o = o || {};
    if (!this.sbOn()) throw new Error("Community isn't connected yet.");
    const go = async (force) => {
      const h = { apikey: SB_KEY };
      const tok = o.auth ? await this.sbToken(force) : (SB_KEY.startsWith("eyJ") ? SB_KEY : "");
      if (tok) h.Authorization = "Bearer " + tok;
      if (o.body !== undefined) h["Content-Type"] = "application/json";
      if (o.prefer) h.Prefer = o.prefer;
      return fetch(SB_URL + "/rest/v1/" + path, { method: o.method || "GET", headers: h, body: o.body === undefined ? undefined : JSON.stringify(o.body) });
    };
    let r = await go(false);
    if (r.status === 401 && o.auth) r = await go(true);
    const txt = await r.text();
    let d = null;
    try { d = txt ? JSON.parse(txt) : null; } catch {}
    if (!r.ok) throw new Error(sbErr(d, r.status));
    return d;
  }
  async comList(force) {
    if (!force && this.com && Date.now() - this.comAt < 60000) return this.com;
    const auth = !!this.sbSession();
    const [rows, liked, admin] = await Promise.all([
      this.sb(`themes?select=${COLS}&order=likes.desc,created_at.desc&limit=500`, { auth }),
      auth ? this.sb("theme_likes?select=theme_id", { auth }).catch(() => []) : [],
      auth ? this.sb("rpc/opsex_is_admin", { method: "POST", auth, body: {} }).catch(() => false) : false
    ]);
    this.com = Array.isArray(rows) ? rows.filter((t) => t && UUID.test(t.id)) : [];
    this.comLiked = new Set((liked || []).map((x) => x.theme_id));
    this.comAdmin = admin === true;
    this.comAt = Date.now();
    return this.com;
  }
  async comCss(t) {
    if (typeof t.css === "string") return t.css;
    const d = await this.sb(`themes?id=eq.${t.id}&select=css`, { auth: !!this.sbSession() });
    if (!d || !d[0]) throw new Error("That theme was removed.");
    return (t.css = d[0].css);
  }
  async comInstall(t) {
    const css = await this.comCss(t);
    if (!/[{@]/.test(css)) throw new Error("That theme has no CSS.");
    const item = await this.install({ com: t.id, id: "c-" + t.id, name: t.name, type: "theme", author: t.author_name, thumbnail_url: t.preview_url, content: css, updated_at: t.updated_at });
    item.com = t.id;
    item.version = t.version;
    this.saveInstalled();
    this.sb("rpc/count_download", { method: "POST", auth: true, body: { t: t.id } })
      .then((n) => { if (typeof n === "number" && n !== t.downloads) { t.downloads = n; this.refresh(); } }).catch(() => {});
    return item;
  }
  async comLike(t) {
    const d = await this.sb("rpc/toggle_like", { method: "POST", auth: true, body: { t: t.id } });
    if (!d) return;
    t.likes = d.likes;
    if (d.liked) this.comLiked.add(t.id); else this.comLiked.delete(t.id);
  }
  async comSave(f, id) {
    const body = { name: f.name, description: f.description, tags: f.tags, css: f.css, preview_url: f.preview_url, source_url: f.source_url, author_name: f.author_name, version: f.version };
    let d;
    if (id) d = await this.sb(`themes?id=eq.${id}&select=${COLS}`, { method: "PATCH", auth: true, body, prefer: "return=representation" });
    else d = await this.sb(`themes?select=${COLS}`, { method: "POST", auth: true, body: { ...body, author_discord: f.author_discord }, prefer: "return=representation" });
    const row = Array.isArray(d) ? d[0] : d;
    if (!row || !row.id) throw new Error(id ? "You can only edit your own themes." : "Publishing failed.");
    row.css = f.css;
    if (this.com) { const at = this.com.findIndex((x) => x.id === row.id); if (at >= 0) this.com[at] = row; else this.com.unshift(row); }
    return row;
  }
  async comDelete(t) {
    const d = await this.sb(`themes?id=eq.${t.id}&select=id`, { method: "DELETE", auth: true, prefer: "return=representation" });
    if (!Array.isArray(d) || !d.length) throw new Error("You can't delete that theme.");
    if (this.com) this.com = this.com.filter((x) => x.id !== t.id);
  }
  async comReport(t) { await this.sb("rpc/report_theme", { method: "POST", auth: true, body: { t: t.id } }); }
  async comUpload(file) {
    if (!/^image\/(png|jpe?g|gif|webp)$/i.test(file.type)) throw new Error("Use a PNG, JPG, GIF or WEBP.");
    if (file.size > 20 * 1024 * 1024) throw new Error("Image is over 20 MB.");
    let first = null;
    if (file.size <= 5 * 1024 * 1024) {
      try { return await this.sbUpload(file); } catch (e) { first = e; }
    }
    try { return await this.catboxUpload(file); } catch (e) { throw first || e; }
  }
  async sbUpload(file) {
    const tok = await this.sbToken(false);
    const uid = (this.sbSession() || {}).uid;
    if (!uid) throw new Error("Upload failed: not signed in");
    const ext = { "image/png": "png", "image/jpeg": "jpg", "image/jpg": "jpg", "image/gif": "gif", "image/webp": "webp" }[file.type.toLowerCase()];
    const key = `${uid}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const r = await fetch(`${SB_URL}/storage/v1/object/previews/${key}`, { method: "POST", headers: { apikey: SB_KEY, Authorization: "Bearer " + tok, "Content-Type": file.type, "x-upsert": "false" }, body: file });
    if (!r.ok) { const t = await r.text().catch(() => ""); throw new Error("Upload failed: " + (t.slice(0, 80) || r.status)); }
    const u = `${SB_URL}/storage/v1/object/public/previews/${key}`;
    if (!SBIMG.test(u)) throw new Error("Upload failed: bad link");
    return u;
  }
  async catboxUpload(file) {
    const fd = new FormData();
    fd.append("reqtype", "fileupload");
    fd.append("fileToUpload", file);
    const r = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: fd });
    const u = (await r.text()).trim();
    if (!CATBOX.test(u)) throw new Error("Upload failed: " + (u.slice(0, 80) || r.status));
    return u;
  }
  me() {
    try {
      const u = BdApi.Webpack.getStore("UserStore").getCurrentUser();
      return { name: String(u.globalName || u.global_name || u.username || "").slice(0, 40), id: String(u.id || "") };
    } catch { return { name: "", id: "" }; }
  }

  saveFile(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type: type || "text/plain" }));
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  exportClasses() {
    const idx = classIndex();
    if (!idx || !idx.mods.length) throw new Error("Couldn't read Discord's class names yet. Wait a few seconds and try again.");
    const page = [...new Set([...document.querySelectorAll("[class]")].flatMap((e) => [...e.classList]))].filter((c) => /_/.test(c));
    this.saveFile("discord-classes.json", JSON.stringify({ at: new Date().toISOString(), groups: idx.mods, page }), "application/json");
    return idx.tokens.size;
  }
  colorOf(str) {
    const c = this.cvs || (this.cvs = document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
    if (!str || str === "transparent") return null;
    c.clearRect(0, 0, 1, 1);
    c.fillStyle = "#000"; c.fillStyle = str;
    c.fillRect(0, 0, 1, 1);
    const d = c.getImageData(0, 0, 1, 1).data;
    return d[3] < 128 ? null : [d[0], d[1], d[2]];
  }
  measure() {
    const vw = innerWidth, vh = innerHeight;
    const shows = (e) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) return false;
      const top = document.elementFromPoint(Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), Math.min(vh - 1, Math.max(0, r.top + r.height / 2)));
      return !!top && (e.contains(top) || top.contains(e));
    };
    const nav = document.querySelector('[data-list-id="guildsnav"]');
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const bgOf = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.backgroundImage !== "none") return "img"; const c = this.colorOf(cs.backgroundColor); if (c) return c; } return this.colorOf(getComputedStyle(document.body).backgroundColor) || [30, 31, 34]; };
    let checked = 0;
    const low = [];
    const walker = document.createTreeWalker(document.getElementById("app-mount") || document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n && checked < 160; n = walker.nextNode()) {
      const t = n.textContent.trim();
      if (t.length < 2) continue;
      const e = n.parentElement;
      if (!e || e.closest(".nsx-overlay")) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 6 || r.height < 6 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      const cs = getComputedStyle(e);
      if (cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.1) continue;
      const fg = this.colorOf(cs.color), bg = bgOf(e);
      checked++;
      if (!fg || bg === "img") continue;
      const a = lum(fg), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 1.6) low.push(t.slice(0, 18));
    }
    return {
      servers: nav ? shows(nav.querySelector('[data-list-item-id^="guildsnav___"]')) : null,
      chat: shows(document.querySelector('[class*="chatContent"], main')),
      sidebar: shows(document.querySelector('nav[class*="privateChannels"], [class*="sidebarList"]')),
      overflow: document.documentElement.scrollWidth > vw + 2 || document.body.scrollWidth > vw + 2,
      textChecked: checked,
      lowText: low
    };
  }
  healthOf(t) {
    const k = String(t.id);
    const l = this.health && this.health[k];
    if (l) return l;
    return this.remoteHealth && this.remoteHealth.get(k) || null;
  }
  isBroken(t) { const h = this.healthOf(t); return !!(h && h.bad) && t.type !== "snippet"; }
  async loadRemoteHealth() {
    if (!this.sbOn()) return;
    try {
      const rows = await this.sb("theme_status?select=theme_key,bad,why,checked_at&limit=10000");
      this.remoteHealth = new Map((rows || []).map((r) => [r.theme_key, { bad: r.bad, why: r.why, at: Date.parse(r.checked_at) || 0 }]));
    } catch {}
  }
  async pushHealth(entries) {
    if (!entries.length || !this.sbOn()) return;
    if (this.comAdmin === undefined) { try { this.comAdmin = (await this.sb("rpc/opsex_is_admin", { method: "POST", auth: true, body: {} })) === true; } catch { this.comAdmin = false; } }
    if (!this.comAdmin) return;
    try { await this.sb("theme_status", { method: "POST", auth: true, prefer: "resolution=merge-duplicates,return=minimal", body: entries.map(([k, v]) => ({ theme_key: k, bad: v.bad, why: v.why.slice(0, 200), checked_at: new Date(v.at).toISOString() })) }); } catch (e) { this.pushErr = String((e && e.message) || e).slice(0, 100); }
  }
  async healthCheck(progress, stopped) {
    await this.fetchList(false);
    const fresh = Date.now() - 14 * 864e5;
    const pool = (this.list || []).filter((t) => t.type !== "snippet" && !((this.health[String(t.id)] || {}).at > fresh))
      .sort((a, b) => (b.likes || 0) + (Number(b.downloads) || 0) / 50 - (a.likes || 0) - (Number(a.downloads) || 0) / 50);
    const timeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("timed out")), ms))]);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const on = this.installed.filter((i) => i.enabled);
    for (const i of on) { this.tokens[i.id] = (this.tokens[i.id] || 0) + 1; BdApi.DOM.removeStyle(styleId(i.id)); }
    const overlays = [...document.querySelectorAll(".nsx-overlay")];
    for (const o of overlays) o.style.visibility = "hidden";
    document.body.classList.add("opx-theme-on");
    this.darkBase(true);
    await wait(500);
    const base = this.measure();
    const rows = [], pending = [];
    const verdict = (r) => {
      if (r.error) return [true, r.error];
      const why = [r.servers === false && base.servers ? "servers hidden" : "", r.chat === false && base.chat ? "chat hidden" : "", r.sidebar === false && base.sidebar ? "sidebar hidden" : "", r.overflow && !base.overflow ? "too wide" : "", r.lowText.length >= 6 ? r.lowText.length + " unreadable texts" : ""].filter(Boolean);
      return [why.length > 0, why.join(", ")];
    };
    try {
      for (let n = 0; n < pool.length && !stopped(); n++) {
        const t = pool[n];
        progress && progress(n, pool.length, t.name);
        const row = { name: t.name, id: String(t.id), src: t.src || "eq" };
        try {
          const css = await timeout(this.cssOf(t), 20000);
          if (!css || !/[{@]/.test(css)) throw new Error("no CSS");
          let full = css;
          try { full = await timeout(inlineImports(css), 25000); } catch {}
          const item = { id: "health", fixOld: isOldTheme(full) };
          item.fixCls = !!needsClassFix(full);
          BdApi.DOM.addStyle(styleId("health"), finalCss(full, item));
          await wait(900);
          Object.assign(row, this.measure(), { cls: item.clsStat || null });
        } catch (e) { row.error = "download failed: " + String((e && e.message) || e).slice(0, 80); }
        BdApi.DOM.removeStyle(styleId("health"));
        const [bad, why] = verdict(row);
        row.bad = bad; row.why = why;
        this.health[row.id] = { bad, why, at: Date.now() };
        pending.push([row.id, this.health[row.id]]);
        rows.push(row);
        if (pending.length >= 20) { BdApi.Data.save(NAME, "health", this.health); await this.pushHealth(pending.splice(0)); }
      }
    } finally {
      BdApi.DOM.removeStyle(styleId("health"));
      BdApi.Data.save(NAME, "health", this.health);
      await this.pushHealth(pending.splice(0));
      for (const o of overlays) o.style.visibility = "";
      for (const i of on) this.apply(i);
      this.syncMode();
      this.featured = null;
    }
    const bad = rows.filter((r) => r.bad);
    const txt = [`OpsexCord theme health check  ${new Date().toISOString()}  window ${innerWidth}x${innerHeight}`,
      `${rows.length} checked this run, ${bad.length} broken (hidden from Browse)${this.comAdmin ? ", shared with everyone" : ""}${this.pushErr ? ", upload failed: " + this.pushErr : ""}`,
      `${pool.length - rows.length} left${stopped() ? " (stopped, run again to continue)" : ""}`, "",
      ...rows.map((r) => `${r.bad ? "BAD" : "OK "} ${r.name} [${r.src} ${r.id}] ${r.why || "looks OK"}${r.cls ? `  classes: ${r.cls.mapped} fixed / ${r.cls.left} unknown` : ""}${r.lowText && r.lowText.length ? "  unreadable: " + r.lowText.slice(0, 4).join(" | ") : ""}`),
      "", "JSON:", JSON.stringify({ base, rows })].join("\n");
    return { txt, rows };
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
      const badge = h("span", { class: "opx-badge" }, t.type === "snippet" ? "snippet" : t.src === "bd" ? "BetterDiscord" : "theme");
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
      let list = this.list || [];
      let rows;
      const list0 = list;
      list = list0.filter((t) => !this.isBroken(t));
      if (q) {
        const want = ui.chip === "snippets" ? (t) => t.type === "snippet" : ui.chip === "themes" ? (t) => t.type !== "snippet" : ui.chip === "bd" ? (t) => t.src === "bd" : () => true;
        rows = list.filter((t) => want(t) && [t.name, t.description, (t.tags || []).join(" "), authorOf(t)]
          .some((v) => typeof v === "string" && v.toLowerCase().includes(q)));
      } else if (ui.chip === "featured") rows = this.featuredSet().slice();
      else if (ui.chip === "snippets") rows = list.filter((t) => t.type === "snippet");
      else if (ui.chip === "bd") rows = list.filter((t) => t.src === "bd");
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
        : featured ? `The ${rows.length} most liked themes`
        : ui.chip === "bd" ? (rows.length ? `${rows.length} themes from the BetterDiscord store` : `BetterDiscord store unavailable${this.bdError ? " (" + this.bdError + ")" : ""}`)
        : (ui.chip === "all" ? `All ${rows.length} themes and snippets` : `${rows.length} ${ui.chip === "snippets" ? "snippets" : "themes"}`);
      const hiddenN = (this.list || []).filter((t) => this.isBroken(t)).length;
      parts.push(h("div", { class: "opx-sub" }, label + (hiddenN ? ` \u00b7 ${hiddenN} broken hidden` : "")));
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
    const drawChips = () => chipBox.replaceChildren(...[["all", "Everything"], ["featured", "\u2605 Top 50"], ["themes", "Themes"], ["bd", "BetterDiscord"], ["snippets", "Snippets"]].map(([id, l]) =>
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
        h("div", { class: "opx-bar", style: "margin-top:12px" },
          h("button", { class: "opx-btn danger sm", onclick: () => { this.turnAllOff(); this.refresh(); } }, "Turn all themes off"),
          (() => {
            const exp = h("button", { class: "opx-btn alt sm" }, "Export Discord classes");
            exp.addEventListener("click", guard(exp, async () => { const n = this.exportClasses(); this.toast(`Saved ${n} class names`, "success"); }));
            const hc = h("button", { class: "opx-btn alt sm" }, "Theme health check");
            let stop = false, running = false;
            hc.addEventListener("click", async () => {
              if (running) { stop = true; hc.textContent = "Stopping\u2026"; return; }
              running = true; stop = false;
              diag.style.display = ""; diag.textContent = "Starting\u2026 Discord will flicker while each theme is tried. Click the button again to stop.";
              try {
                const res = await this.healthCheck((n, all, name) => { hc.textContent = `Stop (${n + 1}/${all})`; diag.textContent = `Testing ${name}\u2026`; }, () => stop);
                diag.textContent = res.txt.split("\nJSON:")[0];
                if (res.rows.length) this.saveFile("theme-health.txt", res.txt);
              } catch (e) { this.toast("Health check: " + String((e && e.message) || e).slice(0, 120), "error"); }
              running = false; hc.textContent = "Theme health check";
              this.refresh();
            });
            queueMicrotask(() => btn.after(exp, hc));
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
        paused ? h("div", { class: "opx-err", style: "margin-bottom:12px;background:rgba(255,190,60,.09);border-color:rgba(255,190,60,.3);color:#ffd68a" }, "A theme is on, so your background image is paused. Turn the theme off in Installed to get it back.") : null,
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

    const cui = ui.com || (ui.com = { mode: "list", id: "", chip: "all", sort: "popular", q: "" });
    const community = h("div", {});
    const comCards = new Map();
    const owned = (t) => { const s = this.sbSession(); return !!(s && s.uid && t.owner === s.uid); };
    const findCom = (id) => (this.com || []).find((t) => t.id === id);
    const dlLabel = (t, big) => {
      const have = this.installed.find((i) => i.id === "c-" + t.id);
      return { text: have ? (have.enabled ? "Enabled ✓" : "Enable") : big ? "Download Theme" : "Download", cls: have ? (have.enabled ? " ok" : " alt") : "" };
    };
    const dlBtn = (t, big) => {
      const b = h("button", { class: "opx-btn" + (big ? " opx-big" : " sm") });
      const sync = () => { const l = dlLabel(t, big); b.textContent = l.text; b.className = "opx-btn" + (big ? " opx-big" : " sm") + l.cls; };
      b.addEventListener("click", (e) => { e.stopPropagation(); });
      b.addEventListener("click", guard(b, async () => {
        const have = this.installed.find((i) => i.id === "c-" + t.id);
        if (have) { this.toggle(have.id); this.toast(`${have.enabled ? "Enabled" : "Disabled"} ${t.name}`); }
        else { const it = await this.comInstall(t); this.toast(`Installed ${t.name}` + (it.switchedOff && it.switchedOff.length ? ` (turned off ${it.switchedOff.join(", ")})` : ""), "success"); }
        this.refresh();
      }));
      sync();
      return [b, sync];
    };
    const comCard = (t, idx) => {
      const art = imgBox(t.name, t.preview_url);
      if (t.hidden) art.append(h("span", { class: "opx-badge opx-hid" }, "Hidden"));
      const [btn, sync] = dlBtn(t, false);
      comCards.set(t.id, sync);
      return h("div", { class: "opx-card", style: `animation-delay:${Math.min(idx, 14) * 22}ms`, onclick: () => { cui.mode = "detail"; cui.id = t.id; renderCom(); } },
        art,
        h("div", { class: "opx-body" },
          h("div", { class: "opx-name" }, t.name),
          h("div", { class: "opx-by" }, "by " + t.author_name),
          h("div", { class: "opx-desc" }, t.description || ""),
          t.tags && t.tags.length ? h("div", { class: "opx-tags" }, t.tags.map((x) => h("span", { class: "opx-tag" }, x))) : null),
        h("div", { class: "opx-foot" },
          h("span", { class: "opx-stat" }, "♥ " + compact(t.likes || 0)),
          h("span", { class: "opx-stat" }, "↓ " + compact(t.downloads || 0)),
          btn));
    };

    const cstat = { loading: false, error: "" };
    const comLoad = async (force) => {
      cstat.error = ""; cstat.loading = !this.com || force; if (cui.mode === "list") renderCom();
      try { await this.comList(force); } catch (e) { cstat.error = String((e && e.message) || e).slice(0, 160); }
      cstat.loading = false; renderCom();
    };

    const comRows = () => {
      const q = cui.q.trim().toLowerCase();
      let rows = (this.com || []).slice();
      if (cui.chip === "mine") rows = rows.filter(owned);
      else if (cui.chip === "liked") rows = rows.filter((t) => this.comLiked && this.comLiked.has(t.id));
      else if (cui.chip === "installed") rows = rows.filter((t) => this.installed.some((i) => i.id === "c-" + t.id));
      if (q) rows = rows.filter((t) => [t.name, t.description, t.author_name, (t.tags || []).join(" ")].some((v) => String(v || "").toLowerCase().includes(q)));
      const when = (t) => Date.parse(t.created_at) || 0;
      rows.sort(cui.sort === "newest" ? (a, b) => when(b) - when(a) : cui.sort === "downloads" ? (a, b) => (b.downloads || 0) - (a.downloads || 0) : (a, b) => (b.likes || 0) - (a.likes || 0) || when(b) - when(a));
      return rows;
    };

    const comGrid = h("div", {});
    const drawComGrid = () => {
      comCards.clear();
      if (cstat.loading) return comGrid.replaceChildren(h("div", { class: "opx-grid" }, Array.from({ length: 6 }, () => h("div", { class: "opx-skel" }))));
      if (cstat.error && !this.com) return comGrid.replaceChildren(h("div", { class: "opx-err" }, h("div", {}, cstat.error), h("button", { class: "opx-btn sm", onclick: () => comLoad(true) }, "Try again")));
      const rows = comRows();
      comGrid.replaceChildren(rows.length
        ? h("div", { class: "opx-grid opx-cgrid" }, rows.map(comCard))
        : h("div", { class: "opx-empty" }, cui.chip === "mine" && !cui.q ? "You haven't published anything yet." : "Nothing here yet."));
    };

    const renderList = () => {
      const search = h("input", { class: "opx-in grow", type: "text", placeholder: "Search community themes…", value: cui.q });
      search.addEventListener("input", () => { cui.q = search.value; drawComGrid(); });
      const sort = h("select", { class: "opx-in" }, h("option", { value: "popular" }, "Most liked"), h("option", { value: "newest" }, "Newest"), h("option", { value: "downloads" }, "Most downloaded"));
      sort.value = cui.sort;
      sort.addEventListener("change", () => { cui.sort = sort.value; drawComGrid(); });
      const chips = h("div", { class: "opx-chips" });
      const drawChips = () => chips.replaceChildren(...[["all", "All"], ["installed", "Installed"], ["liked", "Liked"], ["mine", "My themes"]].map(([id, l]) =>
        h("button", { class: "opx-chip" + (cui.chip === id ? " on" : ""), onclick: () => { cui.chip = id; drawChips(); drawComGrid(); } }, l)));
      drawChips();
      const reload = h("button", { class: "opx-btn alt", title: "Refresh" }, "↻");
      reload.addEventListener("click", guard(reload, () => comLoad(true)));
      community.replaceChildren(
        h("div", { class: "opx-bar" }, search, sort, reload, h("button", { class: "opx-btn", onclick: () => { cui.mode = "publish"; cui.id = ""; renderCom(); } }, "+ Publish")),
        h("div", { class: "opx-bar" }, chips),
        comGrid);
      drawComGrid();
    };

    const renderDetail = () => {
      const t = findCom(cui.id);
      const back = h("button", { class: "opx-back", onclick: () => { cui.mode = "list"; renderCom(); } }, "← Community");
      if (!t) return community.replaceChildren(back, h("div", { class: "opx-empty" }, "That theme isn't available anymore."));
      const [dl] = dlBtn(t, true);
      const likeBtn = h("button", { class: "opx-btn alt opx-big" });
      const statLikes = h("b", {}, compact(t.likes || 0));
      const statDl = h("b", {}, compact(t.downloads || 0));
      const syncLike = () => {
        const on = !!(this.comLiked && this.comLiked.has(t.id));
        likeBtn.className = "opx-btn opx-big " + (on ? "liked" : "alt");
        likeBtn.textContent = (on ? "♥ Liked" : "♡ Like Theme") + " · " + compact(t.likes || 0);
        statLikes.textContent = (t.likes || 0).toLocaleString();
        statDl.textContent = (t.downloads || 0).toLocaleString();
      };
      likeBtn.addEventListener("click", guard(likeBtn, async () => { await this.comLike(t); syncLike(); }));
      syncLike();
      comCards.set(t.id, () => { syncLike(); const l = dlLabel(t, true); dl.textContent = l.text; dl.className = "opx-btn opx-big" + l.cls; });

      const code = h("pre", { class: "opx-code" }, "Loading…");
      const copy = h("button", { class: "opx-btn alt sm", disabled: true }, "Copy Code");
      copy.addEventListener("click", guard(copy, async () => { await navigator.clipboard.writeText(t.css || ""); copy.textContent = "Copied ✓"; setTimeout(() => { copy.textContent = "Copy Code"; }, 1500); }));
      this.comCss(t).then((css) => {
        code.textContent = css.length > 200000 ? css.slice(0, 200000) + "\n\n…" : css;
        copy.disabled = false;
      }, (e) => { code.textContent = String((e && e.message) || e); });

      const mine = owned(t);
      const side = h("div", { class: "opx-dside" },
        dl,
        t.source_url && GH.test(t.source_url) ? h("button", { class: "opx-btn alt opx-big", onclick: () => window.open(t.source_url, "_blank") }, "View on GitHub") : null,
        likeBtn,
        h("div", { class: "opx-box" },
          h("h4", {}, "Statistics"),
          h("div", { class: "opx-srow" }, "Downloads", statDl),
          h("div", { class: "opx-srow" }, "Likes", statLikes),
          h("div", { class: "opx-srow" }, "Created", h("b", {}, day(t.created_at))),
          Date.parse(t.updated_at) - Date.parse(t.created_at) > 60000 ? h("div", { class: "opx-srow" }, "Updated", h("b", {}, day(t.updated_at))) : null,
          h("div", { class: "opx-srow" }, "Version", h("b", {}, t.version || "1.0.0"))),
        mine ? h("button", { class: "opx-btn alt", onclick: () => { cui.mode = "publish"; renderCom(); } }, "Edit") : null,
        mine || this.comAdmin ? (() => {
          const b = h("button", { class: "opx-btn danger" }, "Delete");
          let armed = false;
          b.addEventListener("click", guard(b, async () => {
            if (!armed) { armed = true; b.textContent = "Click again to delete"; setTimeout(() => { armed = false; b.textContent = "Delete"; }, 3000); return; }
            await this.comDelete(t);
            this.toast(`Deleted ${t.name}`, "success");
            cui.mode = "list"; renderCom();
          }));
          return b;
        })() : null,
        !mine ? (() => {
          const b = h("button", { class: "opx-btn ghost sm" }, "Report");
          b.addEventListener("click", guard(b, async () => { await this.comReport(t); b.textContent = "Reported"; b.disabled = true; }));
          return b;
        })() : null);

      community.replaceChildren(back,
        h("div", { class: "opx-det" },
          h("div", { class: "opx-dmain" },
            h("div", {},
              h("h1", { class: "opx-dtitle" }, t.name),
              h("div", { class: "opx-dby" }, "by " + t.author_name + (t.hidden ? " · hidden" : ""))),
            t.description ? h("div", { class: "opx-ddesc" }, t.description) : null,
            t.tags && t.tags.length ? h("div", { class: "opx-tags", style: "margin:0" }, t.tags.map((x) => h("span", { class: "opx-tag" }, x))) : null,
            imgBox(t.name, t.preview_url, "opx-imgwrap opx-dshot"),
            h("div", { class: "opx-box" }, h("h4", {}, "Source Code", copy), code)),
          side));
    };

    const renderPublish = () => {
      const edit = cui.id ? findCom(cui.id) : null;
      const me = this.me();
      const f = {
        name: edit ? edit.name : "", description: edit ? edit.description : "", tags: edit ? (edit.tags || []).join(", ") : "",
        version: edit ? edit.version : "1.0.0", source_url: edit ? edit.source_url : "", preview_url: edit ? edit.preview_url : "",
        author_name: edit ? edit.author_name : me.name, css: edit && typeof edit.css === "string" ? edit.css : ""
      };
      const field = (label, ctrl, hint) => h("div", { class: "opx-f" }, h("div", { class: "opx-fl" }, label, hint || null), ctrl);
      const inp = (key, ph, max) => { const e = h("input", { class: "opx-in", type: "text", value: f[key], placeholder: ph || "", maxlength: max || 200, spellcheck: "false" }); e.addEventListener("input", () => { f[key] = e.value; }); return e; };
      const desc = h("textarea", { class: "opx-in", maxlength: 600, placeholder: "What it looks like, what it changes" });
      desc.value = f.description;
      const count = h("span", {}, `${f.description.length}/600`);
      desc.addEventListener("input", () => { f.description = desc.value; count.textContent = `${desc.value.length}/600`; });
      const css = h("textarea", { class: "opx-in mono", spellcheck: "false", placeholder: ":root { --background-primary: #000; }" });
      css.value = f.css;
      css.addEventListener("input", () => { f.css = css.value; });
      if (edit && !f.css) this.comCss(edit).then((c) => { if (!css.value) { css.value = c; f.css = c; } }).catch(() => {});

      const shot = h("div", { class: "opx-pshot", title: "Upload preview" }, "Click to upload a screenshot");
      const paint = () => {
        const u = f.preview_url;
        shot.classList.toggle("has", !!u);
        shot.style.backgroundImage = "";
        shot.textContent = u ? "" : "Click to upload a screenshot";
        if (u) thumbs.load(u).then((src) => { if (src && f.preview_url === u) shot.style.backgroundImage = `url("${src}")`; });
      };
      const pick = h("input", { type: "file", accept: "image/png,image/jpeg,image/gif,image/webp", style: "display:none" });
      pick.addEventListener("change", async () => {
        const file = pick.files && pick.files[0];
        pick.value = "";
        if (!file) return;
        shot.textContent = "Uploading…"; shot.classList.remove("has"); shot.style.backgroundImage = "";
        try { f.preview_url = await this.comUpload(file); } catch (e) { this.toast(String((e && e.message) || e), "error"); }
        paint();
      });
      shot.addEventListener("click", () => pick.click());
      paint();

      const fromFile = h("input", { type: "file", accept: ".css,text/css", style: "display:none" });
      fromFile.addEventListener("change", async () => {
        const file = fromFile.files && fromFile.files[0];
        fromFile.value = "";
        if (!file) return;
        if (file.size > 1.5e6) return this.toast("That file is over 1.5 MB.", "error");
        css.value = f.css = await file.text();
        if (!f.name) { f.name = file.name.replace(/\.(theme\.)?css$/i, "").slice(0, 60); nameIn.value = f.name; }
      });
      const fromInst = h("select", { class: "opx-in" }, h("option", { value: "" }, "Use an installed theme…"),
        ...this.installed.map((i) => h("option", { value: String(i.id) }, i.name)));
      fromInst.addEventListener("change", async () => {
        const i = this.installed.find((x) => String(x.id) === fromInst.value);
        fromInst.value = "";
        if (!i) return;
        css.value = f.css = await this.loadCss(i);
        if (!f.name) { f.name = i.name.slice(0, 60); nameIn.value = f.name; }
      });
      const nameIn = inp("name", "My Theme", 60);
      const go = h("button", { class: "opx-btn" }, edit ? "Save changes" : "Publish");
      go.addEventListener("click", guard(go, async () => {
        const out = {
          name: f.name.trim(), description: f.description.trim(), author_name: f.author_name.trim(), version: f.version.trim() || "1.0.0",
          source_url: f.source_url.trim(), preview_url: f.preview_url, css: f.css.trim(), author_discord: /^\d{1,20}$/.test(me.id) ? me.id : "",
          tags: [...new Set(f.tags.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean))].slice(0, 6).map((x) => x.slice(0, 20))
        };
        if (out.name.length < 2) return this.toast("Give it a name.", "warning");
        if (!out.author_name) return this.toast("Add an author name.", "warning");
        if (out.css.length < 20 || !/[{@]/.test(out.css)) return this.toast("Paste the theme's CSS.", "warning");
        if (out.css.length > 1.5e6) return this.toast("CSS is over 1.5 MB.", "warning");
        if (out.source_url && !GH.test(out.source_url)) return this.toast("The source link has to be a GitHub link.", "warning");
        if (!out.preview_url) return this.toast("Upload a preview screenshot.", "warning");
        const row = await this.comSave(out, edit && edit.id);
        const inst = this.installed.find((i) => i.id === "c-" + row.id);
        if (inst) { inst.css = row.css; inst.name = row.name; inst.thumb = row.preview_url; inst.version = row.version; await this.storeCss(inst); this.saveInstalled(); if (inst.enabled) this.apply(inst); }
        this.toast(edit ? "Saved" : `Published ${row.name}`, "success");
        cui.mode = "detail"; cui.id = row.id; renderCom();
      }));

      community.replaceChildren(
        h("button", { class: "opx-back", onclick: () => { cui.mode = edit ? "detail" : "list"; renderCom(); } }, "← " + (edit ? edit.name : "Community")),
        h("div", { class: "opx-form" },
          h("div", { class: "opx-frow" }, field("Name", nameIn), field("Author", inp("author_name", "", 40))),
          field("Description", desc, count),
          h("div", { class: "opx-frow" }, field("Tags", inp("tags", "dark, glass, minimal"), h("span", {}, "comma separated, up to 6")), field("Version", inp("version", "1.0.0", 20))),
          field("GitHub link", inp("source_url", "https://github.com/…"), h("span", {}, "optional")),
          field("Preview", h("div", {}, shot, pick)),
          field("CSS", css, h("span", { style: "display:flex;gap:8px" },
            h("button", { class: "opx-btn alt sm", onclick: () => fromFile.click() }, "Load .css file"), fromInst, fromFile)),
          h("div", { class: "opx-bar" }, go)));
    };

    const renderCom = () => {
      if (!this.sbOn()) return community.replaceChildren(h("div", { class: "opx-empty" }, "Community isn't connected yet."));
      if (cui.mode === "detail") renderDetail();
      else if (cui.mode === "publish") renderPublish();
      else renderList();
      scroll.scrollTop = 0;
    };

    const seg = h("div", { class: "opx-seg" });
    const views = { browse, community, installed: installedBox, look: appearance };
    const drawView = () => {
      seg.replaceChildren(...[["browse", "Browse"], ["community", "Community"], ["installed", "Installed"], ["look", "Background & avatar"]].map(([id, l]) =>
        h("button", { class: ui.view === id ? "on" : "", onclick: () => { ui.view = id; drawView(); } }, l,
          id === "installed" && this.installed.length ? h("span", { class: "opx-pillnum" }, this.installed.length) : null)));
      scroll.replaceChildren(views[ui.view] || browse);
      if (ui.view === "installed") renderInstalled();
      if (ui.view === "look") renderAppearance();
      if (ui.view === "community") { renderCom(); if (this.sbOn()) comLoad(false); }
      scroll.scrollTop = 0;
    };

    this.refresh = () => {
      for (const fn of cards.values()) fn();
      for (const fn of comCards.values()) fn();
      if (ui.view === "installed") renderInstalled();
      drawView2();
    };
    const drawView2 = () => {
      const b = seg.children[2];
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