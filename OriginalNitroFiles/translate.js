// @name OpsexCord
// @author @geofeed on discord
"use strict";
const { ipcMain, net, session } = require("electron");

// Translation bridge. The Discord page asks over IPC and THIS process makes the request, so the page itself never
// talks to a translation site. Two providers: Google's public endpoint, or a LibreTranslate server (self-host it to keep text private).
//
// Reliability: every call has a timeout. 429, 500, 502, 503, 504, 529 and network errors are retried with exponential backoff + full
// jitter and the Retry-After header is honored. 400-class errors are never retried. Fallback to the other provider only happens when
// the person turned it on, and only after retries ran out. The log says which provider answered and why; it never contains your text or keys.

class HttpError extends Error {
  constructor(status, retryAfterMs, message) { super(message); this.status = status; this.retryAfterMs = retryAfterMs || 0; }
}
class NetError extends Error {}   // timeouts, DNS, connection resets
class BadAnswer extends Error {}  // 200 but not something we can read

const RETRYABLE = new Set([429, 500, 502, 503, 504, 529]);
const FALLBACK_STATUS = new Set([401, 403]);
const isRetryable = (e) => e instanceof NetError || (e instanceof HttpError && RETRYABLE.has(e.status));
const canFallback = (e) => isRetryable(e) || e instanceof BadAnswer || (e instanceof HttpError && FALLBACK_STATUS.has(e.status));
const describe = (e) => (e instanceof HttpError ? "HTTP " + e.status : e instanceof NetError ? "network error" : e instanceof BadAnswer ? "unreadable answer" : "error");

function parseRetryAfter(h, now = Date.now()) {
  if (!h) return 0;
  const s = String(Array.isArray(h) ? h[0] : h).trim();
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(parseFloat(s) * 1000);
  const t = Date.parse(s);
  return Number.isFinite(t) ? Math.max(0, t - now) : 0;
}

// Google's answer: [[["translated chunk","original chunk",...], ...], null, "detected-language", ...]
function parseGoogle(raw) {
  let d;
  try { d = JSON.parse(raw); } catch { throw new BadAnswer("Unreadable answer from the translation service."); }
  if (!Array.isArray(d) || !Array.isArray(d[0])) throw new BadAnswer("Unexpected answer from the translation service.");
  const text = d[0].map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : "")).join("");
  return { text, src: typeof d[2] === "string" ? d[2] : "" };
}

const libreCode = (c) => (c === "auto" ? "auto" : c === "zh-CN" ? "zh" : c.split("-")[0]);
function libreEndpoint(base) {
  let u;
  try { u = new URL(String(base || "")); } catch { throw new Error("The LibreTranslate address isn't a valid URL."); }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("The LibreTranslate address must start with https:// or http://.");
  if (u.username || u.password) throw new Error("Don't put a login in the LibreTranslate address.");
  return u.origin + u.pathname.replace(/\/+$/, "") + "/translate";
}
const libreConfigured = (req) => { try { libreEndpoint(req.libreUrl); return true; } catch { return false; } };

