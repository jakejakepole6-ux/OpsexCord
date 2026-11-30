/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "VolumeBooster";
const DEFAULTS = { max: 500 };
const STEPS = [100, 150, 200, 300, 400, 500, 700, 1000];

const CSS = `
.opx-vb{display:flex;flex-direction:column;gap:6px;padding:6px 8px 8px;margin:0 0 2px}
.opx-vb .l{display:flex;justify-content:space-between;font:600 12px "gg sans","Segoe UI",sans-serif;color:#b5bac1}
.opx-vb .l b{color:#fff}
.opx-vb .row{display:flex;gap:4px;flex-wrap:wrap}
.opx-vb button{flex:1;min-width:38px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#dbdee1;border-radius:6px;padding:4px 0;font:700 11.5px "gg sans","Segoe UI",sans-serif;cursor:pointer}
.opx-vb button:hover{background:rgba(255,255,255,.14);color:#fff}
.opx-vb button.sel{background:#5865f2;border-color:#5865f2;color:#fff}
.opx-vb button.hot{border-color:rgba(240,178,50,.5);color:#f0b232}
.opx-vb button.hot.sel{background:#f0b232;border-color:#f0b232;color:#111}
`;

const fiberOf = (el) => { const k = el && Object.keys(el).find((x) => x.startsWith("__reactFiber$")); return k ? el[k] : null; };
function findUser(el) {
  let ctx = null;
  let f = null;
  for (let n = el; n && !f; n = n.parentElement) f = fiberOf(n);
  for (let i = 0; f && i < 400; i++, f = f.return) {
    const p = f.memoizedProps;
    if (!p || typeof p !== "object") continue;
    if (!ctx && (p.context === "stream" || p.mediaEngineContext === "stream")) ctx = "stream";
    const id = typeof p.userId === "string" ? p.userId : p.user && typeof p.user.id === "string" ? p.user.id : null;
    if (id && /^\d{15,21}$/.test(id)) {
      if (!ctx && typeof p.context === "string" && /^(default|stream)$/.test(p.context)) ctx = p.context;
      return { userId: id, context: ctx };
    }
  }
  return null;
}

