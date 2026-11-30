/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "KeywordAlerts";
const DEFAULTS = { enabled: true, keywords: "", toast: true, showText: true, sound: true, highlight: true, skipFocused: true, ignoreBots: false };

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// "launch" matches the whole word; "launch*" also matches launches / launching
function buildMatcher(list) {
  const parts = String(list || "").split(/[,\n]+/).map((k) => k.trim()).filter(Boolean).slice(0, 60)
    .map((k) => esc(k).replace(/\\\*/g, "[\\p{L}\\p{N}_]*"));
  if (!parts.length) return null;
  try { return new RegExp("(?<![\\p{L}\\p{N}_])(?:" + parts.join("|") + ")(?![\\p{L}\\p{N}_])", "giu"); } catch { return null; }
}

const CSS = `[data-opx-kw]{box-shadow:inset 3px 0 0 #ffb020 !important;background:rgba(255,176,32,.09) !important;}`;

module.exports = class KeywordAlerts {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"));
    this.hits = [];
    this.match = buildMatcher(this.s.keywords);
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  start() {
    const W = BdApi.Webpack;
    this.UserStore = W.getStore("UserStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    if (!this.Dispatcher) return BdApi.UI.showToast("Keyword Alerts: couldn't hook Discord's message events.", { type: "error" });
    this.onMsg = (a) => this.handle(a);
    this.Dispatcher.subscribe("MESSAGE_CREATE", this.onMsg);
    BdApi.DOM.addStyle(NAME, CSS);
    this.observer = new MutationObserver(() => this.queueMark());
    this.observer.observe(document.body, { childList: true, subtree: true });
  }
  stop() {
    try { this.Dispatcher?.unsubscribe("MESSAGE_CREATE", this.onMsg); } catch {}
    this.observer?.disconnect();
    cancelAnimationFrame(this.raf);
    for (const el of document.querySelectorAll("[data-opx-kw]")) delete el.dataset.opxKw;
    BdApi.DOM.removeStyle(NAME);
    try { this.ctx?.close(); } catch {}
  }

  handle(a) {
    if (!this.s.enabled || !this.match || !a || a.optimistic || !a.message) return;
    const m = a.message, me = this.UserStore?.getCurrentUser?.()?.id;
    if (!m.content || !m.author || m.author.id === me) return;
    if (this.s.ignoreBots && m.author.bot) return;
    const channelId = a.channelId || m.channel_id;
    if (this.s.skipFocused && channelId === this.SelectedChannelStore?.getChannelId?.() && document.hasFocus()) return;
    this.match.lastIndex = 0;
    const hit = this.match.exec(m.content);
    if (!hit) return;
    this.hits.push(m.id);
    if (this.hits.length > 100) this.hits.shift();
    this.queueMark();
    const ch = this.ChannelStore?.getChannel?.(channelId);
    const where = ch && ch.name ? "#" + ch.name : "a DM";
    const who = m.author.global_name || m.author.username || "someone";
    if (this.s.toast) {
      const snippet = m.content.replace(/\s+/g, " ").slice(0, 120);
      BdApi.UI.showToast(`\u201c${hit[0]}\u201d in ${where} \u00b7 ${who}` + (this.s.showText ? `: ${snippet}` : ""), { type: "warning", timeout: 6000 });
    }
    if (this.s.sound) this.ding();
  }
  ding() {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      if (c.state === "suspended") c.resume();
      o.type = "sine"; o.frequency.setValueAtTime(880, c.currentTime); o.frequency.setValueAtTime(1175, c.currentTime + 0.09);
      g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.3);
      o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.32);
    } catch {}
  }
  queueMark() {
    if (this.raf || !this.s.highlight || !this.hits.length) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      for (const id of this.hits) {
        if (!/^\d+$/.test(id)) continue;
        const el = document.querySelector(`[id^="chat-messages-"][id$="-${id}"]`);
        if (el && !el.dataset.opxKw) el.dataset.opxKw = "1";
      }
    });
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "switch", id: "enabled", name: "Keyword alerts", value: this.s.enabled },
        { type: "text", id: "keywords", name: "Words to watch for", note: "Separate with commas. Whole words only; end a word with * to also catch endings (launch* matches launching). Not case sensitive.", value: this.s.keywords },
        { type: "switch", id: "toast", name: "Pop-up notice", value: this.s.toast },
        { type: "switch", id: "showText", name: "Include the message text in the notice", note: "Turn off if you share your screen.", value: this.s.showText },
        { type: "switch", id: "sound", name: "Play a sound", value: this.s.sound },
        { type: "switch", id: "highlight", name: "Highlight the message", value: this.s.highlight },
        { type: "switch", id: "skipFocused", name: "Skip the channel I'm looking at", value: this.s.skipFocused },
        { type: "switch", id: "ignoreBots", name: "Ignore bots", value: this.s.ignoreBots }
      ],
      onChange: (cat, id, value) => {
        if (!(id in DEFAULTS)) return;
        if (id === "keywords") { value = String(value).slice(0, 1500); }
        this.s[id] = value;
        this.save();
        if (id === "keywords") this.match = buildMatcher(value);
        if (id === "highlight" && !value) for (const el of document.querySelectorAll("[data-opx-kw]")) delete el.dataset.opxKw;
      }
    });
  }
};
module.exports.displayName = "Keyword Alerts";
module.exports.__t = { buildMatcher };
