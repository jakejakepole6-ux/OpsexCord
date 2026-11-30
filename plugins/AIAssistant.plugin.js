/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "AIAssistant";
const DEFAULTS = { provider: "gemini", hotkey: "Control+Space", models: {}, keepChat: true, fallback: true, layout: "dock", clear: "medium" };
const CLEAR = { light: [0.18, 0.55], medium: [0.32, 0.72], strong: [0.55, 0.88] };
const ORDER = ["gemini", "groq"];
const LABEL = { gemini: "\u2726 Gemini", groq: "\u26a1 Groq" };
const SIGNUP = {
  gemini: { url: "https://aistudio.google.com/apikey", steps: "Sign in with Google, click \"Create API key\", copy it." },
  groq: { url: "https://console.groq.com/keys", steps: "Sign in, click \"Create API Key\", copy it (starts with gsk_)." }
};

const CSS = `
#opx-ai{position:fixed;inset:0;z-index:100050;display:none;align-items:flex-start;justify-content:center;padding-top:7vh;background:rgba(0,0,0,.62);backdrop-filter:blur(8px) saturate(120%)}
#opx-ai.on{display:flex;animation:opx-ai-f .14s ease-out}
@keyframes opx-ai-f{from{opacity:0}to{opacity:1}}
#opx-ai{--ai-font:"gg sans","Segoe UI",system-ui,sans-serif}
#opx-ai *{box-sizing:border-box}
.ai-box{position:relative;width:min(960px,94vw);height:min(720px,84vh);display:flex;flex-direction:column;border-radius:22px;overflow:hidden;
  background:radial-gradient(900px 260px at 50% -120px,rgba(255,255,255,.06),transparent 70%),#000;
  border:1px solid rgba(255,255,255,.12);box-shadow:0 40px 120px rgba(0,0,0,.9),0 0 0 1px #000,0 0 60px rgba(255,255,255,.03);
  color:#ececf1;font:16px/1.65 "gg sans","Segoe UI",system-ui,sans-serif;animation:opx-ai-p .2s cubic-bezier(.2,.9,.3,1.06)}
@keyframes opx-ai-p{from{transform:translateY(-10px) scale(.985);opacity:0}to{transform:none;opacity:1}}
.ai-top{display:flex;align-items:center;gap:14px;padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.08)}
.ai-spark{width:40px;height:40px;flex:none;border-radius:12px;display:grid;place-items:center;background:#0b0b0b;color:#fff;
  box-shadow:0 0 0 1px rgba(255,255,255,.18),0 0 24px rgba(255,255,255,.08)}
.ai-spark svg{width:20px;height:20px}
.ai-in{flex:1;min-width:0;resize:none;border:0;outline:none;background:none;color:#fff;font:19px/1.45 var(--ai-font);max-height:200px;padding:4px 0;letter-spacing:.005em}
.ai-in::placeholder{color:#5c5c66}
.ai-chip{flex:none;height:34px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.03);color:#c9c9d1;border-radius:999px;padding:0 15px;font:600 13px var(--ai-font);cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s,color .15s}
.ai-chip:hover{background:rgba(255,255,255,.09);border-color:rgba(255,255,255,.3);color:#fff}
.ai-body{flex:1;min-height:0;overflow:auto;padding:6px 28px 22px;scrollbar-gutter:stable}
.ai-body::-webkit-scrollbar{width:10px}.ai-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.12);border-radius:10px;border:3px solid #000}
.ai-body::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,.22)}
.ai-empty{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;padding-bottom:20px}
.ai-empty .big{width:64px;height:64px;border-radius:20px;display:grid;place-items:center;background:#0a0a0a;color:#fff;box-shadow:0 0 0 1px rgba(255,255,255,.16),0 0 50px rgba(255,255,255,.1)}
.ai-empty .big svg{width:30px;height:30px}
.ai-empty h2{margin:0;font-size:26px;font-weight:700;color:#fff;letter-spacing:-.01em}
.ai-empty p{margin:-8px 0 4px;color:#7d7d87;font-size:14.5px}
.ai-sugg{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:min(640px,100%)}
.ai-sugg button{text-align:left;border:1px solid rgba(255,255,255,.1);background:#070707;color:#d6d6dd;border-radius:14px;padding:13px 15px;font:14px/1.4 var(--ai-font);cursor:pointer;transition:background .15s,border-color .15s}
.ai-sugg button b{display:block;color:#fff;font-weight:600;margin-bottom:2px}
.ai-sugg button span{color:#77777f;font-size:13px}
.ai-sugg button:hover{background:#101010;border-color:rgba(255,255,255,.25)}
.ai-q{margin:26px 0 10px;display:flex;justify-content:flex-end}
.ai-q span{max-width:78%;background:#141414;border:1px solid rgba(255,255,255,.08);color:#fff;border-radius:18px 18px 6px 18px;padding:10px 15px;white-space:pre-wrap;word-break:break-word;font-size:15.5px}
.ai-a{word-break:break-word;color:#e6e6eb}
.ai-a p{margin:0 0 12px}
.ai-a pre{background:#0a0a0a;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:14px 16px;overflow:auto;margin:8px 0 14px;font:14px/1.55 var(--font-code,Consolas,monospace)}
.ai-a code{background:#151515;border:1px solid rgba(255,255,255,.07);border-radius:6px;padding:1px 6px;font:14px var(--font-code,Consolas,monospace)}
.ai-a pre code{background:none;border:0;padding:0}
.ai-a .h{font-weight:800;color:#fff;margin:16px 0 6px;font-size:17px}
.ai-a .li{padding-left:22px;position:relative;margin:4px 0}
.ai-a .li::before{content:"\\2022";position:absolute;left:7px;color:#9a9aa3}
.ai-a .li.n::before{content:attr(data-n);left:0;font-weight:700;font-size:14px;color:#9a9aa3}
.ai-a a{color:#9ecbff;text-decoration:none;border-bottom:1px solid rgba(158,203,255,.3)}
.ai-a b{color:#fff}
.ai-cur{display:inline-block;width:9px;height:18px;margin-left:3px;vertical-align:-3px;background:#fff;border-radius:2px;animation:opx-ai-b 1s steps(2) infinite;box-shadow:0 0 10px rgba(255,255,255,.5)}
@keyframes opx-ai-b{50%{opacity:0}}
.ai-acts{display:flex;gap:8px;margin:10px 0 2px}
.ai-acts button{height:30px;border:1px solid rgba(255,255,255,.12);background:transparent;color:#a9a9b2;border-radius:999px;padding:0 13px;font:600 12.5px var(--ai-font);cursor:pointer;transition:background .15s,color .15s}
.ai-acts button:hover{background:rgba(255,255,255,.08);color:#fff}
.ai-err{color:#ff7b80;margin:8px 0}
.ai-foot{display:flex;align-items:center;gap:12px;padding:11px 20px;border-top:1px solid rgba(255,255,255,.07);color:#5f5f69;font-size:12.5px;background:#030303}
.ai-foot .sp{flex:1}
.ai-foot b{color:#8d8d96;font-weight:600}
.ai-foot .mdl{cursor:pointer;border-radius:999px;padding:4px 11px;margin-left:-8px;border:1px solid transparent;color:#8d8d96;transition:background .15s,border-color .15s,color .15s}
.ai-foot .mdl:hover{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.14);color:#fff}
.ai-pick{position:absolute;left:14px;bottom:50px;width:min(420px,90%);max-height:360px;overflow:auto;background:#050505;border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:6px;box-shadow:0 20px 50px rgba(0,0,0,.8)}
.ai-pick div{padding:9px 12px;border-radius:9px;cursor:pointer;color:#d6d6dd;font-size:13.5px;display:flex;gap:8px;align-items:center}
.ai-pick div:hover{background:#fff;color:#000}
.ai-pick div:hover small{color:#444}
.ai-pick div.sel{color:#fff;font-weight:700}
.ai-pick div small{margin-left:auto;color:#6d6d77;font-size:11.5px;text-align:right}
.ai-pick .tier{margin:8px 10px 3px;font-size:10.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:#7d7d87}
.ai-pick .tier:first-of-type{margin-top:4px}
.ai-pick .tier.tS{color:#fff}.ai-pick .tier.tA{color:#c9c9d1}.ai-pick .tier.tB{color:#9a9aa3}
.ai-pick .tier.tq{color:#6d6d77}
.ai-setup{max-width:680px;margin:30px auto 0;display:flex;flex-direction:column;gap:16px}
.ai-setup h3{margin:0;font-size:22px;color:#fff}
.ai-setup p{margin:0;color:#9a9aa3;font-size:14.5px}
.ai-seg{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.ai-seg button{border:1px solid rgba(255,255,255,.12);background:#070707;color:#dbdee1;border-radius:14px;padding:14px;cursor:pointer;text-align:left;font:inherit;transition:border-color .15s,background .15s}
.ai-seg button b{display:block;color:#fff;margin-bottom:3px}
.ai-seg button span{font-size:12.5px;color:#7d7d87;line-height:1.4}
.ai-seg button:hover{border-color:rgba(255,255,255,.28)}
.ai-seg button.sel{border-color:#fff;background:#111;box-shadow:0 0 0 1px #fff inset,0 0 26px rgba(255,255,255,.06)}
.ai-key{display:flex;gap:10px}
.ai-key input{flex:1;height:46px;background:#070707;border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:0 18px;color:#fff;font:15px var(--ai-font);outline:none;transition:border-color .15s,box-shadow .15s}
.ai-key input:focus{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.1)}
.ai-btn{height:46px;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:0 24px;background:#fff;color:#000;font:700 14.5px var(--ai-font);cursor:pointer;transition:transform .1s,background .15s}
.ai-btn:hover{background:#e6e6e6}.ai-btn:active{transform:scale(.97)}.ai-btn:disabled{opacity:.5;cursor:default}
.ai-msg{font-size:13.5px;min-height:20px}
.ai-msg.bad{color:#ff7b80}.ai-msg.ok{color:#5be39b}

#opx-ai.dock{inset:auto;right:22px;bottom:22px;padding:0;background:none;backdrop-filter:none;pointer-events:none}
#opx-ai.dock .ai-box{pointer-events:auto;width:min(600px,46vw);height:min(470px,56vh);border-radius:18px;
  background:rgba(6,6,8,var(--ai-a1));backdrop-filter:blur(3px);border-color:rgba(255,255,255,.14);
  box-shadow:0 18px 50px rgba(0,0,0,.45);transition:background .2s ease,box-shadow .2s ease;font-size:14.5px}
#opx-ai.dock .ai-box:hover,#opx-ai.dock .ai-box:focus-within{background:rgba(6,6,8,var(--ai-a2));box-shadow:0 22px 60px rgba(0,0,0,.6)}
#opx-ai.dock .ai-box{text-shadow:0 1px 2px rgba(0,0,0,.65)}
#opx-ai.dock .ai-top{padding:10px 12px;gap:10px;border-bottom-color:rgba(255,255,255,.1);background:transparent}
#opx-ai.dock .ai-spark{width:30px;height:30px;border-radius:9px}
#opx-ai.dock .ai-spark svg{width:15px;height:15px}
#opx-ai.dock .ai-in{font-size:15.5px}
#opx-ai.dock .ai-chip{height:28px;padding:0 11px;font-size:12px;background:rgba(0,0,0,.35)}
#opx-ai.dock .ai-body{padding:2px 16px 14px}
#opx-ai.dock .ai-foot{padding:7px 14px;background:transparent;border-top-color:rgba(255,255,255,.08);font-size:11.5px}
#opx-ai.dock .ai-foot .keys{display:none}
#opx-ai.dock .ai-empty{gap:10px}
#opx-ai.dock .ai-empty .big{width:44px;height:44px;border-radius:14px}
#opx-ai.dock .ai-empty .big svg{width:22px;height:22px}
#opx-ai.dock .ai-empty h2{font-size:19px}
#opx-ai.dock .ai-empty p{font-size:13px;margin:-4px 0 2px}
#opx-ai.dock .ai-sugg{grid-template-columns:1fr 1fr;gap:7px}
#opx-ai.dock .ai-sugg button{padding:9px 11px;font-size:12.5px;background:rgba(0,0,0,.4)}
#opx-ai.dock .ai-sugg button span{font-size:12px}
#opx-ai.dock .ai-q{margin:16px 0 8px}
#opx-ai.dock .ai-q span{background:rgba(30,30,34,.75);font-size:14.5px;padding:8px 13px}
#opx-ai.dock .ai-a pre{background:rgba(0,0,0,.55)}
#opx-ai.dock .ai-setup{margin-top:12px;gap:12px}
#opx-ai.dock .ai-setup h3{font-size:18px}
#opx-ai.dock .ai-pick{background:rgba(5,5,6,.96)}
.ai-x{flex:none;width:28px;height:28px;border-radius:8px;border:0;background:none;color:#8d8d96;font-size:15px;cursor:pointer;display:grid;place-items:center}
.ai-x:hover{background:rgba(255,255,255,.1);color:#fff}
`;

