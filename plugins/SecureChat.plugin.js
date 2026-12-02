/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

function visibleBox() {
  for (const box of document.querySelectorAll('form [class*="channelTextArea"]')) {
    const r = box.getBoundingClientRect();
    if (r.width < 60 || r.height < 16 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
    const x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), y = Math.min(innerHeight - 2, Math.max(1, r.top + Math.min(r.height / 2, 22)));
    const hit = document.elementFromPoint(x, y);
    if (!hit) continue;
    const form = box.closest("form");
    if (box.contains(hit) || (form && form.contains(hit)) || hit.closest('[id^="opx-"],[class*="autocomplete"]')) return box;
  }
  return null;
}
function followBox(place, btnOf) {
  let raf = 0, watched = null, first = true;
  const kick = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; place();
      const b = btnOf();
      if (first && b && b.getClientRects().length) { first = false; requestAnimationFrame(() => b.setAttribute("data-glide", "")); }
    });
  };
  const ro = new ResizeObserver(kick);
  const watch = () => {
    const f = document.querySelector('form [class*="channelTextArea"]');
    if (f !== watched) { if (watched) ro.unobserve(watched); watched = f; if (f) ro.observe(f); kick(); }
  };
  addEventListener("resize", kick);
  const iv = setInterval(() => { watch(); kick(); }, 600);
  watch();
  return () => { ro.disconnect(); clearInterval(iv); removeEventListener("resize", kick); cancelAnimationFrame(raf); };
}
const motionCss = (id, shown) => `
#${id}[data-glide]{transition:top .34s cubic-bezier(.34,1.42,.64,1),left .26s cubic-bezier(.2,.9,.3,1),right .26s cubic-bezier(.2,.9,.3,1),background .15s,color .15s,border-color .15s,box-shadow .15s;will-change:top}
#${id}.${shown}{animation:${id}-in .26s cubic-bezier(.34,1.5,.64,1)}
@keyframes ${id}-in{from{opacity:0;transform:translateY(10px) scale(.82)}to{opacity:1;transform:none}}
`;

