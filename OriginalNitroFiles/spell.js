/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

"use strict";
const { isMainThread, parentPort, Worker } = require("worker_threads");
const { ipcMain } = isMainThread ? require("electron") : {};
const fs = require("fs");
const path = require("path");

const COMMON = new Set(`the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one
all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other
than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were has
had been being am did does doing done said says got gets getting going gone went made makes making thing things really right very still here why where much many more
should need feel try tried trying leave call called keep let begin seem help talk turn start show hear play run move live believe hold bring happen write provide sit
stand lose pay meet include continue set learn change lead understand watch follow stop create speak read allow add spend grow open walk win offer remember love consider
appear buy wait serve die send expect build stay fall cut reach kill remain suggest raise pass sell require report decide pull tomorrow today yesterday tonight morning night
week month always never sometimes often maybe probably actually literally basically definitely honestly seriously totally exactly already almost enough again though
although because before during without between under around through against until while since across behind beyond something nothing everything anything someone everyone
anyone nobody somebody everybody friend friends family home house school game games phone money food water car room problem problems question answer reason idea point
fact life world place part case group company number system program government child children man men woman women thanks thank please sorry hello welcome okay sure yes
great best better bad worse worst little big small large long short high low old young early late important different same able hard easy free full happy sad nice cool
funny weird crazy fine real true sure ready wrong right comfortable comfortably uncomfortable beautiful wonderful terrible horrible amazing awesome interesting boring
tired hungry angry scared excited worried difficult possible impossible necessary available favorite favourite probably usually finally recently especially immediately
completely absolutely certainly obviously apparently unfortunately fortunately quickly slowly easily together tomorrow message messages server channel video voice
picture pictures music song songs movie movies show shows class teacher work job boss business meeting computer internet account password because though through thought
thoughts tough enough would could should might must shall can't don't won't isn't aren't wasn't weren't didn't doesn't haven't hasn't hadn't couldn't wouldn't shouldn't
i'm i've i'll i'd you're you've you'll you'd he's she's it's we're we've we'll they're they've they'll that's there's what's who's let's here's where's
absolutely accommodate achieve achieved across actually address advertisement again aggressive already and anything apparently appearance argument
around attention awesome basically beautiful because beginning belief believe believed business calendar camouflage career category cemetery change
chief chosen colleague comfortable coming commercial committed communication community company completely connection conscious convenient could
curiosity deceive definite definitely description desperate develop development difference different dilemma disappear disappoint disappointed
embarrass embarrassed environment especially everything excellent exercise existence experience familiar finally foreign forty friend friends
generally give government grammar grateful guard happened happening harass have height hierarchy immediately independent intelligent interesting
interrupt just know knowledge language length library license like maintenance make message millennium misspell necessary nothing noticeable obviously
occasion occasionally occurred occurrence occurring opportunity parallel particularly people persistent personally piece please possession possible
preferred privilege probably pronunciation publicly really receipt receive received receiver receiving recommend referred regardless relevant
religious remember resistance responsibility rhythm schedule secretary seize sentence separate separately seriously should similar sincerely something
sometimes speech spelling stopped strength studying success successful suppose suppress surprise surprised temperature tendency than thanks that the
their thing things this time together tomorrow tongue totally transferred truly twelfth tyranny unfortunately unnecessary until usually vacuum
vegetable want weird what which with would writing written yesterday yield you your`.split(/\s+/));

const KEYROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const NEAR = {};
KEYROWS.forEach((row, r) => [...row].forEach((ch, c) => {
  NEAR[ch] = new Set();
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const rr = KEYROWS[r + dr];
    if (rr && rr[c + dc] && (dr || dc)) NEAR[ch].add(rr[c + dc]);
  }
}));
const ABC = "abcdefghijklmnopqrstuvwxyz'";
const skeleton = (w) => w[0] + w.slice(1).replace(/[aeiouy']/g, "").replace(/(.)\1+/g, "$1");

function initSpell({ fromDiscord, root }) {
  let dict = null;
  let skel = null;
  const NAME = "en_US.words.txt";
  const places = [...new Set([
    path.join(root, "public", "dict", NAME), path.join(__dirname, "public", "dict", NAME), path.join(root, "dict", NAME),
    path.join(__dirname, "dict", NAME), path.join(root, NAME), path.join(__dirname, NAME),
    process.resourcesPath ? path.join(process.resourcesPath, "public", "dict", NAME) : null
  ].filter(Boolean))];
  let file = null;

  const load = () => {
    if (dict) return dict;
    dict = new Map();
    let text = "";
    try { text = require("./spell-words"); file = path.join(__dirname, "spell-words.js"); } catch {}
    if (!text) {
      file = places.find((p) => { try { return fs.statSync(p).isFile(); } catch { return false; } }) || null;
      if (file) { try { text = fs.readFileSync(file, "utf8"); } catch (e) { console.warn("[OpsexCord] spell: couldn't read", file, e && e.message); } }
    }
    if (text) {
      try {
        for (const w of text.split(/\r?\n/)) {
          if (!w || w[0] === "#") continue;
          const k = w.toLowerCase();
          if (!dict.has(k) || w === k) dict.set(k, w);
        }
      } catch {}
    }
    if (dict.size < 1000) {
      console.warn("[OpsexCord] spell: word list not found. Put spell-words.js next to main.js. Also looked in:\n  " + places.join("\n  "));
      dict = new Map(); dict.missing = true;
      return dict;
    }
    for (const w of COMMON) if (!dict.has(w)) dict.set(w, w);
    return dict;
  };
  const known = (w) => {
    const d = load(), k = w.toLowerCase().replace(/[’`]/g, "'");
    if (d.has(k)) return true;
    if (k.endsWith("'s") && d.has(k.slice(0, -2))) return true;
    return false;
  };
  const VOW = "aeiouy";
  const edits1 = (w) => {
    const out = new Map();
    const put = (c, cost) => { if (c !== w && (!out.has(c) || out.get(c) > cost)) out.set(c, cost); };
    for (let i = 0; i <= w.length; i++) {
      const a = w.slice(0, i), b = w.slice(i);
      if (b) put(a + b.slice(1), b[0] === a.slice(-1) || b[0] === b[1] ? -2.5 : 1);
      if (b.length > 1) put(a + b[1] + b[0] + b.slice(2), -3);
      for (const c of ABC) {
        if (b) put(a + c + b.slice(1), VOW.includes(c) && VOW.includes(b[0]) ? -2 : NEAR[b[0]] && NEAR[b[0]].has(c) ? -1.5 : 0);
        put(a + c + b, c === a.slice(-1) || c === b[0] ? -2.5 : VOW.includes(c) ? -1 : -0.5);
      }
    }
    return out;
  };
  const inOrder = (small, big) => { let i = 0; for (const ch of big) if (ch === small[i]) i++; return i === small.length; };
  const score = (typo, cand, dist, kind) => {
    let s = dist * 10 + (kind || 0);
    if (cand.length > typo.length && inOrder(typo, cand)) s -= 1.5;
    if (COMMON.has(cand)) s -= 4;
    if (cand[0] === typo[0]) s -= 2;
    s += Math.abs(cand.length - typo.length) * 0.6;
    if (cand.includes("'") && !typo.includes("'")) s += 1;
    return s;
  };
  const suggest = (word) => {
    const d = load();
    const w = word.toLowerCase().replace(/[’`]/g, "'");
    const found = new Map();
    const put = (c, dist, kind) => { if (d.has(c)) { const sc = score(w, c, dist, kind); if (!found.has(c) || found.get(c) > sc) found.set(c, sc); } };
    const e1 = edits1(w);
    for (const [c, k] of e1) put(c, 1, k);
    if (w.length <= 16) for (const [c1, k1] of e1) for (const [c2, k2] of edits1(c1)) put(c2, 2, (k1 + k2) / 2);
    if (w.length >= 4) {
      if (!skel) { skel = new Map(); for (const k of d.keys()) { if (k.length < 4) continue; const s = skeleton(k); const a = skel.get(s); if (a) a.push(k); else skel.set(s, [k]); } }
      for (const c of skel.get(skeleton(w)) || []) if (Math.abs(c.length - w.length) <= 4) put(c, 2.5);
    }
    return [...found.entries()].sort((a, b) => a[1] - b[1]).slice(0, 5).map(([c]) => d.get(c) || c);
  };

  let worker = null, harperErr = "", harperReady = false, harperFailed = false, idleT = null, seq = 0;
  const waiting = new Map();
  const IDLE_MS = 60 * 1000;
  const stopWorker = () => {
    clearTimeout(idleT); idleT = null;
    if (!worker) return;
    const w = worker; worker = null; harperReady = false;
    for (const [, r] of waiting) r({ ok: false, reason: "restarting" });
    waiting.clear();
    w.terminate().catch(() => {});
  };
  const startWorker = () => {
    if (worker) return worker;
    worker = new Worker(__filename);
    worker.unref();
    worker.on("message", (m) => {
      if (m && m.type === "ready") { harperReady = true; harperErr = ""; return; }
      if (m && m.type === "failed") { harperErr = m.reason; harperFailed = true; setTimeout(stopWorker, 0); return; }
      const r = m && waiting.get(m.id);
      if (r) { waiting.delete(m.id); r(m.res); }
    });
    const dead = (why) => { harperErr = harperErr || why; for (const [, r] of waiting) r({ ok: false, reason: harperErr }); waiting.clear(); worker = null; harperReady = false; };
    worker.on("error", (e) => dead(String((e && e.message) || e).slice(0, 160)));
    worker.on("exit", () => dead("stopped"));
    return worker;
  };
  const lintInWorker = (text) => {
    if (harperFailed) return Promise.resolve({ ok: false, reason: harperErr });
    const w = startWorker();
    clearTimeout(idleT);
    idleT = setTimeout(stopWorker, IDLE_MS);
    const id = ++seq;
    return new Promise((resolve) => {
      const t = setTimeout(() => { waiting.delete(id); resolve({ ok: false, reason: "timed out" }); }, 20000);
      waiting.set(id, (res) => { clearTimeout(t); resolve(res); });
      w.postMessage({ id, text });
    });
  };

  ipcMain.handle("sp:lint", async (e, text) => {
    if (!fromDiscord(e)) return { ok: false };
    text = String(text || "").slice(0, 4000);
    const res = await lintInWorker(text);
    if (!res || !res.ok) return res || { ok: false, reason: harperErr };
    return { ok: true, lints: res.lints.filter((l) => !(/spell/i.test(l.kind) && /^[A-Za-z'-]+$/.test(l.from) && known(l.from))) };
  });

  ipcMain.handle("sp:status", async (e) => {
    if (!fromDiscord(e)) return null;
    const d = load();
    const installed = !harperFailed;
    return { ok: !d.missing, words: d.size, file, looked: d.missing ? places : undefined, harper: installed, harperError: installed ? "" : harperErr };
  });
  setTimeout(() => { load(); }, 8000);
  ipcMain.handle("sp:check", (e, words) => {
    if (!fromDiscord(e)) return {};
    const out = {};
    if (load().missing) return out;
    const list = Array.isArray(words) ? words.slice(0, 200) : [];
    for (const raw of list) {
      const w = String(raw || "").slice(0, 40);
      if (!/^[A-Za-z][A-Za-z'’-]*$/.test(w) || out[w] || known(w)) continue;
      if (w.includes("-") && w.split("-").every((p) => !p || known(p))) continue;
      out[w] = suggest(w);
    }
    return out;
  });
}

function runHarperWorker() {
  let harper = null, linter = null;
  const harperBinaries = async function* (h) {
    const mods = [h];
    for (const sub of ["harper.js/binaryInlined", "harper.js/binary"]) { try { mods.push(await import(sub)); } catch {} }
    const get = (k) => { for (const m of mods) { const v = m && (m[k] || (m.default && m.default[k])); if (v) return v; } return null; };
    const inl = get("binaryInlined");
    if (inl) yield inl;
    const make = get("createBinaryModuleFromUrl");
    if (typeof make === "function") {
      for (let dir = __dirname, k = 0; k < 6; k++, dir = path.dirname(dir)) {
        const dist = path.join(dir, "node_modules", "harper.js", "dist");
        let files = [];
        try { files = fs.readdirSync(dist); } catch { continue; }
        const wasm = files.find((f) => /\.wasm$/i.test(f));
        if (!wasm) continue;
        const url = "data:application/wasm;base64," + fs.readFileSync(path.join(dist, wasm)).toString("base64");
        for (const flavor of [undefined, "node", "web"]) { try { const b = await make(url, flavor); if (b) yield b; } catch {} }
        break;
      }
    }
    const plain = get("binary");
    if (plain) yield plain;
  };
  const ready = (async () => {
    try {
      harper = await import("harper.js");
      if (!harper.LocalLinter && harper.default && harper.default.LocalLinter) harper = harper.default;
      const dialect = harper.Dialect && harper.Dialect.American;
      let lastErr = null;
      for await (const bin of harperBinaries(harper)) {
        try {
          const l = new harper.LocalLinter(dialect === undefined ? { binary: bin } : { binary: bin, dialect });
          await l.setup();
          linter = l;
          break;
        } catch (err) { lastErr = err; }
      }
      if (!linter) throw lastErr || new Error("couldn't find Harper's engine file. harper.js exports: " + Object.keys(harper).join(", ").slice(0, 300));
      parentPort.postMessage({ type: "ready" });
    } catch (e) {
      const reason = /Cannot find (package|module)|ERR_MODULE_NOT_FOUND/i.test(String(e && (e.code || e.message))) ? "not installed" : String((e && e.message) || e).slice(0, 160);
      parentPort.postMessage({ type: "failed", reason });
      console.warn("[OpsexCord] Harper not available:", reason);
    }
  })();
  const toUtf16 = (text) => { const map = [0]; let u = 0; for (const ch of text) { u += ch.length; map.push(u); } return (i) => map[Math.min(i, map.length - 1)]; };
  const take = (o, fn) => { try { return fn(o); } finally { try { o.free && o.free(); } catch {} } };
  parentPort.on("message", async ({ id, text }) => {
    await ready;
    if (!linter) return parentPort.postMessage({ id, res: { ok: false, reason: "not available" } });
    const conv = toUtf16(text);
    const SK = harper.SuggestionKind || {};
    let lints = [];
    try { lints = await linter.lint(text); } catch (err) { return parentPort.postMessage({ id, res: { ok: false, reason: String((err && err.message) || err).slice(0, 160) } }); }
    const out = [];
    for (const lint of lints) {
      take(lint, (l) => {
        const sp = l.span();
        const start = conv(sp.start), end = conv(sp.end);
        try { sp.free && sp.free(); } catch {}
        const from = text.slice(start, end);
        const kind = String(l.lint_kind ? l.lint_kind() : "");
        const sugs = [];
        for (const sug of l.suggestions()) take(sug, (g) => {
          const k = g.kind(), t = String(g.get_replacement_text());
          const to = k === SK.Remove ? "" : (SK.InsertAfter !== undefined && k === SK.InsertAfter) ? from + t : t;
          if (to !== from && !sugs.includes(to)) sugs.push(to);
        });
        out.push({ start, end, from, kind, message: String(l.message()).slice(0, 300), sugs: sugs.slice(0, 5) });
      });
    }
    parentPort.postMessage({ id, res: { ok: true, lints: out } });
  });
}

if (isMainThread) module.exports = initSpell;
else runHarperWorker();