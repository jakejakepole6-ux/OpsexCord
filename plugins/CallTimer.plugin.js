/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "CallTimer";
const CSS = `.opx-ct{margin-left:6px;font-variant-numeric:tabular-nums;opacity:.85;font-weight:500;}`;

const fmt = (ms) => {
  const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const p = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
};

module.exports = class CallTimer {
  start() {
    this.SelectedChannelStore = BdApi.Webpack.getStore("SelectedChannelStore");
    BdApi.DOM.addStyle(NAME, CSS);
    this.channel = null;
    this.since = 0;
    this.iv = setInterval(() => this.tick(), 1000);
    this.tick();
  }
  stop() {
    clearInterval(this.iv);
    for (const e of document.querySelectorAll(".opx-ct")) e.remove();
    BdApi.DOM.removeStyle(NAME);
  }
  label() {
    const el = document.querySelector('[class*="rtcConnectionStatus"] [class*="connection_"], [class*="rtcConnectionStatus"] div[class*="text"]');
    if (el) return el;
    for (const d of document.querySelectorAll('section[class*="panels_"] div, [class*="panels_"] div')) {
      if (!d.childElementCount && /^(voice connected|connecting|rtc connecting)/i.test(d.textContent.trim())) return d;
    }
    return null;
  }
  tick() {
    const ch = this.SelectedChannelStore && this.SelectedChannelStore.getVoiceChannelId();
    if (ch !== this.channel) { this.channel = ch; this.since = Date.now(); }
    const old = document.querySelector(".opx-ct");
    if (!ch) { old && old.remove(); return; }
    const lab = this.label();
    if (!lab) return;
    const t = old && old.previousElementSibling === lab ? old : null;
    if (!t) { old && old.remove(); }
    const span = t || document.createElement("span");
    span.className = "opx-ct";
    span.textContent = fmt(Date.now() - this.since);
    span.title = "Time in this call";
    if (!t) lab.after(span);
  }
};
module.exports.displayName = "Call Timer";