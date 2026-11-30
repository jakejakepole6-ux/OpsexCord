/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "LeakGuard";
const DEFAULTS = {
  enabled: true, phone: true, email: true, address: true, ip: true, card: true, ssn: true, secrets: true,
  password: true, coords: true, words: "", skipDMs: false
};

const CSS = `
.lg-back{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;animation:lg-in .12s ease-out}
@keyframes lg-in{from{opacity:0}to{opacity:1}}
.lg-card{width:min(460px,92vw);background:#111214;border:1px solid rgba(255,255,255,.08);border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.6);padding:20px;color:#dbdee1;font-family:var(--font-primary,inherit)}
.lg-title{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:700;color:#fff;margin-bottom:6px}
.lg-title svg{flex:none}
.lg-sub{font-size:13.5px;color:#b5bac1;margin-bottom:14px;line-height:1.4}
.lg-list{display:flex;flex-direction:column;gap:6px;max-height:220px;overflow:auto;margin-bottom:16px}
.lg-item{display:flex;align-items:center;gap:10px;background:#1e1f22;border-radius:8px;padding:8px 10px;font-size:13.5px}
.lg-tag{flex:none;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:#f0b232;background:rgba(240,178,50,.12);border-radius:5px;padding:2px 6px}
.lg-val{font-family:var(--font-code,monospace);color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lg-btns{display:flex;justify-content:flex-end;gap:8px}
.lg-btn{border:0;border-radius:8px;padding:9px 16px;font-size:14px;font-weight:600;cursor:pointer;background:#2b2d31;color:#fff}
.lg-btn:hover{background:#35373c}
.lg-btn.main{background:#5865f2}.lg-btn.main:hover{background:#4752c4}
.lg-btn.warn{background:transparent;color:#f23f43}.lg-btn.warn:hover{background:rgba(242,63,67,.1)}
`;

