/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

"use strict";
const { app, ipcMain, net, shell } = require("electron");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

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

  const RAW = `https://raw.githubusercontent.com/${REPO}/`;
  const SKIP = /^(docs|release|dist|node_modules|\.github|\.git)\/|(^|\/)\.|\.(mp4|mov|webm|gif|psd|zip|exe|dmg|AppImage)$|^package-lock\.json$/i;
  const inAsar = __dirname.includes(".asar");
  const mode = () => {
    if (inAsar || app.isPackaged) return "release";
    try { fs.accessSync(root, fs.constants.W_OK); return "files"; } catch { return "release"; }
  };
  const blobSha = (buf) => crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob " + buf.length + "\0"), buf])).digest("hex");
  const inside = (rel) => {
    if (typeof rel !== "string" || !rel || rel.includes("\0") || rel.includes("\\")) return null;
    const p = path.resolve(root, rel);
    return p.startsWith(path.resolve(root) + path.sep) ? p : null;
  };
  const getBuf = async (url) => {
    const f = net && typeof net.fetch === "function" ? net.fetch.bind(net) : fetch;
    const r = await f(url, { headers: { "User-Agent": "OpsexCord" }, cache: "no-store" });
    if (!r.ok) throw new Error("Download failed (" + r.status + ")");
    return Buffer.from(await r.arrayBuffer());
  };
  const pickAsset = (rel) => {
    const list = (rel && rel.assets) || [];
    const ok = (a) => a && typeof a.browser_download_url === "string" && a.browser_download_url.startsWith(`https://github.com/${REPO}/releases/download/`);
    if (process.platform === "win32") return list.find((a) => ok(a) && /setup.*\.exe$/i.test(a.name)) || null;
    if (process.platform === "linux" && process.env.APPIMAGE) return list.find((a) => ok(a) && /\.AppImage$/i.test(a.name) && /x64|x86_64|amd64/i.test(a.name)) || list.find((a) => ok(a) && /\.AppImage$/i.test(a.name)) || null;
    return null;
  };

  let plan = null;
  let busy = false;
  let pendingRestart = null;

  const scan = async () => {
    const m = mode();
    const out = { mode: m, version: app.getVersion(), at: Date.now() };
    if (m === "files") {
      const head = await getJson(`${API}/commits/HEAD`);
      const tree = await getJson(`${API}/git/trees/${head.commit.tree.sha}?recursive=1`);
      const files = [];
      for (const t of tree.tree || []) {
        if (t.type !== "blob" || SKIP.test(t.path) || t.size > 4 * 1024 * 1024 || !inside(t.path)) continue;
        let local = null;
        try { local = blobSha(fs.readFileSync(inside(t.path))); } catch {}
        if (local !== t.sha) files.push({ path: t.path, sha: t.sha, isNew: local === null });
      }
      out.commit = head.sha;
      out.message = String((head.commit.message || "").split("\n")[0]).slice(0, 140);
      out.date = (head.commit.committer || head.commit.author || {}).date || "";
      out.files = files.map((f) => f.path);
      out.available = files.length > 0;
      out.restart = files.some((f) => !/^(plugins|public)\//.test(f.path));
      out.deps = files.some((f) => f.path === "package.json");
      plan = { kind: "files", commit: head.sha, files };
    } else {
      const rel = await getJson(`${API}/releases/latest`);
      const asset = pickAsset(rel);
      out.latest = String(rel.tag_name || "");
      out.message = String(rel.name || "").slice(0, 140);
      out.available = !!rel.tag_name && newer(rel.tag_name, app.getVersion());
      out.install = !!asset;
      out.url = rel.html_url;
      plan = { kind: "release", rel, asset };
    }
    return out;
  };

  const download = async (asset, dest) => {
    const f = net && typeof net.fetch === "function" ? net.fetch.bind(net) : fetch;
    const r = await f(asset.browser_download_url, { headers: { "User-Agent": "OpsexCord" } });
    if (!r.ok || !r.body) throw new Error("Download failed (" + r.status + ")");
    const ws = fs.createWriteStream(dest);
    const rd = r.body.getReader();
    let n = 0;
    try {
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        n += value.length;
        if (!ws.write(Buffer.from(value))) await new Promise((ok) => ws.once("drain", ok));
      }
    } finally { await new Promise((ok) => ws.end(ok)); }
    if (asset.size && n !== asset.size) { try { fs.unlinkSync(dest); } catch {} throw new Error("The download was cut off. Try again."); }
  };

  const apply = async () => {
    if (!plan) await scan();
    if (plan.kind === "files") {
      const done = [];
      for (const f of plan.files) {
        const buf = await getBuf(RAW + plan.commit + "/" + f.path.split("/").map(encodeURIComponent).join("/"));
        if (blobSha(buf) !== f.sha) throw new Error("A downloaded file didn't match GitHub: " + f.path);
        const dest = inside(f.path);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        const tmp = dest + ".opx-new";
        fs.writeFileSync(tmp, buf);
        fs.renameSync(tmp, dest);
        done.push(f.path);
      }
      const restart = done.some((p) => !/^(plugins|public)\//.test(p));
      if (done.length) pendingRestart = restart ? "relaunch" : "reload";
      plan = null;
      return { ok: true, files: done, restart, reload: done.length > 0 && !restart, deps: done.includes("package.json") };
    }
    const { rel, asset } = plan;
    if (!newer(rel.tag_name, app.getVersion())) return { ok: true, files: [] };
    if (!asset) { if (/^https:\/\/github\.com\//.test(rel.html_url)) shell.openExternal(rel.html_url); return { ok: true, opened: true }; }
    const dir = path.join(app.getPath("temp"), "opsexcord-update");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, path.basename(asset.name).replace(/[^\w.-]/g, "_"));
    await download(asset, file);
    if (process.platform === "win32") {
      pendingRestart = { win: file };
      return { ok: true, installer: true, restart: true };
    }
    const target = process.env.APPIMAGE;
    const tmp = target + ".opx-new";
    fs.copyFileSync(file, tmp);
    fs.chmodSync(tmp, 0o755);
    fs.renameSync(tmp, target);
    try { fs.unlinkSync(file); } catch {}
    pendingRestart = "relaunch";
    return { ok: true, restart: true };
  };

  const once = (fn) => async (e, ...a) => {
    if (!fromDiscord(e)) return { error: "Not allowed." };
    if (busy) return { error: "Already working on it." };
    busy = true;
    try { return await fn(...a); }
    catch (err) { return { error: String((err && err.message) || err) }; }
    finally { busy = false; }
  };
  ipcMain.handle("upd:mode", (e) => (fromDiscord(e) ? { mode: mode(), version: app.getVersion(), pending: !!pendingRestart } : null));
  ipcMain.handle("upd:scan", once(scan));
  ipcMain.handle("upd:apply", once(apply));
  ipcMain.handle("upd:restart", (e) => {
    if (!fromDiscord(e) || !pendingRestart) return false;
    const p = pendingRestart;
    if (p === "reload") { const win = getMainWindow(); if (win && !win.isDestroyed()) win.webContents.reloadIgnoringCache(); pendingRestart = null; return true; }
    if (p && p.win) {
      const { spawn } = require("child_process");
      spawn(p.win, ["/S", "--force-run"], { detached: true, stdio: "ignore" }).unref();
      setTimeout(() => app.quit(), 600);
      return true;
    }
    app.relaunch(process.env.APPIMAGE ? { execPath: process.env.APPIMAGE } : undefined);
    app.exit(0);
    return true;
  });

  setTimeout(() => { check(false).catch(() => {}); setInterval(() => check(false).catch(() => {}), EVERY); }, FIRST);
}

module.exports = initUpdates;
