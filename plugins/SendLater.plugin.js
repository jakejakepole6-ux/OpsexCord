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

const NAME = "SendLater";
const DEFAULTS = { hotkey: "Control+Shift+Enter", missed: "send" };

const CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

const CSS = `
#opx-sl-btn{position:fixed;z-index:999;display:none;align-items:center;justify-content:center;gap:6px;height:30px;min-width:30px;padding:0 8px;box-sizing:border-box;border-radius:8px;cursor:pointer;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#b5bac1;font:600 12.5px "gg sans","Segoe UI",sans-serif;transition:background .15s,color .15s;}
#opx-sl-btn.show{display:flex;}
#opx-sl-btn:hover{background:rgba(255,255,255,.14);color:#fff;}
#opx-sl-btn.has{color:#8c95f6;border-color:rgba(88,101,242,.5);}
#opx-sl-btn svg{width:16px;height:16px;}
#opx-sl-pop{position:fixed;z-index:1001;display:none;width:340px;padding:14px;box-sizing:border-box;border-radius:12px;background:#17181d;border:1px solid rgba(255,255,255,.12);
  box-shadow:0 14px 40px rgba(0,0,0,.55);color:#e9eaf0;font:13px/1.4 "gg sans","Segoe UI",sans-serif;}
#opx-sl-pop.on{display:block;animation:opx-sl-in .14s ease-out}
@keyframes opx-sl-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
#opx-sl-pop *{box-sizing:border-box}
#opx-sl-pop .t{font-weight:700;font-size:14.5px;color:#fff;margin-bottom:8px}
#opx-sl-pop .msg{background:#1e1f22;border-radius:8px;padding:8px 10px;color:#dbdee1;max-height:70px;overflow:auto;white-space:pre-wrap;word-break:break-word;margin-bottom:10px}
#opx-sl-pop .msg.empty{color:#949ba4;font-style:italic}
#opx-sl-pop .chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
#opx-sl-pop .chip{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#dbdee1;border-radius:999px;padding:5px 11px;font-weight:600;font-size:12.5px;font-family:inherit;cursor:pointer}
#opx-sl-pop .chip:hover{background:rgba(255,255,255,.12);color:#fff}
#opx-sl-pop .chip.sel{background:#5865f2;border-color:#5865f2;color:#fff}
#opx-sl-pop input{width:100%;background:#1e1f22;border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:8px 10px;color:#fff;font-size:13.5px;font-family:inherit;outline:none}
#opx-sl-pop input:focus{border-color:#5865f2}
#opx-sl-pop .when{min-height:18px;margin:6px 2px 10px;color:#949ba4;font-size:12.5px}
#opx-sl-pop .when.ok{color:#3ba55c}
#opx-sl-pop .when.bad{color:#f23f43}
#opx-sl-pop .go{width:100%;border:0;border-radius:8px;padding:9px;background:#5865f2;color:#fff;font-weight:700;font-size:14px;font-family:inherit;cursor:pointer}
#opx-sl-pop .go:hover{background:#4752c4}
#opx-sl-pop .go:disabled{opacity:.5;cursor:default}
#opx-sl-pop .list{margin-top:12px;border-top:1px solid rgba(255,255,255,.08);padding-top:10px;display:flex;flex-direction:column;gap:6px;max-height:170px;overflow:auto}
#opx-sl-pop .list .h{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#949ba4}
#opx-sl-pop .item{display:flex;align-items:center;gap:8px;background:#1e1f22;border-radius:8px;padding:6px 8px}
#opx-sl-pop .item .tm{flex:none;color:#8c95f6;font-weight:700;font-size:12px}
#opx-sl-pop .item .tx{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#dbdee1}
#opx-sl-pop .item .x{flex:none;border:0;background:none;color:#949ba4;cursor:pointer;font-size:14px;padding:0 2px}
#opx-sl-pop .item .x:hover{color:#f23f43}
`;

