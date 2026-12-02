/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "ReadAllButton";
const DEFAULTS = { includeDms: false };
const CSS = `
.opx-ra{display:flex;justify-content:center;margin:4px 0 8px;}
.opx-ra button{all:unset;cursor:pointer;width:48px;padding:5px 0;border-radius:8px;text-align:center;font:600 10.5px/1.15 "gg sans","Segoe UI",sans-serif;
  color:var(--interactive-normal,#b5bac1);background:var(--background-base-low,rgba(255,255,255,.06));transition:background .15s,color .15s;}
.opx-ra button:hover{background:var(--brand-500,#5865f2);color:#fff;}
`;

module.exports = class ReadAllButton {
  constructor() { this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings")); }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  start() {
    const W = BdApi.Webpack;
    this.GuildStore = W.getStore("GuildStore");
    this.GuildChannelStore = W.getStore("GuildChannelStore");
    this.ReadStateStore = W.getStore("ReadStateStore");
    this.ThreadStore = W.getStore("ActiveJoinedThreadsStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    BdApi.DOM.addStyle(NAME, CSS);
    this.mo = new MutationObserver((muts) => { if (muts.every((m) => m.target.isContentEditable)) return; if (!this.t) this.t = setTimeout(() => { this.t = 0; this.place(); }, 250); });
    this.mo.observe(document.body, { childList: true, subtree: true });
    this.place();
  }
  stop() {
    try { this.mo.disconnect(); } catch {}
    document.querySelector(".opx-ra")?.remove();
    BdApi.DOM.removeStyle(NAME);
  }

  place() {
    if (document.querySelector(".opx-ra")) return;
    const nav = document.querySelector('nav[class*="guilds"]');
    const home = nav && (nav.querySelector('[class*="tutorialContainer"]') || nav.querySelector('[data-list-item-id="guildsnav___home"]')?.closest('[class*="listItem"]'));
    if (!home) return;
    const box = document.createElement("div");
    box.className = "opx-ra";
    const b = document.createElement("button");
    b.textContent = "Read all";
    b.title = "Mark every server as read";
    b.addEventListener("click", () => this.readAll());
    box.append(b);
    home.after(box);
  }
  unread(id) { try { return this.ReadStateStore.hasUnread(id); } catch { return false; } }
  readAll() {
    const R = this.ReadStateStore, channels = [];
    const add = (id) => { if (id && this.unread(id)) channels.push({ channelId: id, messageId: R.lastMessageId(id), readStateType: 0 }); };
    for (const g of Object.values(this.GuildStore.getGuilds() || {})) {
      const c = this.GuildChannelStore.getChannels(g.id) || {};
      for (const x of [...(c.SELECTABLE || []), ...(c.VOCAL || [])]) add(x.channel && x.channel.id);
      try { for (const group of Object.values(this.ThreadStore.getActiveJoinedThreadsForGuild(g.id) || {})) for (const t of Object.values(group || {})) add(t.channel ? t.channel.id : t.id); } catch {}
    }
    if (this.s.includeDms) {
      try { for (const c of this.ChannelStore.getSortedPrivateChannels() || []) add(c.id); } catch {}
    }
    if (!channels.length) return BdApi.UI.showToast("Nothing unread");
    this.Dispatcher.dispatch({ type: "BULK_ACK", context: "APP", channels });
    BdApi.UI.showToast(`Marked ${channels.length} channel${channels.length === 1 ? "" : "s"} as read`, { type: "success" });
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [{ type: "switch", id: "includeDms", name: "Also mark DMs as read", value: this.s.includeDms }],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = v; this.save(); } }
    });
  }
};
module.exports.displayName = "Read All Button";