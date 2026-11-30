/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "MessageClickActions";
const DEFAULTS = { editOnDouble: true, replyOnDouble: true, ctrlDelete: true };
const SKIP = 'a, button, img, video, [role="button"], [role="textbox"], [contenteditable="true"], [class*="reaction"], [class*="embed"], input, textarea';

module.exports = class MessageClickActions {
  constructor() { this.s = Object.assign({}, DEFAULTS, BdApi.Opsex?.newUser ? { ctrlDelete: false } : {}, BdApi.Data.load(NAME, "settings")); }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  start() {
    const W = BdApi.Webpack;
    this.UserStore = W.getStore("UserStore");
    this.MessageStore = W.getStore("MessageStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.MessageActions = W.getByKeys("sendMessage", "receiveMessage");
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    this.dbl = (e) => this.onDouble(e);
    this.click = (e) => this.onClick(e);
    document.addEventListener("dblclick", this.dbl, true);
    document.addEventListener("click", this.click, true);
  }
  stop() {
    document.removeEventListener("dblclick", this.dbl, true);
    document.removeEventListener("click", this.click, true);
  }

  hit(e) {
    const t = e.target;
    if (!t || !t.closest || t.closest(SKIP)) return null;
    const row = t.closest('[id^="chat-messages-"]');
    if (!row) return null;
    const [, , channelId, messageId] = row.id.split("-");
    const message = this.MessageStore.getMessage(channelId, messageId);
    return message ? { channelId, messageId, message, mine: message.author && message.author.id === this.UserStore.getCurrentUser()?.id } : null;
  }
  onDouble(e) {
    const h = this.hit(e);
    if (!h || !this.MessageActions) return;
    if (h.mine && this.s.editOnDouble && typeof this.MessageActions.startEditMessage === "function") {
      getSelection()?.removeAllRanges();
      this.MessageActions.startEditMessage(h.channelId, h.messageId, h.message.content || "");
    } else if (!h.mine && this.s.replyOnDouble && this.Dispatcher) {
      getSelection()?.removeAllRanges();
      const channel = this.ChannelStore.getChannel(h.channelId);
      if (!channel) return;
      this.Dispatcher.dispatch({ type: "CREATE_PENDING_REPLY", channel, message: h.message, shouldMention: true, showMentionToggle: !!channel.guild_id });
    }
  }
  onClick(e) {
    if (!this.s.ctrlDelete || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    const h = this.hit(e);
    if (!h || !h.mine || !this.MessageActions || typeof this.MessageActions.deleteMessage !== "function") return;
    e.preventDefault(); e.stopPropagation();
    this.MessageActions.deleteMessage(h.channelId, h.messageId);
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "switch", id: "editOnDouble", name: "Double-click to edit", note: "On your own messages.", value: this.s.editOnDouble },
        { type: "switch", id: "replyOnDouble", name: "Double-click to reply", note: "On other people's messages.", value: this.s.replyOnDouble },
        { type: "switch", id: "ctrlDelete", name: "Ctrl+click to delete", note: "Deletes your own message instantly, without asking. Can't be undone.", value: this.s.ctrlDelete }
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = v; this.save(); } }
    });
  }
};
module.exports.displayName = "Message Click Actions";