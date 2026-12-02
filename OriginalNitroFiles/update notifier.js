/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

"use strict";
const { app, ipcMain, net, shell } = require("electron");
const fs = require("fs");
const path = require("path");

const REPO = "jakejakepole6-ux/OpsexCord";
const API = `https://api.github.com/repos/${REPO}`;
const FIRST = 20000;
const EVERY = 6 * 60 * 60 * 1000;

const parseVer = (v) => String(v || "").replace(/^v/i, "").split(/[.+-]/).slice(0, 3).map((n) => parseInt(n, 10) || 0);
const newer = (a, b) => { const x = parseVer(a), y = parseVer(b); for (let i = 0; i < 3; i++) { if (x[i] !== y[i]) return x[i] > y[i]; } return false; };

function initUpdates({ getMainWindow, fromDiscord, root }) {
  const store = path.join(app.getPath("userData"), "opsex-update.json");
  const load = () => { try { return JSON.parse(fs.readFileSync(store, "utf8")) || {}; } catch { return {}; } };
  const save = (d) => { try { fs.writeFileSync(store, JSON.stringify(d)); } catch {} };
  let last = null;

  const stamp = () => {
    let t = 0;
    const scan = (dir, deep) => {
      let names = [];
      try { names = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const d of names) {
        const p = path.join(dir, d.name);
        if (d.isFile() && /\.(js|css|json|html)$/i.test(d.name)) { try { t = Math.max(t, fs.statSync(p).mtimeMs); } catch {} }
        else if (deep && d.isDirectory() && d.name !== "node_modules" && !d.name.startsWith(".")) scan(p, false);
      }
    };
    scan(__dirname, false);
    scan(path.join(root, "plugins"), false);
    return t;
  };

  const getJson = async (url) => {
    const f = net && typeof net.fetch === "function" ? net.fetch.bind(net) : fetch;
    const r = await f(url, { headers: { "User-Agent": "OpsexCord", Accept: "application/vnd.github+json" }, cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  };

  const check = async (manual) => {
    const seen = load();
    const local = app.getVersion();
    let info = null;
    try {
      const rel = await getJson(`${API}/releases/latest`);
      if (rel && rel.tag_name && newer(rel.tag_name, local)) {
        info = { id: "rel:" + rel.tag_name, kind: "release", title: `OpsexCord ${rel.tag_name} is out`, detail: String(rel.name || "").slice(0, 120), url: rel.html_url, current: local };
      }
    } catch {}
    if (!info) {
      try {
        const list = await getJson(`${API}/commits?per_page=1`);
        const c = Array.isArray(list) && list[0];
        const when = c && Date.parse(c.commit && (c.commit.committer || c.commit.author || {}).date);
        if (c && when && when > stamp() + 5 * 60 * 1000) {
          info = { id: "sha:" + c.sha, kind: "commit", title: "New OpsexCord update", detail: String((c.commit.message || "").split("\n")[0]).slice(0, 120), url: c.html_url || `https://github.com/${REPO}/commits`, current: local, date: new Date(when).toISOString() };
        }
      } catch {}
    }
    last = info;
    if (info && (manual || !(seen.dismissed || []).includes(info.id))) {
      const win = getMainWindow();
      if (win && !win.isDestroyed()) win.webContents.send("opsec:update", info);
    }
    return info;
  };

  ipcMain.handle("upd:check", (e) => (fromDiscord(e) ? check(true) : null));
  ipcMain.on("upd:dismiss", (e, id) => {
    if (!fromDiscord(e) || typeof id !== "string") return;
    const d = load();
    d.dismissed = [...new Set([...(d.dismissed || []), id])].slice(-50);
    save(d);
  });
  ipcMain.on("upd:open", (e) => {
    if (!fromDiscord(e) || !last || !/^https:\/\/github\.com\//.test(last.url)) return;
    shell.openExternal(last.url);
  });

  setTimeout(() => { check(false).catch(() => {}); setInterval(() => check(false).catch(() => {}), EVERY); }, FIRST);
}

module.exports = initUpdates;
