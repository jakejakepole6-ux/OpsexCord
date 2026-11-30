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

const NAME = "SilentSend";
const DEFAULTS = { on: false, autoOff: false, hotkey: "Control+Shift+S" };

const BELL = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"/></svg>';
const BELL_OFF = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66a6.9 6.9 0 0 0-2.6 1.18L19 16.43V16ZM3.7 2.3 2.3 3.7 5.4 6.8A6.9 6.9 0 0 0 5 9v7l-2 2v1h14.6l2.7 2.7 1.4-1.4L3.7 2.3Z"/></svg>';

const CSS = `
#opx-ss-btn{position:fixed;z-index:999;display:none;align-items:center;justify-content:center;gap:6px;height:30px;min-width:30px;padding:0 8px;box-sizing:border-box;border-radius:8px;cursor:pointer;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#b5bac1;font:600 12.5px "gg sans","Segoe UI",sans-serif;transition:background .15s,color .15s,border-color .15s;}
#opx-ss-btn.show{display:flex;}
#opx-ss-btn:hover{background:rgba(255,255,255,.14);color:#fff;}
#opx-ss-btn.silent{background:rgba(240,178,50,.16);border-color:rgba(240,178,50,.55);color:#f0b232;}
#opx-ss-btn svg{width:16px;height:16px;}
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

module.exports = class SilentSend {
  constructor() { this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings")); }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  set(on) {
    this.s.on = !!on;
    this.save();
    this.draw();
  }
  draw() {
    if (!this.btn) return;
    this.btn.classList.toggle("silent", this.s.on);
    this.btn.innerHTML = this.s.on ? BELL_OFF : BELL;
    if (this.s.on) this.btn.append("Silent");
    this.btn.title = this.s.on ? "Silent: your messages won't notify anyone (click to turn off)" : "Send silently (no notifications)";
  }
  place() {
    const box = visibleBox();
    if (!box || !this.SelectedChannelStore?.getChannelId()) return this.btn.classList.remove("show");
    const r = box.getBoundingClientRect();
    this.btn.classList.add("show");
    this.btn.style.top = (r.top - 36) + "px";
    this.btn.style.left = (r.left + 4) + "px";
  }

  start() {
    BdApi.DOM.addStyle(NAME + "-motion", motionCss("opx-ss-btn", "show"));
    BdApi.DOM.addStyle(NAME, CSS);
    const W = BdApi.Webpack;
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    const MA = W.getByKeys("sendMessage", "receiveMessage");
    if (!MA) return BdApi.UI.showToast("Silent Send: couldn't hook Discord's sending.", { type: "error" });

    BdApi.Patcher.before(NAME, MA, "sendMessage", (_, args) => {
      const msg = args[1];
      if (!this.s.on || !msg || typeof msg.content !== "string" || !msg.content.trim()) return;
      if (!/^@silent\s/i.test(msg.content)) msg.content = "@silent " + msg.content;
      if (this.s.autoOff) setTimeout(() => this.set(false), 0);
    });

    this.btn = document.createElement("div");
    this.btn.id = "opx-ss-btn";
    this.btn.onclick = () => this.set(!this.s.on);
    document.body.append(this.btn);
    this.draw();
    this.unfollow = followBox(() => this.place(), () => this.btn);
    this.place();

    this.key = (e) => {
      if (e.repeat || !matchKey(e, this.s.hotkey)) return;
      e.preventDefault(); e.stopPropagation();
      this.set(!this.s.on);
      BdApi.UI.showToast(this.s.on ? "Silent Send on" : "Silent Send off", { type: "info" });
    };
    document.addEventListener("keydown", this.key, true);
  }
  stop() {
    BdApi.Patcher.unpatchAll(NAME);
    this.unfollow?.();
    document.removeEventListener("keydown", this.key, true);
    this.btn?.remove(); this.btn = null;
    BdApi.DOM.removeStyle(NAME);
    BdApi.DOM.removeStyle(NAME + "-motion");
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "switch", id: "on", name: "Silent Send on", note: "Your messages won't notify anyone. Also the bell button above the message box.", value: this.s.on },
        { type: "switch", id: "autoOff", name: "Turn off after one message", note: "So you don't forget it's on.", value: this.s.autoOff },
        { type: "text", id: "hotkey", name: "Hotkey", note: "Click the box, then press the keys you want. Backspace clears it.", value: this.s.hotkey }
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = typeof v === "string" ? v.slice(0, 60) : v; this.save(); if (id === "on") this.draw(); } }
    });
  }
};
module.exports.displayName = "Silent Send";