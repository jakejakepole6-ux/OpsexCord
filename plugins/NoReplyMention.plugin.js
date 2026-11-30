/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "NoReplyMention";
const DEFAULTS = { enabled: true, inverseShift: false, alwaysPing: "" };

module.exports = class NoReplyMention {
  constructor() { this.s = Object.assign({}, DEFAULTS, BdApi.Opsex?.newUser ? { enabled: false } : {}, BdApi.Data.load(NAME, "settings")); this.shift = false; }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  start() {
    this.Dispatcher = BdApi.Webpack.getByKeys("dispatch", "subscribe", "unsubscribe");
    if (!this.Dispatcher) return BdApi.UI.showToast("No Reply Mention: couldn't hook Discord.", { type: "error" });
    this.key = (e) => { this.shift = e.shiftKey; };
    document.addEventListener("mousedown", this.key, true);
    document.addEventListener("keydown", this.key, true);
    document.addEventListener("keyup", this.key, true);
    BdApi.Patcher.before(NAME, this.Dispatcher, "dispatch", (_, args) => {
      const a = args[0];
      if (!this.s.enabled || !a || a.type !== "CREATE_PENDING_REPLY") return;
      const author = a.message && a.message.author && a.message.author.id;
      const always = String(this.s.alwaysPing || "").split(/[\s,]+/).filter(Boolean);
      if (author && always.includes(author)) return;
      const ping = this.s.inverseShift ? !this.shift : this.shift;
      a.shouldMention = !!ping;
    });
  }
  stop() {
    BdApi.Patcher.unpatchAll(NAME);
    document.removeEventListener("mousedown", this.key, true);
    document.removeEventListener("keydown", this.key, true);
    document.removeEventListener("keyup", this.key, true);
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "switch", id: "enabled", name: "Don't ping when replying", note: "Hold Shift while clicking Reply to ping anyway.", value: this.s.enabled },
        { type: "switch", id: "inverseShift", name: "Flip it", note: "Ping by default, and hold Shift to NOT ping.", value: this.s.inverseShift },
        { type: "text", id: "alwaysPing", name: "Always ping these people", note: "User IDs, separated by spaces (right-click a user > Copy User ID).", value: this.s.alwaysPing }
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = id === "alwaysPing" ? String(v).slice(0, 2000) : v; this.save(); } }
    });
  }
};
module.exports.displayName = "No Reply Mention";