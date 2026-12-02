/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "PlatformIndicators";
const DEFAULTS = { messages: true, memberList: true, dmList: true };
const COLORS = { online: "#23a55a", idle: "#f0b232", dnd: "#f23f43" };
const LABEL = { online: "Online", idle: "Idle", dnd: "Do Not Disturb" };
const ICONS = {
  desktop: "M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-6v2h3v2H7v-2h3v-2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 2v10h16V5H4z",
  mobile: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 2v14h10V4H7zm5 15a1 1 0 1 0 0 2 1 1 0 0 0 0-2z",
  web: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm6.9 6A8 8 0 0 0 15.4 4.6c.6 1 1 2.2 1.3 3.4h2.2zM12 4c-.8 1.1-1.5 2.5-1.9 4h3.8c-.4-1.5-1.1-2.9-1.9-4zM4.3 14h2.5c-.1-.7-.1-1.3-.1-2s0-1.3.1-2H4.3a8 8 0 0 0 0 4zm.8 2a8 8 0 0 0 3.5 3.4c-.6-1-1-2.2-1.3-3.4H5.1zm2.2-8c.3-1.2.7-2.4 1.3-3.4A8 8 0 0 0 5.1 8h2.2zM12 20c.8-1.1 1.5-2.5 1.9-4h-3.8c.4 1.5 1.1 2.9 1.9 4zm2.3-6c.1-.7.2-1.3.2-2s-.1-1.3-.2-2H9.7c-.1.7-.2 1.3-.2 2s.1 1.3.2 2h4.6zm1.1 5.4a8 8 0 0 0 3.5-3.4h-2.2c-.3 1.2-.7 2.4-1.3 3.4zM17.2 14h2.5a8 8 0 0 0 0-4h-2.5c.1.7.1 1.3.1 2s0 1.3-.1 2z",
  embedded: "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm3 3v2H5v2h2v2h2v-2h2v-2H9V9H7zm9 1a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm2.5 2.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"
};
const PLACE = { desktop: "Desktop", mobile: "Mobile", web: "Browser", embedded: "Console" };
const CSS = `
.opx-pi{display:inline-flex;align-items:center;gap:2px;margin-left:5px;vertical-align:middle;line-height:0;}
.opx-pi svg{width:15px;height:15px;flex:none;}
.opx-pi.sm svg{width:13px;height:13px;}
`;

function userIdFrom(el) {
  const fk = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
  let f = fk && el[fk];
  for (let i = 0; f && i < 30; i++, f = f.return) {
    const p = f.memoizedProps;
    if (!p) continue;
    const id = (p.user && p.user.id) || (p.message && p.message.author && p.message.author.id) || (p.author && p.author.id) || p.userId;
    if (typeof id === "string" && /^\d{15,21}$/.test(id)) return id;
  }
  return null;
}

const ownNode = (n) => { const c = typeof n.className === "string" ? n.className : ""; return /(^|\s)(opx-|ns-)/.test(c) || /^(opx-|ns-)/.test(n.id || ""); };
const touched = (recs, sel) => {
  for (const r of recs) for (const n of (r.target.isContentEditable ? [] : r.addedNodes)) {
    if (n.nodeType !== 1 || ownNode(n)) continue;
    if (n.matches(sel) || n.querySelector(sel) || n.closest(sel)) return true;
  }
  return false;
};

