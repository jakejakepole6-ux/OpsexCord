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

const NAME = "SelfDestruct";
const DEFAULTS = { mode: "off", minutes: 60, chats: {}, servers: {} };
const CHOICES = [["Off", 0], ["30 seconds", 3e4], ["5 minutes", 3e5], ["1 hour", 36e5], ["1 day", 864e5], ["1 week", 7 * 864e5], ["1 month", 30 * 864e5]];
const FLAME = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.8 2.3c.3 2.6-.8 4.4-2.2 5.9C9 9.9 7 11.7 7 15a5 5 0 0 0 10 0c0-1.4-.5-2.7-1.3-3.8-.2 1.3-.9 2.3-2 2.7.6-2.6-.1-5.5-1.9-7.6.4 1.9-.3 3.3-1.4 4.4.2-3.4 1.2-6.2 2.4-8.4ZM12 21a3 3 0 0 1-3-3c0-1.5 1-2.4 1.9-3.3.4 1 1.1 1.6 2 1.9.3-.7.4-1.4.3-2.1A3 3 0 0 1 15 18a3 3 0 0 1-3 3Z"/></svg>';
const CSS = `
#opx-sd-btn{position:fixed;z-index:999;display:none;align-items:center;justify-content:center;gap:5px;height:30px;min-width:30px;padding:0 8px;box-sizing:border-box;border-radius:8px;cursor:pointer;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#b5bac1;font:600 12.5px "gg sans","Segoe UI",sans-serif;transition:background .15s,color .15s,border-color .15s}
#opx-sd-btn.show{display:flex}
#opx-sd-btn:hover{background:rgba(255,255,255,.14);color:#fff}
#opx-sd-btn.on{background:rgba(255,115,64,.16);border-color:rgba(255,115,64,.55);color:#ff8a5c}
#opx-sd-btn svg{width:16px;height:16px}
#opx-sd-pop{position:fixed;z-index:1001;display:none;width:300px;padding:12px;box-sizing:border-box;border-radius:14px;background:#0b0b0d;border:1px solid rgba(255,255,255,.12);
  box-shadow:0 18px 50px rgba(0,0,0,.65);color:#e3e5e8;font:13.5px/1.4 "gg sans","Segoe UI",sans-serif}
#opx-sd-pop.on{display:block;animation:opx-sd-in .14s ease-out}
@keyframes opx-sd-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
#opx-sd-pop *{box-sizing:border-box}
#opx-sd-pop .t{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px;color:#fff;margin-bottom:4px}
#opx-sd-pop .t svg{width:18px;height:18px;color:#ff8a5c}
#opx-sd-pop .sub{color:#8e9099;font-size:12.5px;margin-bottom:10px}
#opx-sd-pop .seg{display:flex;gap:4px;background:rgba(255,255,255,.05);padding:3px;border-radius:9px;margin-bottom:10px}
#opx-sd-pop .seg button{flex:1;border:0;background:none;color:#b5bac1;font-weight:600;font-size:12.5px;font-family:inherit;padding:6px 4px;border-radius:7px;cursor:pointer}
#opx-sd-pop .seg button.sel{background:#fff;color:#000}
#opx-sd-pop .opt{display:flex;align-items:center;justify-content:space-between;width:100%;border:0;background:none;color:#dbdee1;font-weight:500;font-size:14px;font-family:inherit;padding:8px 10px;border-radius:8px;cursor:pointer;text-align:left}
#opx-sd-pop .opt:hover{background:rgba(255,255,255,.07);color:#fff}
#opx-sd-pop .opt.sel{color:#ff8a5c;font-weight:700}
#opx-sd-pop .opt.sel::after{content:"\\2713"}
#opx-sd-pop .row{display:flex;gap:6px;margin-top:6px}
#opx-sd-pop input{flex:1;min-width:0;background:#151518;border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:7px 10px;color:#fff;font-size:13.5px;font-family:inherit;outline:none}
#opx-sd-pop input:focus{border-color:#ff8a5c}
#opx-sd-pop .go{border:0;border-radius:8px;padding:0 12px;background:#fff;color:#000;font-weight:700;font-size:13px;font-family:inherit;cursor:pointer}
`;

