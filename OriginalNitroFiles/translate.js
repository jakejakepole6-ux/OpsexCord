/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

"use strict";

const { ipcMain, safeStorage, app, net } = require("electron");
const fs = require("fs");
const path = require("path");

const DEEPL_TARGET = { en: "EN-US", "en-gb": "EN-GB", "en-us": "EN-US", "zh-cn": "ZH-HANS", zh: "ZH-HANS", "zh-tw": "ZH-HANT", pt: "PT-BR", "pt-br": "PT-BR", "pt-pt": "PT-PT" };
const fromDeepL = (c) => { const k = String(c || "").toLowerCase(); return k.startsWith("zh") ? "zh-CN" : k.split("-")[0]; };
const base = (c) => String(c || "").toLowerCase().split("-")[0];

function initTranslate({ fromDiscord }) {
  const file = path.join(app.getPath("userData"), "opsex-translate-key.json");
  let store = {};
  try { store = JSON.parse(fs.readFileSync(file, "utf8")) || {}; } catch {}
  const getKey = () => {
    try { return store.enc ? safeStorage.decryptString(Buffer.from(store.enc, "base64")) : String(store.plain || ""); } catch { return ""; }
  };
  const setKey = (key) => {
    store = !key ? {} : safeStorage.isEncryptionAvailable() ? { enc: safeStorage.encryptString(key).toString("base64") } : { plain: key };
    try { fs.writeFileSync(file, JSON.stringify(store)); } catch {}
  };
  const deeplHost = (key) => (/:fx$/.test(key) ? "https://api-free.deepl.com" : "https://api.deepl.com");

  const doFetch = async (url, opts = {}, ms = 9000) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      const f = net && typeof net.fetch === "function" ? net.fetch : fetch;
      return await f(url, Object.assign({}, opts, { signal: ctrl.signal }));
    } catch (e) {
      if (e && e.name === "AbortError") throw Object.assign(new Error("The translation service took too long to answer."), { soft: true });
      throw Object.assign(new Error("Couldn't reach the translation service (" + String((e && e.message) || e).slice(0, 80) + "). Check your internet, VPN or firewall."), { soft: true });
    } finally { clearTimeout(t); }
  };
  const limited = (res) => {
    const ra = Number(res.headers.get("retry-after")) || 60;
    return Object.assign(new Error("Rate limited by the translation service. Waiting " + ra + "s."), { retryAfter: ra, soft: true });
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let deeplChain = Promise.resolve(), deeplLast = 0;
  const deeplSerial = (fn) => {
    const p = deeplChain.then(async () => {
      const wait = deeplLast + 300 - Date.now();
      if (wait > 0) await sleep(wait);
      try { return await fn(); } finally { deeplLast = Date.now(); }
    });
    deeplChain = p.catch(() => {});
    return p;
  };
  async function deeplCall(texts, target) {
    const key = getKey();
    if (!key) throw Object.assign(new Error("No DeepL key yet. Add it in Settings > Translator > Service & privacy."), { soft: true, noKey: true });
    for (let attempt = 0; ; attempt++) {
      const res = await doFetch(deeplHost(key) + "/v2/translate", {
        method: "POST",
        headers: { "Authorization": "DeepL-Auth-Key " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ text: texts, target_lang: target })
      }, 12000);
      if (res.status === 429 && attempt < 1) { await sleep(Math.min(3000, (Number(res.headers.get("retry-after")) || 1.5) * 1000)); continue; }
      if (res.status === 429) throw limited(res);
      if (res.status === 456) throw Object.assign(new Error("Your DeepL monthly limit is used up."), { soft: true });
      if (res.status === 403) throw new Error("DeepL says the key isn't valid. Copy it again from your DeepL account.");
      if (res.status === 400) throw Object.assign(new Error("DeepL doesn't support that language. Pick Google in Translator settings for it, or turn on \"If it fails, try Google\"."), { soft: true, unsupported: true });
      if (!res.ok) throw Object.assign(new Error("DeepL error " + res.status + "."), { soft: true });
      const j = await res.json();
      const list = j && Array.isArray(j.translations) ? j.translations : [];
      if (list.length !== texts.length) throw Object.assign(new Error("DeepL sent an incomplete answer."), { soft: true });
      return list.map((tr) => ({ text: String(tr.text || ""), src: fromDeepL(tr.detected_source_language) }));
    }
  }
  const batches = new Map();
  function viaDeepL(text, to) {
    const target = DEEPL_TARGET[String(to).toLowerCase()] || base(to).toUpperCase();
    return new Promise((resolve, reject) => {
      let b = batches.get(target);
      if (!b) {
        b = { items: [], timer: null };
        batches.set(target, b);
        b.timer = setTimeout(() => flush(target), 60);
      }
      b.items.push({ text, resolve, reject });
      if (b.items.length >= 25) { clearTimeout(b.timer); flush(target); }
    });
  }
  function flush(target) {
    const b = batches.get(target);
    if (!b) return;
    batches.delete(target);
    const items = b.items;
    deeplSerial(() => deeplCall(items.map((x) => x.text), target))
      .then((outs) => items.forEach((x, i) => x.resolve(outs[i])))
      .catch((err) => items.forEach((x) => x.reject(err)));
  }

  async function viaGoogle(text, to) {
    const tl = encodeURIComponent(to), q = encodeURIComponent(text);
    let firstErr = null;
    try {
      const res = await doFetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" + tl + "&dt=t&q=" + q);
      if (res.status === 429) throw limited(res);
      if (!res.ok) throw new Error("Google error " + res.status + ".");
      const j = await res.json();
      const out = (j && Array.isArray(j[0]) ? j[0] : []).map((p) => (p && p[0]) || "").join("");
      if (!out) throw new Error("Google sent an empty answer.");
      return { text: out, src: typeof j[2] === "string" ? j[2] : "" };
    } catch (e) { firstErr = e; }
    try {
      const res = await doFetch("https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=" + tl + "&q=" + q);
      if (res.status === 429) throw limited(res);
      if (!res.ok) throw new Error("Google error " + res.status + ".");
      const j = await res.json();
      if (Array.isArray(j) && Array.isArray(j[0])) return { text: String(j[0][0] || ""), src: String(j[0][1] || "") };
      if (Array.isArray(j) && typeof j[0] === "string") return { text: j[0], src: "" };
      if (j && Array.isArray(j.sentences)) return { text: j.sentences.map((s) => s.trans || "").join(""), src: j.src || "" };
      throw new Error("Google sent an answer OpsexCord doesn't understand.");
    } catch (e2) {
      throw firstErr && firstErr.retryAfter ? firstErr : e2;
    }
  }

  const run1 = (p, req) => (p === "deepl" ? viaDeepL(req.text, req.to) : viaGoogle(req.text, req.to));

  ipcMain.handle("tr:run", async (e, req) => {
    if (!fromDiscord(e)) return { ok: false, error: "not allowed" };
    req = req || {};
    const text = String(req.text || "").slice(0, 5000);
    const to = String(req.to || "en").slice(0, 12);
    if (!text.trim()) return { ok: false, error: "Nothing to translate." };
    const first = req.provider === "deepl" ? "deepl" : "google";
    const r = { text, to };
    const same = (out) => out.src && base(out.src) === base(to);
    try {
      const out = await run1(first, r);
      return { ok: true, text: same(out) ? text : out.text, src: out.src, via: first, same: same(out) };
    } catch (err) {
      const second = first === "deepl" && req.fallback ? "google" : null;
      if (second) {
        try {
          const out = await run1(second, r);
          return { ok: true, text: same(out) ? text : out.text, src: out.src, via: second, fellBack: true, same: same(out) };
        } catch {}
      }
      return { ok: false, error: String(err.message || err), retryAfter: err.retryAfter || 0 };
    }
  });

  ipcMain.handle("tr:status", (e) => {
    if (!fromDiscord(e)) return null;
    const key = getKey();
    return { deepl: !!key, plan: key ? (/:fx$/.test(key) ? "free" : "pro") : "", encrypted: !!store.enc };
  });

  ipcMain.handle("tr:setKey", async (e, key) => {
    if (!fromDiscord(e)) return { ok: false, error: "not allowed" };
    key = String(key || "").replace(/[\s"'`​-‍﻿]/g, "");
    if (!key) { setKey(""); return { ok: true, cleared: true }; }
    if (key.length < 20 || key.length > 200) return { ok: false, error: "That doesn't look like a DeepL key. Copy the whole key and paste it again." };
    try {
      let res = null;
      for (const wait of [0, 1500, 4000]) {
        if (wait) await sleep(wait);
        res = await doFetch(deeplHost(key) + "/v2/usage", { headers: { "Authorization": "DeepL-Auth-Key " + key } });
        if (res.status !== 429 && res.status < 500) break;
      }
      if (res.status === 403) return { ok: false, error: "DeepL says this key isn't valid. Copy it again from your DeepL account." };
      if (res.status === 429 || res.status >= 500) {
        setKey(key);
        return { ok: true, unverified: true, plan: /:fx$/.test(key) ? "free" : "pro" };
      }
      if (!res.ok) return { ok: false, error: "DeepL answered with error " + res.status + ". Try again in a moment." };
      const j = await res.json();
      setKey(key);
      return { ok: true, used: j.character_count || 0, limit: j.character_limit || 0, plan: /:fx$/.test(key) ? "free" : "pro" };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  });

  ipcMain.handle("tr:usage", async (e) => {
    if (!fromDiscord(e)) return null;
    const key = getKey();
    if (!key) return { ok: false, error: "No DeepL key saved." };
    try {
      const res = await doFetch(deeplHost(key) + "/v2/usage", { headers: { "Authorization": "DeepL-Auth-Key " + key } });
      if (!res.ok) return { ok: false, error: "DeepL error " + res.status + "." };
      const j = await res.json();
      return { ok: true, used: j.character_count || 0, limit: j.character_limit || 0 };
    } catch (err) { return { ok: false, error: String(err.message || err) }; }
  });
}

module.exports = initTranslate;