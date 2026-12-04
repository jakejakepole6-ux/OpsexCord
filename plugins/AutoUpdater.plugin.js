/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "AutoUpdater";
const DEFAULTS = { on: false, restart: false, last: 0, lastResult: "", told: false };
const FIRST = 45 * 1000;
const EVERY = 3 * 60 * 60 * 1000;

const CSS = `
.oau{display:flex;flex-direction:column;gap:14px;padding:18px 24px 28px;color:#e9eaf0;font-size:14px;font-family:"gg sans","Segoe UI",system-ui,sans-serif;overflow:auto;min-height:0;flex:1}
.oau *{box-sizing:border-box}
.oau-box{background:#0f0f12;border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:12px}
.oau-row{display:flex;align-items:center;gap:14px}
.oau-row .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.oau-row b{font-size:14px;color:#fff}
.oau-row span{font-size:12.5px;color:#9a9ba6;line-height:1.4}
.oau-sw{position:relative;width:40px;height:24px;flex:none;cursor:pointer}
.oau-sw input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.oau-sw i{position:absolute;inset:0;pointer-events:none;border-radius:99px;background:#4e5058;transition:background .15s}
.oau-sw i::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .18s}
.oau-sw input:checked+i{background:#3ba55d}
.oau-sw input:checked+i::after{transform:translateX(16px)}
.oau-st{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06)}
.oau-st .d{width:10px;height:10px;border-radius:50%;flex:none;background:#747f8d}
.oau-st.ok .d{background:#3ba55d;box-shadow:0 0 10px #3ba55d}
.oau-st.new .d{background:#5865f2;box-shadow:0 0 10px #5865f2}
.oau-st.err .d{background:#ed4245;box-shadow:0 0 10px #ed4245}
.oau-st.work .d{background:#faa61a;animation:oau-p 1s ease-in-out infinite}
@keyframes oau-p{50%{opacity:.35}}
.oau-st .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.oau-st b{font-size:14px;color:#fff}
.oau-st span{font-size:12.5px;color:#9a9ba6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.oau-btns{display:flex;gap:8px;flex-wrap:wrap}
.oau-btn{border:0;border-radius:9px;padding:8px 14px;font:inherit;font-size:13px;font-weight:600;color:#fff;background:#5865f2;cursor:pointer}
.oau-btn.alt{background:rgba(255,255,255,.09);color:#e9eaf0}
.oau-btn.go{background:#3ba55d}
.oau-btn:hover{filter:brightness(1.12)}.oau-btn:disabled{opacity:.5;cursor:default;filter:none}
.oau-files{margin:0;padding:10px 12px;border-radius:9px;background:rgba(0,0,0,.3);font:12px/1.6 ui-monospace,Consolas,monospace;color:#b0b2be;max-height:160px;overflow:auto;white-space:pre}
.oau-warn{font-size:12.5px;color:#f3c26b;line-height:1.45}
#oau-bar{position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:100000;display:flex;align-items:center;gap:14px;max-width:min(560px,calc(100vw - 40px));padding:12px 14px 12px 16px;border-radius:12px;background:rgba(18,19,24,.95);border:1px solid rgba(255,255,255,.1);box-shadow:0 14px 40px rgba(0,0,0,.45);color:#f2f3f5;font:13px/1.35 "gg sans","Segoe UI",system-ui,sans-serif;animation:oau-in .25s ease-out}
@keyframes oau-in{from{opacity:0;transform:translate(-50%,-10px)}}
#oau-bar .d{width:10px;height:10px;border-radius:50%;background:#3ba55d;box-shadow:0 0 10px #3ba55d;flex:none}
#oau-bar .t{flex:1;min-width:0}#oau-bar b{display:block;font-size:14px}#oau-bar span{display:block;color:#b5bac1}
`;

const el = (tag, props, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k in n && typeof v !== "string") n[k] = v;
    else n.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) n.append(typeof c === "string" ? document.createTextNode(c) : c);
  return n;
};
const ago = (t) => {
  if (!t) return "never";
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return Math.round(s / 60) + " min ago";
  if (s < 86400) return Math.round(s / 3600) + " h ago";
  return new Date(t).toLocaleDateString();
};

