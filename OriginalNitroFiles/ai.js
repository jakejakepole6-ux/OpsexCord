/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

"use strict";

const { ipcMain, safeStorage, app } = require("electron");
const fs = require("fs");
const path = require("path");

const PROVIDERS = {
  gemini: { name: "Google Gemini", keyRe: /^\S{20,400}$/ },
  groq: { name: "Groq", keyRe: /^\S{20,400}$/ }
};

function initAI({ fromDiscord }) {
  const file = path.join(app.getPath("userData"), "opsex-ai-keys.json");
  let store = {};
  try { store = JSON.parse(fs.readFileSync(file, "utf8")) || {}; } catch {}
  if (store.keys && store.keys.opencode) { delete store.keys.opencode; try { fs.writeFileSync(file, JSON.stringify(store), { mode: 0o600 }); } catch {} }
  const save = () => { try { fs.writeFileSync(file, JSON.stringify(store), { mode: 0o600 }); } catch (e) { console.error("[ai] save", e); } };
  const getKey = (p) => {
    const v = store.keys && store.keys[p];
    if (!v) return "";
    try { return v.enc ? safeStorage.decryptString(Buffer.from(v.enc, "base64")) : String(v.plain || ""); } catch { return ""; }
  };
  const setKey = (p, key) => {
    store.keys = store.keys || {};
    if (!key) { delete store.keys[p]; save(); return; }
    store.keys[p] = safeStorage.isEncryptionAvailable() ? { enc: safeStorage.encryptString(key).toString("base64") } : { plain: key };
    save();
  };
  const modelCache = {};
  const jobs = new Map();

  async function listModels(p, key) {
    if (p === "gemini") {
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error?.message || "HTTP " + r.status);
      return (j.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
        .map((m) => String(m.name).replace(/^models\//, ""));
    }
    const r = await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: "Bearer " + key } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || "HTTP " + r.status);
    return (j.data || []).filter((m) => m.active !== false).map((m) => String(m.id));
  }
  const ver = (id) => { const m = /(\d+(?:\.\d+)?)/.exec(id); return m ? parseFloat(m[1]) : 0; };

  const TIERS = {
    gemini: [
      ["S", /^gemini-[\d.]+-pro/],
      ["A", /^gemini-[\d.]+-flash(?!-lite)|^gemini-flash-latest/],
      ["B", /^gemini-[\d.]+-flash-lite|^gemini-flash-lite/],
      ["C", /^gemma/]
    ],
    groq: [
      ["S", /gpt-oss-120b|kimi-k[2-9]/],
      ["A", /qwen3|llama-4-maverick|llama-3\.3-70b|deepseek/],
      ["B", /llama-4-scout|gpt-oss-20b|mistral|gemma/],
      ["C", /8b|instant|mini|tiny/]
    ]
  };
  const NOTES = { gemini: { S: "Pro models usually need a paid plan" } };
  const BRAND = { deepseek: "DeepSeek", mimo: "MiMo", glm: "GLM", qwen: "Qwen", qwen3: "Qwen3", kimi: "Kimi", minimax: "MiniMax", nemotron: "Nemotron",
    hy: "Hunyuan", longcat: "LongCat", ling: "Ling", gemma: "Gemma", gpt: "GPT", oss: "OSS", llama: "Llama", gemini: "Gemini", openai: "", meta: "",
    moonshotai: "", "meta-llama": "", flash: "Flash", lite: "Lite", pro: "Pro", plus: "Plus", max: "Max", ultra: "Ultra", super: "Super", preview: "Preview",
    instant: "Instant", versatile: "", it: "", step: "Step", big: "Big", pickle: "Pickle", mistral: "Mistral", scout: "Scout", maverick: "Maverick" };
  const pretty = (id) => {
    const base = id.split("/").pop().replace(/-free$/i, "");
    const words = base.split(/[-_]/).filter(Boolean).map((w) => {
      const lw = w.toLowerCase();
      if (lw in BRAND) return BRAND[lw];
      let m;
      if ((m = /^(hy|qwen|llama|gemma|glm)(\d+(?:\.\d+)?)$/.exec(lw))) return BRAND[m[1]] + " " + m[2];
      if (/^v?\d+(\.\d+)*$/.test(lw)) return lw.replace(/^v/, "V").replace(/^(\d)/, "$1");
      if (/^\d+(\.\d+)?[bkm]$/.test(lw)) return lw.toUpperCase();
      if (/^k\d/.test(lw) || /^m\d/.test(lw)) return lw.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).filter(Boolean);
    return words.join(" ").replace(/\bV(\d)/g, "V$1");
  };
  function rank(p, ids) {
    const rules = TIERS[p] || [];
    const out = ids.map((id) => {
      let tier = "?", pos = 99;
      rules.forEach(([t, re], i) => { if (tier === "?" && re.test(id)) { tier = t; pos = i; } });
      return { id, name: pretty(id), tier, pos, free: true, note: tier === "?" ? "secret test model, quality unknown" : NOTES[p]?.[tier] || "" };
    });
    return out.sort((a, b) => a.pos - b.pos || ver(b.id) - ver(a.id) || a.id.localeCompare(b.id));
  }
  function pickBest(p, ids) {
    if (p === "gemini") {
      const ok = ids.filter((id) => /^gemini-[\d.]+-flash(-latest)?$/.test(id) || /^gemini-[\d.]+-flash-\d{3}$/.test(id));
      const prev = ids.filter((id) => /^gemini-[\d.]+-flash(-preview[\w-]*)?$/.test(id) && !/lite|image|audio|tts|live|thinking|exp/.test(id));
      const pool = ok.length ? ok : prev;
      if (!pool.length) return ids.includes("gemini-flash-latest") ? "gemini-flash-latest" : ids.find((id) => /flash/.test(id) && !/lite|image|tts|audio|embed/.test(id)) || ids[0];
      return pool.sort((a, b) => ver(b) - ver(a) || a.length - b.length)[0];
    }
    const prefs = [/gpt-oss-120b/, /kimi-k2/, /qwen3[\w.-]*(32b|27b|30b|235b)/i, /llama-4-maverick/, /llama-4-scout/, /gpt-oss-20b/, /qwen/, /llama/];
    const usable = ids.filter((id) => !/whisper|guard|tts|playai|orpheus|prompt-guard|safeguard|compound|allam/i.test(id));
    for (const re of prefs) { const hit = usable.filter((id) => re.test(id)).sort((a, b) => ver(b) - ver(a))[0]; if (hit) return hit; }
    return usable[0] || ids[0];
  }
  async function bestModel(p, key, force) {
    const c = modelCache[p];
    if (!force && c && Date.now() - c.at < 6 * 3600e3) return c;
    const list = await listModels(p, key);
    const best = pickBest(p, list);
    modelCache[p] = { at: Date.now(), best, list, ranked: rank(p, list) };
    return modelCache[p];
  }

  async function* sse(res) {
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).replace(/\r$/, "");
        buf = buf.slice(i + 1);
        if (line.startsWith("data:")) yield line.slice(5).trim();
      }
    }
    if (buf.startsWith("data:")) yield buf.slice(5).trim();
  }

  const noThinkCfg = new Set();
  async function askGemini(key, model, system, messages, signal, onText, lite) {
    if (noThinkCfg.has(model)) lite = true;
    const body = {
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content) }] })),
      systemInstruction: { parts: [{ text: system }] },
      generationConfig: { maxOutputTokens: 4096, temperature: 0.7, ...(lite ? {} : { thinkingConfig: { thinkingLevel: "low" } }) }
    };
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: "POST", signal, headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body)
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      const msg = j.error?.message || "HTTP " + res.status;
      if (!lite && res.status === 400 && /thinking/i.test(msg)) { noThinkCfg.add(model); return askGemini(key, model, system, messages, signal, onText, true); }
      const e = new Error(msg); e.status = res.status; throw e;
    }
    for await (const data of sse(res)) {
      let j; try { j = JSON.parse(data); } catch { continue; }
      const parts = j.candidates?.[0]?.content?.parts || [];
      for (const p of parts) if (p.text && !p.thought) onText(p.text);
      if (j.candidates?.[0]?.finishReason === "SAFETY") onText("\n\n*(Gemini stopped this answer for safety reasons.)*");
    }
  }

  async function askGroq(key, model, system, messages, signal, onText, plain, base) {
    const body = {
      model, stream: true, max_tokens: 4096, temperature: 0.7,
      messages: [{ role: "system", content: system }, ...messages.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content) }))],
      ...(!plain && !base && /gpt-oss|qwen3/i.test(model) ? { reasoning_effort: /gpt-oss/i.test(model) ? "low" : "none" } : {})
    };
    const res = await fetch((base || "https://api.groq.com/openai/v1") + "/chat/completions", {
      method: "POST", signal, headers: { "Content-Type": "application/json", ...(key ? { Authorization: "Bearer " + key } : {}) }, body: JSON.stringify(body)
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      const msg = j.error?.message || "HTTP " + res.status;
      if (!plain && res.status === 400 && /reasoning/i.test(msg)) return askGroq(key, model, system, messages, signal, onText, true, base);
      const e = new Error(msg); e.status = res.status; throw e;
    }
    let inThink = false;
    for await (const data of sse(res)) {
      if (data === "[DONE]") break;
      let j; try { j = JSON.parse(data); } catch { continue; }
      let t = j.choices?.[0]?.delta?.content;
      if (!t) continue;
      if (t.includes("<think>")) { inThink = true; t = t.split("<think>")[0]; }
      if (inThink) { if (t.includes("</think>")) { inThink = false; t = t.split("</think>").pop(); } else continue; }
      if (t) onText(t);
    }
  }

  ipcMain.handle("ai:status", (e) => {
    if (!fromDiscord(e)) return null;
    const out = {};
    for (const p of Object.keys(PROVIDERS)) out[p] = { name: PROVIDERS[p].name, hasKey: !!getKey(p) || !!PROVIDERS[p].optional, ownKey: !!getKey(p), model: modelCache[p]?.best || "" };
    return out;
  });
  ipcMain.handle("ai:setKey", async (e, p, key) => {
    if (!fromDiscord(e) || !PROVIDERS[p]) return { ok: false, error: "unknown provider" };
    key = String(key || "").replace(/[\s"'`\u200b-\u200d\ufeff]/g, "");
    if (!key) { setKey(p, ""); delete modelCache[p]; return { ok: true }; }
    if (!PROVIDERS[p].keyRe.test(key)) return { ok: false, error: "That key looks too short. Copy the whole key and paste it again." };
    try { const m = await bestModel(p, key, true); setKey(p, key); return { ok: true, model: m.best }; }
    catch (err) {
      const m = String(err.message || err);
      const hint = /fetch failed|ENOTFOUND|ECONN|network/i.test(m) ? " (couldn't reach the service: check your internet / VPN / firewall)"
        : /API key not valid|invalid api key|invalid_api_key|unauthor/i.test(m) ? " (the service says this key isn't valid: copy it again, or make a new one)" : "";
      return { ok: false, error: "The key didn't work: " + m.slice(0, 200) + hint };
    }
  });
  ipcMain.handle("ai:models", async (e, p) => {
    if (!fromDiscord(e) || !PROVIDERS[p]) return null;
    const key = getKey(p);
    if (!key && !PROVIDERS[p].optional) return null;
    try { return await bestModel(p, key); } catch (err) { return { error: String(err.message || err) }; }
  });
  ipcMain.handle("ai:cancel", (e, id) => { if (fromDiscord(e)) { jobs.get(id)?.abort(); jobs.delete(id); } return true; });
  ipcMain.handle("ai:ask", async (e, id, opts) => {
    if (!fromDiscord(e)) return { ok: false };
    const wc = e.sender;
    const p = PROVIDERS[opts?.provider] ? opts.provider : "gemini";
    const key = getKey(p);
    if (!key && !PROVIDERS[p].optional) return { ok: false, error: "nokey" };
    const messages = (Array.isArray(opts.messages) ? opts.messages : []).slice(-30)
      .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 30000) }))
      .filter((m) => m.content);
    if (!messages.length) return { ok: false, error: "empty" };
    const ac = new AbortController();
    jobs.set(id, ac);
    const timer = setTimeout(() => ac.abort(), 120000);
    let model = String(opts.model || "").trim();
    let sent = 0;
    const onText = (t) => { sent += t.length; try { wc.send("ai:chunk", { id, t }); } catch {} };
    try {
      const cache = await bestModel(p, key).catch(() => null);
      if (!model) model = cache?.best || "";
      const go = (prov, m, signal, onT) => {
        const k = getKey(prov);
        return prov === "gemini" ? askGemini(k, m, String(opts.system || ""), messages, signal, onT)
          : askGroq(k, m, String(opts.system || ""), messages, signal, onT, false, "");
      };
      const retryable = (err) => [404, 408, 429, 500, 502, 503, 504].includes(err.status) || /overload|high demand|unavailable|try again later|model|no answer/i.test(String(err.message));
      const cands = [{ p, m: model }];
      const other = p === "gemini" ? "groq" : "gemini";
      if (opts.fallback !== false && getKey(other)) {
        const oc = await bestModel(other, getKey(other)).catch(() => null);
        if (oc?.best) cands.push({ p: other, m: oc.best });
      }
      const same = (cache?.ranked || []).filter((x) => x.id !== model && x.tier !== "?" && !(p === "gemini" && (x.tier === "S" || /^gemma/.test(x.id))));
      const lite = same.filter((x) => /lite|instant|8b/.test(x.id));
      for (const x of [cache?.best && { id: cache.best }, ...lite, ...same].filter(Boolean)) {
        if (!cands.some((c) => c.p === p && c.m === x.id)) cands.push({ p, m: x.id });
      }
      cands.splice(4);

      const won = await new Promise((resolve, reject) => {
        const tries = [];
        let winner = null, idx = 0, running = 0, lastErr = null, hedge = null;
        const stopOthers = () => { for (const t of tries) if (t !== winner) t.sub.abort(); };
        const fail = (err) => { clearTimeout(hedge); clearTimeout(cap); for (const t of tries) t.sub.abort(); reject(err); };
        const done = () => { if (!winner && running === 0 && idx >= cands.length) fail(lastErr || Object.assign(new Error("no answer"), { status: 504 })); };
        const launch = () => {
          if (winner || idx >= cands.length) return;
          const c = cands[idx++];
          const t = { ...c, sub: new AbortController() };
          tries.push(t); running++;
          const onT = (x) => {
            if (!winner) { winner = t; clearTimeout(hedge); clearTimeout(cap); stopOthers(); }
            if (winner === t) onText(x);
          };
          go(c.p, c.m, t.sub.signal, onT).then(() => {
            running--;
            if (winner === t) resolve(t);
            else if (!winner) { lastErr = Object.assign(new Error("no answer"), { status: 504 }); launch(); done(); }
          }, (err) => {
            running--;
            if (winner === t) return fail(err);
            if (winner) return;
            if (t.sub.signal.aborted && ac.signal.aborted) return fail(err);
            lastErr = err;
            if (!retryable(err) && !tries.some((x) => x !== t && !x.sub.signal.aborted)) return fail(err);
            launch(); done();
          });
          clearTimeout(hedge);
          hedge = setTimeout(() => { if (!winner) launch(); }, idx === 1 ? 3500 : 5000);
        };
        const cap = setTimeout(() => fail(lastErr && lastErr.status !== 504 ? lastErr : Object.assign(new Error("took too long to start answering"), { status: 504 })), 30000);
        ac.signal.addEventListener("abort", () => fail(Object.assign(new Error("stopped"), { status: 0 })), { once: true });
        launch();
      });
      model = won.m;
      if (won.p !== p) return { ok: true, model, provider: won.p };
      return { ok: true, model };
    } catch (err) {
      if (ac.signal.aborted) return { ok: true, model, stopped: true };
      const msg = String(err.message || err);
      const nice = err.status === 429 ? "Free limit reached for now. Wait a minute or use another AI."
        : err.status === 503 || err.status === 504 || /high demand|overload/i.test(msg) ? "All the good models are busy right now. Try again in a moment, or add Groq as a backup."
        : err.status === 401 || err.status === 403 ? "Your API key was refused. Paste it again in AI Assistant settings."
        : msg.slice(0, 300);
      return { ok: false, error: nice, model, code: err.status || 0, detail: nice === msg.slice(0, 300) ? "" : msg.slice(0, 240) };
    } finally { clearTimeout(timer); jobs.delete(id); }
  });
}

module.exports = initAI;