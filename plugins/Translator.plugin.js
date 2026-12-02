/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "Translator";

const LANGS = [
  ["en", "English"], ["zh-CN", "Chinese (Simplified)"], ["hi", "Hindi"], ["es", "Spanish"], ["fr", "French"],
  ["ar", "Arabic"], ["bn", "Bengali"], ["pt", "Portuguese"], ["ru", "Russian"], ["ur", "Urdu"],
  ["id", "Indonesian"], ["de", "German"], ["ja", "Japanese"], ["tr", "Turkish"], ["vi", "Vietnamese"],
  ["ko", "Korean"], ["it", "Italian"], ["ta", "Tamil"], ["te", "Telugu"], ["mr", "Marathi"]
];
const LANG_NAME = Object.fromEntries(LANGS);
const ALIASES = {
  zh: "zh-CN", cn: "zh-CN", chinese: "zh-CN", mandarin: "zh-CN", jp: "ja", kr: "ko", br: "pt",
  english: "en", spanish: "es", french: "fr", arabic: "ar", bengali: "bn", portuguese: "pt", russian: "ru", urdu: "ur",
  indonesian: "id", german: "de", japanese: "ja", turkish: "tr", vietnamese: "vi", korean: "ko", italian: "it",
  tamil: "ta", telugu: "te", marathi: "mr", hindi: "hi"
};
const resolveLang = (t) => {
  const k = String(t || "").trim().toLowerCase();
  if (!k) return null;
  for (const [c] of LANGS) if (c.toLowerCase() === k) return c;
  return ALIASES[k] || null;
};
const baseOf = (c) => String(c || "").toLowerCase().split("-")[0];
const langLabel = (code) => LANG_NAME[code] || LANG_NAME[Object.keys(LANG_NAME).find((k) => baseOf(k) === baseOf(code))] || String(code || "?").toUpperCase();

const DEFAULTS = {
  enabled: true, myLang: "en", known: "", incoming: "auto", scope: "all", replaceOriginal: false,
  outMode: "prefix", outLang: "es", outKeepOriginal: false,
  provider: "google", fallback: false,
  channels: {}, seen: false, ver: 2
};

const SCRIPTS = [
  [/[\u0400-\u04FF]/g, ["ru"]], [/[\u0600-\u06FF\u0750-\u077F]/g, ["ar", "ur"]], [/[\u0900-\u097F]/g, ["hi", "mr"]],
  [/[\u0980-\u09FF]/g, ["bn"]], [/[\u0B80-\u0BFF]/g, ["ta"]], [/[\u0C00-\u0C7F]/g, ["te"]], [/[\uAC00-\uD7AF\u1100-\u11FF]/g, ["ko"]],
  [/[\u3040-\u30FF]/g, ["ja"]], [/[\u4E00-\u9FFF]/g, ["zh", "ja"]]
];
const STOP = {
  en: "the and is are was you that this with for have not but what can just it i to of in on my me be so do we they he she if at as your all from will",
  es: "el la los las de que y en un una es por con para no se lo me mi te pero como muy esta estoy soy yo tu si al del",
  fr: "le la les de des et est un une que pas pour dans je tu il elle nous vous ce sur avec mais ne ça oui suis",
  de: "der die das und ist nicht ich du es ein eine zu mit auf für den dem von sie wir aber auch wie war hab",
  pt: "o a os as de que e é um uma para com não se mas por em eu você te isso muito está sim já foi",
  it: "il lo la gli le di che e è un una per con non mi ti sono io tu ma come anche questo molto sì",
  id: "yang dan di ini itu aku kamu tidak nggak ga dengan untuk ada saya dia kita mau bisa sudah apa juga",
  tr: "bir ve bu ben sen değil için çok ama evet hayır ne var yok mi de da gibi ile daha şey",
  vi: "là và của không có tôi bạn một cho được này đã với những rồi gì nhé ơi"
};
const STOPSETS = Object.fromEntries(Object.entries(STOP).map(([k, v]) => [k, new Set(v.split(" "))]));

