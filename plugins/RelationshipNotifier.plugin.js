/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "RelationshipNotifier";
const DEFAULTS = { friends: true, requests: true, groups: true, servers: true, offline: true };
const FRIEND = 1, INCOMING = 3;

module.exports = class RelationshipNotifier {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"));
    this.log = BdApi.Data.load(NAME, "log") || [];
    this.mine = new Set();
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  start() {
    const W = BdApi.Webpack;
    this.UserStore = W.getStore("UserStore");
    this.RelationshipStore = W.getStore("RelationshipStore");
    this.GuildStore = W.getStore("GuildStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    if (!this.Dispatcher || !this.RelationshipStore) return BdApi.UI.showToast("Relationship Notifier: couldn't hook Discord.", { type: "error" });

    BdApi.Patcher.before(NAME, XMLHttpRequest.prototype, "open", (xhr, a) => {
      if (String(a[0]).toUpperCase() !== "DELETE") return;
      const u = String(a[1]);
      let m;
      if ((m = /\/users\/@me\/relationships\/(\d+)/.exec(u))) this.mine.add("u" + m[1]);
      else if ((m = /\/users\/@me\/guilds\/(\d+)/.exec(u))) this.mine.add("g" + m[1]);
      else if ((m = /\/channels\/(\d+)(?:\?|$)/.exec(u))) this.mine.add("c" + m[1]);
    });

    this.onRel = (a) => this.relRemoved(a.relationship);
    this.onGuild = (a) => this.guildRemoved(a.guild);
    this.onChan = (a) => this.channelRemoved(a.channel);
    this.onChange = () => { clearTimeout(this.snapT); this.snapT = setTimeout(() => this.snapshot(), 1500); };
    this.Dispatcher.subscribe("RELATIONSHIP_REMOVE", this.onRel);
    this.Dispatcher.subscribe("GUILD_DELETE", this.onGuild);
    this.Dispatcher.subscribe("CHANNEL_DELETE", this.onChan);
    for (const e of ["RELATIONSHIP_ADD", "RELATIONSHIP_UPDATE", "GUILD_CREATE", "CHANNEL_CREATE", "CONNECTION_OPEN"]) this.Dispatcher.subscribe(e, this.onChange);

    this.last = BdApi.Data.load(NAME, "snapshot");
    this.bootT = setTimeout(() => { if (this.s.offline) this.compareOffline(); this.snapshot(); }, 9000);
  }
  stop() {
    BdApi.Patcher.unpatchAll(NAME);
    clearTimeout(this.bootT); clearTimeout(this.snapT);
    try {
      this.Dispatcher.unsubscribe("RELATIONSHIP_REMOVE", this.onRel);
      this.Dispatcher.unsubscribe("GUILD_DELETE", this.onGuild);
      this.Dispatcher.unsubscribe("CHANNEL_DELETE", this.onChan);
      for (const e of ["RELATIONSHIP_ADD", "RELATIONSHIP_UPDATE", "GUILD_CREATE", "CHANNEL_CREATE", "CONNECTION_OPEN"]) this.Dispatcher.unsubscribe(e, this.onChange);
    } catch {}
  }

  relationships() {
    const R = this.RelationshipStore;
    try { const r = R.getRelationships && R.getRelationships(); if (r && typeof r === "object") return r; } catch {}
    const out = {};
    try { for (const id of R.getFriendIDs()) out[id] = FRIEND; } catch {}
    return out;
  }
  userName(id) {
    const u = this.UserStore.getUser(id);
    return u ? (u.globalName || u.username) + (u.globalName && u.username ? ` (@${u.username})` : "") : null;
  }
  groups() {
    const out = {};
    try {
      const all = this.ChannelStore.getSortedPrivateChannels ? this.ChannelStore.getSortedPrivateChannels() : Object.values(this.ChannelStore.getMutablePrivateChannels?.() || {});
      for (const c of all) if (c && c.type === 3) out[c.id] = c.name || (c.recipients || []).map((id) => this.UserStore.getUser(id)?.username).filter(Boolean).slice(0, 4).join(", ") || "Unnamed group";
    } catch {}
    return out;
  }
  snapshot() {
    const snap = { friends: {}, requests: {}, guilds: {}, groups: this.groups(), at: Date.now() };
    for (const [id, type] of Object.entries(this.relationships())) {
      if (type === FRIEND) snap.friends[id] = this.userName(id) || (this.last?.friends?.[id]) || id;
      if (type === INCOMING) snap.requests[id] = this.userName(id) || id;
    }
    try { for (const g of Object.values(this.GuildStore.getGuilds() || {})) snap.guilds[g.id] = g.name; } catch {}
    const prev = this.last || BdApi.Data.load(NAME, "snapshot");
    if (prev && Object.keys(prev.friends || {}).length > 3 && !Object.keys(snap.friends).length) return;
    this.last = snap;
    BdApi.Data.save(NAME, "snapshot", snap);
  }
  compareOffline() {
    const prev = BdApi.Data.load(NAME, "snapshot");
    if (!prev) return;
    const rel = this.relationships(), guilds = this.GuildStore.getGuilds() || {}, groups = this.groups();
    if (!Object.keys(rel).length) return;
    if (this.s.friends) for (const [id, n] of Object.entries(prev.friends || {})) if (rel[id] !== FRIEND) this.note(`${n} is no longer your friend`, "while you were away");
    if (this.s.servers) for (const [id, n] of Object.entries(prev.guilds || {})) if (!guilds[id]) this.note(`You're no longer in the server ${n}`, "while you were away");
    if (this.s.groups) for (const [id, n] of Object.entries(prev.groups || {})) if (!groups[id]) this.note(`You're no longer in the group ${n}`, "while you were away");
  }

  relRemoved(r) {
    if (!r || !r.id) return;
    if (this.mine.delete("u" + r.id)) return;
    const name = this.userName(r.id) || this.last?.friends?.[r.id] || this.last?.requests?.[r.id] || r.id;
    if (r.type === FRIEND && this.s.friends) this.note(`${name} removed you as a friend`);
    else if (r.type === INCOMING && this.s.requests) this.note(`${name} cancelled their friend request`);
    this.onChange();
  }
  guildRemoved(g) {
    if (!g || !g.id || g.unavailable) return;
    if (this.mine.delete("g" + g.id)) return;
    if (this.s.servers) this.note(`You were removed from the server ${this.last?.guilds?.[g.id] || this.GuildStore.getGuild?.(g.id)?.name || g.name || g.id} (kicked or banned, or it was deleted)`);
    this.onChange();
  }
  channelRemoved(c) {
    if (!c || c.type !== 3) return;
    if (this.mine.delete("c" + c.id)) return;
    if (this.s.groups) this.note(`You were removed from the group ${this.last?.groups?.[c.id] || c.name || "chat"}`);
    this.onChange();
  }
  note(text, when) {
    BdApi.UI.showToast(text + (when ? ` (${when})` : ""), { type: "warning", timeout: 8000 });
    this.log.unshift({ text, at: Date.now(), when: when || "" });
    this.log = this.log.slice(0, 100);
    BdApi.Data.save(NAME, "log", this.log);
  }

  getSettingsPanel() {
    const fmt = (t) => new Date(t).toLocaleString();
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "switch", id: "friends", name: "Unfriended", value: this.s.friends },
        { type: "switch", id: "requests", name: "Friend request cancelled", value: this.s.requests },
        { type: "switch", id: "groups", name: "Removed from a group chat", value: this.s.groups },
        { type: "switch", id: "servers", name: "Removed from a server", note: "Kicked, banned, or the server was deleted.", value: this.s.servers },
        { type: "switch", id: "offline", name: "Check what happened while I was offline", value: this.s.offline },
        { type: "category", id: "history", name: `History (${this.log.length})`, collapsible: true, shown: false,
          settings: this.log.length
            ? [...this.log.slice(0, 30).map((l, i) => ({ type: "button", id: "h" + i, name: l.text, note: fmt(l.at) + (l.when ? " (" + l.when + ")" : ""), label: "·", onClick: () => {} })),
              { type: "button", id: "clear", name: "Clear the history", label: "Clear", onClick: () => { this.log = []; BdApi.Data.save(NAME, "log", []); BdApi.UI.showToast("History cleared"); } }]
            : [{ type: "button", id: "none", name: "Nothing yet", label: "·", onClick: () => {} }] }
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = v; this.save(); } }
    });
  }
};
module.exports.displayName = "Relationship Notifier";