module.exports = class VolumeBooster {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"));
    this.boosts = BdApi.Data.load(NAME, "boosts") || {};
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  saveBoosts() { BdApi.Data.save(NAME, "boosts", this.boosts); }

  engine() { try { return this.MES?.getMediaEngine?.(); } catch { return null; } }
  current(userId, ctx) { return this.boosts[`${userId}:${ctx}`] || 100; }

  audioCtx() {
    if (!this.ac || this.ac.state === "closed") this.ac = new AudioContext({ latencyHint: "interactive" });
    if (this.ac.state === "suspended") this.ac.resume().catch(() => {});
    return this.ac;
  }

  playersFor(userId, force) {
    if (!this.cache) this.cache = new Map();
    const c = this.cache.get(userId);
    const live = c ? c.els.filter((el) => this.alive(el)) : [];
    if (!force && c && (live.length || Date.now() - c.at < 20000)) return live;
    const els = this.search(userId);
    this.cache.set(userId, { els, at: Date.now() });
    return els.filter((el) => this.alive(el));
  }
  alive(el) {
    try {
      const ms = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "srcObject").get.call(el);
      return ms instanceof MediaStream && ms.active && ms.getAudioTracks().some((t) => t.readyState === "live");
    } catch { return false; }
  }
  search(userId) {
    const t0 = performance.now();
    const found = new Set();
    const seen = new Set();
    const seenGrab = new Set();
    let budget = 8000;
    const isMedia = (v) => v instanceof HTMLMediaElement;
    const kids = function* (o) {
      let n = 0;
      if (o instanceof Map) { for (const v of o.values()) { if (++n > 200) return; yield v; } return; }
      if (Array.isArray(o)) { for (const v of o) { if (++n > 200) return; yield v; } return; }
      for (const k in o) { if (++n > 200) return; let v; try { v = o[k]; } catch { continue; } yield v; }
    };
    const grab = (root, depth) => {
      if (!root || typeof root !== "object" || depth < 0 || budget-- <= 0 || seenGrab.has(root)) return;
      if (isMedia(root)) { found.add(root); return; }
      if (root instanceof Node || root === window) return;
      seenGrab.add(root);
      for (const v of kids(root)) if (v && typeof v === "object") grab(v, depth - 1);
    };
    const walk = (o, depth) => {
      if (!o || typeof o !== "object" || depth < 0 || budget-- <= 0 || seen.has(o) || isMedia(o) || o instanceof Node || o === window) return;
      seen.add(o);
      if (o instanceof Map) { if (o.has(userId)) grab(o.get(userId), 3); }
      else {
        try { if (o.userId === userId || o.user_id === userId) grab(o, 3); if (Object.prototype.hasOwnProperty.call(o, userId)) grab(o[userId], 3); } catch {}
      }
      for (const v of kids(o)) if (v && typeof v === "object") walk(v, depth - 1);
    };
    const eng = this.engine();
    try { eng?.eachConnection?.((c) => walk(c, 5)); } catch (e) { console.warn(NAME, e); }
    if (!found.size && budget > 0) walk(eng, 6);
    console.log(NAME, `searched for ${userId}'s audio: ${found.size} found in ${Math.round(performance.now() - t0)} ms`);
    return [...found];
  }

  boostPlayer(el, factor) {
    const proto = HTMLMediaElement.prototype;
    const pd = (n) => Object.getOwnPropertyDescriptor(proto, n);
    let st = el.__opxVb;
    if (factor <= 1.001) {
      if (!st) return true;
      try { st.src.disconnect(); st.gain.disconnect(); } catch {}
      delete el.muted; delete el.volume; delete el.srcObject;
      pd("muted").set.call(el, st.muted);
      pd("volume").set.call(el, st.volume);
      delete el.__opxVb;
      return true;
    }
    if (!st) {
      const stream = pd("srcObject").get.call(el);
      if (!(stream instanceof MediaStream) || !stream.getAudioTracks().length) return false;
      const ac = this.audioCtx();
      st = { muted: pd("muted").get.call(el), volume: pd("volume").get.call(el), factor, ac };
      const connect = (ms) => {
        try { st.src?.disconnect(); } catch {}
        st.src = ac.createMediaStreamSource(ms);
        st.src.connect(st.gain);
      };
      st.gain = ac.createGain();
      st.gain.connect(ac.destination);
      connect(stream);
      st.update = () => { st.gain.gain.setTargetAtTime(st.muted ? 0 : st.volume * st.factor, ac.currentTime, 0.02); };
      Object.defineProperty(el, "muted", { configurable: true, get: () => st.muted, set: (v) => { st.muted = !!v; st.update(); } });
      Object.defineProperty(el, "volume", { configurable: true, get: () => st.volume, set: (v) => { st.volume = Math.max(0, Math.min(1, +v || 0)); st.update(); } });
      Object.defineProperty(el, "srcObject", { configurable: true, get: () => pd("srcObject").get.call(el), set: (v) => {
        pd("srcObject").set.call(el, v);
        if (v instanceof MediaStream && v.getAudioTracks().length) connect(v);
      } });
      pd("muted").set.call(el, true);
      try { if (el.sinkId && ac.setSinkId) ac.setSinkId(el.sinkId).catch(() => {}); } catch {}
      el.__opxVb = st;
    }
    st.factor = factor;
    st.update();
    return true;
  }

  apply(userId, ctx, vol, quiet) {
    const players = this.playersFor(userId, !quiet);
    let ok = 0;
    for (const el of players) { try { if (this.boostPlayer(el, vol / 100)) ok++; } catch (e) { console.error(NAME, e); } }
    if (!quiet) console.log(NAME, `user ${userId}: found ${players.length} audio player(s), boosted ${ok}, to ${vol}%`);
    return ok > 0;
  }
  set(userId, ctx, vol) {
    vol = Math.max(100, Math.min(Number(this.s.max) || 500, vol));
    const key = `${userId}:${ctx || "default"}`;
    if (vol > 100) this.boosts[key] = vol; else delete this.boosts[key];
    this.saveBoosts();
    const ok = this.apply(userId, ctx || "default", vol);
    if (!ok && vol > 100) BdApi.UI.showToast("Couldn't find their audio. Be in a call with them (and they need to have talked once).", { type: "warning", timeout: 6000 });
    else if (!ok) {} else BdApi.UI.showToast(vol > 100 ? `Boosted to ${vol}%` : "Back to normal", { type: "success" });
  }
  reapplyAll() {
    let mine = null;
    try { mine = this.VoiceChannel?.getVoiceChannelId?.(); } catch {}
    if (!mine) return;
    for (const [key, vol] of Object.entries(this.boosts)) {
      const [userId, ctx] = key.split(":");
      try { const vs = this.VoiceStates?.getVoiceStateForUser?.(userId); if (vs && vs.channelId !== mine) continue; } catch {}
      this.apply(userId, ctx, vol, true);
    }
  }

  addRow(menu) {
    if (menu.querySelector(".opx-vb")) return true;
    const slider = menu.querySelector('[id*="volume" i] [role="slider"], [id*="volume" i] [class*="slider"], [role="slider"], [class*="slider_"]');
    if (!slider) return false;
    const item = slider.closest('[role="menuitem"], [id$="-volume"], [class*="item_"]') || slider.parentElement;
    const who = findUser(slider) || findUser(menu) || (this.clicked && findUser(this.clicked));
    if (!who) { console.warn(NAME, "couldn't tell whose volume this is", menu); return true; }
    console.log(NAME, "menu for", who.userId, who.context || "(context guessed)");
    let ctx = who.context;
    if (!ctx) ctx = /stream/i.test(item.id || menu.id || "") || /stream/i.test(item.textContent) ? "stream" : "default";
    const row = document.createElement("div"); row.className = "opx-vb";
    const label = document.createElement("div"); label.className = "l";
    const val = document.createElement("b");
    label.append(ctx === "stream" ? "Stream boost (on top of the slider)" : "Boost (on top of the slider)", val);
    const btns = document.createElement("div"); btns.className = "row";
    const draw = () => {
      const cur = this.current(who.userId, ctx);
      val.textContent = cur + "%";
      btns.querySelectorAll("button").forEach((b) => b.classList.toggle("sel", +b.dataset.v === cur));
    };
    for (const v of STEPS.filter((x) => x <= (Number(this.s.max) || 500))) {
      const b = document.createElement("button");
      b.textContent = v + "%"; b.dataset.v = v;
      if (v > 200) b.classList.add("hot");
      b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); this.set(who.userId, ctx, v); draw(); };
      b.onmousedown = (e) => e.stopPropagation();
      btns.append(b);
    }
    row.append(label, btns);
    row.addEventListener("click", (e) => e.stopPropagation());
    item.after(row);
    draw();
    return true;
  }
  onContext(e) {
    this.clicked = e && e.target instanceof Element ? e.target : null;
    this.obs?.disconnect();
    let tries = 0;
    const look = () => {
      for (const m of document.querySelectorAll('[role="menu"]')) {
        try { if (this.addRow(m)) { this.obs?.disconnect(); return; } } catch (err) { console.error(NAME, err); this.obs?.disconnect(); return; }
      }
      if (++tries > 40) this.obs?.disconnect();
    };
    this.obs = new MutationObserver(look);
    this.obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => this.obs?.disconnect(), 1500);
  }

  start() {
    BdApi.DOM.addStyle(NAME, CSS);
    const W = BdApi.Webpack;
    this.MES = W.getStore("MediaEngineStore");
    this.Audio = W.getByKeys("setLocalVolume", "toggleSelfMute") || W.getByKeys("setLocalVolume");
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    this.VoiceChannel = W.getStore("SelectedVoiceChannelStore");
    this.VoiceStates = W.getStore("VoiceStateStore");
    console.log(NAME, "MediaEngineStore:", !!this.MES, "audio actions:", !!this.Audio, "engine:", !!this.engine());
    this.ctx = (e) => this.onContext(e);
    document.addEventListener("contextmenu", this.ctx, true);

    let t = null;
    this.re = () => { clearTimeout(t); t = setTimeout(() => this.reapplyAll(), 2000); };
    for (const ev of ["RTC_CONNECTION_STATE", "VOICE_STATE_UPDATES", "STREAM_START", "STREAM_CREATE", "STREAM_UPDATE", "MEDIA_ENGINE_CONNECTION_STATE"]) {
      try { this.Dispatcher?.subscribe(ev, this.re); } catch {}
    }
    this.iv = setInterval(() => {
      if (!Object.keys(this.boosts).length) return;
      let inCall = false;
      try { this.engine()?.eachConnection?.(() => { inCall = true; }); } catch {}
      if (inCall) this.reapplyAll();
    }, 8000);
    this.re();
  }
  stop() {
    document.removeEventListener("contextmenu", this.ctx, true);
    this.obs?.disconnect();
    clearInterval(this.iv);
    for (const ev of ["RTC_CONNECTION_STATE", "VOICE_STATE_UPDATES", "STREAM_START", "STREAM_CREATE", "STREAM_UPDATE", "MEDIA_ENGINE_CONNECTION_STATE"]) {
      try { this.Dispatcher?.unsubscribe(ev, this.re); } catch {}
    }
    document.querySelectorAll(".opx-vb").forEach((x) => x.remove());
    for (const c of (this.cache || new Map()).values()) for (const el of c.els) { try { this.boostPlayer(el, 1); } catch {} }
    this.cache = null;
    try { this.ac?.close(); } catch {}
    BdApi.DOM.removeStyle(NAME);
  }

  getSettingsPanel() {
    const US = BdApi.Webpack.getStore("UserStore");
    const rows = Object.entries(this.boosts).map(([key, vol]) => {
      const [id, ctx] = key.split(":");
      const u = US?.getUser(id);
      return { type: "button", id: "b-" + key, name: `${u ? u.globalName || u.username : id}${ctx === "stream" ? " (stream)" : ""}: ${vol}%`, label: "Reset",
        onClick: () => { delete this.boosts[key]; this.saveBoosts(); this.apply(id, ctx, 100); BdApi.UI.showToast("Reset", { type: "info" }); } };
    });
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "dropdown", id: "max", name: "Highest boost", note: "Very high boosts can distort and get really loud. Careful with headphones.", value: String(this.s.max),
          options: [{ label: "300%", value: "300" }, { label: "500%", value: "500" }, { label: "1000%", value: "1000" }] },
        ...(rows.length ? rows : [{ type: "button", id: "none", name: "Nobody boosted yet", note: "Right-click someone in a call and pick a boost under User Volume.", label: "OK", onClick: () => {} }])
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = Number(v) || 500; this.save(); } }
    });
  }
};
module.exports.displayName = "Volume Booster";