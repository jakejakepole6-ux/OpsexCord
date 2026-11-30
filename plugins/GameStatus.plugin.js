/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "GameStatus";
const DEFAULTS = {
  on: false, type: 0, appId: "", name: "", icon: "", details: "", state: "", showTime: true, keepTime: false, startedAt: 0, recent: [],
  image: "", imageText: "", ownAppId: "", asset: "", assetFor: ""
};
const TYPES = [[0, "Playing"], [3, "Watching"], [2, "Listening to"], [5, "Competing in"]];
const SOCKET = "OpsexGameStatus";

const CSS = `
.gs{display:flex;flex-direction:column;gap:14px;color:#dbdee1;font:14px/1.4 "gg sans","Segoe UI",sans-serif}
.gs *{box-sizing:border-box}
.gs-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:12px}
.gs-row .n{font-weight:600;color:#fff}
.gs-row .d{font-size:12.5px;color:#949ba4;margin-top:2px}
.gs-sw{position:relative;width:42px;height:24px;flex:none;border-radius:999px;background:#4e5058;cursor:pointer;transition:background .15s;border:0}
.gs-sw::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}
.gs-sw.on{background:#23a55a}.gs-sw.on::after{transform:translateX(18px)}
.gs-lbl{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#949ba4;margin-bottom:6px}
.gs-seg{display:flex;gap:4px;background:rgba(255,255,255,.04);padding:3px;border-radius:10px;width:max-content}
.gs-seg button{border:0;background:none;color:#b5bac1;font-weight:600;font-size:13px;font-family:inherit;padding:6px 12px;border-radius:8px;cursor:pointer}
.gs-seg button:hover{color:#fff}
.gs-seg button.sel{background:#5865f2;color:#fff}
.gs-in{width:100%;background:#1e1f22;border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:10px 12px;color:#fff;font-size:14px;font-family:inherit;outline:none}
.gs-in:focus{border-color:#5865f2}
.gs-count{float:right;font-weight:600;letter-spacing:0;text-transform:none;color:#6d6f78}
.gs-results{margin-top:6px;max-height:260px;overflow:auto;display:flex;flex-direction:column;gap:2px;background:#1e1f22;border-radius:10px;padding:4px}
.gs-results:empty{display:none}
.gs-res{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:8px;cursor:pointer}
.gs-res:hover,.gs-res.kb{background:rgba(255,255,255,.07)}
.gs-res .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}
.gs-res .tag{font-size:11px;color:#949ba4}
.gs-ico{width:32px;height:32px;flex:none;border-radius:8px;background:#2b2d31;object-fit:cover;display:flex;align-items:center;justify-content:center;font-weight:800;color:#b5bac1;font-size:14px}
.gs-picked{display:flex;align-items:center;gap:12px;padding:10px 12px;background:#1e1f22;border-radius:10px}
.gs-picked .nm{flex:1;font-weight:700;color:#fff}
.gs-btn{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#dbdee1;border-radius:8px;padding:6px 12px;font-weight:600;font-size:13px;font-family:inherit;cursor:pointer}
.gs-btn:hover{background:rgba(255,255,255,.12);color:#fff}
.gs-recent{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.gs-chip{display:flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);border-radius:999px;padding:3px 10px 3px 3px;cursor:pointer;font-size:12.5px;color:#dbdee1}
.gs-chip:hover{background:rgba(255,255,255,.1)}
.gs-chip img,.gs-chip span.i{width:20px;height:20px;border-radius:50%;background:#2b2d31}
.gs-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gs-prev{padding:14px;border-radius:14px;background:linear-gradient(180deg,#232428,#1a1b1e);border:1px solid rgba(255,255,255,.08)}
.gs-prev .h{font-size:12px;font-weight:700;color:#dbdee1;margin-bottom:10px}
.gs-prev .b{display:flex;gap:12px;align-items:center}
.gs-prev .gs-ico{width:60px;height:60px;border-radius:12px;font-size:24px}
.gs-prev .t{min-width:0}
.gs-prev .t div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13.5px;color:#dbdee1}
.gs-prev .t .g{font-weight:700;color:#fff}
.gs-prev .t .tm{color:#23a55a;font-weight:600;font-size:12.5px}
.gs-prev.off{opacity:.45}
.gs-note{font-size:12.5px;color:#949ba4}
.gs-note b{color:#dbdee1}
.gs-picrow{display:flex;gap:14px;align-items:flex-start}
.gs-thumb{width:96px;height:96px;flex:none;border-radius:14px;overflow:hidden;background:#1e1f22;display:flex;align-items:center;justify-content:center;color:#f0b232;font-weight:800;font-size:22px}
.gs-thumb img{width:100%;height:100%;object-fit:cover}
.gs-thumb .gs-ico{width:96px;height:96px;border-radius:14px;font-size:34px}
.gs-picright{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.gs-btns{display:flex;gap:6px;flex-wrap:wrap}
.gs-appbox{margin-top:12px;padding:12px;border-radius:12px;background:rgba(240,178,50,.06);border:1px solid rgba(240,178,50,.25);display:flex;flex-direction:column;gap:8px}
`;