const luhn = (d) => { let s = 0; for (let i = 0; i < d.length; i++) { let n = +d[d.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } s += n; } return s % 10 === 0; };
const privateIp = (ip) => /^(10\.|127\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|255\.)/.test(ip);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = class LeakGuard {
  constructor() { this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings")); this.okUntil = 0; }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  scan(raw) {
    const s = this.s;
    const text = String(raw || "").replace(/<a?:\w+:\d+>|<[@#][!&]?\d+>|<t:\d+(?::\w)?>|https?:\/\/\S+/g, " ");
    const hits = [];
    const add = (label, value) => { value = value.trim(); if (value && !hits.some((h) => h.value === value)) hits.push({ label, value }); };
    const each = (re, fn) => { re.lastIndex = 0; let m; while ((m = re.exec(text))) fn(m); };

    if (s.secrets) {
      each(/\b[\w-]{23,28}\.[\w-]{6,7}\.[\w-]{27,40}\b/g, (m) => add("Discord token", m[0].slice(0, 12) + "\u2026"));
      each(/\bmfa\.[\w-]{80,90}\b/g, (m) => add("Discord token", m[0].slice(0, 12) + "\u2026"));
      each(/\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{36}|github_pat_\w{40,}|AKIA[0-9A-Z]{16}|xox[abp]-[\w-]{10,}|AIza[\w-]{35})\b/g,
        (m) => add("API key", m[0].slice(0, 10) + "\u2026"));
      each(/-----BEGIN [A-Z ]*PRIVATE KEY-----/g, () => add("Private key", "-----BEGIN PRIVATE KEY-----"));
    }
    if (s.password) each(/\b(?:password|passwd|pass(?:code)?|pwd|pw|login|pin)\s*(?:is|=|:|-)\s*\S{3,}/gi, (m) => add("Password", m[0].replace(/(\S{2})\S+$/, "$1\u2022\u2022\u2022")));
    if (s.email) each(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g, (m) => add("Email", m[0]));
    if (s.ssn) each(/(?<![\d-])\d{3}-\d{2}-\d{4}(?![\d-])/g, (m) => add("SSN", m[0]));
    if (s.card) each(/(?<![\d-])\d(?:[ -]?\d){12,18}(?![\d-])/g, (m) => {
      const d = m[0].replace(/\D/g, "");
      const spaced = /[ -]/.test(m[0]);
      if ((spaced || d.length <= 16) && luhn(d)) add("Card number", m[0]);
    });
    if (s.phone) each(/(?<![\w\d-])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{3}\)\s?|\d{3}[\s.-])\d{3}[\s.-]\d{4}(?![\d-])|(?<![\w\d-])\+\d{10,14}(?!\d)|(?<![\w\d-])\d{10}(?!\d)/g, (m) => {
      if (!hits.some((h) => h.label === "Card number" && h.value.includes(m[0].trim()))) add("Phone number", m[0]);
    });
    if (s.ip) each(/\b(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\b/g, (m) => { if (!privateIp(m[0])) add("IP address", m[0]); });
    if (s.address) {
      const SUF = "street|st|avenue|ave|av|road|rd|boulevard|blvd|drive|dr|lane|ln|court|ct|way|place|pl|circle|cir|parkway|pkwy|highway|hwy|terrace|ter|trail|trl|crescent|cres|close|loop|run|square|sq|pike|row|alley|aly";
      const DIR = "(?:n|s|e|w|ne|nw|se|sw|north|south|east|west|northeast|northwest|southeast|southwest)\\.?";
      const UNIT = "(?:\\s*,?\\s*(?:apt|apartment|unit|suite|ste|#)\\s*\\w+)?";
      each(new RegExp(`\\b\\d{1,6}\\s+(?:${DIR}\\s+)?(?:[A-Za-z][A-Za-z.'-]*\\s+){1,3}(?:${SUF})\\b\\.?(?:\\s+${DIR}(?![\\w]))?${UNIT}`, "gi"), (m) => add("Home address", m[0]));
      each(new RegExp(`\\b(?:[A-Za-z][A-Za-z.'-]*\\s+){1,3}(?:${SUF})\\b\\.?(?:\\s+${DIR})?\\s+#?\\d{1,6}(?!\\d)(?![:%.,]\\d|\\s*(?:am|pm|k|m|min|mins|minutes|hours|hrs|kills|pts|points|%)\\b)${UNIT}`, "gi"), (m) => {
        if (!hits.some((h) => h.label === "Home address" && (h.value.includes(m[0].trim()) || m[0].includes(h.value)))) add("Home address", m[0]);
      });
    }
    if (s.address) each(/\b(?:[A-Z]{2}\s+)?\d{5}(?:-\d{4})\b(?!\d)/g, (m) => add("ZIP code", m[0]));
    if (s.coords) each(/(?<![\d.])-?\d{1,2}\.\d{4,},\s*-?\d{1,3}\.\d{4,}/g, (m) => add("GPS location", m[0]));
    for (const w of String(s.words || "").split(/[,\n]+/).map((x) => x.trim()).filter((x) => x.length >= 2).slice(0, 100)) {
      const re = new RegExp(`(?<![\\p{L}\\p{N}])${esc(w)}(?![\\p{L}\\p{N}])`, "giu");
      each(re, (m) => add("Your word", m[0]));
    }
    return hits;
  }

  inDM() {
    const id = this.SelectedChannelStore?.getChannelId();
    const ch = id && this.ChannelStore?.getChannel(id);
    return !!ch && (ch.type === 1 || ch.type === 3);
  }

  ask(hits) {
    if (this.open) return Promise.resolve(false);
    return new Promise((resolve) => {
      const back = document.createElement("div"); back.className = "lg-back";
      const card = document.createElement("div"); card.className = "lg-card";
      const title = document.createElement("div"); title.className = "lg-title";
      title.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="#f0b232"><path d="M12 2 3 6v6c0 5 3.8 9.7 9 10 5.2-.3 9-5 9-10V6l-9-4Zm-1 6h2v6h-2V8Zm0 8h2v2h-2v-2Z"/></svg>`;
      title.append(document.createTextNode("This message might share personal info"));
      const sub = document.createElement("div"); sub.className = "lg-sub";
      sub.textContent = this.inDM() ? "You're about to send this in a DM:" : "Everyone in this channel will be able to see:";
      const list = document.createElement("div"); list.className = "lg-list";
      for (const h of hits.slice(0, 20)) {
        const it = document.createElement("div"); it.className = "lg-item";
        const tag = document.createElement("span"); tag.className = "lg-tag"; tag.textContent = h.label;
        const v = document.createElement("span"); v.className = "lg-val"; v.textContent = h.value;
        it.append(tag, v); list.append(it);
      }
      const btns = document.createElement("div"); btns.className = "lg-btns";
      const send = document.createElement("button"); send.className = "lg-btn warn"; send.textContent = "Send anyway";
      const edit = document.createElement("button"); edit.className = "lg-btn main"; edit.textContent = "Go back and edit";
      btns.append(send, edit);
      card.append(title, sub, list, btns); back.append(card);
      const done = (v) => {
        this.open = null; back.remove();
        document.removeEventListener("keydown", key, true);
        resolve(v);
      };
      const key = (e) => {
        if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); done(false); }
        else if (e.key === "Enter" && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); done(document.activeElement === send); }
        else if (e.key === "Tab") { e.preventDefault(); e.stopImmediatePropagation(); (document.activeElement === edit ? send : edit).focus(); }
      };
      send.onclick = () => done(true);
      edit.onclick = () => done(false);
      back.onmousedown = (e) => { if (e.target === back) done(false); };
      document.addEventListener("keydown", key, true);
      document.body.append(back);
      this.open = back;
      edit.focus();
    });
  }

  onKey(e) {
    if (!this.s.enabled || e.key !== "Enter" || e.shiftKey || e.isComposing || e.__lgOk) return;
    const box = e.target instanceof Element && e.target.closest('[role="textbox"]');
    if (!box || !box.closest('[class*="channelTextArea"], [class*="channelTextArea_"], form')) return;
    if (Date.now() < this.okUntil) return;
    if (document.querySelector('[class*="autocomplete_"] [class*="selected"], [class*="autocompleteInner"]')) return;
    if (this.s.skipDMs && this.inDM()) return;
    const hits = this.scan(box.innerText);
    if (!hits.length) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    this.ask(hits).then((go) => {
      box.focus();
      if (!go) return;
      this.okUntil = Date.now() + 3000;
      const ev = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true });
      for (const k of ["keyCode", "which"]) Object.defineProperty(ev, k, { get: () => 13 });
      ev.__lgOk = true;
      box.dispatchEvent(ev);
    });
  }

  start() {
    BdApi.DOM.addStyle(NAME, CSS);
    const W = BdApi.Webpack;
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.key = (e) => this.onKey(e);
    document.addEventListener("keydown", this.key, true);

    const MA = W.getByKeys("sendMessage", "receiveMessage");
    const CD = W.getByKeys("ComponentDispatch")?.ComponentDispatch;
    if (MA) BdApi.Patcher.instead(NAME, MA, "sendMessage", (that, args, orig) => {
      const content = args[1]?.content;
      if (!this.s.enabled || !content || Date.now() < this.okUntil || (this.s.skipDMs && this.inDM())) return orig.apply(that, args);
      const hits = this.scan(content);
      if (!hits.length) return orig.apply(that, args);
      return this.ask(hits).then((go) => {
        if (go) { this.okUntil = Date.now() + 3000; return orig.apply(that, args); }
        try { CD?.dispatchToLastSubscribed("INSERT_TEXT", { plainText: content, rawText: content }); } catch {}
        return { ok: false, body: null };
      });
    });
  }
  stop() {
    document.removeEventListener("keydown", this.key, true);
    BdApi.Patcher.unpatchAll(NAME);
    BdApi.DOM.removeStyle(NAME);
    this.open?.remove();
  }

  getSettingsPanel() {
    const sw = (id, name, note) => ({ type: "switch", id, name, note, value: this.s[id] });
    return BdApi.UI.buildSettingsPanel({
      settings: [
        sw("enabled", "Check messages before they're sent", "If something personal is found, you get to edit it or send anyway."),
        sw("phone", "Phone numbers"),
        sw("email", "Email addresses"),
        sw("address", "Home addresses and ZIP+4 codes"),
        sw("ip", "IP addresses", "Public ones only (192.168.x.x and other home-network addresses are ignored)."),
        sw("card", "Card numbers"),
        sw("ssn", "Social Security numbers"),
        sw("password", "Passwords", "Things like \"password: hunter2\" or \"pin is 1234\"."),
        sw("secrets", "Login tokens and API keys", "Discord tokens, GitHub/OpenAI/AWS keys, private keys."),
        sw("coords", "GPS coordinates"),
        { type: "text", id: "words", name: "Also warn about these words", note: "Your real name, school, street, city... separated by commas.", value: this.s.words },
        sw("skipDMs", "Don't check DMs", "Only check messages in servers.")
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = id === "words" ? String(v).slice(0, 3000) : v; this.save(); } }
    });
  }
};
module.exports.displayName = "Leak Guard";