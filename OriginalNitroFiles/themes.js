/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

"use strict";
const { ipcMain, net, session } = require("electron");
const dns = require("dns").promises;
const { isIP } = require("net");

const TEXT_MAX = 40e6;
const IMG_MAX = 5e6;
const IDLE = 20000;
const TIMEOUT = 150000;
const MAX_REDIRECTS = 4;

function allowedUrl(raw) {
  let u;
  try { u = new URL(String(raw)); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(":")) return null;
  return u;
}

function privateIp(ip) {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19));
  }
  const l = String(ip).toLowerCase();
  if (l.startsWith("::ffff:")) return privateIp(l.slice(7));
  return l === "::" || l === "::1" || /^f[cd]/.test(l) || /^fe[89ab]/.test(l);
}

async function publicHost(host) {
  try {
    const all = await dns.lookup(host, { all: true, verbatim: true });
    return all.length > 0 && all.every((r) => !privateIp(r.address));
  } catch { return false; }
}

function initThemes({ fromDiscord }) {
  let ses = null;
  const getSes = () => ses || (ses = session.fromPartition("opsexcord-themes"));

  const fetchBuf = async (url, max) => {
    if (!(await publicHost(new URL(url).hostname))) throw new Error("That address isn't allowed.");
    return fetchRaw(url, max);
  };
  const fetchRaw = (url, max) => new Promise((resolve, reject) => {
    let done = false, req = null, hops = 0;
    const fin = (fn, v) => { if (done) return; done = true; clearTimeout(timer); clearTimeout(hard); fn(v); };
    let timer = null;
    const arm = (ms) => { clearTimeout(timer); timer = setTimeout(() => { try { req && req.abort(); } catch {} fin(reject, new Error("Timed out.")); }, ms); };
    const hard = setTimeout(() => { try { req && req.abort(); } catch {} fin(reject, new Error("Timed out.")); }, TIMEOUT);
    arm(IDLE);
    try { req = net.request({ url, method: "GET", session: getSes(), useSessionCookies: false, redirect: "manual" }); }
    catch (e) { return fin(reject, e); }
    req.setHeader("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36");
    req.setHeader("Accept", "*/*");
    req.on("redirect", (status, method, redirectUrl) => {
      const next = allowedUrl(redirectUrl);
      if (++hops > MAX_REDIRECTS || !next) { try { req.abort(); } catch {} return fin(reject, new Error("Blocked redirect.")); }
      publicHost(next.hostname).then((ok) => {
        if (!ok) { try { req.abort(); } catch {} return fin(reject, new Error("Blocked redirect.")); }
        try { req.followRedirect(); } catch (e) { fin(reject, e); }
      });
    });
    req.on("response", (res) => {
      if (res.statusCode < 200 || res.statusCode >= 300) { try { req.abort(); } catch {} return fin(reject, new Error("HTTP " + res.statusCode)); }
      const chunks = []; let size = 0;
      res.on("data", (c) => { arm(IDLE); chunks.push(c); size += c.length; if (size > max) { try { req.abort(); } catch {} fin(reject, new Error("Too large.")); } });
      res.on("end", () => fin(resolve, { buf: Buffer.concat(chunks), type: String(res.headers["content-type"] || "") }));
      res.on("error", (e) => fin(reject, e));
    });
    req.on("error", (e) => fin(reject, e));
    req.end();
  });

  ipcMain.handle("tl:get", async (e, req) => {
    if (!fromDiscord(e)) return { ok: false, error: "Rejected." };
    try {
      const u = allowedUrl(req && req.url);
      if (!u) return { ok: false, error: "That address isn't allowed." };
      if (req.as === "image") {
        const r = await fetchBuf(u.href, IMG_MAX);
        let type = r.type.split(";")[0].trim().toLowerCase();
        if (!/^image\/(png|jpe?g|gif|webp|avif)$/.test(type)) return { ok: false, error: "Not an image." };
        return { ok: true, dataUrl: `data:${type};base64,${r.buf.toString("base64")}` };
      }
      const r = await fetchBuf(u.href, TEXT_MAX);
      return { ok: true, text: r.buf.toString("utf8") };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err).slice(0, 120) };
    }
  });
}

module.exports = initThemes;