function guessLangs(text) {
  const letters = (text.match(/\p{L}/gu) || []).length;
  if (!letters) return null;
  let kana = 0;
  const hit = [];
  for (const [re, langs] of SCRIPTS) {
    const n = (text.match(re) || []).length;
    if (!n) continue;
    if (langs[0] === "ja" && re.source.includes("3040")) kana = n;
    hit.push([n, langs]);
  }
  hit.sort((a, b) => b[0] - a[0]);
  if (hit.length && hit[0][0] / letters >= 0.5) return kana ? ["ja"] : hit[0][1];
  if (hit.length) return null;
  const toks = text.toLowerCase().match(/[\p{L}']+/gu) || [];
  if (toks.length < 2) return null;
  const score = Object.entries(STOPSETS).map(([l, set]) => [l, toks.filter((w) => set.has(w)).length]).sort((a, b) => b[1] - a[1]);
  const [best, second] = [score[0], score[1]];
  if (best[1] >= 2 && best[1] / toks.length >= 0.3 && best[1] > second[1]) return [best[0]];
  return null;
}

function prepText(raw) {
  return String(raw || "")
    .replace(/```[\s\S]*?```/g, " ").replace(/`[^`\n]*`/g, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/<a?:\w+:\d+>/g, " ").replace(/<@[!&]?\d+>|<#\d+>|<t:\d+(?::[a-zA-Z])?>/g, " ")
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F\u200d]/gu, " ")
    .replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}
const letterCount = (s) => (s.match(/\p{L}/gu) || []).length;
const SLANG = new Set(("finna tryna gonna wanna gotta bouta ion ts pmo lowkey highkey deadass bussin cap nocap fax dead ded lol lool lul lel lmao lmfao lmaoo rofl roflmao wym wdym idk idc ikr ty thx tysm tyvm np ok okay okk k kk ye yea yeah yep yup nah naw nope bruh bro bru fr frfr ngl tbh imo imho smh omg omfg wtf wth btw brb gg ggs gn gm gnight hbu wbu hru wyd wya ily ilysm ilu xd xdd lmk irl dm dms pls plz ffs istg ong icl rn af asf mb sus w l ez gl hf glhf ttyl jk ig iirc afaik yw ofc cya ayo ayoo oof rip lfg nvm fyi tf dawg fam ya u ur r im dont hm hmm hmmm mhm uh um uhh ahh ah oh ooh ohh yo sup wsg wsp wassup hey hi hii hiii hello bye byee goat ty4 tyy thank thanks").split(" "));
const LAUGH = /^(a?(ha|he|hi|ja|je|ji|ka|ke|ha)+h?|k{3,}|w{2,}|x+d+|(lo)+l+|l+m+a+o+|a+w+|o+k+|n+o+|y+e+s+|g+g+|r+s+(r+s+)*|h+u+e+(h+u+e+)*|j+s+j+s+[js]*|5{3,}|x+)$/i;
const onlySlang = (text) => {
  const toks = String(text || "").toLowerCase().match(/[\p{L}\p{N}']+/gu) || [];
  if (!toks.length) return true;
  return toks.every((t) => SLANG.has(t.replace(/'/g, "")) || LAUGH.test(t) || /^\p{N}+$/u.test(t));
};

const keyHit = (e, id, def) => {
  const K = window.OPSEC_KEYS;
  let accel = def;
  try { const a = K && typeof K.accel === "function" && K.accel(id); if (typeof a === "string" && a) accel = a; } catch {}
  const parts = accel.split("+").map((x) => x.trim()).filter(Boolean);
  let key = (parts.pop() || "").toLowerCase();
  key = { space: " ", esc: "escape", up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright", plus: "+", return: "enter", del: "delete", ins: "insert" }[key] || key;
  const m = new Set(parts.map((x) => x.toLowerCase()));
  const ctrl = m.has("control") || m.has("ctrl") || m.has("commandorcontrol") || m.has("cmdorctrl");
  if (!!e.ctrlKey !== ctrl || !!e.altKey !== (m.has("alt") || m.has("option")) || !!e.shiftKey !== m.has("shift") || !!e.metaKey !== (m.has("meta") || m.has("super") || m.has("cmd") || m.has("command"))) return false;
  const k = String(e.key || "").toLowerCase();
  return k === key || (key.length === 1 && (e.code === "Key" + key.toUpperCase() || e.code === "Digit" + key));
};
const keyLabel = (id, def) => (window.OPSEC_KEYS && window.OPSEC_KEYS.label && window.OPSEC_KEYS.label(id)) || def;

function visibleBox() {
  for (const box of document.querySelectorAll('form [class*="channelTextArea"]')) {
    const r = box.getBoundingClientRect();
    if (r.width < 60 || r.height < 16 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
    const x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), y = Math.min(innerHeight - 2, Math.max(1, r.top + Math.min(r.height / 2, 22)));
    const hit = document.elementFromPoint(x, y);
    if (!hit) continue;
    const form = box.closest("form");
    if (box.contains(hit) || (form && form.contains(hit)) || hit.closest('[id^="opx-"],[class*="autocomplete"]')) return box;
  }
  return null;
}
function followBox(place, btnOf) {
  let raf = 0, watched = null, first = true;
  const kick = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; place();
      const b = btnOf();
      if (first && b && b.getClientRects().length) { first = false; requestAnimationFrame(() => b.setAttribute("data-glide", "")); }
    });
  };
  const ro = new ResizeObserver(kick);
  const watch = () => {
    const f = document.querySelector('form [class*="channelTextArea"]');
    if (f !== watched) { if (watched) ro.unobserve(watched); watched = f; if (f) ro.observe(f); kick(); }
  };
  addEventListener("resize", kick);
  const iv = setInterval(() => { watch(); kick(); }, 600);
  watch();
  return () => { ro.disconnect(); clearInterval(iv); removeEventListener("resize", kick); cancelAnimationFrame(raf); };
}
const TR_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.87 15.07 10.33 12.56l.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04ZM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12Zm-2.62 7 1.62-4.33L19.12 17h-3.24Z"/></svg>';

const CSS = `
.opx-tr{margin:2px 0 4px;padding:4px 10px;border-left:3px solid #7c5cff;background:rgba(124,92,255,.09);border-radius:0 6px 6px 0;
  font-size:.95em;line-height:1.35;color:var(--text-normal,#dbdee1);white-space:pre-wrap;word-break:break-word;user-select:text;}
.opx-tr .opx-meta{display:block;font-size:11px;opacity:.65;margin-bottom:1px;}
.opx-tr .opx-flip{all:unset;cursor:pointer;text-decoration:underline;margin-left:8px;}
.opx-hide{display:none !important;}
#opx-tr-btn{position:fixed;z-index:999;display:none;align-items:center;justify-content:center;gap:6px;height:30px;min-width:30px;padding:0 8px;box-sizing:border-box;border-radius:8px;cursor:pointer;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#b5bac1;font:600 12.5px "gg sans","Segoe UI",sans-serif;transition:background .15s,color .15s,border-color .15s;}
#opx-tr-btn.show{display:flex;}
#opx-tr-btn:hover{background:rgba(255,255,255,.14);color:#fff;}
#opx-tr-btn.on{background:rgba(124,92,255,.18);border-color:rgba(124,92,255,.6);color:#c9b8ff;}
#opx-tr-btn svg{width:16px;height:16px;}
#opx-tr-btn[data-glide]{transition:top .34s cubic-bezier(.34,1.42,.64,1),left .26s cubic-bezier(.2,.9,.3,1),background .15s,color .15s,border-color .15s;will-change:top}
#opx-tr-pop{position:fixed;z-index:1001;display:none;width:330px;max-height:min(520px,70vh);overflow:auto;padding:14px;box-sizing:border-box;border-radius:14px;background:#0b0b0d;border:1px solid rgba(255,255,255,.12);
  box-shadow:0 18px 50px rgba(0,0,0,.6);color:#e4e4e7;font:14px/1.4 "gg sans","Segoe UI",system-ui,sans-serif;animation:opx-trp-in .14s ease-out}
#opx-tr-pop.on{display:block}
@keyframes opx-trp-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
#opx-tr-pop *{box-sizing:border-box}
#opx-tr-pop::-webkit-scrollbar{width:8px}#opx-tr-pop::-webkit-scrollbar-thumb{background:#2a2a30;border-radius:8px}
#opx-tr-pop .hd{display:flex;align-items:center;justify-content:space-between;font-weight:700;font-size:15px;color:#fff;margin-bottom:12px}
#opx-tr-pop .lb{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#71717a;margin:12px 0 7px}
#opx-tr-pop .sw{position:relative;width:38px;height:22px;border-radius:99px;background:#2a2a30;cursor:pointer;flex:none;border:0;padding:0}
#opx-tr-pop .sw::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#8b8b94;transition:.15s}
#opx-tr-pop .sw.on{background:#fff}#opx-tr-pop .sw.on::after{left:19px;background:#000}
#opx-tr-pop .pick{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-radius:10px;background:#151518;border:1px solid #26262c;cursor:pointer;font-weight:600;color:#fff}
#opx-tr-pop .pick:hover{border-color:#3a3a42}
#opx-tr-pop .pick i{width:7px;height:7px;border-right:2px solid #8b8b94;border-bottom:2px solid #8b8b94;transform:rotate(45deg) translateY(-2px)}
#opx-tr-pop .row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:9px;color:#c4c4cc;font-size:13px}
#opx-tr-pop .seg{display:flex;gap:3px;background:#151518;border:1px solid #232328;border-radius:10px;padding:3px}
#opx-tr-pop .seg button{all:unset;flex:1;text-align:center;cursor:pointer;padding:6px 4px;border-radius:7px;color:#a1a1aa;font-weight:600;font-size:12.5px;white-space:nowrap}
#opx-tr-pop .seg button.on{background:#fff;color:#000}
#opx-tr-pop .list{margin-top:8px;border:1px solid #232328;border-radius:10px;background:#101013;padding:6px}
#opx-tr-pop .list input{width:100%;background:#151518;border:1px solid #26262c;border-radius:8px;padding:7px 10px;color:#fff;font:inherit;outline:none;margin-bottom:6px}
#opx-tr-pop .list input:focus{border-color:#fff}
#opx-tr-pop .langs{display:grid;grid-template-columns:1fr 1fr;gap:3px;max-height:180px;overflow:auto}
#opx-tr-pop .langs button{all:unset;cursor:pointer;padding:6px 9px;border-radius:7px;color:#d4d4d8;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#opx-tr-pop .langs button:hover{background:#1c1c21;color:#fff}
#opx-tr-pop .langs button.on{background:#27272c;color:#fff;font-weight:700}
#opx-tr-pop .ft{margin-top:12px;color:#71717a;font-size:12px}
#opx-tr-diag{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);font:14px/1.45 "gg sans","Segoe UI",system-ui,sans-serif;}
#opx-tr-diag .card{width:min(520px,92vw);padding:18px 20px;border-radius:12px;background:#17181d;color:#f4f4f5;border:1px solid rgba(255,255,255,.12);box-shadow:0 16px 50px rgba(0,0,0,.6);}
#opx-tr-diag h3{margin:0 0 10px;font-size:17px;} #opx-tr-diag .row{padding:6px 10px;margin-bottom:6px;border-radius:7px;background:rgba(255,255,255,.05);}
#opx-tr-diag .ok{border-left:3px solid #3ddc84;} #opx-tr-diag .bad{border-left:3px solid #ff5470;background:rgba(255,84,112,.1);} #opx-tr-diag .info{border-left:3px solid #7c5cff;opacity:.85;}
#opx-tr-diag button{all:unset;cursor:pointer;margin-top:6px;padding:7px 14px;border-radius:7px;background:#7c5cff;font-weight:600;float:right;}
`;

module.exports = class Translator {
  constructor() {
    const saved = BdApi.Data.load(NAME, "settings");
    this.s = Object.assign({}, DEFAULTS, saved);
    if (this.s.provider !== "deepl" && this.s.provider !== "google") this.s.provider = "google";
    delete this.s.libreUrl; delete this.s.libreKey;
    if (!this.s.channels || typeof this.s.channels !== "object") this.s.channels = {};
    this.migrated = false;
    if (saved && !saved.ver) {
      if (this.s.scope === "channels" && !Object.keys(this.s.channels).length) { this.s.scope = "all"; this.migrated = true; }
      this.s.ver = 2;
      BdApi.Data.save(NAME, "settings", this.s);
    }
    this.cache = new Map();
    this.active = 0;
    this.waiting = [];
    this.pauseUntil = 0;
    this.lastLang = {};
  }

  save() { BdApi.Data.save(NAME, "settings", this.s); }
  serviceName(p) { return p === "deepl" ? "DeepL" : "Google"; }
  toast(msg, type) { BdApi.UI.showToast(msg, { type: type || "info", timeout: 4500 }); }
  knownSet() {
    const set = new Set([baseOf(this.s.myLang)]);
    for (const t of String(this.s.known || "").split(/[,\s;]+/)) { const c = resolveLang(t); if (c) set.add(baseOf(c)); }
    return set;
  }

  start() {
    const W = BdApi.Webpack;
    this.UserStore = W.getStore("UserStore");
    this.MessageStore = W.getStore("MessageStore");
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    this.MessageActions = W.getByKeys("sendMessage", "receiveMessage");
    this.bridge = window.OPSEC && window.OPSEC.translate;
    if (!this.bridge) this.toast("Translator: bridge missing. Add translate.js, plus the preload.js and main.js lines, then restart.", "error");
    try { if (this.bridge && this.bridge.status) Promise.resolve(this.bridge.status()).then((x) => { this.deeplState = x; }).catch(() => {}); } catch {}

    BdApi.DOM.addStyle(NAME, CSS);
    this.observer = new MutationObserver((muts) => {
      if (!this.s.enabled) return;
      for (const m of muts) if (!m.target.isContentEditable) for (const n of m.addedNodes) if (n.nodeType === 1) this.scan(n);
    });
    this.observer.observe(document.body, { childList: true, subtree: true });
    this.patchSend();

    this.btn = document.createElement("div");
    this.btn.id = "opx-tr-btn";
    this.btn.onclick = () => (this.pop.classList.contains("on") ? this.closePop() : this.openPop());
    this.pop = document.createElement("div");
    this.pop.id = "opx-tr-pop";
    for (const t of ["keydown", "keyup", "keypress"]) this.pop.addEventListener(t, (e) => { e.stopPropagation(); if (t === "keydown" && e.key === "Escape") this.closePop(); });
    this.outside = (e) => { if (this.pop.classList.contains("on") && !this.pop.contains(e.target) && !this.btn.contains(e.target)) this.closePop(); };
    document.addEventListener("mousedown", this.outside, true);
    document.body.append(this.btn, this.pop);
    this.drawBtn();
    this.unfollow = followBox(() => this.placeBtn(), () => this.btn);
    this.keyH = (e) => {
      if (keyHit(e, "trToggleKey", "Control+Alt+X")) { e.preventDefault(); this.setEnabled(!this.s.enabled); }
      else if (keyHit(e, "trChannelKey", "Control+Alt+Y")) { e.preventDefault(); this.toggleChannel(); }
      else if (keyHit(e, "trSendKey", "Control+Alt+O")) { e.preventDefault(); this.toggleOutgoing(); }
    };
    this.clickH = (e) => this.onClick(e);
    document.addEventListener("keydown", this.keyH, true);
    document.addEventListener("click", this.clickH, true);

    const sendsTo = this.serviceName(this.s.provider);
    if (!this.s.seen) {
      this.s.seen = true;
      this.save();
      this.toast(`Translator is on: messages from others are translated into ${langLabel(this.s.myLang)} as they appear (text goes to ${sendsTo}). Ctrl+click a message to translate just that one. If nothing happens, open Settings > Translator > Service & privacy > "Why isn't it translating?"`);
    } else if (this.migrated) {
      this.migrated = false;
      this.toast(`Translator now translates in all channels (it used to wait for ${keyLabel("trChannelKey", "Ctrl+Alt+Y")} in each one). Change this under Settings > Translator > "Where auto-translate runs". Text goes to ${sendsTo}.`);
    }
    this.scanAll();
  }

  stop() {
    this.unfollow?.();
    if (this.outside) document.removeEventListener("mousedown", this.outside, true);
    this.btn?.remove(); this.btn = null;
    this.pop?.remove(); this.pop = null;
    this.observer?.disconnect();
    if (this.keyH) document.removeEventListener("keydown", this.keyH, true);
    if (this.clickH) document.removeEventListener("click", this.clickH, true);
    BdApi.Patcher.unpatchAll(NAME);
    this.removeBoxes();
    BdApi.DOM.removeStyle(NAME);
    this.waiting = [];
  }

  async translate(text, to) {
    const ck = to + "\u0000" + text;
    if (this.cache.has(ck)) { const v = this.cache.get(ck); this.cache.delete(ck); this.cache.set(ck, v); return v; }
    if (!this.bridge) throw new Error("bridge missing");
    const r = await this.queue(() => this.bridge.run({ text, to, from: "auto", provider: this.s.provider, fallback: !!this.s.fallback }));
    if (!r || !r.ok) {
      const msg = (r && r.error) || "Translation failed.";
      if (r && r.retryAfter) this.pauseUntil = Date.now() + r.retryAfter * 1000;
      else if (/rate limited/i.test(msg)) this.pauseUntil = Date.now() + 60000;
      throw new Error(msg);
    }
    if (r.fellBack && !this.warnedFallback) {
      this.warnedFallback = true;
      this.toast("Translator: " + this.serviceName(this.s.provider) + " couldn't do it, so " + this.serviceName(r.via) + " was used instead.", "warning");
    }
    const v = { text: r.text, src: r.src || "" };
    this.cache.set(ck, v);
    if (this.cache.size > 400) this.cache.delete(this.cache.keys().next().value);
    return v;
  }
  queue(task) {
    return new Promise((resolve, reject) => {
      const run = () => {
        this.active++;
        Promise.resolve().then(task).then(resolve, reject).finally(() => {
          this.active--;
          const next = this.waiting.shift();
          if (next) next();
        });
      };
      if (this.active < 2) run();
      else if (this.waiting.length < 80) this.waiting.push(run);
      else reject(new Error("Too many messages waiting."));
    });
  }

  channelId() { return this.SelectedChannelStore?.getChannelId?.(); }
  chanOn(cid = this.channelId()) { return this.s.scope === "all" ? this.s.channels[cid] !== false : !!this.s.channels[cid]; }
  autoOn() { return !!this.s.enabled && this.s.incoming === "auto" && this.chanOn(); }
  scan(n) {
    if (!this.autoOn()) return;
    if (n.id && n.id.startsWith("message-content-")) this.processMessage(n, false);
    if (n.querySelectorAll) for (const el of n.querySelectorAll('[id^="message-content-"]')) this.processMessage(el, false);
  }
  scanAll() {
    if (!this.autoOn()) return;
    for (const el of document.querySelectorAll('[id^="message-content-"]')) this.processMessage(el, false);
  }
  messageText(el, id) {
    const cid = this.channelId();
    const msg = this.MessageStore?.getMessage?.(cid, id);
    return { raw: msg && typeof msg.content === "string" ? msg.content : el.textContent, authorId: msg && msg.author && msg.author.id };
  }
  processMessage(el, manual) {
    const id = el.id.slice("message-content-".length);
    if (!/^\d{5,25}$/.test(id) || !this.s.enabled) return;
    const { raw, authorId } = this.messageText(el, id);
    if (!manual && authorId && authorId === this.UserStore?.getCurrentUser?.()?.id) return;
    const text = prepText(raw);
    if (letterCount(text) < 3 || text.length > 1500) return;
    if (!manual && onlySlang(text)) return;
    const cid = this.channelId();
    const mine = authorId && authorId === this.UserStore?.getCurrentUser?.()?.id;
    if (!manual) {
      if (Date.now() < this.pauseUntil) return;
      const guess = guessLangs(text);
      const known = this.knownSet();
      if (guess && guess.length === 1 && !mine) this.noteLang(cid, guess[0]);
      if (guess && guess.some((g) => known.has(g))) return;
    }
    const to = this.s.myLang;
    const have = document.querySelector(`.opx-tr[data-for="${id}"]`);
    if (have && have.dataset.text === text) return;
    this.translate(text, to).then((res) => {
      if (res.src && !mine) this.noteLang(cid, res.src);
      const el2 = document.getElementById("message-content-" + id);
      if (!el2) return;
      if (!manual && this.knownSet().has(baseOf(res.src))) return;
      if (!manual && res.text.trim().toLowerCase() === text.toLowerCase()) return;
      this.render(el2, id, res, to, text);
    }).catch((err) => {
      if (manual) this.toast("Translator: " + err.message, "error");
      else this.autoError(err);
    });
  }
  autoError(err) {
    const msg = String((err && err.message) || err);
    if (/too many messages/i.test(msg) || Date.now() - (this.lastErr || 0) < 60000) return;
    this.lastErr = Date.now();
    this.toast("Translator couldn't translate a message: " + msg + " Open Settings > Translator > Service & privacy > \"Why isn't it translating?\"", "error");
  }
  render(el, id, res, to, srcText) {
    let box = document.querySelector(`.opx-tr[data-for="${id}"]`);
    if (!box) {
      box = document.createElement("div");
      box.className = "opx-tr";
      box.dataset.for = id;
      el.insertAdjacentElement("afterend", box);
    }
    box.dataset.text = srcText;
    box.textContent = "";
    const meta = document.createElement("span");
    meta.className = "opx-meta";
    meta.textContent = `${res.src ? langLabel(res.src) : "Auto"} \u2192 ${langLabel(to)}`;
    const flip = document.createElement("button");
    flip.className = "opx-flip";
    flip.type = "button";
    flip.textContent = "original";
    flip.addEventListener("click", () => { el.classList.toggle("opx-hide"); flip.textContent = el.classList.contains("opx-hide") ? "show original" : "original"; });
    meta.append(flip);
    const body = document.createElement("span");
    body.textContent = res.text;
    box.append(meta, body);
    if (this.s.replaceOriginal) { el.classList.add("opx-hide"); flip.textContent = "show original"; }
  }
  removeBoxes() {
    for (const b of document.querySelectorAll(".opx-tr")) b.remove();
    for (const el of document.querySelectorAll(".opx-hide")) el.classList.remove("opx-hide");
  }
  onClick(e) {
    if (!this.s.enabled || !e.ctrlKey || e.altKey || e.shiftKey || e.metaKey || e.button !== 0) return;
    const el = e.target.closest && e.target.closest('[id^="message-content-"]');
    if (!el || e.target.closest("a")) return;
    e.preventDefault();
    const id = el.id.slice("message-content-".length);
    const box = document.querySelector(`.opx-tr[data-for="${id}"]`);
    if (box) { box.remove(); el.classList.remove("opx-hide"); return; }
    this.processMessage(el, true);
  }
  toggleChannel() {
    const cid = this.channelId();
    if (!cid) return;
    const turnOn = !this.chanOn(cid);
    if (this.s.scope === "all") { if (turnOn) delete this.s.channels[cid]; else this.s.channels[cid] = false; }
    else if (turnOn) this.s.channels[cid] = true; else delete this.s.channels[cid];
    this.save();
    if (turnOn) {
      if (!this.s.enabled || this.s.incoming !== "auto") this.toast("Translator: turn on \"Auto-translate incoming messages\" in settings first.", "warning");
      else this.toast("Auto-translate ON in this channel (to " + langLabel(this.s.myLang) + ")");
      this.scanAll();
    } else {
      this.removeBoxes();
      this.toast("Auto-translate OFF in this channel. " + keyLabel("trChannelKey", "Ctrl+Alt+Y") + " turns it back on.");
    }
  }
  closePop() { this.pop?.classList.remove("on"); this.popOpen = null; }
  openPop() {
    const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const pop = this.pop;
    const cid = this.channelId();
    const draw = () => {
      pop.replaceChildren();
      const sw = el("button", "sw" + (this.s.enabled ? " on" : "")); sw.type = "button"; sw.title = keyLabel("trToggleKey", "Ctrl+Alt+X");
      sw.onclick = () => { this.setEnabled(!this.s.enabled); draw(); };
      const hd = el("div", "hd"); hd.append(el("span", null, "Translator"), sw);
      pop.append(hd);

      pop.append(el("div", "lb", "Their messages \u2192"));
      const inBtn = el("button", "pick"); inBtn.type = "button";
      inBtn.append(el("span", null, "Translate into " + langLabel(this.s.myLang)), el("i"));
      inBtn.onclick = () => { this.popOpen = this.popOpen === "in" ? null : "in"; draw(); };
      pop.append(inBtn);
      if (this.popOpen === "in") pop.append(this.langList(this.s.myLang, (code) => { this.setOpt("myLang", code); this.popOpen = null; draw(); }));
      if (cid) {
        const r = el("div", "row"); const on = this.s.incoming === "auto" && this.chanOn(cid);
        const t = el("button", "sw" + (on ? " on" : "")); t.type = "button";
        t.onclick = () => { if (this.s.incoming !== "auto") this.setOpt("incoming", "auto"); if (!this.chanOn(cid) || on) this.toggleChannel(); draw(); };
        r.append(el("span", null, "Auto-translate this chat"), t);
        pop.append(r);
      }

      pop.append(el("div", "lb", "My messages \u2192"));
      const seg = el("div", "seg");
      const mode = this.s.outMode === "match" ? "match" : this.s.outMode === "always" ? "always" : this.s.outMode === "prefix" ? "prefix" : "off";
      for (const [v, l] of [["off", "Don't"], ["match", "Their language"], ["always", "Pick"]]) {
        const b = el("button", (mode === v || (v === "off" && mode === "prefix") ? "on" : ""), l); b.type = "button";
        b.onclick = () => { this.setOpt("outMode", v === "off" ? "prefix" : v); this.popOpen = v === "always" ? "out" : null; draw(); };
        seg.append(b);
      }
      pop.append(seg);
      if (mode === "always") {
        const ob = el("button", "pick"); ob.type = "button"; ob.style.marginTop = "8px";
        ob.append(el("span", null, "Translate into " + langLabel(this.s.outLang)), el("i"));
        ob.onclick = () => { this.popOpen = this.popOpen === "out" ? null : "out"; draw(); };
        pop.append(ob);
        if (this.popOpen === "out") pop.append(this.langList(this.s.outLang, (code) => { this.setOpt("outLang", code); this.popOpen = null; draw(); }));
      }
      const lang = this.lastLang[cid];
      pop.append(el("div", "ft", mode === "match" ? (lang ? "Your messages here go out in " + langLabel(lang) + "." : "Your messages go out in the language the other person writes in.")
        : mode === "always" ? "Every message you send goes out in " + langLabel(this.s.outLang) + "."
        : "Your messages are sent as you write them. Start one with >>es, >>ja ... to translate just that one."));
      this.placePop();
    };
    draw();
    pop.classList.add("on");
    this.placePop();
  }
  langList(cur, pick) {
    const wrap = document.createElement("div"); wrap.className = "list";
    const q = document.createElement("input"); q.placeholder = "Search languages"; q.spellcheck = false;
    const grid = document.createElement("div"); grid.className = "langs";
    const fill = () => {
      grid.replaceChildren();
      const v = q.value.trim().toLowerCase();
      for (const [code, name] of LANGS) {
        if (v && !name.toLowerCase().includes(v) && !code.toLowerCase().startsWith(v)) continue;
        const b = document.createElement("button"); b.type = "button"; b.textContent = name; if (code === cur) b.className = "on";
        b.onclick = () => pick(code);
        grid.append(b);
      }
    };
    q.addEventListener("input", fill);
    q.addEventListener("keydown", (e) => { if (e.key === "Enter") { const f = grid.querySelector("button"); if (f) f.click(); } });
    wrap.append(q, grid); fill();
    setTimeout(() => q.focus(), 0);
    return wrap;
  }
  setOpt(id, value) {
    this.s[id] = value;
    this.save();
    this.drawBtn();
    if (id === "myLang" || id === "incoming") { this.removeBoxes(); this.scanAll(); }
  }
  placePop() {
    if (!this.pop || !this.btn || !this.pop.classList.contains("on")) return;
    const b = this.btn.getBoundingClientRect();
    this.pop.style.left = Math.max(8, Math.min(b.left, innerWidth - 340)) + "px";
    this.pop.style.top = Math.max(8, b.top - this.pop.offsetHeight - 8) + "px";
  }
  setEnabled(on) {
    this.s.enabled = !!on;
    this.save();
    this.drawBtn();
    if (on) { this.scanAll(); this.toast("Translator on (" + this.serviceName(this.s.provider) + ")"); }
    else { this.removeBoxes(); this.toast("Translator off. " + keyLabel("trToggleKey", "Ctrl+Alt+X") + " or the button turns it back on."); }
  }
  drawBtn() {
    if (!this.btn) return;
    this.btn.classList.toggle("on", !!this.s.enabled);
    this.btn.innerHTML = TR_ICON;
    const chatLang = this.lastLang[this.channelId?.()];
    if (this.s.enabled) this.btn.append(this.s.outMode === "always" ? "\u2192 " + String(this.s.outLang).split("-")[0].toUpperCase()
      : this.s.outMode === "match" ? "\u2192 " + (chatLang ? String(chatLang).split("-")[0].toUpperCase() : "auto") : "On");
    this.btn.title = "Translator settings (" + keyLabel("trToggleKey", "Ctrl+Alt+X") + " turns it " + (this.s.enabled ? "off" : "on") + ")";
  }
  placeBtn() {
    if (!this.btn) return;
    const box = visibleBox();
    const ch = this.SelectedChannelStore?.getChannelId?.();
    if (ch !== this.btnCh) { this.btnCh = ch; this.drawBtn(); }
    if (!box || !ch) { this.closePop(); return this.btn.classList.remove("show"); }
    const r = box.getBoundingClientRect();
    let left = r.left + 4;
    for (const id of ["opx-ss-btn", "opx-sl-btn", "opx-sd-btn"]) { const b = document.getElementById(id); if (b && b.classList.contains("show")) left = Math.max(left, b.getBoundingClientRect().right + 6); }
    this.btn.classList.add("show");
    this.btn.style.top = (r.top - 36) + "px";
    this.btn.style.left = left + "px";
    this.placePop();
  }
  noteLang(cid, lang) {
    if (!cid || !lang) return;
    const prev = this.lastLang[cid];
    this.lastLang[cid] = String(lang);
    if (prev !== this.lastLang[cid] && cid === this.channelId()) this.drawBtn();
  }
  async chatLang(cid) {
    if (this.lastLang[cid]) return this.lastLang[cid];
    const me = this.UserStore?.getCurrentUser?.()?.id;
    let arr = [];
    try { const ms = this.MessageStore.getMessages(cid); arr = ms?.toArray ? ms.toArray() : ms?._array || []; } catch {}
    for (let i = arr.length - 1, n = 0; i >= 0 && n < 15; i--) {
      const m = arr[i];
      if (!m || !m.author || m.author.id === me || m.author.bot || typeof m.content !== "string") continue;
      const t = prepText(m.content);
      if (letterCount(t) < 4 || onlySlang(t)) continue;
      n++;
      const g = guessLangs(t);
      if (g && g.length === 1) { this.noteLang(cid, g[0]); return g[0]; }
      try { const res = await this.translate(t, this.s.myLang); if (res.src) { this.noteLang(cid, res.src); return res.src; } } catch {}
    }
    return null;
  }
  toggleOutgoing() {
    const order = ["prefix", "match", "always"];
    this.s.outMode = order[(order.indexOf(this.s.outMode) + 1) % order.length];
    this.save();
    this.drawBtn();
    this.toast(this.s.outMode === "always" ? "Every message you send is translated to " + langLabel(this.s.outLang)
      : this.s.outMode === "match" ? "Your messages are translated into the language the other person writes in"
      : "Only messages starting with >>xx are translated");
  }

  outPlan(content) {
    if (this.s.outMode === "off") return null;
    const m = /^>>([A-Za-z-]{2,12})\s+([\s\S]+)$/.exec(content);
    if (m) {
      const to = resolveLang(m[1]);
      const text = m[2].trim();
      if (to && letterCount(prepText(text)) >= 1) return { text, to };
    }
    if ((this.s.outMode !== "always" && this.s.outMode !== "match") || content.startsWith("/") || /^!!\w/.test(content)) return null;
    const clean = prepText(content);
    if (letterCount(clean) < 2 || onlySlang(clean)) return null;
    if (this.s.outMode === "match") return { text: content.trim(), to: null, match: true, guess: guessLangs(clean) };
    const guess = guessLangs(clean);
    if (guess && guess.includes(baseOf(this.s.outLang))) return null;
    return { text: content.trim(), to: this.s.outLang };
  }
  patchSend() {
    if (!this.MessageActions) return console.warn(NAME, "message module not found");
    BdApi.Patcher.instead(NAME, this.MessageActions, "sendMessage", (that, args, orig) => {
      const [channelId, msg, ...rest] = args;
      if (!this.s.enabled || !msg || typeof msg.content !== "string") return orig.apply(that, args);
      const plan = this.outPlan(msg.content);
      if (!plan) return orig.apply(that, args);
      return (async () => {
        let out = "";
        if (plan.match) {
          plan.to = await this.chatLang(channelId).catch(() => null);
          if (!plan.to || (plan.guess && plan.guess.includes(baseOf(plan.to)))) return orig.apply(that, args);
        }
        try { const res = await this.translate(plan.text, plan.to); out = baseOf(res.src) === baseOf(plan.to) ? "" : res.text; }
        catch (err) { this.toast("Translator: couldn't translate your message (" + err.message + "). Sent as written.", "error"); }
        const content = out ? (this.s.outKeepOriginal ? out + "\n-# " + plan.text.replace(/\s*\n\s*/g, " ") : out) : plan.text;
        return orig.call(that, channelId, { ...msg, content }, ...rest);
      })();
    });
  }

  async diagnose() {
    const L = [];
    const ok = (m) => L.push(["ok", m]), bad = (m) => L.push(["bad", m]), info = (m) => L.push(["info", m]);
    const bridge = window.OPSEC && window.OPSEC.translate;
    if (bridge) ok("preload.js has the translate bridge.");
    else bad("preload.js doesn't have the translate bridge. Replace preload.js with the new one and restart OpsexCord.");
    if (bridge) {
      try {
        const r = await bridge.run({ text: "Hello, how are you today?", to: baseOf(this.s.myLang) === "es" ? "fr" : "es", from: "auto", provider: this.s.provider, fallback: !!this.s.fallback });
        if (r && r.ok) ok("The translation service answered (" + (r.via || this.s.provider) + "): " + r.text);
        else bad("The service gave an error: " + ((r && r.error) || "unknown") + (/reach|took too long|network/i.test((r && r.error) || "") ? " Check your internet connection or firewall." : ""));
      } catch (e) {
        bad("main.js doesn't know the translate command (" + String((e && e.message) || e).slice(0, 110) + "). Replace main.js, put translate.js next to it, and restart OpsexCord.");
      }
    }
    if (!this.s.enabled) bad("Translator is switched off in its settings.");
    else if (this.s.incoming !== "auto") bad("\"Auto-translate incoming messages\" is set to Off. Only Ctrl+click works right now.");
    else if (!this.chanOn()) bad("Auto-translate is off in this channel (" + (this.s.scope === "all" ? "you muted it here" : "it's set to only channels you turn on") + "). Press " + keyLabel("trChannelKey", "Ctrl+Alt+Y") + " here to turn it on.");
    else ok("Auto-translate is on for this channel, into " + langLabel(this.s.myLang) + ".");
    const msgs = document.querySelectorAll('[id^="message-content-"]');
    const done = document.querySelectorAll(".opx-tr").length;
    info(msgs.length + " messages on screen, " + done + " translated. Messages already in " + langLabel(this.s.myLang) + (this.s.known ? " or your other languages" : "") + ", your own messages, links, emoji and very short ones are skipped on purpose.");
    if (!msgs.length) info("No messages found on screen. Open a channel that has some, then run this again.");
    return L;
  }
  async showReport() {
    document.getElementById("opx-tr-diag")?.remove();
    const ov = document.createElement("div"); ov.id = "opx-tr-diag";
    const card = document.createElement("div"); card.className = "card";
    const h = document.createElement("h3"); h.textContent = "Translator check";
    const body = document.createElement("div"); body.textContent = "Checking...";
    const close = document.createElement("button"); close.textContent = "Close";
    const done = () => { document.removeEventListener("keydown", onKey, true); ov.remove(); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); done(); } };
    close.addEventListener("click", done); ov.addEventListener("mousedown", (e) => { if (e.target === ov) done(); });
    document.addEventListener("keydown", onKey, true);
    card.append(h, body, close); ov.append(card); document.body.append(ov);
    const lines = await this.diagnose();
    body.textContent = "";
    for (const [kind, text] of lines) { const row = document.createElement("div"); row.className = "row " + kind; row.textContent = (kind === "ok" ? "\u2713 " : kind === "bad" ? "\u2717 " : "\u2022 ") + text; body.append(row); }
    return lines;
  }

  deeplNote() {
    const st = this.deeplState;
    if (!this.bridge || !this.bridge.status) return "Update translate.js and preload.js to use DeepL.";
    if (!st) { try { Promise.resolve(this.bridge.status()).then((x) => { this.deeplState = x; }).catch(() => {}); } catch {} return "Get a free key at deepl.com/pro-api (DeepL API Free). Paste it here and press Enter. It's stored encrypted on this PC."; }
    return st.deepl ? "Key saved (" + (st.plan === "free" ? "DeepL API Free" : "DeepL API Pro") + ", stored encrypted). Paste a new one to replace it, or clear the box and press Enter to remove it." : "Get a free key at deepl.com/pro-api (DeepL API Free). Paste it here and press Enter. It's stored encrypted on this PC.";
  }
  async saveDeepLKey(value) {
    if (!this.bridge || !this.bridge.setKey) return this.toast("Translator: update translate.js and preload.js first.", "error");
    const key = String(value || "").trim();
    const r = await this.bridge.setKey(key).catch((e) => ({ ok: false, error: String(e && e.message || e) }));
    this.deeplState = await this.bridge.status().catch(() => null);
    if (!r || !r.ok) return this.toast("Translator: " + ((r && r.error) || "couldn't save the key."), "error");
    if (r.cleared) {
      if (this.s.provider === "deepl") { this.s.provider = "google"; this.save(); }
      return this.toast("DeepL key removed. Using Google.");
    }
    this.s.provider = "deepl";
    this.save();
    this.cache.clear();
    if (r.unverified) return this.toast("DeepL key saved. DeepL is busy right now so it couldn't be checked yet; Translator now uses DeepL.", "warning");
    this.toast("DeepL key works. Translator now uses DeepL" + (r.limit ? " (" + r.used.toLocaleString() + " of " + r.limit.toLocaleString() + " characters used this month)" : "") + ".", "success");
  }
  async deeplUsage() {
    if (!this.bridge || !this.bridge.usage) return this.toast("Translator: update translate.js and preload.js first.", "error");
    const r = await this.bridge.usage().catch(() => null);
    if (!r || !r.ok) return this.toast("Translator: " + ((r && r.error) || "couldn't check."), "error");
    this.toast("DeepL: " + r.used.toLocaleString() + " of " + r.limit.toLocaleString() + " characters used this month.");
  }

  async testConnection() {
    const to = baseOf(this.s.myLang) === "es" ? "fr" : "es";
    try {
      const r = await this.translate("Hello, how are you today?", to);
      this.toast("Translator works: " + r.text, "success");
    } catch (err) { this.toast("Translator test failed: " + err.message, "error"); }
  }
  getSettingsPanel() {
    const langOpts = LANGS.map(([value, label]) => ({ value, label }));
    return BdApi.UI.buildSettingsPanel({
      settings: [
        {
          type: "category", id: "incoming", name: "Incoming", collapsible: true, shown: true,
          settings: [
            { type: "switch", id: "enabled", name: "Translator on", value: this.s.enabled },
            { type: "dropdown", id: "myLang", name: "My language", note: "Everything gets translated into this.", value: this.s.myLang, options: langOpts },
            { type: "dropdown", id: "incoming", name: "Auto-translate incoming messages", note: "Messages from other people are translated into your language as they appear. Ctrl+click always translates a single message, even when this is Off.", value: this.s.incoming, options: [{ value: "auto", label: "On" }, { value: "off", label: "Off (Ctrl+click only)" }] },
            { type: "dropdown", id: "scope", name: "Where auto-translate runs", note: "\"Only channels I turn on\" means you press " + keyLabel("trChannelKey", "Ctrl+Alt+Y") + " in each channel you want it in. Text is only sent for translation where it runs.", value: this.s.scope, options: [{ value: "all", label: "All channels" }, { value: "channels", label: "Only channels I turn on" }] },
            { type: "text", id: "known", name: "Other languages I can read", note: "Codes or names, e.g. \"en, es\". Messages in these are left alone.", value: this.s.known },
            { type: "switch", id: "replaceOriginal", name: "Hide the original text", note: "Shows only the translation, with a link to bring the original back.", value: this.s.replaceOriginal }
          ]
        },
        {
          type: "category", id: "outgoing", name: "Outgoing", collapsible: true, shown: false,
          settings: [
            { type: "dropdown", id: "outMode", name: "Translate what I send", note: "\"Reply in their language\" translates what you send into whatever language the other person last wrote in, in that chat. Prefix mode: start a message with >>es, >>ja ... " + keyLabel("trSendKey", "Ctrl+Alt+O") + " switches between the modes.", value: this.s.outMode, options: [{ value: "prefix", label: "Only with a >>xx prefix" }, { value: "match", label: "Reply in their language" }, { value: "always", label: "Every message (pick a language)" }, { value: "off", label: "Off" }] },
            { type: "dropdown", id: "outLang", name: "Language for \"every message\"", value: this.s.outLang, options: langOpts },
            { type: "switch", id: "outKeepOriginal", name: "Add my original text underneath", note: "As small text, so people can see what you wrote.", value: this.s.outKeepOriginal }
          ]
        },
        {
          type: "category", id: "service", name: "Service & privacy", collapsible: true, shown: false,
          settings: [
            { type: "dropdown", id: "provider", name: "Translation service", note: "Text is sent to this service to be translated. Nothing is sent unless you use a feature above.", value: this.s.provider, options: [{ value: "deepl", label: "DeepL (best quality, free key)" }, { value: "google", label: "Google Translate (no key needed)" }] },
            { type: "text", id: "deeplApiKey", name: "DeepL API key", note: this.deeplNote(), value: "" },
            { type: "button", id: "deeplUsage", name: "DeepL usage this month", label: "Check", onClick: () => this.deeplUsage() },
            { type: "switch", id: "fallback", name: "If it fails, try Google", note: "Off by default. When DeepL can't translate a message (busy, no key, or a language it doesn't have), Google is used instead.", value: this.s.fallback },
            { type: "button", id: "why", name: "Why isn't it translating?", note: "Checks the files, the service, your settings and this channel, and tells you what to fix.", label: "Check", onClick: () => this.showReport() },
            { type: "button", id: "test", name: "Test the connection", label: "Test", onClick: () => this.testConnection() },
            { type: "button", id: "clearCh", name: "Forget which channels I turned on or muted", label: "Reset", onClick: () => { this.s.channels = {}; this.save(); this.removeBoxes(); this.scanAll(); this.toast("Channel choices cleared"); } }
          ]
        }
      ],
      onChange: (cat, id, value) => {
        if (id === "deeplApiKey") return this.saveDeepLKey(value);
        if (!(id in DEFAULTS) || id === "channels" || id === "seen") return;
        if (id === "myLang" || id === "outLang") { if (!LANG_NAME[value]) return; }
        if (id === "known") value = String(value).slice(0, 120);
        this.s[id] = value;
        this.save();
        this.drawBtn();
        if (id === "myLang" || id === "known" || id === "replaceOriginal" || id === "enabled" || id === "incoming" || id === "scope") {
          this.removeBoxes();
          this.scanAll();
        }
      }
    });
  }
};
module.exports.displayName = "Translator";
module.exports.__t = { LANGS, resolveLang, guessLangs, prepText, baseOf, onlySlang };