const SPARK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zm7 12l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14zM5 15l.7 1.8 1.8.7-1.8.7L5 20l-.7-1.8L2.5 17.5l1.8-.7L5 15z"/></svg>';

function matchKey(e, accel) {
  const parts = String(accel || "").toLowerCase().split("+").map((x) => x.trim()).filter(Boolean);
  if (!parts.length) return false;
  const key = parts.pop();
  const has = (...n) => n.some((x) => parts.includes(x));
  if (e.ctrlKey !== has("control", "ctrl") || e.altKey !== has("alt") || e.shiftKey !== has("shift") || e.metaKey !== has("meta", "cmd")) return false;
  const k = (e.code || "").replace(/^Key|^Digit/, "").toLowerCase();
  return k === key || String(e.key).toLowerCase() === key || (key === "space" && e.code === "Space");
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function md(src) {
  const parts = String(src).split(/```/);
  let html = "";
  parts.forEach((part, i) => {
    if (i % 2) { html += "<pre><code>" + esc(part.replace(/^[\w+-]*\n/, "")) + "</code></pre>"; return; }
    const lines = esc(part).split("\n");
    for (let line of lines) {
      let cls = "", n = "";
      let m;
      if ((m = /^\s*#{1,6}\s+(.*)$/.exec(line))) { html += `<div class="h">${inline(m[1])}</div>`; continue; }
      if ((m = /^\s*[-*•]\s+(.*)$/.exec(line))) { cls = "li"; line = m[1]; }
      else if ((m = /^\s*(\d+)[.)]\s+(.*)$/.exec(line))) { cls = "li n"; n = m[1] + "."; line = m[2]; }
      if (cls) html += `<div class="${cls}"${n ? ` data-n="${n}"` : ""}>${inline(line)}</div>`;
      else if (line.trim()) html += `<p>${inline(line)}</p>`;
    }
  });
  return html;
}
function inline(s) {
  return s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noreferrer">$2</a>');
}

module.exports = class AIAssistant {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"));
    if (!ORDER.includes(this.s.provider)) this.s.provider = "gemini";
    if (this.s.models) delete this.s.models.opencode;
    this.chat = [];
    this.busy = null;
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  get api() { return window.OPSEC?.ai; }
  get model() { return (this.s.models || {})[this.s.provider] || ""; }

  system() {
    const now = new Date();
    return [
      "You are the AI assistant built into OpsexCord, a Discord client. The user opens you with a hotkey to ask quick questions.",
      "Be fast and direct: answer first, short explanation after only if useful. Use short paragraphs, bullet lists and code blocks when they help.",
      "Use Discord-style markdown (no tables, no HTML).",
      `Today is ${now.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}, local time ${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`,
      "You can't browse the web. If something may have changed after your training, say so briefly."
    ].join(" ");
  }

  build() {
    const wrap = document.createElement("div"); wrap.id = "opx-ai";
    wrap.innerHTML = `<div class="ai-box">
      <div class="ai-top"><div class="ai-spark">${SPARK}</div><textarea class="ai-in" rows="1" placeholder="Ask anything…" spellcheck="true"></textarea>
        <button class="ai-chip" data-a="prov" title="Switch AI"></button><button class="ai-chip" data-a="new" title="Start over">New chat</button><button class="ai-x" data-a="x" title="Close (Esc)">\u2715</button></div>
      <div class="ai-body"></div>
      <div class="ai-foot"><span class="mdl"></span><span class="sp"></span><span class="keys"><b>Enter</b> send · <b>Shift+Enter</b> new line · <b>Esc</b> close</span></div>
    </div>`;
    this.wrap = wrap;
    this.box = wrap.querySelector(".ai-box");
    this.input = wrap.querySelector(".ai-in");
    this.body = wrap.querySelector(".ai-body");
    this.mdl = wrap.querySelector(".mdl");
    this.provBtn = wrap.querySelector('[data-a="prov"]');
    wrap.querySelector('[data-a="new"]').onclick = () => { this.stopAnswer(); this.chat = []; this.body.replaceChildren(); this.empty(); this.input.focus(); };
    this.provBtn.onclick = () => this.switchProvider();
    wrap.querySelector('[data-a="x"]').onclick = () => this.close();
    this.mdl.onclick = () => this.pickModel();
    wrap.addEventListener("mousedown", (e) => { if (e.target === wrap) this.close(); });
    for (const t of ["keydown", "keyup", "keypress"]) this.box.addEventListener(t, (e) => {
      e.stopPropagation();
      if (t !== "keydown") return;
      if (e.key === "Escape") { e.preventDefault(); this.busy ? this.stopAnswer() : this.close(); }
      else if (e.key === "Enter" && !e.shiftKey && e.target === this.input && !e.isComposing) { e.preventDefault(); this.send(); }
    });
    this.input.addEventListener("input", () => { this.input.style.height = "auto"; this.input.style.height = Math.min(160, this.input.scrollHeight) + "px"; });
    document.body.append(wrap);
    this.applyLayout();
  }
  applyLayout() {
    if (!this.wrap) return;
    this.wrap.classList.toggle("dock", this.s.layout !== "center");
    const [a1, a2] = CLEAR[this.s.clear] || CLEAR.medium;
    this.wrap.style.setProperty("--ai-a1", a1);
    this.wrap.style.setProperty("--ai-a2", a2);
  }
  async open() {
    if (!this.api) return BdApi.UI.showToast("AI Assistant needs the new main.js, preload.js and ai.js, then a full restart.", { type: "error", timeout: 7000 });
    this.wrap.classList.add("on");
    if (!this.s.keepChat) { this.chat = []; this.body.replaceChildren(); }
    const st = await this.api.status().catch(() => null);
    this.status = st;
    this.drawProvider();
    this.api.models(this.s.provider).then((r) => this.learnNames(r), () => {});
    if (!st?.[this.s.provider]?.hasKey) return this.setup();
    if (this.body.querySelector(".ai-setup")) this.body.replaceChildren();
    this.empty();
    const sel = String(window.getSelection?.() || "").trim();
    if (sel && !this.input.value && !this.box.contains(window.getSelection().anchorNode)) this.input.value = sel.length > 4000 ? sel.slice(0, 4000) : sel + "\n\n";
    setTimeout(() => { this.input.focus(); this.input.setSelectionRange(this.input.value.length, this.input.value.length); this.input.dispatchEvent(new Event("input")); }, 20);
  }
  close() { this.wrap.classList.remove("on"); }
  empty() {
    if (this.body.children.length) return;
    const w = document.createElement("div"); w.className = "ai-empty";
    w.innerHTML = `<div class="big">${SPARK}</div><h2>What can I help with?</h2><p>Ask anything. Answers show up as they're written.</p>`;
    const g = document.createElement("div"); g.className = "ai-sugg";
    const ideas = [
      ["Explain something", "like I'm 15: how does Wi-Fi work?", "Explain how Wi-Fi works like I'm 15."],
      ["Write a message", "a chill way to say I can't make it tonight", "Write a short, chill Discord message saying I can't make it tonight."],
      ["Fix my code", "paste code and ask what's wrong", "I'll paste some code, tell me what's wrong with it:\n\n"],
      ["Quick answer", "what's 18% tip on $64?", "What's an 18% tip on $64?"]
    ];
    for (const [t, sub, prompt] of ideas) {
      const b = document.createElement("button");
      const bt = document.createElement("b"); bt.textContent = t;
      const bs = document.createElement("span"); bs.textContent = sub;
      b.append(bt, bs);
      b.onclick = () => { this.input.value = prompt; this.input.dispatchEvent(new Event("input")); if (prompt.endsWith("\n\n")) this.input.focus(); else this.send(); };
      g.append(b);
    }
    w.append(g);
    this.body.append(w);
  }
  toggle() { this.wrap.classList.contains("on") ? this.close() : this.open(); }

  drawProvider() {
    if (!this.provBtn) return;
    const st = this.status?.[this.s.provider];
    this.provBtn.textContent = LABEL[this.s.provider] || this.s.provider;
    const nm = (id) => (this.names || {})[id] || id;
    this.mdl.textContent = "Model: " + (this.model ? nm(this.model) : st?.model ? nm(st.model) + " (auto)" : "auto") + " \u25be";
  }
  async pickModel() {
    this.pickEl?.remove();
    if (this.pickClose) document.removeEventListener("mousedown", this.pickClose, true);
    const pk = document.createElement("div"); pk.className = "ai-pick";
    pk.textContent = "Loading models\u2026";
    this.box.append(pk);
    this.pickEl = pk;
    const close = (e) => { if (!pk.contains(e.target) && e.target !== this.mdl) { pk.remove(); document.removeEventListener("mousedown", close, true); this.pickClose = null; } };
    this.pickClose = close;
    document.addEventListener("mousedown", close, true);
    const r = await this.api.models(this.s.provider).catch(() => null);
    this.learnNames(r);
    pk.replaceChildren();
    if (!r || r.error || !r.list) { pk.textContent = r?.error ? "Couldn't load: " + r.error : "Set up this AI first."; return; }
    let ranked = r.ranked || r.list.map((id) => ({ id, name: id, tier: "?", free: true }));
    const bad = { gemini: /image|tts|audio|embed|live|robotics|computer|aqa/, groq: /whisper|guard|tts|playai|orpheus|safeguard|allam|compound/i };
    if (bad[this.s.provider]) ranked = ranked.filter((x) => !bad[this.s.provider].test(x.id));
    if (this.s.provider === "gemini") ranked = ranked.filter((x) => /^gemini-|^gemma-/.test(x.id));
    const HEAD = { S: "Best", A: "Great", B: "Good", C: "Small and fast", "?": "Mystery test models" };
    const add = (label, val, note, title) => {
      const d = document.createElement("div");
      d.append(label); if (note) { const n = document.createElement("small"); n.textContent = note; d.append(n); }
      if (title) d.title = title;
      if (val === this.model) d.className = "sel";
      d.onclick = () => { this.s.models = { ...(this.s.models || {}), [this.s.provider]: val }; this.save(); this.drawProvider(); pk.remove(); this.input.focus(); };
      pk.append(d);
    };
    const bestName = (ranked.find((x) => x.id === r.best) || {}).name || r.best;
    add("Automatic", "", "uses " + bestName);
    let last = null;
    for (const x of ranked) {
      if (x.tier !== last) {
        last = x.tier;
        const h = document.createElement("p"); h.className = "tier t" + (x.tier === "?" ? "q" : x.tier);
        h.textContent = (x.tier === "?" ? "?" : x.tier) + " \u00b7 " + HEAD[x.tier];
        pk.append(h);
      }
      add(x.name, x.id, x.id === r.best ? "best" : x.note || "", x.id);
    }
  }
  learnNames(r) {
    if (!r?.ranked) return;
    this.names = this.names || {};
    for (const x of r.ranked) this.names[x.id] = x.name;
    this.drawProvider();
  }
  async switchProvider() {
    this.s.provider = ORDER[(ORDER.indexOf(this.s.provider) + 1) % ORDER.length];
    this.save();
    this.status = await this.api.status().catch(() => this.status);
    this.drawProvider();
    if (!this.status?.[this.s.provider]?.hasKey) this.setup();
    else { if (this.body.querySelector(".ai-setup")) { this.body.replaceChildren(); this.empty(); } this.input.focus(); BdApi.UI.showToast("Using " + { gemini: "Gemini (smartest)", groq: "Groq (fastest)" }[this.s.provider], { type: "info" }); }
  }

  setup() {
    this.body.replaceChildren();
    const w = document.createElement("div"); w.className = "ai-setup";
    w.innerHTML = `<h3>Set up your free AI</h3><p>Pick one (you can add the other later). Both are free, no card needed.</p>
      <div class="ai-seg"><button data-p="gemini"><b>✦ Google Gemini</b><span>Smartest free option. Fast.</span></button>
      <button data-p="groq"><b>\u26a1 Groq</b><span>Fastest answers. A bit less smart.</span></button></div>
      <p class="how"></p>
      <div class="ai-key"><input type="password" placeholder="Paste your API key" spellcheck="false" autocomplete="off"><button class="ai-btn">Save</button></div>
      <div class="ai-msg"></div>`;
    const how = w.querySelector(".how"), input = w.querySelector("input"), btn = w.querySelector(".ai-btn"), msg = w.querySelector(".ai-msg");
    const pick = (p) => {
      this.s.provider = p; this.save(); this.drawProvider();
      w.querySelectorAll("[data-p]").forEach((b) => b.classList.toggle("sel", b.dataset.p === p));
      how.replaceChildren("1. Open ");
      const a = document.createElement("a"); a.href = SIGNUP[p].url; a.target = "_blank"; a.textContent = SIGNUP[p].url.replace("https://", ""); a.style.color = "#00a8fc";
      how.append(a, `  2. ${SIGNUP[p].steps}  3. Paste it here.`);
      input.focus();
    };
    w.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => pick(b.dataset.p)));
    const save = async () => {
      if (!input.value.trim()) return;
      btn.disabled = true; msg.className = "ai-msg"; msg.textContent = "Checking the key…";
      const r = await this.api.setKey(this.s.provider, input.value.trim()).catch((e) => ({ ok: false, error: String(e) }));
      btn.disabled = false;
      if (!r.ok) { msg.className = "ai-msg bad"; msg.textContent = r.error; return; }
      msg.className = "ai-msg ok"; msg.textContent = "Ready! Using " + r.model;
      this.status = await this.api.status().catch(() => this.status);
      this.drawProvider();
      setTimeout(() => { this.body.replaceChildren(); this.empty(); this.input.focus(); }, 700);
    };
    btn.onclick = save;
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); save(); } });
    this.body.append(w);
    pick(this.s.provider);
  }

  async send() {
    const q = this.input.value.trim();
    if (!q || this.busy) return;
    if (!this.status?.[this.s.provider]?.hasKey) return this.setup();
    this.input.value = ""; this.input.dispatchEvent(new Event("input"));
    this.body.querySelector(".ai-empty")?.remove();
    const qEl = document.createElement("div"); qEl.className = "ai-q";
    const qs = document.createElement("span"); qs.textContent = q; qEl.append(qs);
    const aEl = document.createElement("div"); aEl.className = "ai-a";
    aEl.innerHTML = '<span class="ai-cur"></span>';
    this.body.append(qEl, aEl);
    qEl.scrollIntoView({ block: "start" });
    this.chat.push({ role: "user", content: q });
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    let text = "", raf = 0, stick = true;
    this.body.onscroll = () => { stick = this.body.scrollTop + this.body.clientHeight >= this.body.scrollHeight - 30; };
    const paint = (done) => {
      raf = 0;
      aEl.innerHTML = md(text) + (done ? "" : '<span class="ai-cur"></span>');
      if (stick) this.body.scrollTop = this.body.scrollHeight;
    };
    const off = this.api.onChunk((d) => { if (d.id !== id) return; text += d.t; if (!raf) raf = requestAnimationFrame(() => paint(false)); });
    this.busy = id;
    const t0 = performance.now();
    let r;
    const ask = async (provider, model) => {
      try { return await this.api.ask(id, { provider, model, system: this.system(), messages: this.chat }); }
      catch (e) { return { ok: false, error: String(e) }; }
    };
    r = await ask(this.s.provider, this.model);
    let usedOther = "";
    if (!r?.ok && !text && this.s.fallback && (r?.code === 429 || r?.code >= 500)) {
      const st = await this.api.status().catch(() => this.status);
      for (const p of ORDER.filter((x) => x !== this.s.provider && st?.[x]?.hasKey)) {
        const r2 = await ask(p, (this.s.models || {})[p] || "");
        if (r2?.ok) { r = r2; usedOther = p; break; }
        if (text) break;
      }
    }
    off?.(); cancelAnimationFrame(raf);
    this.busy = null;
    if (r?.model && this.status?.[this.s.provider]) { this.status[this.s.provider].model = r.model; this.drawProvider(); }
    if (!r?.ok) {
      this.chat.pop();
      aEl.innerHTML = "";
      const err = document.createElement("div"); err.className = "ai-err";
      err.textContent = r?.error === "nokey" ? "No key set for this AI yet." : "\u26a0 " + (r?.error || "Something went wrong");
      aEl.append(err);
      if (r?.detail) { const d = document.createElement("div"); d.style.cssText = "color:#6d6d77;font-size:12.5px;margin-top:-4px"; d.textContent = "Their message: " + r.detail; aEl.append(d); }
      if (r?.code === 429) {
        const acts = document.createElement("div"); acts.className = "ai-acts";
        const mk = (label, fn) => { const b = document.createElement("button"); b.textContent = label; b.onclick = fn; acts.append(b); };
        for (const p of ORDER.filter((x) => x !== this.s.provider)) mk("Use " + LABEL[p], async () => {
          this.s.provider = p; this.save();
          this.status = await this.api.status().catch(() => this.status); this.drawProvider();
          if (!this.status?.[p]?.hasKey) this.setup();
          else { this.input.value = q; this.input.dispatchEvent(new Event("input")); this.input.focus(); }
        });
        aEl.append(acts);
      }
      if (r?.error === "nokey") this.setup();
      return;
    }
    paint(true);
    if (r.stopped && !text) aEl.textContent = "(stopped)";
    if (r.provider && r.provider !== this.s.provider) usedOther = r.provider;
    const wanted = this.model || this.status?.[this.s.provider]?.model;
    if (!usedOther && r.model && wanted && r.model !== wanted) {
      const nm = (id) => (this.names || {})[id] || id;
      const n = document.createElement("div"); n.style.cssText = "color:#6d6d77;font-size:12px;margin-top:4px";
      n.textContent = `${nm(wanted)} was slow, so ${nm(r.model)} answered.`;
      aEl.append(n);
    }
    if (usedOther) { const n = document.createElement("div"); n.style.cssText = "color:#6d6d77;font-size:12px;margin-top:4px"; n.textContent = `${LABEL[this.s.provider]} was slow, so ${LABEL[usedOther]} answered.`; aEl.append(n); }
    this.chat.push({ role: "assistant", content: text });
    const acts = document.createElement("div"); acts.className = "ai-acts";
    const copy = document.createElement("button"); copy.textContent = "Copy";
    copy.onclick = () => { navigator.clipboard.writeText(text).then(() => { copy.textContent = "Copied"; setTimeout(() => (copy.textContent = "Copy"), 1200); }); };
    const put = document.createElement("button"); put.textContent = "Put in message box";
    put.onclick = () => { this.close(); this.insert(text); };
    const secs = document.createElement("span"); secs.style.cssText = "margin-left:auto;color:#6d6f78;font-size:11.5px;align-self:center";
    secs.textContent = ((performance.now() - t0) / 1000).toFixed(1) + "s";
    acts.append(copy, put, secs);
    aEl.append(acts);
    this.input.focus();
  }
  stopAnswer() { if (this.busy) { this.api.cancel(this.busy); this.busy = null; } }
  insert(text) {
    const box = document.querySelector('form [class*="channelTextArea"] [role="textbox"]');
    box?.focus();
    try { this.CD?.dispatchToLastSubscribed("INSERT_TEXT", { plainText: text, rawText: text }); }
    catch { navigator.clipboard.writeText(text); BdApi.UI.showToast("Copied, paste it with Ctrl+V", { type: "info" }); }
  }

  start() {
    BdApi.DOM.addStyle(NAME, CSS);
    this.CD = BdApi.Webpack.getByKeys("ComponentDispatch")?.ComponentDispatch;
    this.build();
    this.key = (e) => {
      if (e.repeat || !matchKey(e, this.s.hotkey)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      this.toggle();
    };
    document.addEventListener("keydown", this.key, true);
  }
  stop() {
    document.removeEventListener("keydown", this.key, true);
    if (this.pickClose) document.removeEventListener("mousedown", this.pickClose, true);
    this.stopAnswer();
    this.wrap?.remove();
    BdApi.DOM.removeStyle(NAME);
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "button", id: "openNow", name: "Open AI Assistant", note: `Or press ${this.s.hotkey.replace("Control", "Ctrl")} anywhere. First time, it walks you through getting a free key.`, label: "Open", onClick: () => this.open() },
        { type: "dropdown", id: "provider", name: "AI", value: this.s.provider, options: [{ label: "Google Gemini (smartest)", value: "gemini" }, { label: "Groq (fastest)", value: "groq" }] },
        { type: "text", id: "hotkey", name: "Hotkey", note: "Click the box, then press the keys you want.", value: this.s.hotkey },
        { type: "switch", id: "fallback", name: "Use another AI when one is busy", note: "If the AI you picked is out of free uses, another one you've set up answers instead.", value: this.s.fallback },
        { type: "dropdown", id: "layout", name: "Where it shows", value: this.s.layout, options: [{ label: "Bottom right, see-through (Discord stays usable)", value: "dock" }, { label: "Big, in the middle of the screen", value: "center" }] },
        { type: "dropdown", id: "clear", name: "How see-through (bottom right)", note: "It gets darker while your mouse is on it, so answers stay easy to read.", value: this.s.clear, options: [{ label: "Very clear", value: "light" }, { label: "Medium", value: "medium" }, { label: "Mostly solid", value: "strong" }] },
        { type: "switch", id: "keepChat", name: "Remember the conversation while OpsexCord is open", note: "Off = every time you open it is a fresh chat. Chats are never saved to disk.", value: this.s.keepChat },
        { type: "button", id: "model", name: "Model", note: "Automatic picks the best free model. You can also click the model name at the bottom of the popup.", label: "Choose", onClick: () => { this.open().then(() => this.pickModel()); } },
        { type: "button", id: "keys", name: "API keys", note: "Change or remove your saved keys.", label: "Manage", onClick: () => { this.open().then(() => this.setup()); } },
        { type: "button", id: "rmkey", name: "Remove the key for the selected AI", label: "Remove", onClick: async () => { await this.api?.setKey(this.s.provider, ""); BdApi.UI.showToast("Key removed", { type: "info" }); } }
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = typeof v === "string" ? v.trim().slice(0, 80) : v; this.save(); this.drawProvider?.(); this.applyLayout?.(); } }
    });
  }
};
module.exports.displayName = "AI Assistant";