function matchKey(e, accel) {
  const parts = String(accel || "").toLowerCase().split("+").map((x) => x.trim()).filter(Boolean);
  if (!parts.length) return false;
  const key = parts.pop();
  const has = (...n) => n.some((x) => parts.includes(x));
  if (e.ctrlKey !== has("control", "ctrl") || e.altKey !== has("alt") || e.shiftKey !== has("shift") || e.metaKey !== has("meta", "cmd")) return false;
  const k = (e.code || "").replace(/^Key|^Digit/, "").toLowerCase();
  return k === key || String(e.key).toLowerCase() === key;
}

function parseWhen(input, now = new Date()) {
  let s = String(input || "").trim().toLowerCase().replace(/^in\s+/, "").replace(/\s+/g, " ");
  if (!s) return null;
  const U = { s: 1e3, sec: 1e3, secs: 1e3, second: 1e3, seconds: 1e3, m: 6e4, min: 6e4, mins: 6e4, minute: 6e4, minutes: 6e4,
    h: 36e5, hr: 36e5, hrs: 36e5, hour: 36e5, hours: 36e5, d: 864e5, day: 864e5, days: 864e5 };
  let rest = s, ms = 0, any = false, m;
  while ((m = /^(\d+(?:\.\d+)?)\s*([a-z]+)\s*(?:and\s+)?/.exec(rest)) && U[m[2]]) { ms += parseFloat(m[1]) * U[m[2]]; rest = rest.slice(m[0].length); any = true; }
  if (any && !rest.trim()) return new Date(now.getTime() + ms);
  let day = 0, dayWord = false;
  if ((m = /^(tomorrow|tmrw|tmr|today|tonight)\b\s*(at\s+)?/.exec(s))) { day = /^t(omorrow|mrw|mr)$/.test(m[1]) ? 1 : 0; dayWord = true; s = s.slice(m[0].length); if (m[1] === "tonight" && !s) s = "8pm"; }
  s = s.replace(/^at\s+/, "");
  let h, min = 0;
  if (!s) { if (!dayWord) return null; h = 9; }
  else if (s === "noon") h = 12;
  else if (s === "midnight") { h = 0; if (!dayWord) day = 1; }
  else if ((m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?$/.exec(s))) {
    h = +m[1]; min = m[2] ? +m[2] : 0;
    if (h > 23 || min > 59) return null;
    const ap = m[3] && m[3][0];
    if (ap) { if (h > 12 || h === 0) return null; if (ap === "p" && h < 12) h += 12; if (ap === "a" && h === 12) h = 0; }
    else if (!m[2] && h <= 12) {
      const am = new Date(now); am.setHours(h % 12, 0, 0, 0);
      const pm = new Date(now); pm.setHours((h % 12) + 12, 0, 0, 0);
      if (!dayWord) return am > now ? am : pm > now ? pm : new Date(am.getTime() + 864e5);
    }
  } else return null;
  const d = new Date(now); d.setDate(d.getDate() + day); d.setHours(h, min, 0, 0);
  if (!dayWord && d <= now) d.setDate(d.getDate() + 1);
  return d;
}

const fmt = (t) => {
  const d = new Date(t), now = new Date();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const tom = new Date(now); tom.setDate(tom.getDate() + 1);
  if (d.toDateString() === now.toDateString()) return "today " + time;
  if (d.toDateString() === tom.toDateString()) return "tomorrow " + time;
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) + " " + time;
};
const left = (t) => {
  const s = Math.max(0, Math.round((t - Date.now()) / 1000));
  if (s < 60) return "in " + s + "s";
  if (s < 3600) return "in " + Math.round(s / 60) + " min";
  const h = Math.floor(s / 3600), mm = Math.round((s % 3600) / 60);
  return "in " + h + "h" + (mm ? " " + mm + "m" : "");
};