const iconUrl = (id, icon, size = 64) => (id && icon ? `https://cdn.discordapp.com/app-icons/${id}/${icon}.png?size=${size}` : "");
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const icoEl = (id, icon, name, size) => {
  const u = iconUrl(id, icon, size);
  if (u) { const i = el("img", "gs-ico"); i.src = u; i.alt = ""; i.onerror = () => i.replaceWith(icoEl("", "", name)); return i; }
  return el("div", "gs-ico", (String(name || "?").trim()[0] || "?").toUpperCase());
};
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
};

module.exports = class GameStatus {
  constructor() { this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings")); }
  save() { BdApi.Data.save(NAME, "settings", this.s); }

  async games() {
    if (this.list) return this.list;
    if (this.loading) return this.loading;
    return (this.loading = (async () => {
      const F = BdApi.Files;
      let cached = null;
      try { const b = await F?.getBlob("GameStatus-games.json"); if (b) cached = JSON.parse(await b.text()); } catch {}
      if (cached && cached.at > Date.now() - 7 * 864e5 && Array.isArray(cached.list) && cached.list.length) return (this.list = cached.list);
      try {
        const r = await fetch("/api/v9/applications/detectable");
        if (!r.ok) throw new Error("HTTP " + r.status);
        const all = await r.json();
        const list = all.filter((a) => a && a.id && a.name).map((a) => [String(a.id), String(a.name), a.icon || "", (a.aliases || []).join("|").slice(0, 120)]);
        try { await F?.save("GameStatus-games.json", new Blob([JSON.stringify({ at: Date.now(), list })], { type: "application/json" })); } catch {}
        return (this.list = list);
      } catch (e) {
        console.warn(NAME, "couldn't load the game list", e);
        return (this.list = cached?.list || []);
      }
    })());
  }
  search(q) {
    q = q.trim().toLowerCase();
    if (!q || !this.list) return [];
    const out = [];
    for (const g of this.list) {
      const n = g[1].toLowerCase();
      const i = n.indexOf(q);
      const alias = i < 0 && g[3] && g[3].toLowerCase().includes(q);
      if (i < 0 && !alias) continue;
      out.push([i === 0 ? 0 : i > 0 ? 1 : 2, n.length, g]);
    }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 40).map((x) => x[2]);
  }

  activity() {
    if (!this.s.on || !this.s.name.trim()) return null;
    const a = { name: this.s.name.trim().slice(0, 128), type: Number(this.s.type) || 0, flags: 1 };
    if (this.s.appId) a.application_id = this.s.appId;
    if (this.s.details.trim()) a.details = this.s.details.trim().slice(0, 128);
    if (this.s.state.trim()) a.state = this.s.state.trim().slice(0, 128);
    if (this.s.showTime) a.timestamps = { start: this.s.startedAt || Date.now() };
    const app = this.appFor();
    if (this.s.image && this.s.asset && this.s.assetFor === app + "|" + this.s.image) {
      if (!a.application_id) a.application_id = app;
      a.assets = { large_image: this.s.asset };
      if (this.s.imageText.trim()) a.assets.large_text = this.s.imageText.trim().slice(0, 128);
    }
    return a;
  }
  appFor() {
    const own = String(this.s.ownAppId || "").trim();
    return (this.s.image && own) || this.s.appId || own;
  }
  token() { try { return (BdApi.Webpack.getByKeys("getToken", "getId") || BdApi.Webpack.getByKeys("getToken"))?.getToken() || ""; } catch { return ""; } }
  async resolveImage() {
    const app = this.appFor(), url = this.s.image;
    if (!url) { this.s.asset = ""; this.s.assetFor = ""; this.save(); return { ok: true }; }
    if (!app) return { ok: false, why: "Custom games need your app ID for a picture (see below)." };
    if (this.s.assetFor === app + "|" + url && this.s.asset) return { ok: true };
    let key = "";
    try {
      const U = BdApi.Webpack.getByKeys("fetchAssetIds", "getAssetImage");
      if (U) key = (await U.fetchAssetIds(app, [url]))?.[0] || "";
    } catch (e) { console.warn(NAME, "fetchAssetIds", e); }
    if (!key) {
      try {
        const r = await fetch(`/api/v9/applications/${app}/external-assets`, {
          method: "POST", headers: { "Content-Type": "application/json", Authorization: this.token() }, body: JSON.stringify({ urls: [url] })
        });
        const j = await r.json().catch(() => null);
        if (r.ok && Array.isArray(j) && j[0]?.external_asset_path) key = "mp:" + j[0].external_asset_path;
        else return { ok: false, why: r.status === 404 ? "That app ID doesn't exist." : `Discord said no (${r.status}${j && j.message ? ": " + j.message : ""}).` };
      } catch (e) { return { ok: false, why: "Couldn't reach Discord: " + ((e && e.message) || e) }; }
    }
    if (!key) return { ok: false, why: "Discord didn't accept that picture." };
    this.s.asset = key; this.s.assetFor = app + "|" + url; this.save();
    return { ok: true };
  }
  async uploadPicture(file) {
    if (!/^image\//.test(file.type)) throw new Error("That's not a picture");
    if (file.size > 20 * 1048576) throw new Error("Picture is over 20 MB");
    const fd = new FormData();
    fd.append("reqtype", "fileupload");
    fd.append("fileToUpload", file, file.name || "image.png");
    const r = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: fd });
    const t = (await r.text()).trim();
    if (!r.ok || !/^https:\/\//.test(t)) throw new Error("Upload failed: " + t.slice(0, 100));
    return t;
  }

  socket() { try { return this.GW?.getSocket?.() || null; } catch { return null; } }
  hookSocket() {
    const sock = this.socket();
    if (!sock || typeof sock.send !== "function") return false;
    const proto = Object.getPrototypeOf(sock);
    if (this.hooked === proto) return true;
    BdApi.Patcher.unpatchAll(NAME);
    BdApi.Patcher.before(NAME, typeof proto.send === "function" ? proto : sock, "send", (that, args) => {
      if (args[0] !== 3 || !args[1] || typeof args[1] !== "object" || args[1].__gs) return;
      const d = args[1];
      this.last = { status: d.status, since: d.since, afk: d.afk, activities: (d.activities || []).slice() };
      const mine = this.activity();
      d.activities = [...this.last.activities.filter((x) => !(mine && x && x.name === mine.name && x.type === mine.type))];
      if (mine) d.activities.push(mine);
    });
    this.hooked = proto;
    return true;
  }
  base() {
    if (this.last) return this.last;
    let status = "online";
    try { const me = this.UserStore?.getCurrentUser()?.id; status = this.PresenceStore?.getStatus?.(me) || status; } catch {}
    let activities = [];
    try { activities = (this.LocalActivityStore?.getActivities?.() || []).filter((x) => x && x.type === 4); } catch {}
    return { status, since: 0, afk: false, activities };
  }
  push() {
    clearTimeout(this.pushT);
    this.pushT = setTimeout(() => {
      if (this.s.on && !this.s.startedAt) { this.s.startedAt = Date.now(); this.save(); }
      if (!this.hookSocket()) { console.warn(NAME, "Discord's connection isn't ready yet"); return; }
      const b = this.base();
      const mine = this.activity();
      const payload = { status: b.status || "online", since: b.since || 0, afk: !!b.afk, activities: [...b.activities.filter((x) => !(mine && x && x.name === mine.name && x.type === mine.type))] };
      if (mine) payload.activities.push(mine);
      Object.defineProperty(payload, "__gs", { value: true, enumerable: false });
      try {
        this.socket().send(3, payload);
        console.log(NAME, "sent", mine ? `${mine.name} | ${mine.details || ""} | ${mine.state || ""}` : "(cleared)", payload);
      } catch (e) { console.error(NAME, e); }
    }, 900);
  }

  start() {
    BdApi.DOM.addStyle(NAME, CSS);
    const W = BdApi.Webpack;
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    this.GW = W.getStore("GatewayConnectionStore");
    this.UserStore = W.getStore("UserStore");
    this.PresenceStore = W.getStore("PresenceStore");
    this.LocalActivityStore = W.getStore("LocalActivityStore");
    if (!this.GW) return BdApi.UI.showToast("Game Status: couldn't find Discord's connection.", { type: "error" });
    if (!this.s.keepTime) this.s.startedAt = 0;
    this.onConn = () => { this.hooked = null; this.last = null; setTimeout(() => this.push(), 2000); };
    this.Dispatcher?.subscribe("CONNECTION_OPEN", this.onConn);
    this.push();
    this.games();
  }
  stop() {
    clearTimeout(this.pushT);
    this.Dispatcher?.unsubscribe("CONNECTION_OPEN", this.onConn);
    const was = this.s.on;
    this.s.on = false;
    try { if (this.hookSocket()) { const b = this.base(); this.socket().send(3, { status: b.status || "online", since: b.since || 0, afk: !!b.afk, activities: b.activities }); } } catch {}
    this.s.on = was;
    BdApi.Patcher.unpatchAll(NAME);
    this.hooked = null;
    clearInterval(this.prevT);
    BdApi.DOM.removeStyle(NAME);
  }

  getSettingsPanel() {
    const root = el("div", "gs");
    const change = (patch, restartTime) => {
      Object.assign(this.s, patch);
      if (restartTime) this.s.startedAt = 0;
      this.save(); this.push(); drawPreview();
    };

    const onRow = el("div", "gs-row");
    const onTxt = el("div"); onTxt.append(el("div", "n", "Show my game status"), el("div", "d", "Everyone can see it on your profile, in DMs and in the member list."));
    const sw = el("button", "gs-sw" + (this.s.on ? " on" : ""));
    sw.onclick = () => { sw.classList.toggle("on"); change({ on: sw.classList.contains("on") }, true); };
    onRow.append(onTxt, sw);

    const typeBox = el("div"); typeBox.append(el("div", "gs-lbl", "Type"));
    const seg = el("div", "gs-seg");
    for (const [v, label] of TYPES) {
      const b = el("button", Number(this.s.type) === v ? "sel" : "", label);
      b.onclick = () => { seg.querySelectorAll("button").forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); change({ type: v }); };
      seg.append(b);
    }
    typeBox.append(seg);

    const gameBox = el("div");
    const gameLbl = el("div", "gs-lbl", "Game");
    const count = el("span", "gs-count", "loading games…"); gameLbl.append(count);
    const picked = el("div", "gs-picked");
    const finder = el("div");
    const input = el("input", "gs-in"); input.placeholder = "Search any game, or type a name"; input.spellcheck = false;
    const results = el("div", "gs-results");
    const recentBox = el("div", "gs-recent");
    finder.append(input, results, recentBox);
    gameBox.append(gameLbl, picked, finder);

    const choose = (id, name, icon) => {
      const rec = [{ id, name, icon }, ...(this.s.recent || []).filter((r) => r.name !== name)].slice(0, 8);
      change({ appId: id || "", name, icon: icon || "", recent: rec }, true);
      input.value = ""; results.replaceChildren();
      drawPicked();
      this.refreshPic?.();
    };
    const drawPicked = () => {
      picked.replaceChildren();
      const has = !!this.s.name;
      picked.style.display = has ? "" : "none";
      finder.style.display = has ? "none" : "";
      if (!has) { drawRecent(); setTimeout(() => input.focus(), 30); return; }
      const ch = el("button", "gs-btn", "Change");
      ch.onclick = () => { picked.style.display = "none"; finder.style.display = ""; drawRecent(); input.focus(); };
      picked.append(icoEl(this.s.appId, this.s.icon, this.s.name), el("div", "nm", this.s.name), ch);
    };
    const drawRecent = () => {
      recentBox.replaceChildren();
      for (const r of this.s.recent || []) {
        const c = el("div", "gs-chip");
        const u = iconUrl(r.id, r.icon, 32);
        if (u) { const i = el("img"); i.src = u; c.append(i); } else c.append(el("span", "i"));
        c.append(r.name);
        c.onclick = () => choose(r.id, r.name, r.icon);
        recentBox.append(c);
      }
    };
    let kb = -1;
    const drawResults = () => {
      const q = input.value.trim();
      results.replaceChildren();
      kb = -1;
      if (!q) return;
      const hits = this.search(q);
      const exact = hits.some((g) => g[1].toLowerCase() === q.toLowerCase());
      for (const g of hits) {
        const r = el("div", "gs-res");
        r.append(icoEl(g[0], g[2], g[1], 64), el("div", "nm", g[1]));
        r.onclick = () => choose(g[0], g[1], g[2]);
        results.append(r);
      }
      if (!exact) {
        const r = el("div", "gs-res");
        r.append(el("div", "gs-ico", "+"), el("div", "nm", `Use "${q.slice(0, 80)}"`), el("span", "tag", "custom, no icon"));
        r.onclick = () => choose("", q.slice(0, 128), "");
        results.append(r);
      }
    };
    let st = null;
    input.oninput = () => { clearTimeout(st); st = setTimeout(drawResults, 120); };
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      const rows = [...results.children];
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        kb = Math.max(0, Math.min(rows.length - 1, kb + (e.key === "ArrowDown" ? 1 : -1)));
        rows.forEach((r, i) => r.classList.toggle("kb", i === kb)); rows[kb]?.scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") { e.preventDefault(); (rows[kb] || rows[0])?.click(); }
      else if (e.key === "Escape" && this.s.name) { e.preventDefault(); drawPicked(); }
    });
    this.games().then((l) => { count.textContent = l.length ? l.length.toLocaleString() + " games" : "couldn't load the list (you can still type a name)"; if (input.value) drawResults(); });

    const textBox = el("div");
    textBox.append(el("div", "gs-lbl", "Your text (under the game)"));
    const two = el("div", "gs-two");
    const mk = (key, ph) => {
      const i = el("input", "gs-in"); i.placeholder = ph; i.maxLength = 128; i.value = this.s[key]; i.spellcheck = true;
      i.addEventListener("keydown", (e) => e.stopPropagation());
      i.oninput = () => change({ [key]: i.value });
      return i;
    };
    two.append(mk("details", "Line 1, like \"Ranked · Diamond 2\""), mk("state", "Line 2, like \"carrying my team\""));
    textBox.append(two);

    const picBox = el("div");
    picBox.append(el("div", "gs-lbl", "Picture"));
    const picRow = el("div", "gs-picrow");
    const thumb = el("div", "gs-thumb");
    const picRight = el("div", "gs-picright");
    const urlIn = el("input", "gs-in"); urlIn.placeholder = "Paste an image link (or upload one)"; urlIn.spellcheck = false; urlIn.value = this.s.image;
    urlIn.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") useLink(); });
    const btns = el("div", "gs-btns");
    const upBtn = el("button", "gs-btn", "Upload from computer");
    const linkBtn = el("button", "gs-btn", "Use link");
    const rmBtn = el("button", "gs-btn", "Remove");
    btns.append(upBtn, linkBtn, rmBtn);
    const hover = el("input", "gs-in"); hover.placeholder = "Text when someone hovers the picture (optional)"; hover.maxLength = 128; hover.value = this.s.imageText;
    hover.addEventListener("keydown", (e) => e.stopPropagation());
    hover.oninput = () => change({ imageText: hover.value });
    const picMsg = el("div", "gs-note");
    picRight.append(urlIn, btns, hover, picMsg);
    picRow.append(thumb, picRight);
    const appBox = el("div", "gs-appbox");
    const appIn = el("input", "gs-in"); appIn.placeholder = "Your app ID (numbers)"; appIn.value = this.s.ownAppId; appIn.spellcheck = false;
    appIn.addEventListener("keydown", (e) => e.stopPropagation());
    let at = null;
    appIn.oninput = () => { clearTimeout(at); at = setTimeout(() => { this.s.ownAppId = appIn.value.replace(/\D/g, ""); this.save(); applyPic(); }, 600); };
    const help = el("div", "gs-note");
    help.innerHTML = "Custom games need an app ID to show a picture (games from the list don't). It's free and takes a minute:<br>" +
      "1. Open <b>discord.com/developers/applications</b> and click <b>New Application</b>.<br>" +
      "2. Name it the same as your game, then copy the <b>Application ID</b> and paste it here.";
    appBox.append(el("div", "gs-lbl", "Your app ID"), appIn, help);
    picBox.append(picRow, appBox);

    const drawThumb = () => {
      thumb.replaceChildren();
      if (this.s.image) { const i = el("img"); i.src = this.s.image; i.alt = ""; i.onerror = () => { thumb.replaceChildren(el("span", "", "!")); }; thumb.append(i); }
      else thumb.append(icoEl(this.s.appId, this.s.icon, this.s.name || "?", 128));
      rmBtn.style.display = this.s.image ? "" : "none";
      appBox.style.display = !this.s.appId && this.s.name ? "" : "none";
    };
    const applyPic = async () => {
      drawThumb();
      if (!this.s.image) { picMsg.textContent = this.s.appId ? "Using the game's own icon." : ""; this.push(); drawPreview(); return; }
      picMsg.textContent = "Setting the picture\u2026";
      const r = await this.resolveImage();
      picMsg.textContent = r.ok ? "Picture set. Others will see it." : r.why;
      if (!r.ok) appBox.style.display = "";
      picMsg.style.color = r.ok ? "#23a55a" : "#f0b232";
      this.push(); drawPreview();
    };
    this.refreshPic = applyPic;
    const useLink = () => {
      const v = urlIn.value.trim();
      if (v && !/^https:\/\/\S+$/i.test(v)) { picMsg.textContent = "That needs to be an https:// link to a picture."; picMsg.style.color = "#f0b232"; return; }
      this.s.image = v; this.save(); applyPic();
    };
    linkBtn.onclick = useLink;
    rmBtn.onclick = () => { this.s.image = ""; urlIn.value = ""; this.save(); applyPic(); };
    upBtn.onclick = () => {
      const f = el("input"); f.type = "file"; f.accept = "image/*";
      f.onchange = async () => {
        const file = f.files && f.files[0];
        if (!file) return;
        picMsg.style.color = ""; picMsg.textContent = "Uploading\u2026";
        try { const url = await this.uploadPicture(file); this.s.image = url; urlIn.value = url; this.save(); applyPic(); }
        catch (e) { picMsg.textContent = (e && e.message) || String(e); picMsg.style.color = "#f0b232"; }
      };
      f.click();
    };

    const timeRow = el("div", "gs-row");
    const tTxt = el("div"); tTxt.append(el("div", "n", "Show how long I've been playing"), el("div", "d", "Counts from when you turn it on or change the game."));
    const tsw = el("button", "gs-sw" + (this.s.showTime ? " on" : ""));
    tsw.onclick = () => { tsw.classList.toggle("on"); change({ showTime: tsw.classList.contains("on") }); };
    timeRow.append(tTxt, tsw);
    const keepRow = el("div", "gs-row");
    const kTxt = el("div"); kTxt.append(el("div", "n", "Keep the time when OpsexCord restarts"));
    const ksw = el("button", "gs-sw" + (this.s.keepTime ? " on" : ""));
    ksw.onclick = () => { ksw.classList.toggle("on"); change({ keepTime: ksw.classList.contains("on") }); };
    keepRow.append(kTxt, ksw);

    const prev = el("div", "gs-prev");
    const drawPreview = () => {
      prev.replaceChildren();
      prev.classList.toggle("off", !this.s.on || !this.s.name);
      const label = (TYPES.find(([v]) => v === Number(this.s.type)) || TYPES[0])[1];
      prev.append(el("div", "h", this.s.on && this.s.name ? `What others see on your profile · ${label} a game` : "Preview (turn it on to show it)"));
      const b = el("div", "b");
      const t = el("div", "t");
      t.append(el("div", "g", this.s.name || "Pick a game"));
      if (this.s.details.trim()) t.append(el("div", "", this.s.details));
      if (this.s.state.trim()) t.append(el("div", "", this.s.state));
      if (this.s.showTime) { const tm = el("div", "tm", clock(Date.now() - (this.s.startedAt || Date.now())) + " elapsed"); tm.dataset.t = "1"; t.append(tm); }
      if (this.s.image) { const i = el("img", "gs-ico"); i.src = this.s.image; i.alt = ""; b.append(i, t); }
      else b.append(icoEl(this.s.appId, this.s.icon, this.s.name, 128), t);
      prev.append(b);
    };
    clearInterval(this.prevT);
    this.prevT = setInterval(() => {
      if (!prev.isConnected) return clearInterval(this.prevT);
      const tm = prev.querySelector('[data-t="1"]');
      if (tm) tm.textContent = clock(Date.now() - (this.s.startedAt || Date.now())) + " elapsed";
    }, 1000);

    const note = el("div", "gs-note", "The member list and DMs only show \"Playing <game>\". Your two lines and the time show when someone opens your profile. Games from the list show their real icon unless you set your own picture.");

    root.append(onRow, typeBox, gameBox, textBox, picBox, timeRow, keepRow, prev, note);
    drawPicked(); drawPreview(); applyPic();
    return root;
  }
};
module.exports.displayName = "Game Status";