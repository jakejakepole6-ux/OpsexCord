/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

"use strict";

const { ipcMain, app } = require("electron");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");

const MAX_IN = 4 * 1024 ** 3;
const NOMETA = ["-map_metadata", "-1", "-map_metadata:s", "-1", "-map_chapters", "-1", "-fflags", "+bitexact"];

function ffmpegPath() {
  try {
    let p = require("ffmpeg-static");
    if (p && typeof p === "object") p = p.path || p.default;
    if (p) p = String(p).replace(/app\.asar([\\/])/, "app.asar.unpacked$1");
    return p && fs.existsSync(p) ? p : null;
  } catch { return null; }
}

function initCompress({ fromDiscord }) {
  const jobs = new Map();
  const tmp = (ext) => path.join(os.tmpdir(), "opsexcord-" + crypto.randomBytes(8).toString("hex") + ext);
  const clean = (id) => {
    const j = jobs.get(id);
    if (!j) return;
    try { j.child && j.child.kill("SIGKILL"); } catch {}
    for (const f of [j.own ? j.input : null, ...(j.outs || [])]) if (f) fs.promises.unlink(f).catch(() => {});
    jobs.delete(id);
  };
  app.on("will-quit", () => { for (const id of [...jobs.keys()]) clean(id); });

  ipcMain.handle("cx:available", (e) => fromDiscord(e) && !!ffmpegPath());

  ipcMain.handle("cx:begin", (e, { name, filePath, size }) => {
    if (!fromDiscord(e)) return { ok: false };
    const id = crypto.randomBytes(8).toString("hex");
    const ext = (path.extname(String(name || "")) || ".bin").slice(0, 8).replace(/[^.\w]/g, "");
    if (filePath) {
      try {
        const st = fs.statSync(String(filePath));
        if (!st.isFile() || st.size > MAX_IN) return { ok: false, error: "not a usable file" };
        jobs.set(id, { input: String(filePath), own: false, outs: [] });
        return { ok: true, id, needBytes: false };
      } catch {  }
    }
    if (!(size > 0 && size <= MAX_IN)) return { ok: false, error: "file too large" };
    const input = tmp(ext);
    fs.writeFileSync(input, Buffer.alloc(0));
    jobs.set(id, { input, own: true, outs: [] });
    return { ok: true, id, needBytes: true };
  });
  ipcMain.handle("cx:chunk", async (e, id, bytes) => {
    const j = fromDiscord(e) && jobs.get(id);
    if (!j || !j.own) return false;
    await fs.promises.appendFile(j.input, Buffer.from(bytes));
    return true;
  });
  ipcMain.handle("cx:cancel", (e, id) => { if (fromDiscord(e)) clean(id); return true; });

  const run = (j, args, duration, report) => new Promise((resolve, reject) => {
    const bin = ffmpegPath();
    if (!bin) return reject(new Error("ffmpeg isn't installed (npm install ffmpeg-static)"));
    const child = spawn(bin, ["-hide_banner", "-nostdin", "-y", ...args], { windowsHide: true });
    j.child = child;
    let err = "";
    child.stderr.on("data", (d) => {
      const s = d.toString();
      err = (err + s).slice(-4000);
      const m = /time=(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(s);
      if (m && duration > 0) report(Math.min(0.99, (+m[1] * 3600 + +m[2] * 60 + +m[3]) / duration));
    });
    child.on("error", reject);
    child.on("close", (code) => { j.child = null; code === 0 ? resolve() : reject(new Error("ffmpeg failed: " + err.split("\n").filter(Boolean).slice(-3).join(" ").slice(0, 200))); });
  });
  const probe = (j) => new Promise((resolve) => {
    const bin = ffmpegPath();
    if (!bin) return resolve({});
    const c = spawn(bin, ["-hide_banner", "-i", j.input], { windowsHide: true });
    let out = "";
    c.stderr.on("data", (d) => { out += d.toString(); });
    c.on("close", () => {
      const d = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(out);
      const v = /Video: .*?, (\d{2,5})x(\d{2,5})/.exec(out);
      const f = /(\d+(?:\.\d+)?) fps/.exec(out);
      resolve({ duration: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0, width: v ? +v[1] : 0, height: v ? +v[2] : 0, fps: f ? +f[1] : 0, audio: /Audio:/.test(out) });
    });
    c.on("error", () => resolve({}));
  });

  let encoders = null;
  const hasEncoder = (name) => {
    if (encoders === null) {
      try { encoders = require("child_process").execFileSync(ffmpegPath(), ["-hide_banner", "-encoders"], { windowsHide: true, encoding: "utf8", timeout: 10000 }); }
      catch { encoders = ""; }
    }
    return new RegExp("\\s" + name + "\\s").test(encoders);
  };

  const encodeVideo = async (j, info, target, start, len, quality, report) => {
    const dur = len || info.duration;
    const cut = len ? ["-ss", start.toFixed(3), "-t", len.toFixed(3)] : [];
    const av1 = quality === "av1";
    for (const squeeze of av1 ? [0.92, 0.8, 0.68] : [0.95, 0.86, 0.75]) {
      const totalK = Math.floor((target * 8) / 1000 / dur * squeeze);
      const audioK = !info.audio ? 0 : totalK > 1500 ? 128 : totalK > 700 ? 96 : totalK > 300 ? 64 : 40;
      const videoK = totalK - audioK;
      if (videoK < 60) throw new Error(`the video is too long to fit in ${Math.round(target / 1048576)} MB (turn on "Split long videos" in NitroShield)`);
      const fps = info.fps > 31 && videoK < (av1 ? 3000 : 5000) ? 30 : 0;
      const f = fps || info.fps || 30;
      const bpp = (h) => (videoK * 1000) / ((h * 16) / 9 * h * f);
      const need = av1 ? 0.032 : quality === "high" ? 0.05 : 0.055;
      const maxH = [1080, 900, 720, 540, 480, 360, 240].find((h) => bpp(h) >= need) || 240;
      const vf = [`scale=-2:'min(${maxH},ih)':flags=lanczos`, ...(fps ? [`fps=${fps}`] : [])].join(",");
      const out = tmp(".mp4"); j.outs.push(out);
      const audio = info.audio ? ["-c:a", "aac", "-b:a", audioK + "k", "-ac", "2"] : ["-an"];
      if (av1) {
        await run(j, [...cut, "-i", j.input, "-map", "0:v:0", "-map", "0:a:0?", "-vf", vf, "-c:v", "libsvtav1", "-preset", "7",
          "-b:v", videoK + "k", "-g", "240", "-pix_fmt", "yuv420p", ...audio, ...NOMETA, "-movflags", "+faststart", out], dur, report);
      } else {
        const log = tmp(""); j.outs.push(log + "-0.log", log + "-0.log.mbtree");
        const common = [...cut, "-i", j.input, "-map", "0:v:0", "-vf", vf, "-c:v", "libx264", "-preset", quality === "high" ? "slow" : "medium",
          "-b:v", videoK + "k", "-maxrate", Math.round(videoK * 1.5) + "k", "-bufsize", videoK * 2 + "k", "-aq-mode", "3", "-pix_fmt", "yuv420p", "-passlogfile", log];
        await run(j, [...common, "-pass", "1", "-an", "-f", "null", process.platform === "win32" ? "NUL" : "/dev/null"], dur, (p) => report(p * 0.4));
        await run(j, [...common.slice(0, cut.length + 4), "-map", "0:a:0?", ...common.slice(cut.length + 4), "-pass", "2",
          ...audio, ...NOMETA, "-movflags", "+faststart", out], dur, (p) => report(0.4 + p * 0.6));
      }
      if (fs.statSync(out).size <= target) return { out, note: `${maxH}p${fps ? " 30fps" : ""}${av1 ? " AV1" : ""}` };
    }
    throw new Error("couldn't get it small enough");
  };

  ipcMain.handle("cx:run", async (e, id, opts) => {
    const { kind, target, name } = opts || {};
    const j = fromDiscord(e) && jobs.get(id);
    if (!j) return { ok: false, error: "unknown job" };
    const wc = e.sender;
    const report = (p) => { try { wc.send("cx:progress", { id, p }); } catch {} };
    try {
      const info = await probe(j);
      const base = path.basename(String(name || "file"), path.extname(String(name || ""))).slice(0, 80) || "file";
      let result = null;
      if (kind === "video") {
        if (!info.duration) throw new Error("couldn't read the video's length");
        let quality = ["balanced", "high", "av1"].includes(opts.quality) ? opts.quality : "balanced";
        if (quality === "av1" && !hasEncoder("libsvtav1")) quality = "high";
        const floorK = Math.max(600, Number(opts.floorK) || (quality === "high" ? 4000 : 2500));
        const maxParts = Math.max(1, Math.min(10, Number(opts.maxParts) || 1));
        const parts = Math.min(maxParts, Math.max(1, Math.ceil((info.duration * floorK * 1000) / 8 / (target * 0.9))));
        const len = info.duration / parts;
        const files = [];
        let note = "";
        for (let i = 0; i < parts; i++) {
          const one = await encodeVideo(j, info, target, i * len, parts > 1 ? len : 0, quality, (p) => report((i + p) / parts));
          files.push({ out: one.out, name: parts > 1 ? `${base} (part ${i + 1} of ${parts}).mp4` : base + ".mp4", type: "video/mp4" });
          note = one.note + (parts > 1 ? `, ${parts} parts` : "");
        }
        result = { files, note };
      } else if (kind === "gif") {
        for (const [scale, fps] of [[1, 20], [0.75, 15], [0.55, 12], [0.4, 10], [0.3, 8]]) {
          const out = tmp(".gif"); j.outs.push(out);
          await run(j, ["-i", j.input, "-vf", `fps=${fps},scale=trunc(iw*${scale}/2)*2:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`, ...NOMETA, out], info.duration, report);
          if (fs.statSync(out).size <= target) { result = { files: [{ out, name: base + ".gif", type: "image/gif" }], note: Math.round(scale * 100) + "% size" }; break; }
        }
      } else if (kind === "audio") {
        if (!info.duration) throw new Error("couldn't read the audio's length");
        const k = Math.min(192, Math.floor((target * 8) / 1000 / info.duration * 0.93));
        if (k < 24) throw new Error("the audio is too long to fit");
        const out = tmp(".mp3"); j.outs.push(out);
        await run(j, ["-i", j.input, "-vn", "-c:a", "libmp3lame", "-b:a", k + "k", ...NOMETA, out], info.duration, report);
        if (fs.statSync(out).size <= target) result = { files: [{ out, name: base + ".mp3", type: "audio/mpeg" }], note: k + " kbps" };
      } else if (kind === "strip") {
        const ext = (path.extname(String(name || "")) || ".mp4").toLowerCase().slice(0, 8).replace(/[^.\w]/g, "");
        const out = tmp(ext); j.outs.push(out);
        await run(j, ["-i", j.input, "-map", "0", "-c", "copy", ...NOMETA, ...(/^\.(mp4|mov|m4v|m4a|3gp)$/.test(ext) ? ["-movflags", "+faststart"] : []), out], info.duration, report);
        result = { files: [{ out, name: base + ext, type: String(opts.type || "") }], note: "hidden info removed" };
      } else throw new Error("can't compress this kind of file");
      if (!result) throw new Error("couldn't get it small enough");
      if (kind === "strip" && result.files.some((f) => fs.statSync(f.out).size > target)) throw new Error("too big after cleaning");
      const files = [];
      for (const f of result.files) files.push({ data: await fs.promises.readFile(f.out), name: f.name, type: f.type });
      report(1);
      return { ok: true, files, note: result.note };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err).slice(0, 300) };
    } finally {
      clean(id);
    }
  });
}

module.exports = initCompress;