module.exports = class SendLater {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"));
    this.q = BdApi.Data.load(NAME, "queue") || [];
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  saveQ() { BdApi.Data.save(NAME, "queue", this.q); }

  box() { return document.querySelector('form [class*="channelTextArea"] [role="textbox"]'); }
  channelName(id) {
    const ch = this.ChannelStore?.getChannel(id);
    if (!ch) return "a chat";
    if (ch.name) return "#" + ch.name;
    const u = ch.recipients?.[0] && this.UserStore?.getUser(ch.recipients[0]);
    return u ? (u.globalName || u.username) : "a DM";
  }

  async sendNow(item, late) {
    try {
      await this.MA.sendMessage(item.channelId, { content: item.content, tts: false, invalidEmojis: [], validNonShortcutEmojis: [] });
      BdApi.UI.showToast(`${late ? "Sent late" : "Sent"}: scheduled message to ${this.channelName(item.channelId)}`, { type: "success" });
    } catch (e) {
      console.error(NAME, e);
      BdApi.UI.showToast(`Scheduled message to ${this.channelName(item.channelId)} failed: ${(e && e.message) || e}`, { type: "error", timeout: 8000 });
    }
  }
  tick(first) {
    const now = Date.now();
    const due = this.q.filter((x) => x.at <= now);
    if (!due.length) return this.draw();
    this.q = this.q.filter((x) => x.at > now);
    this.saveQ();
    for (const item of due) {
      const late = now - item.at > 90000;
      if (late && this.s.missed === "drop") { BdApi.UI.showToast(`Dropped a scheduled message to ${this.channelName(item.channelId)} (OpsexCord was closed at ${fmt(item.at)})`, { type: "warning", timeout: 8000 }); continue; }
      this.sendNow(item, late || first);
    }
    this.draw();
  }

  schedule(at, content, channelId) {
    if (!content.trim()) return BdApi.UI.showToast("Type your message first", { type: "warning" });
    if (content.length > 4000) return BdApi.UI.showToast("That message is too long", { type: "warning" });
    this.q.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), channelId, content, at: at.getTime() });
    this.q.sort((a, b) => a.at - b.at);
    this.saveQ();
    this.clearBox();
    this.close();
    BdApi.UI.showToast(`Scheduled for ${fmt(at)}`, { type: "success" });
    this.draw();
  }
  clearBox() {
    try { this.CD?.dispatchToLastSubscribed("CLEAR_TEXT"); } catch {}
    setTimeout(() => {
      const b = this.box();
      if (b && b.innerText.trim()) { b.focus(); document.execCommand("selectAll"); document.execCommand("delete"); }
    }, 30);
  }

  place() {
    const form = visibleBox();
    if (!form || !this.SelectedChannelStore?.getChannelId()) { this.btn.classList.remove("show"); if (this.pop.classList.contains("on")) this.close(); return; }
    const r = form.getBoundingClientRect();
    const silent = document.querySelector("#opx-ss-btn.show");
    this.btn.classList.add("show");
    this.btn.style.top = (r.top - 36) + "px";
    this.btn.style.left = (r.left + 4 + (silent ? silent.offsetWidth + 6 : 0)) + "px";
    if (this.pop.classList.contains("on")) {
      const b = this.btn.getBoundingClientRect();
      this.pop.style.left = Math.min(b.left, innerWidth - 350) + "px";
      this.pop.style.top = Math.max(8, b.top - this.pop.offsetHeight - 8) + "px";
    }
  }
  draw() {
    if (!this.btn) return;
    const ch = this.SelectedChannelStore?.getChannelId();
    const here = this.q.filter((x) => x.channelId === ch).length;
    this.btn.classList.toggle("has", here > 0);
    this.btn.innerHTML = CLOCK;
    if (here) this.btn.append(String(here));
    this.btn.title = here ? `${here} scheduled message${here > 1 ? "s" : ""} here (click to see / add)` : "Send later";
    if (this.pop.classList.contains("on")) this.drawList();
  }
  drawList() {
    const ch = this.SelectedChannelStore?.getChannelId();
    const items = this.q.filter((x) => x.channelId === ch);
    this.listEl.replaceChildren();
    this.listEl.style.display = items.length ? "" : "none";
    if (!items.length) return;
    const h = document.createElement("div"); h.className = "h"; h.textContent = "Scheduled here";
    this.listEl.append(h);
    for (const x of items) {
      const it = document.createElement("div"); it.className = "item";
      const tm = document.createElement("span"); tm.className = "tm"; tm.textContent = fmt(x.at); tm.title = left(x.at);
      const tx = document.createElement("span"); tx.className = "tx"; tx.textContent = x.content; tx.title = x.content;
      const now = document.createElement("button"); now.className = "x"; now.textContent = "➤"; now.title = "Send now";
      now.onclick = () => { this.q = this.q.filter((y) => y.id !== x.id); this.saveQ(); this.sendNow(x); this.draw(); };
      const del = document.createElement("button"); del.className = "x"; del.textContent = "✕"; del.title = "Cancel";
      del.onclick = () => { this.q = this.q.filter((y) => y.id !== x.id); this.saveQ(); this.draw(); };
      it.append(tm, tx, now, del); this.listEl.append(it);
    }
  }
  open() {
    const b = this.box();
    this.text = b ? b.innerText.replace(/\n$/, "") : "";
    this.channel = this.SelectedChannelStore.getChannelId();
    this.msgEl.textContent = this.text.trim() ? this.text : "Type your message in the box first, then pick a time.";
    this.msgEl.classList.toggle("empty", !this.text.trim());
    this.input.value = "";
    this.picked = null;
    this.chips.querySelectorAll(".chip").forEach((c) => c.classList.remove("sel"));
    this.update();
    this.pop.classList.add("on");
    this.drawList();
    this.place();
    setTimeout(() => this.input.focus(), 30);
  }
  close() { this.pop.classList.remove("on"); }
  update() {
    const at = this.picked || parseWhen(this.input.value);
    this.at = at;
    const ok = at && at.getTime() > Date.now() + 5000 && at.getTime() < Date.now() + 60 * 864e5;
    this.whenEl.className = "when" + (this.input.value || this.picked ? (ok ? " ok" : " bad") : "");
    this.whenEl.textContent = !this.input.value && !this.picked ? "Try: 10m, 2h, 9pm, tomorrow 8am"
      : ok ? `Sends ${fmt(at)} (${left(at)})` : at ? "Pick a time from now up to 60 days ahead" : "Didn't get that time. Try 10m, 2h, 9:30pm, tomorrow 8am";
    this.goBtn.disabled = !ok || !this.text.trim();
  }
  build() {
    this.btn = document.createElement("div"); this.btn.id = "opx-sl-btn";
    this.btn.onclick = () => (this.pop.classList.contains("on") ? this.close() : this.open());
    this.pop = document.createElement("div"); this.pop.id = "opx-sl-pop";
    const t = document.createElement("div"); t.className = "t"; t.textContent = "Send later";
    this.msgEl = document.createElement("div"); this.msgEl.className = "msg";
    this.chips = document.createElement("div"); this.chips.className = "chips";
    const quick = [["5 min", () => new Date(Date.now() + 3e5)], ["15 min", () => new Date(Date.now() + 9e5)], ["30 min", () => new Date(Date.now() + 18e5)],
      ["1 hour", () => new Date(Date.now() + 36e5)], ["3 hours", () => new Date(Date.now() + 108e5)], ["Tomorrow 9 AM", () => parseWhen("tomorrow 9am")]];
    for (const [label, fn] of quick) {
      const c = document.createElement("button"); c.className = "chip"; c.textContent = label;
      c.onclick = () => { this.chips.querySelectorAll(".chip").forEach((x) => x.classList.remove("sel")); c.classList.add("sel"); this.input.value = ""; this.picked = fn(); this.update(); this.goBtn.focus(); };
      this.chips.append(c);
    }
    this.input = document.createElement("input"); this.input.placeholder = "Or type a time: 45m, 9:30pm, tomorrow 8am…"; this.input.spellcheck = false;
    this.input.oninput = () => { this.picked = null; this.chips.querySelectorAll(".chip").forEach((x) => x.classList.remove("sel")); this.update(); };
    this.whenEl = document.createElement("div"); this.whenEl.className = "when";
    this.goBtn = document.createElement("button"); this.goBtn.className = "go"; this.goBtn.textContent = "Schedule";
    this.goBtn.onclick = () => { this.update(); if (!this.goBtn.disabled) this.schedule(this.at, this.text, this.channel); };
    this.listEl = document.createElement("div"); this.listEl.className = "list";
    this.pop.append(t, this.msgEl, this.chips, this.input, this.whenEl, this.goBtn, this.listEl);
    for (const ev of ["keydown", "keyup", "keypress"]) this.pop.addEventListener(ev, (e) => {
      e.stopPropagation();
      if (ev !== "keydown") return;
      if (e.key === "Escape") { e.preventDefault(); this.close(); this.box()?.focus(); }
      else if (e.key === "Enter" && e.target === this.input) { e.preventDefault(); this.goBtn.click(); }
    });
    document.body.append(this.btn, this.pop);
  }

  start() {
    BdApi.DOM.addStyle(NAME + "-motion", motionCss("opx-sl-btn", "show"));
    BdApi.DOM.addStyle(NAME, CSS);
    const W = BdApi.Webpack;
    this.MA = W.getByKeys("sendMessage", "receiveMessage");
    this.CD = W.getByKeys("ComponentDispatch")?.ComponentDispatch;
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.UserStore = W.getStore("UserStore");
    if (!this.MA) return BdApi.UI.showToast("Send Later: couldn't hook Discord's sending.", { type: "error" });
    this.build();
    this.draw();
    this.unfollow = followBox(() => this.place(), () => this.btn);
    this.tickIv = setInterval(() => this.tick(), 5000);
    this.firstT = setTimeout(() => this.tick(true), 8000);
    this.outside = (e) => { if (this.pop.classList.contains("on") && !this.pop.contains(e.target) && !this.btn.contains(e.target)) this.close(); };
    document.addEventListener("mousedown", this.outside, true);
    this.key = (e) => {
      if (e.repeat || !matchKey(e, this.s.hotkey)) return;
      if (!(e.target instanceof Element && e.target.closest('[role="textbox"]'))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      this.pop.classList.contains("on") ? this.close() : this.open();
    };
    document.addEventListener("keydown", this.key, true);
  }
  stop() {
    this.unfollow?.(); clearInterval(this.tickIv); clearTimeout(this.firstT);
    document.removeEventListener("mousedown", this.outside, true);
    document.removeEventListener("keydown", this.key, true);
    this.btn?.remove(); this.pop?.remove();
    BdApi.DOM.removeStyle(NAME);
    BdApi.DOM.removeStyle(NAME + "-motion");
  }

  getSettingsPanel() {
    const list = this.q.map((x) => ({
      type: "button", id: "q-" + x.id, name: `${fmt(x.at)} → ${this.channelName(x.channelId)}`, note: x.content.slice(0, 140), label: "Cancel",
      onClick: () => { this.q = this.q.filter((y) => y.id !== x.id); this.saveQ(); this.draw(); BdApi.UI.showToast("Cancelled", { type: "info" }); }
    }));
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "text", id: "hotkey", name: "Hotkey", note: "Press it in the message box to schedule what you typed. Click the box, then press the keys you want.", value: this.s.hotkey },
        { type: "dropdown", id: "missed", name: "If OpsexCord was closed when a message was due", value: this.s.missed,
          options: [{ label: "Send it when OpsexCord opens", value: "send" }, { label: "Don't send it", value: "drop" }] },
        ...(list.length ? list : [{ type: "button", id: "none", name: "No scheduled messages", note: "Type a message and click the clock above the message box.", label: "OK", onClick: () => {} }])
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = typeof v === "string" ? v.slice(0, 60) : v; this.save(); } }
    });
  }
};
module.exports.displayName = "Send Later";
module.exports.parseWhen = parseWhen;