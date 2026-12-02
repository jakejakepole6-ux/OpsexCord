/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "WhoReacted";
const DEFAULTS = { max: 5, skipBig: 50 };
const CSS = `
.opx-wr{display:inline-flex;align-items:center;margin-left:4px;}
.opx-wr img{width:16px;height:16px;border-radius:50%;margin-left:-4px;box-shadow:0 0 0 2px var(--background-base-lower,#1e1f22);background:#2b2d31;}
.opx-wr img:first-child{margin-left:0;}
.opx-wr span{font-size:11px;margin-left:3px;opacity:.75;}
`;

function reactionInfo(el) {
  const fk = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
  let f = fk && el[fk];
  for (let i = 0; f && i < 25; i++, f = f.return) {
    const p = f.memoizedProps;
    if (p && p.message && p.emoji && p.message.id) {
      return { channelId: p.message.channel_id || p.message.getChannelId?.(), messageId: p.message.id, emoji: p.emoji,
        count: p.count, type: p.type === 1 || p.isBurst || p.burst ? 1 : 0 };
    }
  }
  return null;
}
const avatarOf = (u) => {
  if (u.avatar) return `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.webp?size=32`;
  let n = 0;
  try { n = Number((BigInt(u.id) >> 22n) % 6n); } catch {}
  return `https://cdn.discordapp.com/embed/avatars/${n}.png`;
};

const ownNode = (n) => { const c = typeof n.className === "string" ? n.className : ""; return /(^|\s)(opx-|ns-)/.test(c) || /^(opx-|ns-)/.test(n.id || ""); };
const touched = (recs, sel) => {
  for (const r of recs) for (const n of (r.target.isContentEditable ? [] : r.addedNodes)) {
    if (n.nodeType !== 1 || ownNode(n)) continue;
    if (n.matches(sel) || n.querySelector(sel) || n.closest(sel)) return true;
  }
  return false;
};

module.exports = class WhoReacted {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"));
    this.cache = new Map();
    this.queue = [];
    this.busy = false;
    this.waitUntil = 0;
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  start() {
    const W = BdApi.Webpack;
    this.HTTP = W.getByKeys("getAPIBaseURL", "get") || W.getByKeys("get", "post", "put", "del");
    this.UserStore = W.getStore("UserStore");
    if (!this.HTTP) return BdApi.UI.showToast("Who Reacted: couldn't find Discord's request module.", { type: "error" });
    BdApi.DOM.addStyle(NAME, CSS);
    this.io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) this.want(e.target); }, { rootMargin: "200px" });
    this.seen = new WeakSet();
    this.mo = new MutationObserver((recs) => { if (!this.t && touched(recs, '[class*="reaction"]')) this.t = setTimeout(() => { this.t = 0; this.scan(); }, 150); });
    this.mo.observe(document.body, { childList: true, subtree: true });
    this.scan();
  }
  stop() {
    try { this.mo.disconnect(); this.io.disconnect(); } catch {}
    clearTimeout(this.t);
    this.queue = [];
    for (const e of document.querySelectorAll(".opx-wr")) e.remove();
    BdApi.DOM.removeStyle(NAME);
  }

  scan() {
    for (const el of document.querySelectorAll('[class*="reactions_"] [class*="reaction_"]')) {
      if (!el.querySelector('[class*="reactionInner_"]') && !el.matches('[role="button"],button')) continue;
      if (!this.seen.has(el)) { this.seen.add(el); this.io.observe(el); }
      else if (!el.querySelector(".opx-wr")) this.want(el);
    }
  }
  key(r) { return `${r.messageId}|${r.emoji.id || r.emoji.name}|${r.type}`; }
  want(el) {
    const r = reactionInfo(el);
    if (!r || !r.channelId) return;
    if (r.count > this.s.skipBig) return;
    const hit = this.cache.get(this.key(r));
    if (hit && hit.count === r.count) return this.draw(el, hit.users, r.count);
    if (!this.queue.some((q) => q.el === el)) this.queue.push({ el, r });
    this.pump();
  }
  async pump() {
    if (this.busy || !this.queue.length) return;
    this.busy = true;
    while (this.queue.length) {
      const wait = this.waitUntil - Date.now();
      if (wait > 0) await new Promise((res) => setTimeout(res, wait));
      const { el, r } = this.queue.shift();
      if (!el.isConnected) continue;
      const k = this.key(r), hit = this.cache.get(k);
      if (hit && hit.count === r.count) { this.draw(el, hit.users, r.count); continue; }
      const emoji = r.emoji.id ? `${r.emoji.name}:${r.emoji.id}` : r.emoji.name;
      try {
        const res = await this.HTTP.get({ url: `/channels/${r.channelId}/messages/${r.messageId}/reactions/${encodeURIComponent(emoji)}`, query: { limit: this.s.max, type: r.type }, oldFormErrors: true });
        const users = Array.isArray(res && res.body) ? res.body : [];
        this.cache.set(k, { count: r.count, users });
        if (this.cache.size > 800) this.cache.delete(this.cache.keys().next().value);
        this.draw(el, users, r.count);
      } catch (e) {
        const after = e && (e.body && e.body.retry_after || e.retryAfter);
        this.waitUntil = Date.now() + (after ? after * 1000 + 250 : 4000);
        if (e && e.status === 429) this.queue.unshift({ el, r });
      }
      await new Promise((res) => setTimeout(res, 350));
    }
    this.busy = false;
  }
  draw(el, users, count) {
    const old = el.querySelector(".opx-wr");
    if (old) old.remove();
    if (!users.length) return;
    const box = document.createElement("span");
    box.className = "opx-wr";
    const names = [];
    for (const u of users.slice(0, this.s.max)) {
      const img = document.createElement("img");
      img.src = avatarOf(u); img.alt = ""; img.loading = "lazy"; img.draggable = false;
      const n = u.global_name || u.globalName || u.username || "";
      img.title = n; names.push(n);
      box.append(img);
    }
    if (count > users.length && users.length >= this.s.max) box.append(Object.assign(document.createElement("span"), { textContent: "+" + (count - this.s.max) }));
    box.title = names.join(", ") + (count > names.length ? ` and ${count - names.length} more` : "");
    (el.querySelector('[class*="reactionInner_"]') || el).append(box);
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "number", id: "max", name: "Avatars per reaction", note: "How many faces to show (1 to 10).", value: this.s.max },
        { type: "number", id: "skipBig", name: "Skip reactions bigger than", note: "Reactions with more people than this aren't looked up (saves requests).", value: this.s.skipBig }
      ],
      onChange: (cat, id, value) => {
        if (!(id in DEFAULTS)) return;
        const n = Math.round(Number(value));
        this.s[id] = id === "max" ? Math.min(10, Math.max(1, n || 5)) : Math.max(1, n || 50);
        this.save(); this.cache.clear();
        for (const e of document.querySelectorAll(".opx-wr")) e.remove();
        this.scan();
      }
    });
  }
};
module.exports.displayName = "Who Reacted";