function parseDur(s) {
  const m = /^(?:(\d+)d)?(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i.exec(String(s || "").trim());
  if (!m || !m[0]) return 0;
  return (+(m[1] || 0)) * 864e5 + (+(m[2] || 0)) * 36e5 + (+(m[3] || 0)) * 6e4 + (+(m[4] || 0)) * 1e3;
}
const fmt = (ms) => { const s = Math.round(ms / 1000); return s < 90 ? s + "s" : s < 5400 ? Math.round(s / 60) + " min" : s < 172800 ? Math.round(s / 360) / 10 + " h" : Math.round(s / 8640) / 10 + " days"; };
const MIN = 5000, MAX = 30 * 864e5;
const short = (ms) => ms >= 864e5 * 7 && ms % (864e5 * 7) === 0 && ms < 30 * 864e5 ? ms / (864e5 * 7) + "w" : ms >= 864e5 ? Math.round(ms / 864e5) + "d" : ms >= 36e5 ? Math.round(ms / 36e5 * 10) / 10 + "h" : ms >= 6e4 ? Math.round(ms / 6e4) + "m" : Math.round(ms / 1000) + "s";

module.exports = class SelfDestruct {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"));
    this.s.chats = this.s.chats || {}; this.s.servers = this.s.servers || {};
    if (this.s.mode === "prefix") this.s.mode = "off";
    const q = BdApi.Data.load(NAME, "queue");
    this.q = Array.isArray(q) ? q.filter((i) => i && /^\d+$/.test(String(i.id)) && /^\d+$/.test(String(i.ch)) && Number.isFinite(i.at)) : [];
    this.lastDel = 0;
    this.busy = false;
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  saveQ() { BdApi.Data.save(NAME, "queue", this.q); }
  toast(m, t) { BdApi.UI.showToast(m, { type: t || "info" }); }

  start() {
    const W = BdApi.Webpack;
    this.UserStore = W.getStore("UserStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.MA = W.getByKeys("sendMessage", "receiveMessage");
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    this.GuildStore = W.getStore("GuildStore");
    if (!this.MA || typeof this.MA.deleteMessage !== "function") return this.toast("Self Destruct: couldn't find Discord's delete function.", "error");
    this.onCreate = (a) => this.created(a);
    this.Dispatcher?.subscribe("MESSAGE_CREATE", this.onCreate);
    this.timer = setInterval(() => this.tick(), 2000);
    BdApi.DOM.addStyle(NAME + "-motion", motionCss("opx-sd-btn", "show"));
    BdApi.DOM.addStyle(NAME, CSS);
    this.buildButton();
  }
  stop() {
    try { this.Dispatcher?.unsubscribe("MESSAGE_CREATE", this.onCreate); } catch {}
    clearInterval(this.timer);
    this.unfollow?.();
    clearInterval(this.cdIv);
    document.removeEventListener("mousedown", this.outside, true);
    this.btn?.remove(); this.pop?.remove();
    BdApi.DOM.removeStyle(NAME);
    BdApi.DOM.removeStyle(NAME + "-motion");
  }

  timerFor(ch) {
    if (this.s.chats[ch]) return { ms: this.s.chats[ch], from: "chat" };
    const g = this.ChannelStore?.getChannel?.(ch)?.guild_id;
    if (g && this.s.servers[g]) return { ms: this.s.servers[g], from: "server" };
    return { ms: 0, from: "" };
  }
  chatName(ch) {
    const c = this.ChannelStore?.getChannel?.(ch);
    if (!c) return ch;
    if (c.name) return "#" + c.name;
    const ids = c.recipients || [];
    return ids.map((u) => { const x = this.UserStore?.getUser(u); return x ? x.globalName || x.username : u; }).join(", ") || "DM";
  }
  serverName(g) { return this.GuildStore?.getGuild?.(g)?.name || g; }

  buildButton() {
    this.btn = document.createElement("div"); this.btn.id = "opx-sd-btn";
    this.btn.onclick = () => (this.pop.classList.contains("on") ? this.closePop() : this.openPop());
    this.pop = document.createElement("div"); this.pop.id = "opx-sd-pop";
    for (const t of ["keydown", "keyup", "keypress"]) this.pop.addEventListener(t, (e) => { e.stopPropagation(); if (t === "keydown" && e.key === "Escape") this.closePop(); });
    document.body.append(this.btn, this.pop);
    this.outside = (e) => { if (this.pop.classList.contains("on") && !this.pop.contains(e.target) && !this.btn.contains(e.target)) this.closePop(); };
    document.addEventListener("mousedown", this.outside, true);
    this.unfollow = followBox(() => this.place(), () => this.btn);
    this.cdIv = setInterval(() => this.place(), 1000);
    this.place();
  }
  place() {
    const form = visibleBox();
    const ch = this.SelectedChannelStore?.getChannelId();
    if (!form || !ch) { this.btn.classList.remove("show"); this.closePop(); return; }
    const r = form.getBoundingClientRect();
    let left = r.left + 4;
    for (const id of ["opx-ss-btn", "opx-sl-btn"]) { const b = document.getElementById(id); if (b && b.classList.contains("show")) left = Math.max(left, b.getBoundingClientRect().right + 6); }
    this.btn.classList.add("show");
    this.btn.style.top = (r.top - 36) + "px";
    this.btn.style.left = left + "px";
    const t = this.timerFor(ch);
    const now = Date.now();
    const next = this.q.reduce((min, i) => (i.ch === ch && i.at < min ? i.at : min), Infinity);
    let label = t.ms ? short(t.ms) : "";
    if (next !== Infinity) {
      const sec = Math.max(0, Math.ceil((next - now) / 1000));
      label = sec >= 86400 ? Math.floor(sec / 86400) + "d " + Math.floor((sec % 86400) / 3600) + "h"
        : sec >= 3600 ? Math.floor(sec / 3600) + ":" + String(Math.floor((sec % 3600) / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0")
        : Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
    }
    const key = ch + ":" + t.ms + t.from + ":" + label;
    if (this.btnKey !== key) {
      this.btnKey = key;
      this.btn.classList.toggle("on", !!t.ms || next !== Infinity);
      this.btn.style.fontVariantNumeric = "tabular-nums";
      this.btn.innerHTML = FLAME;
      if (label) this.btn.append(label);
      this.btn.title = t.ms ? `Your messages here delete themselves after ${fmt(t.ms)}${t.from === "server" ? " (timer set for the whole server)" : ""}. Click to change.` : "Auto-delete my messages in this chat";
    }
    if (this.pop.classList.contains("on")) {
      const b = this.btn.getBoundingClientRect();
      this.pop.style.left = Math.min(b.left, innerWidth - 310) + "px";
      this.pop.style.top = Math.max(8, b.top - this.pop.offsetHeight - 8) + "px";
    }
  }
  closePop() { this.pop?.classList.remove("on"); }
  openPop(scope) {
    const ch = this.SelectedChannelStore?.getChannelId();
    if (!ch) return;
    const guild = this.ChannelStore?.getChannel?.(ch)?.guild_id;
    if (!scope) scope = guild && this.s.servers[guild] && !this.s.chats[ch] ? "server" : "chat";
    const target = scope === "server" ? guild : ch;
    const store = scope === "server" ? this.s.servers : this.s.chats;
    const cur = store[target] || 0;
    this.pop.replaceChildren();
    const t = document.createElement("div"); t.className = "t"; t.innerHTML = FLAME; t.append("Auto-delete my messages");
    const sub = document.createElement("div"); sub.className = "sub";
    sub.textContent = scope === "server" ? "Everywhere in " + this.serverName(guild) : "In " + this.chatName(ch);
    this.pop.append(t, sub);
    if (guild) {
      const seg = document.createElement("div"); seg.className = "seg";
      for (const [k, label] of [["chat", "This channel"], ["server", "Whole server"]]) {
        const b = document.createElement("button"); b.textContent = label; if (k === scope) b.className = "sel";
        b.onclick = () => this.openPop(k);
        seg.append(b);
      }
      this.pop.append(seg);
    }
    const setTo = (ms) => {
      if (ms) store[target] = ms; else delete store[target];
      this.save(); this.btnKey = ""; this.place(); this.closePop();
      this.toast(ms ? `Your new messages ${scope === "server" ? "in this server" : "here"} will delete themselves after ${fmt(ms)}` : "Auto-delete turned off " + (scope === "server" ? "for this server" : "here"));
    };
    for (const [label, ms] of CHOICES) {
      const o = document.createElement("button"); o.className = "opt" + (ms === cur || (!ms && !cur) ? " sel" : ""); o.textContent = label;
      o.onclick = () => setTo(ms);
      this.pop.append(o);
    }
    const row = document.createElement("div"); row.className = "row";
    const inp = document.createElement("input"); inp.placeholder = "Custom: 10m, 2h, 3d\u2026"; inp.spellcheck = false;
    if (cur && !CHOICES.some(([, ms]) => ms === cur)) inp.value = short(cur);
    const go = document.createElement("button"); go.className = "go"; go.textContent = "Set";
    const custom = () => {
      const v = inp.value.trim().toLowerCase().replace(/\s+/g, "");
      const w = /^(\d+)w$/.exec(v);
      const ms = w ? +w[1] * 7 * 864e5 : parseDur(v);
      if (!ms || ms < MIN || ms > MAX) { inp.style.borderColor = "#f23f43"; inp.placeholder = "5s to 30d, like 10m"; inp.value = ""; return; }
      setTo(ms);
    };
    go.onclick = custom;
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") custom(); });
    row.append(inp, go);
    this.pop.append(row);
    this.pop.classList.add("on");
    this.place();
  }

  created(a) {
    const m = a && a.message;
    if (!m || a.optimistic || !m.author || m.author.id !== this.UserStore?.getCurrentUser?.()?.id || !/^\d+$/.test(String(m.id))) return;
    const ch = a.channelId || m.channel_id;
    const now = Date.now();
    let ms = 0;
    const tm = this.timerFor(ch);
    if (tm.ms) ms = Math.max(MIN, tm.ms);
    else if (this.s.mode === "all" || (this.s.mode === "dms" && [1, 3].includes(this.ChannelStore?.getChannel?.(ch)?.type))) { ms = Math.max(MIN, this.s.minutes * 6e4); }
    if (!ms) return;
    this.q.push({ id: m.id, ch, at: now + ms, tries: 0 });
    this.saveQ();
    setTimeout(() => this.place(), 100);
  }

  async tick() {
    if (this.busy || !this.q.length) return;
    const now = Date.now();
    if (now - this.lastDel < 1200) return;
    const item = this.q.find((i) => i.at <= now);
    if (!item) return;
    this.busy = true; this.lastDel = now;
    try {
      await this.MA.deleteMessage(item.ch, item.id);
      this.q = this.q.filter((i) => i !== item);
    } catch (e) {
      const status = e && (e.status || (e.body && e.body.code));
      if (status === 429) { const wait = Number(e.body && e.body.retry_after) || 5; item.at = Date.now() + Math.min(60, wait) * 1000 + 250; this.saveQ(); this.busy = false; return; }
      item.tries = (item.tries || 0) + 1;
      if (status === 404 || status === 10008 || status === 403 || item.tries >= 4) this.q = this.q.filter((i) => i !== item);
      else item.at = Date.now() + 30000;
    }
    this.saveQ();
    this.busy = false;
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "dropdown", id: "mode", name: "Also delete automatically", note: "Timers for single chats and servers are set with the flame button above the message box. This is an extra rule on top of those. Only works while OpsexCord is running.", value: this.s.mode,
          options: [{ value: "off", label: "Nothing else (only chats with a timer)" }, { value: "dms", label: "All my direct messages" }, { value: "all", label: "All my messages, everywhere" }] },
        { type: "number", id: "minutes", name: "Auto-delete after (minutes)", note: "For the two \"all\" options.", value: this.s.minutes },
        ...Object.entries(this.s.chats).map(([id, ms]) => ({ type: "button", id: "c-" + id, name: `${this.chatName(id)}: ${fmt(ms)}`, note: "Auto-delete timer for this chat", label: "Turn off",
          onClick: () => { delete this.s.chats[id]; this.save(); this.btnKey = ""; this.toast("Timer removed"); } })),
        ...Object.entries(this.s.servers).map(([id, ms]) => ({ type: "button", id: "g-" + id, name: `${this.serverName(id)} (whole server): ${fmt(ms)}`, note: "Auto-delete timer for this server", label: "Turn off",
          onClick: () => { delete this.s.servers[id]; this.save(); this.btnKey = ""; this.toast("Timer removed"); } })),
        { type: "button", id: "show", name: "Waiting to be deleted", label: "Count", onClick: () => this.toast(this.q.length + " message(s) waiting to be deleted") },
        { type: "button", id: "clear", name: "Cancel every pending deletion", label: "Cancel all", onClick: () => { this.q = []; this.saveQ(); this.toast("All pending deletions cancelled"); } }
      ],
      onChange: (c, id, v) => {
        if (!(id in DEFAULTS)) return;
        if (id === "minutes") v = Math.min(10080, Math.max(1, Math.round(Number(v) || 60)));
        this.s[id] = v; this.save();
      }
    });
  }
};
module.exports.displayName = "Self Destruct";
module.exports.__t = { parseDur };