const NAME = "SecureChat";
const DEFAULTS = { enabled: true, hideKeyMessages: true };
const KEY_TAG = "OPXK1:";
const MSG_TAG = "OPXE1:";
const MAX_PLAIN = 1400;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (buf) => { let s = ""; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const KEY_RE = new RegExp(KEY_TAG + "([A-Za-z0-9+/=]{40,400})");
const MSG_RE = new RegExp(MSG_TAG + "([A-Za-z0-9+/=]{20,})");

const CSS = `
#opx-sc-btn{position:fixed;z-index:999;display:none;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;cursor:pointer;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);font-size:15px;transition:background .15s;}
#opx-sc-btn.on{display:flex;}
#opx-sc-btn:hover{background:rgba(255,255,255,.14);}
#opx-sc-btn.st-on{background:rgba(35,165,90,.25);border-color:rgba(35,165,90,.6);}
#opx-sc-btn.st-wait{background:rgba(240,178,50,.2);border-color:rgba(240,178,50,.55);}
#opx-sc-btn.st-warn{background:rgba(242,63,67,.25);border-color:rgba(242,63,67,.6);}
#opx-sc-pop{position:fixed;z-index:1000;display:none;width:300px;padding:14px;border-radius:12px;background:#17181d;border:1px solid rgba(255,255,255,.12);
  box-shadow:0 14px 40px rgba(0,0,0,.55);color:#e9eaf0;font:13px/1.4 "gg sans","Segoe UI",system-ui,sans-serif;}
#opx-sc-pop.on{display:block;}
#opx-sc-pop h3{margin:0 0 6px;font-size:14px;}
#opx-sc-pop p{margin:0 0 10px;color:#b0b2be;}
#opx-sc-pop .code{font:600 15px/1.5 ui-monospace,Consolas,monospace;letter-spacing:.06em;color:#fff;background:rgba(255,255,255,.06);padding:8px 10px;border-radius:8px;margin:0 0 10px;text-align:center;}
#opx-sc-pop button{all:unset;cursor:pointer;display:inline-block;padding:7px 12px;border-radius:8px;font-weight:600;margin:0 6px 6px 0;background:rgba(255,255,255,.09);}
#opx-sc-pop button.go{background:#23a55a;color:#fff;}
#opx-sc-pop button.bad{background:rgba(242,63,67,.2);color:#ff9a9c;}
.opx-sc-plain{white-space:pre-wrap;}
.opx-sc-tag{display:inline-block;margin-left:6px;font-size:11px;opacity:.7;cursor:default;user-select:none;}
.opx-sc-note{font-style:italic;opacity:.75;}
`;

const ownNode = (n) => { const c = typeof n.className === "string" ? n.className : ""; return /(^|\s)(opx-|ns-)/.test(c) || /^(opx-|ns-)/.test(n.id || ""); };
const touched = (recs, sel) => {
  for (const r of recs) for (const n of (r.target.isContentEditable ? [] : r.addedNodes)) {
    if (n.nodeType !== 1 || ownNode(n)) continue;
    if (n.matches(sel) || n.querySelector(sel) || n.closest(sel)) return true;
  }
  return false;
};

module.exports = class SecureChat {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"));
    this.peers = BdApi.Data.load(NAME, "peers") || {};
    this.chans = BdApi.Data.load(NAME, "channels") || {};
    this.keyCache = new Map();
    this.plain = new Map();
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  savePeers() { BdApi.Data.save(NAME, "peers", this.peers); }
  saveChans() { BdApi.Data.save(NAME, "channels", this.chans); }
  toast(m, t) { BdApi.UI.showToast(m, { type: t || "info" }); }

  async start() {
    const W = BdApi.Webpack;
    this.UserStore = W.getStore("UserStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.MessageStore = W.getStore("MessageStore");
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    this.MessageActions = W.getByKeys("sendMessage", "receiveMessage");
    BdApi.DOM.addStyle(NAME + "-motion", motionCss("opx-sc-btn", "on"));
    BdApi.DOM.addStyle(NAME, CSS);
    await this.loadMyKeys();
    this.patchSending();
    this.buildUi();
    this.mo = new MutationObserver((recs) => {
      if (!this.s.enabled || this.scanT) return;
      if (!this.dmPeer(this.SelectedChannelStore.getChannelId())) return;
      const hit = recs.some((r) => {
        if (r.type === "characterData") { const t = r.target.parentElement; return !!(t && t.closest('[id^="message-content-"]')); }
        return touched([r], '[id^="message-content-"]');
      });
      if (hit) this.scanT = setTimeout(() => { this.scanT = 0; this.scan(); }, 60);
    });
    this.mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    this.tick = setInterval(() => this.placeButton(), 1500);
    this.unfollow = followBox(() => this.placeButton(), () => this.btn);
    this.scan();
  }
  stop() {
    try { this.mo && this.mo.disconnect(); } catch {}
    clearInterval(this.tick); this.unfollow?.(); clearTimeout(this.scanT);
    BdApi.Patcher.unpatchAll(NAME);
    this.btn?.remove(); this.pop?.remove();
    document.removeEventListener("mousedown", this.outside, true);
    BdApi.DOM.removeStyle(NAME);
    BdApi.DOM.removeStyle(NAME + "-motion");
  }

  async loadMyKeys() {
    const saved = BdApi.Data.load(NAME, "me");
    try {
      if (saved && saved.priv && saved.pub) {
        this.myPriv = await crypto.subtle.importKey("jwk", saved.priv, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
        this.myPub = saved.pub;
        return;
      }
    } catch (e) { console.warn(NAME, "saved key unreadable, making a new one", e); }
    await this.newKeys();
  }
  async newKeys() {
    const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    const priv = await crypto.subtle.exportKey("jwk", kp.privateKey);
    const pub = b64(await crypto.subtle.exportKey("spki", kp.publicKey));
    BdApi.Data.save(NAME, "me", { priv, pub });
    this.myPriv = await crypto.subtle.importKey("jwk", priv, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
    this.myPub = pub;
    this.keyCache.clear();
  }
  me() { return this.UserStore.getCurrentUser()?.id; }
  dmPeer(channelId) {
    const c = this.ChannelStore.getChannel(channelId);
    if (!c || c.type !== 1) return null;
    const r = c.recipients || c.rawRecipients?.map((u) => u.id) || [];
    return r[0] && (typeof r[0] === "string" ? r[0] : r[0].id);
  }
  async sharedKey(peerId) {
    const p = this.peers[peerId];
    if (!p || !p.key) return null;
    const id = peerId + "|" + p.key;
    if (this.keyCache.has(id)) return this.keyCache.get(id);
    const pub = await crypto.subtle.importKey("spki", unb64(p.key), { name: "ECDH", namedCurve: "P-256" }, false, []);
    const bits = await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, this.myPriv, 256);
    const hk = await crypto.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
    const ids = [this.me(), peerId].sort().join(":");
    const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: enc.encode("OpsexCord-E2E-v1"), info: enc.encode(ids) },
      hk, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    this.keyCache.set(id, key);
    return key;
  }
  async encrypt(channelId, peerId, text) {
    const key = await this.sharedKey(peerId);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(channelId) }, key, enc.encode(text));
    const out = new Uint8Array(12 + ct.byteLength); out.set(iv); out.set(new Uint8Array(ct), 12);
    return "🔒 " + MSG_TAG + b64(out);
  }
  async decrypt(channelId, peerId, data) {
    const key = await this.sharedKey(peerId);
    if (!key) throw new Error("no key");
    const raw = unb64(data);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12), additionalData: enc.encode(channelId) }, key, raw.slice(12));
    return dec.decode(pt);
  }
  async safetyCode(peerId) {
    const p = this.peers[peerId];
    if (!p || !p.key) return "";
    const both = [this.myPub, p.key].sort().join("");
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(both)));
    const g = [];
    for (let i = 0; i < 12; i += 2) g.push(String(((h[i] << 8) | h[i + 1]) % 10000).padStart(4, "0"));
    return g.join(" ");
  }

  state(channelId) {
    const peer = this.dmPeer(channelId);
    if (!peer) return "none";
    const c = this.chans[channelId] || {};
    const p = this.peers[peer];
    if (p && p.pending) return "warn";
    if (!c.on) return "off";
    return p && p.key ? "on" : "wait";
  }
  sendKey(channelId) {
    this.chans[channelId] = Object.assign({}, this.chans[channelId], { sent: true });
    this.saveChans();
    const content = "🔑 OpsexCord encryption key. This chat is now end-to-end encrypted; OpsexCord is needed to read it.\n" + KEY_TAG + this.myPub;
    return this.MessageActions.sendMessage(channelId, { content, tts: false, invalidEmojis: [], validNonShortcutEmojis: [] });
  }
  turnOn(channelId) {
    this.chans[channelId] = Object.assign({}, this.chans[channelId], { on: true });
    this.saveChans();
    if (!this.chans[channelId].sent) this.sendKey(channelId);
    this.refreshUi();
  }
  turnOff(channelId) {
    this.chans[channelId] = Object.assign({}, this.chans[channelId], { on: false });
    this.saveChans();
    this.refreshUi();
  }
  gotKey(channelId, authorId, key) {
    if (!authorId || authorId === this.me() || this.dmPeer(channelId) !== authorId) return;
    const p = this.peers[authorId];
    if (p && p.key === key) return;
    this.scanSeen = new WeakMap();
    if (p && p.key && p.key !== key) {
      if (p.pending === key) return;
      p.pending = key;
      this.savePeers();
      this.toast("SecureChat: this person's encryption key CHANGED. Open the lock to check before trusting it.", "warning");
      this.refreshUi();
      return;
    }
    this.peers[authorId] = { key };
    this.savePeers();
    const c = this.chans[channelId] || {};
    this.chans[channelId] = Object.assign({}, c, { on: true });
    this.saveChans();
    if (!c.sent) this.sendKey(channelId);
    this.toast("🔒 Encrypted chat ready", "success");
    this.refreshUi();
  }
  acceptNewKey(peerId) {
    const p = this.peers[peerId];
    if (!p || !p.pending) return;
    this.peers[peerId] = { key: p.pending };
    this.savePeers();
    this.keyCache.clear();
    this.refreshUi();
  }

  patchSending() {
    const self = this;
    const needs = (method, url) => {
      const m = /\/channels\/(\d+)\/messages(?:\/\d+)?(?:\?|$)/.exec(String(url || ""));
      if (!m || !/^(POST|PATCH)$/i.test(String(method || ""))) return null;
      return self.state(m[1]) === "on" ? m[1] : null;
    };
    const transform = async (channelId, body) => {
      const peer = this.dmPeer(channelId);
      const fix = async (json) => {
        const d = JSON.parse(json);
        if (!d || typeof d.content !== "string" || !d.content || d.content.includes(KEY_TAG) || MSG_RE.test(d.content)) return json;
        d.content = await this.encrypt(channelId, peer, d.content);
        return JSON.stringify(d);
      };
      if (typeof body === "string") return fix(body);
      if (typeof FormData !== "undefined" && body instanceof FormData && typeof body.get("payload_json") === "string") {
        body.set("payload_json", await fix(body.get("payload_json")));
      }
      return body;
    };
    BdApi.Patcher.before(NAME, XMLHttpRequest.prototype, "open", (xhr, args) => { xhr.__scMethod = args[0]; xhr.__scUrl = String(args[1]); });
    BdApi.Patcher.instead(NAME, XMLHttpRequest.prototype, "send", (xhr, args, orig) => {
      const ch = this.s.enabled && args[0] != null && needs(xhr.__scMethod, xhr.__scUrl);
      if (!ch) return orig.apply(xhr, args);
      transform(ch, args[0]).then((b) => orig.call(xhr, b), (e) => {
        console.error(NAME, "encryption failed, message NOT sent", e);
        this.toast("SecureChat: couldn't encrypt, so the message wasn't sent.", "error");
        try { xhr.abort(); } catch {}
      });
    });
    BdApi.Patcher.instead(NAME, window, "fetch", (that, args, orig) => {
      const url = typeof args[0] === "string" ? args[0] : args[0]?.url;
      const ch = this.s.enabled && args[1] && args[1].body != null && needs(args[1].method, url);
      if (!ch) return orig.apply(that, args);
      return transform(ch, args[1].body).then((b) => orig.call(that, args[0], Object.assign({}, args[1], { body: b })));
    });
    if (this.MessageActions) {
      BdApi.Patcher.instead(NAME, this.MessageActions, "sendMessage", (that, args, orig) => {
        const [channelId, msg] = args;
        const st = this.s.enabled ? this.state(channelId) : "off";
        const text = msg && typeof msg.content === "string" ? msg.content : "";
        if (!text.includes(KEY_TAG)) {
          if (st === "wait") { this.toast("Not sent: waiting for their encryption key. Turn the lock off to send without encryption.", "warning"); return Promise.resolve(); }
          if (st === "warn") { this.toast("Not sent: their encryption key changed. Open the lock to check it first.", "warning"); return Promise.resolve(); }
          if (st === "on" && text.length > MAX_PLAIN) { this.toast(`Encrypted messages can be up to ${MAX_PLAIN} characters. Split it into parts.`, "warning"); return Promise.resolve(); }
        }
        return orig.apply(that, args);
      });
    }
  }

  scan() {
    if (!this.s.enabled) return;
    const seen = this.scanSeen || (this.scanSeen = new WeakMap());
    for (const el of document.querySelectorAll('[id^="message-content-"]')) {
      const text = el.textContent || "";
      if (seen.get(el) === text) continue;
      seen.set(el, text);
      const k = KEY_RE.exec(text), m = !k && MSG_RE.exec(text);
      if (!k && !m) continue;
      const msgId = el.id.slice("message-content-".length);
      const row = el.closest('[id^="chat-messages-"]');
      const channelId = row ? row.id.split("-")[2] : this.SelectedChannelStore.getChannelId();
      if (k) this.showKey(el, channelId, msgId, k[1]);
      else this.showPlain(el, channelId, msgId, m[1]);
    }
  }
  showKey(el, channelId, msgId, key) {
    const msg = this.MessageStore.getMessage(channelId, msgId);
    const author = msg && msg.author && msg.author.id;
    this.gotKey(channelId, author, key);
    if (!this.s.hideKeyMessages) return;
    const mine = author === this.me();
    el.replaceChildren(Object.assign(document.createElement("span"), { className: "opx-sc-note",
      textContent: mine ? "🔑 You turned on end-to-end encryption" : "🔑 Shared their encryption key" }));
  }
  async showPlain(el, channelId, msgId, data) {
    if (el.dataset.scBusy === msgId) return;
    el.dataset.scBusy = msgId;
    let text = this.plain.get(msgId);
    if (text === undefined) {
      try { text = await this.decrypt(channelId, this.dmPeer(channelId), data); this.plain.set(msgId, text); }
      catch { text = null; }
    }
    delete el.dataset.scBusy;
    if (!el.isConnected) return;
    const body = document.createElement("span");
    if (text == null) { body.className = "opx-sc-note"; body.textContent = "🔒 Encrypted message (no key to read it on this device)"; }
    else { body.className = "opx-sc-plain"; body.textContent = text; }
    const tag = Object.assign(document.createElement("span"), { className: "opx-sc-tag", textContent: "🔒", title: "End-to-end encrypted" });
    el.replaceChildren(body, text == null ? "" : tag);
  }

  buildUi() {
    this.btn = Object.assign(document.createElement("div"), { id: "opx-sc-btn", title: "End-to-end encryption" });
    this.btn.addEventListener("click", () => this.togglePop());
    this.pop = Object.assign(document.createElement("div"), { id: "opx-sc-pop" });
    document.body.append(this.btn, this.pop);
    this.outside = (e) => { if (this.pop.classList.contains("on") && !this.pop.contains(e.target) && !this.btn.contains(e.target)) this.pop.classList.remove("on"); };
    document.addEventListener("mousedown", this.outside, true);
  }
  placeButton() {
    if (!this.btn) return;
    const ch = this.SelectedChannelStore.getChannelId();
    const box = visibleBox();
    const st = this.s.enabled && ch && box ? this.state(ch) : "none";
    if (st === "none") { this.btn.classList.remove("on"); this.pop.classList.remove("on"); return; }
    const r = box.getBoundingClientRect();
    this.btn.style.left = (r.right - 34) + "px";
    this.btn.style.top = (r.top - 36) + "px";
    this.btn.className = "on st-" + st;
    this.btn.textContent = st === "on" ? "🔒" : st === "warn" ? "⚠️" : st === "wait" ? "⏳" : "🔓";
    if (this.popFor && this.popFor !== ch) this.pop.classList.remove("on");
  }
  refreshUi() { this.placeButton(); if (this.pop && this.pop.classList.contains("on")) this.renderPop(); }
  togglePop() {
    if (this.pop.classList.contains("on")) return this.pop.classList.remove("on");
    this.renderPop();
    this.pop.classList.add("on");
  }
  async renderPop() {
    const ch = this.SelectedChannelStore.getChannelId();
    const peer = this.dmPeer(ch);
    if (!peer) return;
    this.popFor = ch;
    const st = this.state(ch);
    const name = (() => { const u = this.UserStore.getUser(peer); return u ? (u.globalName || u.username) : "them"; })();
    const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const btn = (label, cls, fn) => { const b = el("button", cls, label); b.addEventListener("click", fn); return b; };
    const kids = [];
    if (st === "warn") {
      kids.push(el("h3", null, "⚠️ " + name + "'s key changed"),
        el("p", null, "This happens if they reinstalled or reset their keys. It could also mean someone is trying to read your messages. Ask them (not over Discord text) if they reset, then compare the new safety code."));
      const p = this.peers[peer];
      const saved = p.key; p.key = p.pending;
      const code = await this.safetyCode(peer); p.key = saved;
      kids.push(el("div", "code", code), btn("Trust the new key", "go", () => { this.acceptNewKey(peer); this.toast("New key trusted"); }));
    } else if (st === "off") {
      kids.push(el("h3", null, "🔓 Not encrypted"),
        el("p", null, `Turn on end-to-end encryption with ${name}. They need OpsexCord; their app answers automatically. Files and stickers aren't encrypted.`),
        btn("Turn on encryption", "go", () => this.turnOn(ch)));
    } else if (st === "wait") {
      kids.push(el("h3", null, "⏳ Waiting for " + name),
        el("p", null, "Your key was sent. Once their OpsexCord answers, messages here get encrypted. Until then nothing is sent, so nothing goes out readable."),
        btn("Send my key again", null, () => this.sendKey(ch)), btn("Turn off", "bad", () => this.turnOff(ch)));
    } else {
      kids.push(el("h3", null, "🔒 End-to-end encrypted"),
        el("p", null, `Only you and ${name} can read new messages here. To be sure no one swapped a key, check that ${name} sees the same safety code:`),
        el("div", "code", await this.safetyCode(peer)),
        btn("Turn off", "bad", () => this.turnOff(ch)));
    }
    this.pop.replaceChildren(...kids);
    const r = this.btn.getBoundingClientRect();
    this.pop.style.left = Math.max(8, Math.min(r.right - 300, innerWidth - 308)) + "px";
    this.pop.style.top = Math.max(8, r.top - (this.pop.offsetHeight || 220) - 8) + "px";
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "switch", id: "enabled", name: "Encrypted DMs", note: "Shows a lock button above the message box in DMs. Messages are encrypted on this computer before Discord sees them. Both people need OpsexCord.", value: this.s.enabled },
        { type: "switch", id: "hideKeyMessages", name: "Tidy up key messages", note: "Shows the key-exchange messages as a short line instead of a long code.", value: this.s.hideKeyMessages },
        { type: "button", id: "reset", name: "Make new keys", note: "Only if you think your key leaked. Everyone you talk to will get a \"key changed\" warning, and old messages can't be read any more.", label: "Reset keys",
          onClick: async () => { await this.newKeys(); this.chans = {}; this.saveChans(); this.plain.clear(); this.toast("New keys made. Turn encryption on again in each chat."); } }
      ],
      onChange: (cat, id, value) => { if (id in DEFAULTS) { this.s[id] = value; this.save(); this.refreshUi(); } }
    });
  }
};
module.exports.displayName = "Secure Chat";