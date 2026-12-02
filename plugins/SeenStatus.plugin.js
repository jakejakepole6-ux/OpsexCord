/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "SeenStatus";
const DEFAULTS = { on: true, dms: true, groups: true, servers: false, hidden: [] };

const SENT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="m8 12.3 2.8 2.7L16.2 9.5"/></svg>';
const SEEN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.6" fill="currentColor"/><path d="m7.8 12.3 2.9 2.8 5.6-5.7" fill="none" stroke="#111214" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const CSS = `
.opx-seen{display:inline-flex;align-items:center;gap:4px;margin-left:6px;vertical-align:-3px;color:#9ba0a8;cursor:default;user-select:none}
.opx-seen svg{width:15px;height:15px}
.opx-seen.seen{color:#c4c9d1}
.opx-seen .w{font-size:11px;font-weight:600;color:#80848e}
.opx-seen .av{width:16px;height:16px;border-radius:50%;object-fit:cover;margin-left:1px}
.opx-seen .av + .av{margin-left:-6px;box-shadow:0 0 0 2px var(--background-primary,#313338)}
.opx-seen .fn{font-size:11.5px;font-weight:600;color:#b5bac1;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.opx-seen .more{font-size:11px;font-weight:700;color:#80848e}
.opx-seen{cursor:pointer;border-radius:6px;padding:1px 3px;margin-left:3px}
.opx-seen:hover{background:rgba(255,255,255,.07)}
#opx-seen-menu{position:fixed;z-index:10000;min-width:200px;padding:6px;border-radius:10px;background:#111214;border:1px solid rgba(255,255,255,.1);box-shadow:0 12px 32px rgba(0,0,0,.5);font:500 14px "gg sans","Segoe UI",sans-serif}
#opx-seen-menu button{display:block;width:100%;text-align:left;border:0;background:none;color:#dbdee1;padding:8px 10px;border-radius:6px;cursor:pointer;font:inherit}
#opx-seen-menu button:hover{background:#5865f2;color:#fff}
#opx-seen-menu button.red{color:#f23f43}
#opx-seen-menu button.red:hover{background:#da373c;color:#fff}
#opx-seen-menu .sep{height:1px;background:rgba(255,255,255,.08);margin:4px 6px}
`;

const WHY = { typing: "started typing", message: "sent a message", reaction: "reacted" };
const snowTime = (id) => { try { return Number((BigInt(id) >> 22n) + 1420070400000n); } catch { return 0; } };

module.exports = class SeenStatus {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"));
    this.state = BdApi.Data.load(NAME, "state") || {};
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  saveState() {
    clearTimeout(this.st);
    this.st = setTimeout(() => {
      const keys = Object.keys(this.state);
      if (keys.length > 400) for (const k of keys.sort((a, b) => (this.state[a].t || 0) - (this.state[b].t || 0)).slice(0, keys.length - 400)) delete this.state[k];
      BdApi.Data.save(NAME, "state", this.state);
    }, 1000);
  }

  me() { try { return this.UserStore.getCurrentUser()?.id; } catch { return null; } }
  watched(channelId) {
    if (!this.s.on || (this.s.hidden || []).includes(channelId)) return false;
    const ch = this.ChannelStore?.getChannel(channelId);
    if (!ch) return false;
    return (ch.type === 1 && this.s.dms) || (ch.type === 3 && this.s.groups) || (this.s.servers && !!ch.guild_id);
  }

  menu(tag, channelId) {
    this.closeMenu();
    const m = document.createElement("div"); m.id = "opx-seen-menu";
    const item = (text, fn, red) => { const b = document.createElement("button"); b.textContent = text; if (red) b.className = "red"; b.onclick = () => { this.closeMenu(); fn(); }; m.append(b); };
    const st = this.state[channelId];
    if (st?.seen) item("Mark as not seen", () => { st.seen = null; st.by = []; st.cleared = true; st.t = Date.now(); this.saveState(); this.redraw(); });
    item("Remove from this message", () => { st && (st.removed = true); this.saveState(); this.redraw(); });
    const sep = document.createElement("div"); sep.className = "sep"; m.append(sep);
    item("Hide seen in this chat", () => { this.s.hidden = [...new Set([...(this.s.hidden || []), channelId])]; this.save(); this.redraw(); BdApi.UI.showToast("Seen ticks hidden in this chat (undo in Seen Status settings)", { type: "info" }); }, true);
    item("Turn off seen ticks", () => { this.s.on = false; this.save(); this.redraw(); BdApi.UI.showToast("Seen ticks off (turn back on in Seen Status settings)", { type: "info" }); }, true);
    document.body.append(m);
    const r = tag.getBoundingClientRect();
    m.style.left = Math.min(r.left, innerWidth - m.offsetWidth - 8) + "px";
    m.style.top = (r.bottom + m.offsetHeight + 8 > innerHeight ? r.top - m.offsetHeight - 6 : r.bottom + 6) + "px";
    this.menuEl = m;
    setTimeout(() => {
      this.menuOff = (e) => { if (!m.contains(e.target)) this.closeMenu(); };
      this.menuKey = (e) => { if (e.key === "Escape") this.closeMenu(); };
      document.addEventListener("mousedown", this.menuOff, true);
      document.addEventListener("keydown", this.menuKey, true);
    }, 0);
  }
  closeMenu() {
    this.menuEl?.remove(); this.menuEl = null;
    if (this.menuOff) document.removeEventListener("mousedown", this.menuOff, true);
    if (this.menuKey) document.removeEventListener("keydown", this.menuKey, true);
    this.menuOff = this.menuKey = null;
  }
  redraw() { document.querySelectorAll(".opx-seen").forEach((x) => x.remove()); this.queueDraw(); }
  name(userId) {
    const u = this.UserStore?.getUser(userId);
    return u ? u.globalName || u.username : "Someone";
  }

  latest(channelId) {
    const me = this.me();
    let arr = [];
    try { const m = this.MessageStore.getMessages(channelId); arr = m?.toArray ? m.toArray() : m?._array || []; } catch {}
    let mine = null;
    const later = [];
    for (let i = arr.length - 1; i >= 0; i--) {
      const m = arr[i];
      if (m.author?.id === me) { mine = m; break; }
      if (m.author && !m.author.bot) later.unshift(m);
    }
    return { mine, later };
  }
  markSeen(channelId, by, why, at) {
    const st = this.state[channelId];
    if (!st) return;
    st.by = st.by || (st.seen ? [st.seen] : []);
    if (st.by.some((x) => x.by === by) || st.by.length >= 50) return;
    const e = { at: at || Date.now(), by, why };
    st.by.push(e);
    st.seen = st.by[0];
    st.t = Date.now();
    this.saveState();
    this.queueDraw();
  }

  onEvent(e) {
    const me = this.me();
    if (!me) return;
    switch (e.type) {
      case "MESSAGE_CREATE": {
        const m = e.message, ch = e.channelId || m?.channel_id;
        if (!m || !ch || !this.watched(ch)) return;
        if (m.author?.id === me) { this.state[ch] = { msg: m.id, seen: null, by: [], t: Date.now() }; this.saveState(); this.queueDraw(); }
        else if (!m.author?.bot && this.state[ch]) this.markSeen(ch, m.author.id, "message", Date.now());
        return;
      }
      case "TYPING_START": {
        if (e.userId === me || !this.state[e.channelId] || !this.watched(e.channelId)) return;
        this.markSeen(e.channelId, e.userId, "typing");
        return;
      }
      case "MESSAGE_REACTION_ADD": {
        const st = this.state[e.channelId];
        if (!st || e.userId === me || e.messageId !== st.msg) return;
        this.markSeen(e.channelId, e.userId, "reaction");
        return;
      }
      case "MESSAGE_DELETE": {
        const st = this.state[e.channelId];
        if (st && st.msg === e.id) { delete this.state[e.channelId]; this.saveState(); }
        return;
      }
      case "CHANNEL_SELECT":
      case "LOAD_MESSAGES_SUCCESS":
        this.queueDraw();
    }
  }

  queueDraw() {
    if (this.drawQ) return;
    this.drawQ = true;
    setTimeout(() => { this.drawQ = false; try { this.draw(); } catch (e) { console.error(NAME, e); } }, 120);
  }
  draw() {
    const ch = this.SelectedChannelStore?.getChannelId();
    const clean = (keep) => document.querySelectorAll(".opx-seen").forEach((x) => { if (x.dataset.ch !== ch || x.dataset.msg !== keep) x.remove(); });
    if (!ch || !this.watched(ch)) return clean(null);
    const { mine, later } = this.latest(ch);
    let st = this.state[ch];
    if (mine && (!st || st.msg !== mine.id)) {
      if (st && snowTime(st.msg) > snowTime(mine.id)) {  }
      else { st = this.state[ch] = { msg: mine.id, seen: null, by: [], t: Date.now() }; this.saveState(); }
    }
    clean(st && !st.removed ? st.msg : null);
    if (!st || st.removed) return;
    st.by = st.by || (st.seen ? [st.seen] : []);
    let changed = false;
    for (const m of later) {
      if (snowTime(m.id) <= snowTime(st.msg) || st.by.some((x) => x.by === m.author.id)) continue;
      if (st.cleared && snowTime(m.id) <= (st.t || 0)) continue;
      st.by.push({ at: snowTime(m.id), by: m.author.id, why: "message" }); changed = true;
    }
    if (changed) { st.by.sort((a, b) => a.at - b.at); st.seen = st.by[0]; this.saveState(); }
    const row = document.getElementById(`chat-messages-${ch}-${st.msg}`);
    if (!row) return;
    const content = row.querySelector(`#message-content-${st.msg}`) || row.querySelector('[id^="message-content-"]');
    const host = content && content.textContent.trim() ? content : row.querySelector('[id^="message-accessories-"]') || content;
    if (!host) return;
    let tag = row.querySelector(".opx-seen");
    const seen = !!st.seen;
    const key = seen ? "seen:" + st.by.map((x) => x.by).join(",") : "sent";
    if (tag && tag.dataset.k === key) return;
    tag?.remove();
    tag = document.createElement("span");
    tag.className = "opx-seen" + (seen ? " seen" : "");
    tag.dataset.ch = ch; tag.dataset.msg = st.msg; tag.dataset.k = key;
    tag.innerHTML = seen ? SEEN : SENT;
    const ch2 = this.ChannelStore.getChannel(ch);
    const many = ch2 && ch2.type !== 1;
    const time = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (seen && many) {
      const first = st.by[0];
      for (const x of st.by.slice(0, 3)) tag.append(this.avatar(x.by));
      const fn = document.createElement("span"); fn.className = "fn"; fn.textContent = this.name(first.by) + " first";
      tag.append(fn);
      if (st.by.length > 3) { const m = document.createElement("span"); m.className = "more"; m.textContent = "+" + (st.by.length - 3); tag.append(m); }
      tag.title = "Seen by, in order:\n" + st.by.map((x, i) => `${i + 1}. ${this.name(x.by)}: ${WHY[x.why] || "replied"} at ${time(x.at)}`).join("\n");
    } else if (seen) {
      tag.title = `Seen ${time(st.seen.at)}: they ${WHY[st.seen.why] || "replied"} after this message`;
    } else tag.title = "Sent. No sign it's been seen yet (nobody has typed, replied or reacted).";
    tag.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); this.menu(tag, ch); });
    host.append(tag);
  }

  avatar(userId) {
    const u = this.UserStore?.getUser(userId);
    const img = document.createElement("img");
    img.className = "av";
    let src = "";
    try { src = u?.getAvatarURL?.(null, 32) || ""; } catch {}
    if (!src) src = `https://cdn.discordapp.com/embed/avatars/${(Number(BigInt(userId) >> 22n) % 6)}.png`;
    img.src = src; img.alt = "";
    return img;
  }

  start() {
    BdApi.DOM.addStyle(NAME, CSS);
    const W = BdApi.Webpack;
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    this.UserStore = W.getStore("UserStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.MessageStore = W.getStore("MessageStore");
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    if (!this.Dispatcher || !this.MessageStore) return BdApi.UI.showToast("Seen Status: couldn't hook Discord.", { type: "error" });
    this.ev = (e) => { try { this.onEvent(e); } catch (err) { console.error(NAME, err); } };
    this.events = ["MESSAGE_CREATE", "TYPING_START", "MESSAGE_REACTION_ADD", "MESSAGE_DELETE", "CHANNEL_SELECT", "LOAD_MESSAGES_SUCCESS"];
    for (const t of this.events) this.Dispatcher.subscribe(t, this.ev);
    this.obs = new MutationObserver((muts) => {
      if (muts.every((m) => m.target.isContentEditable)) return;
      const ch = this.SelectedChannelStore.getChannelId();
      const st = ch && this.state[ch];
      if (!st) return;
      const row = document.getElementById(`chat-messages-${ch}-${st.msg}`);
      if (row && !st.removed && this.watched(ch) && !row.querySelector(".opx-seen")) this.queueDraw();
    });
    const chat = () => document.querySelector('[class*="chatContent"]') || document.querySelector("main") || document.body;
    this.obs.observe(chat(), { childList: true, subtree: true });
    this.reObs = setInterval(() => { const c = chat(); if (c !== this.obsRoot) { this.obsRoot = c; this.obs.disconnect(); this.obs.observe(c, { childList: true, subtree: true }); } }, 3000);
    this.queueDraw();
  }
  stop() {
    for (const t of this.events || []) this.Dispatcher?.unsubscribe(t, this.ev);
    this.obs?.disconnect();
    clearInterval(this.reObs);
    clearTimeout(this.st);
    BdApi.Data.save(NAME, "state", this.state);
    document.querySelectorAll(".opx-seen").forEach((x) => x.remove());
    this.closeMenu();
    BdApi.DOM.removeStyle(NAME);
  }

  getSettingsPanel() {
    const hidden = (this.s.hidden || []).map((id) => {
      const ch = this.ChannelStore?.getChannel(id);
      const nm = !ch ? id : ch.name ? "#" + ch.name : ch.recipients?.length ? ch.recipients.map((u) => this.name(u)).join(", ") : id;
      return { type: "button", id: "h-" + id, name: "Hidden in: " + nm, label: "Show again",
        onClick: () => { this.s.hidden = this.s.hidden.filter((x) => x !== id); this.save(); this.redraw(); BdApi.UI.showToast("Shown again", { type: "info" }); } };
    });
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "switch", id: "on", name: "Show seen ticks", note: "Click any tick to remove it, hide ticks in that chat, or turn them off.", value: this.s.on },
        { type: "switch", id: "dms", name: "In DMs", value: this.s.dms },
        { type: "switch", id: "groups", name: "In group DMs", value: this.s.groups },
        { type: "switch", id: "servers", name: "In servers", note: "In a server, \"seen\" means anyone typed, wrote or reacted after your latest message.", value: this.s.servers },
        { type: "button", id: "clear", name: "Forget all seen info", note: "Clears every tick and who-saw-it-first list saved so far.", label: "Clear",
          onClick: () => { this.state = {}; BdApi.Data.save(NAME, "state", {}); this.redraw(); BdApi.UI.showToast("Cleared", { type: "info" }); } },
        ...hidden
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = v; this.save(); this.redraw(); } }
    });
  }
};
module.exports.displayName = "Seen Status";