module.exports = class AutoUpdater {
  start() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings") || {});
    this.info = null;
    this.state = { kind: "idle" };
    BdApi.DOM.addStyle(NAME, CSS);
    this.api = window.OPSEC && window.OPSEC.updates;
    if (this.s.on) this.arm();
    if (!this.s.told) {
      this.s.told = true;
      this.save();
      setTimeout(() => BdApi.UI.showToast("Auto updates are off. Turn them on in Settings (Ctrl+Alt+S) \u2192 Updates.", { type: "info", timeout: 7000 }), 8000);
    }
  }

  stop() {
    this.disarm();
    document.getElementById("oau-bar")?.remove();
    BdApi.DOM.removeStyle(NAME);
  }

  save() { BdApi.Data.save(NAME, "settings", this.s); }
  ready() { return !!(this.api && typeof this.api.scan === "function"); }

  arm() {
    this.disarm();
    if (!this.ready()) return;
    const wait = Math.max(FIRST, this.s.last + EVERY - Date.now());
    this.t1 = setTimeout(() => { this.run(true); this.t2 = setInterval(() => this.run(true), EVERY); }, Math.min(wait, EVERY));
  }
  disarm() { clearTimeout(this.t1); clearInterval(this.t2); }

  set(kind, title, detail) {
    this.state = { kind, title, detail };
    this.draw();
  }

  async run(auto) {
    if (!this.ready() || this.state.kind === "work") return;
    if (auto && !this.s.on) return;
    this.set("work", "Checking for updates\u2026", "");
    const r = await this.api.scan().catch((e) => ({ error: e.message }));
    this.s.last = Date.now();
    this.save();
    if (!r || r.error) return this.set("err", "Couldn't check for updates", (r && r.error) || "No answer from OpsexCord.");
    this.info = r;
    if (!r.available) { this.s.lastResult = "up to date"; this.save(); return this.set("ok", "You're up to date", r.mode === "files" ? "Matches the newest files on GitHub." : "You have v" + r.version + "."); }
    const what = r.mode === "files" ? r.files.length + " file" + (r.files.length === 1 ? "" : "s") + " changed" : r.latest + " is out";
    this.set("new", "Update ready", what + (r.message ? " \u00b7 " + r.message : ""));
    if (auto) await this.install(true);
  }

  async install(auto) {
    if (!this.ready()) return;
    this.set("work", "Updating OpsexCord\u2026", this.info && this.info.mode === "release" ? "Downloading the new version." : "Downloading the new files.");
    const r = await this.api.apply().catch((e) => ({ error: e.message }));
    if (!r || r.error) return this.set("err", "Update failed", (r && r.error) || "No answer from OpsexCord.");
    if (r.opened) return this.set("new", "Download the new version", "Your system can't update by itself, so the download page opened.");
    if (!r.files?.length && !r.restart && !r.installer) return this.set("ok", "You're up to date", "");
    this.info = null;
    this.s.lastResult = "updated";
    this.save();
    const how = r.installer ? "Restart to install it." : r.reload ? "Reload to finish." : "Restart to finish.";
    this.set("ok", "Updated", (r.files?.length ? r.files.length + " file" + (r.files.length === 1 ? "" : "s") + " updated. " : "") + how + (r.deps ? " New packages too: run npm install in the OpsexCord folder." : ""));
    this.pending = r.installer ? "Install" : r.reload ? "Reload" : "Restart";
    if (auto && this.s.restart && !r.deps) return this.api.restart();
    this.bar(how);
  }

  bar(how) {
    document.getElementById("oau-bar")?.remove();
    const later = el("button", { class: "oau-btn alt", text: "Later", onclick: () => box.remove() });
    const go = el("button", { class: "oau-btn go", text: this.pending || "Restart", onclick: () => this.api.restart() });
    const box = el("div", { id: "oau-bar" }, el("i", { class: "d" }), el("div", { class: "t" }, el("b", { text: "OpsexCord updated" }), el("span", { text: how })), go, later);
    document.body.append(box);
  }

  draw() {
    const root = this.root;
    if (!root || !root.isConnected) return;
    root.textContent = "";
    const sw = (k, name, note, after) => {
      const inp = el("input", { type: "checkbox", checked: !!this.s[k] });
      inp.onchange = () => { this.s[k] = inp.checked; this.save(); after && after(); this.draw(); };
      return el("div", { class: "oau-row" }, el("div", { class: "t" }, el("b", { text: name }), el("span", { text: note })), el("label", { class: "oau-sw" }, inp, el("i")));
    };
    const main = el("div", { class: "oau-box" },
      sw("on", "Update automatically", "Off by default. When on, OpsexCord checks GitHub every few hours and installs updates by itself.", () => { if (this.s.on) { this.arm(); this.run(false); } else this.disarm(); }));
    if (this.s.on) main.append(sw("restart", "Restart by itself after updating", "Off: you pick when to restart."));
    root.append(main);
    if (!this.ready()) {
      root.append(el("div", { class: "oau-box" }, el("div", { class: "oau-warn", text: "This needs the newest main.js, updates.js and Preload.js. Get them from GitHub once, then updates are automatic." })));
      return;
    }
    const st = this.state;
    const kind = st.kind === "idle" ? "" : st.kind;
    const title = st.title || (this.s.lastResult === "up to date" ? "You're up to date" : "Not checked yet");
    const detail = st.detail || "Last check: " + ago(this.s.last);
    const box = el("div", { class: "oau-box" }, el("div", { class: "oau-st " + kind }, el("i", { class: "d" }), el("div", { class: "t" }, el("b", { text: title }), el("span", { text: detail, title: detail }))));
    const btns = el("div", { class: "oau-btns" });
    const busy = st.kind === "work";
    btns.append(el("button", { class: "oau-btn alt", text: "Check now", disabled: busy, onclick: () => this.run(false) }));
    if (this.info && this.info.available) btns.append(el("button", { class: "oau-btn", text: this.info.mode === "release" && !this.info.install ? "Open download" : "Update now", disabled: busy, onclick: () => this.install(false) }));
    if (this.pending) btns.append(el("button", { class: "oau-btn go", text: this.pending + " now", onclick: () => this.api.restart() }));
    box.append(btns);
    if (this.info && this.info.mode === "files" && this.info.files.length) box.append(el("pre", { class: "oau-files", text: this.info.files.join("\n") }));
    root.append(box);
    if (this.mode === "files") root.append(el("div", { class: "oau-box" }, el("div", { class: "oau-warn", text: "You're running OpsexCord from its folder, so updating replaces its files with the newest ones from GitHub. Changes you made to those files are lost. Your own extra plugins aren't touched." })));
  }

  getSettingsPanel() {
    this.root = el("div", { class: "oau" });
    this.draw();
    if (this.ready()) this.api.mode().then((m) => { if (m) { this.mode = m.mode; this.draw(); } }).catch(() => {});
    return this.root;
  }
};
module.exports.displayName = "Updates";