module.exports = class PlatformIndicators {
  constructor() { this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings")); }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  start() {
    const W = BdApi.Webpack;
    this.PresenceStore = W.getStore("PresenceStore");
    this.SessionsStore = W.getStore("SessionsStore");
    this.UserStore = W.getStore("UserStore");
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    BdApi.DOM.addStyle(NAME, CSS);
    this.run = () => { if (!this.t) this.t = setTimeout(() => { this.t = 0; this.paint(); }, 120); };
    const SEL = '[id^="message-username-"], [class*="member_"], [class*="privateChannels_"] [class*="channel_"], [class*="nameAndDecorators_"]';
    this.mo = new MutationObserver((recs) => { if (touched(recs, SEL)) this.run(); });
    this.mo.observe(document.body, { childList: true, subtree: true });
    this.onPresence = () => { this.force = true; this.run(); };
    try { for (const e of ["PRESENCE_UPDATES", "SESSIONS_REPLACE"]) this.Dispatcher.subscribe(e, this.onPresence); } catch {}
    this.paint();
  }
  stop() {
    try { this.mo.disconnect(); } catch {}
    clearTimeout(this.t);
    try { for (const e of ["PRESENCE_UPDATES", "SESSIONS_REPLACE"]) this.Dispatcher.unsubscribe(e, this.onPresence); } catch {}
    for (const e of document.querySelectorAll(".opx-pi")) e.remove();
    BdApi.DOM.removeStyle(NAME);
  }

  platforms(id) {
    if (!id) return {};
    if (id === this.UserStore.getCurrentUser()?.id && this.SessionsStore) {
      const out = {};
      try {
        for (const s of Object.values(this.SessionsStore.getSessions() || {})) {
          const c = s.clientInfo && s.clientInfo.client;
          if (c && c !== "unknown" && s.status !== "invisible") out[c] = s.status === "invisible" ? "online" : (s.status || "online");
        }
      } catch {}
      if (Object.keys(out).length) return out;
    }
    try { return (this.PresenceStore.getClientStatus && this.PresenceStore.getClientStatus(id)) || {}; } catch { return {}; }
  }
  badge(id, small) {
    const st = this.platforms(id);
    const keys = Object.keys(st).filter((k) => ICONS[k] && COLORS[st[k]]);
    if (!keys.length) return null;
    const box = document.createElement("span");
    box.className = "opx-pi" + (small ? " sm" : "");
    box.dataset.sig = id + ":" + keys.map((k) => k + st[k]).join(",");
    for (const k of keys) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      const t = document.createElementNS("http://www.w3.org/2000/svg", "title");
      t.textContent = PLACE[k] + ": " + LABEL[st[k]];
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", ICONS[k]); p.setAttribute("fill", COLORS[st[k]]);
      svg.append(t, p);
      box.append(svg);
    }
    return box;
  }
  mark(nameEl, id, small) {
    const next = nameEl.nextElementSibling;
    const have = next && next.classList.contains("opx-pi") ? next : null;
    const b = this.badge(id, small);
    if (have && b && have.dataset.sig === b.dataset.sig) return;
    if (have) have.remove();
    if (b) nameEl.after(b);
    nameEl.dataset.piDone = b ? "1" : "none";
  }
  paint() {
    const force = this.force; this.force = false;
    const done = (el) => !force && (el.dataset.piDone === "none" || (el.nextElementSibling && el.nextElementSibling.classList.contains("opx-pi")));
    if (this.s.messages) {
      for (const n of document.querySelectorAll('[id^="message-username-"] > [class*="username_"]')) {
        if (done(n)) continue;
        this.mark(n, userIdFrom(n), false);
      }
    }
    if (this.s.memberList) {
      for (const n of document.querySelectorAll('[class*="member_"] [class*="nameAndDecorators_"] [class*="name_"]')) {
        if (done(n)) continue;
        this.mark(n, userIdFrom(n.closest('[class*="member_"]') || n), true);
      }
    }
    if (this.s.dmList) {
      for (const n of document.querySelectorAll('[class*="privateChannels_"] [class*="channel_"] [class*="nameAndDecorators_"] [class*="name_"]')) {
        if (done(n)) continue;
        this.mark(n, userIdFrom(n.closest('[class*="channel_"]') || n), true);
      }
    }
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "switch", id: "messages", name: "In chat", note: "Next to names on messages.", value: this.s.messages },
        { type: "switch", id: "memberList", name: "In the member list", value: this.s.memberList },
        { type: "switch", id: "dmList", name: "In the DM list", value: this.s.dmList }
      ],
      onChange: (cat, id, value) => {
        if (!(id in DEFAULTS)) return;
        this.s[id] = value; this.save();
        for (const e of document.querySelectorAll(".opx-pi")) e.remove();
        for (const e of document.querySelectorAll("[data-pi-done]")) delete e.dataset.piDone;
        this.paint();
      }
    });
  }
};
module.exports.displayName = "Platform Indicators";