// post(url, headers, body) -> { status, body, headers }  (throws NetError on timeout / network failure)
function makeEngine({ post, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), rand = Math.random, log = () => {}, now = Date.now,
  retries = 2, baseMs = 400, maxWaitMs = 4000, deadlineMs = 20000 }) {
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
  const httpFail = (r) => new HttpError(r.status, parseRetryAfter(r.headers && r.headers["retry-after"], now()), "Translation service error (" + r.status + ").");

  const providers = {
    async google(req) {
      const url = "https://translate.googleapis.com/translate_a/single?" + new URLSearchParams({ client: "gtx", sl: req.from, tl: req.to, dt: "t" });
      const r = await post(url, { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": UA }, "q=" + encodeURIComponent(req.text));
      if (r.status !== 200) throw httpFail(r);
      return parseGoogle(r.body);
    },
    async libre(req) {
      const body = { q: req.text, source: libreCode(req.from), target: libreCode(req.to), format: "text" };
      if (req.libreKey) body.api_key = String(req.libreKey).slice(0, 200);
      const r = await post(libreEndpoint(req.libreUrl), { "Content-Type": "application/json", "User-Agent": UA }, JSON.stringify(body));
      if (r.status !== 200) throw httpFail(r);
      let d = null;
      try { d = JSON.parse(r.body); } catch {}
      if (!d || typeof d.translatedText !== "string") throw new BadAnswer("Unexpected answer from LibreTranslate.");
      return { text: d.translatedText, src: (d.detectedLanguage && d.detectedLanguage.language) || (req.from !== "auto" ? req.from : "") };
    }
  };

  async function withRetry(name, call) {
    const started = now();
    for (let n = 0; ; n++) {
      try { return await call(); }
      catch (err) {
        if (!isRetryable(err) || n >= retries) throw err;
        let wait = Math.floor(rand() * Math.min(maxWaitMs, baseMs * 2 ** n)); // full jitter
        if (err instanceof HttpError && err.retryAfterMs) {
          if (err.retryAfterMs > maxWaitMs) throw err; // asked to wait longer than a chat message can: stop, and report how long
          wait = Math.max(wait, err.retryAfterMs);
        }
        if (now() - started + wait > deadlineMs) throw err;
        log(`${name}: ${describe(err)}, retry ${n + 1}/${retries} in ${wait}ms`);
        await sleep(wait);
      }
    }
  }

  async function run(req) {
    const primary = req.provider === "libre" ? "libre" : "google";
    const order = [primary];
    // the other provider is only tried if the person allowed it, and Libre only if they set up a server
    if (req.fallback) {
      const other = primary === "google" ? "libre" : "google";
      if (other === "google" || libreConfigured(req)) order.push(other);
    }
    let last = null;
    for (let i = 0; i < order.length; i++) {
      const name = order[i];
      try {
        const r = await withRetry(name, () => providers[name](req));
        if (i > 0) log(`answered by ${name} after ${order[i - 1]} failed`);
        return { text: r.text, src: r.src, via: name, fellBack: i > 0 };
      } catch (err) {
        last = err;
        log(`${name} gave up: ${describe(err)}`);
        if (i === order.length - 1 || !canFallback(err)) break;
        log(`falling back to ${order[i + 1]}`);
      }
    }
    throw last;
  }
  return { run };
}

const friendly = (err) => {
  if (err instanceof HttpError && err.status === 429) return "Rate limited by the translation service.";
  if (err instanceof HttpError) return "Translation service error (" + err.status + ").";
  if (err instanceof NetError) return "Couldn't reach the translation service.";
  return String((err && err.message) || err).slice(0, 200);
};

function initTranslate({ fromDiscord }) {
  let ses = null;
  const getSes = () => ses || (ses = session.fromPartition("opsexcord-translate")); // in-memory partition, no cookies kept
  const LANG = /^(auto|[a-z]{2,3}(-[A-Za-z]{2,4})?)$/;
  const MAX_CHARS = 5000;
  const ATTEMPT_TIMEOUT = 8000;

  const post = (url, headers, body) => new Promise((resolve, reject) => {
    let done = false, req = null;
    const fin = (fn, v) => { if (done) return; done = true; clearTimeout(timer); fn(v); };
    const timer = setTimeout(() => { try { req && req.abort(); } catch {} fin(reject, new NetError("The translation service took too long.")); }, ATTEMPT_TIMEOUT);
    try { req = net.request({ url, method: "POST", session: getSes(), useSessionCookies: false, redirect: "error" }); }
    catch (e) { return fin(reject, e); } // a bad URL is a setup problem, not something to retry
    for (const [k, v] of Object.entries(headers)) req.setHeader(k, v);
    req.on("response", (res) => {
      const chunks = []; let size = 0;
      res.on("data", (c) => { chunks.push(c); size += c.length; if (size > 1.5e6) { try { req.abort(); } catch {} fin(reject, new BadAnswer("Response too large.")); } });
      res.on("end", () => fin(resolve, { status: res.statusCode, body: Buffer.concat(chunks).toString("utf8"), headers: res.headers }));
      res.on("error", (e) => fin(reject, new NetError(String(e && e.message))));
    });
    req.on("error", (e) => fin(reject, new NetError(String(e && e.message))));
    req.write(body);
    req.end();
  });

  const engine = makeEngine({ post, log: (m) => console.log("[translate] " + m) });

  ipcMain.handle("tr:run", async (e, req) => {
    if (!fromDiscord(e)) return { ok: false, error: "Rejected." };
    try {
      if (!req || typeof req.text !== "string") return { ok: false, error: "Nothing to translate." };
      const text = req.text.trim();
      if (!text) return { ok: false, error: "Nothing to translate." };
      if (text.length > MAX_CHARS) return { ok: false, error: "That text is too long to translate." };
      const to = String(req.to || ""), from = String(req.from || "auto");
      if (!LANG.test(to) || to === "auto" || !LANG.test(from)) return { ok: false, error: "Unknown language." };
      const r = await engine.run({ text, to, from, provider: req.provider, fallback: !!req.fallback, libreUrl: req.libreUrl, libreKey: req.libreKey });
      return { ok: true, text: r.text, src: r.src, via: r.via, fellBack: r.fellBack };
    } catch (err) {
      const out = { ok: false, error: friendly(err) };
      if (err instanceof HttpError && err.status === 429) out.retryAfter = Math.max(5, Math.ceil((err.retryAfterMs || 60000) / 1000));
      return out;
    }
  });
}

module.exports = initTranslate;
module.exports.__t = { makeEngine, HttpError, NetError, BadAnswer, parseRetryAfter, parseGoogle, isRetryable, canFallback, libreEndpoint };
