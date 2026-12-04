/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const { contextBridge, ipcRenderer, webUtils, webFrame } = require("electron");

const trim = () => { try { webFrame.clearCache(); } catch {} };
ipcRenderer.on("opsec:trim", trim);

let panicHandler = null;
ipcRenderer.on("opsec:panic", () => { try { panicHandler && panicHandler(); } catch {} });

const showUpdate = (info) => {
  if (!info || typeof info !== "object") return;
  const make = () => {
    if (!document.body) return setTimeout(make, 1000);
    document.getElementById("opx-update")?.remove();
    if (!document.getElementById("opx-update-css")) {
      const st = document.createElement("style");
      st.id = "opx-update-css";
      st.textContent = "#opx-update{position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:100000;display:flex;align-items:center;gap:14px;max-width:min(620px,calc(100vw - 40px));padding:12px 14px 12px 16px;border-radius:12px;background:rgba(18,19,24,.94);border:1px solid rgba(255,255,255,.1);box-shadow:0 14px 40px rgba(0,0,0,.45);color:#f2f3f5;font:13px/1.35 'gg sans','Segoe UI',system-ui,sans-serif;animation:opx-up-in .25s ease-out}" +
        "@keyframes opx-up-in{from{opacity:0;transform:translate(-50%,-10px)}to{opacity:1;transform:translate(-50%,0)}}" +
        "#opx-update .dot{flex:none;width:10px;height:10px;border-radius:50%;background:#3ba55c;box-shadow:0 0 10px #3ba55c}" +
        "#opx-update .txt{flex:1;min-width:0}#opx-update b{display:block;font-size:14px}#opx-update span{display:block;color:#b5bac1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
        "#opx-update button{flex:none;border:0;border-radius:8px;padding:7px 12px;font:600 13px 'gg sans','Segoe UI',sans-serif;cursor:pointer;color:#fff;background:#5865f2}" +
        "#opx-update button.alt{background:rgba(255,255,255,.08);color:#dbdee1}#opx-update button:hover{filter:brightness(1.12)}";
      document.head.append(st);
    }
    const box = document.createElement("div");
    box.id = "opx-update";
    const dot = document.createElement("div"); dot.className = "dot";
    const txt = document.createElement("div"); txt.className = "txt";
    const b = document.createElement("b"); b.textContent = String(info.title || "OpsexCord update available");
    const sp = document.createElement("span"); sp.textContent = String(info.detail || "") + (info.current ? `  \u00b7  you have v${info.current}` : "");
    txt.append(b, sp);
    const view = document.createElement("button"); view.textContent = "View update";
    view.addEventListener("click", () => { ipcRenderer.send("upd:open"); });
    const close = document.createElement("button"); close.className = "alt"; close.textContent = "Dismiss";
    close.addEventListener("click", () => { ipcRenderer.send("upd:dismiss", String(info.id || "")); box.remove(); });
    box.append(dot, txt, view, close);
    document.body.append(box);
  };
  make();
};
ipcRenderer.on("opsec:update", (e, info) => showUpdate(info));

contextBridge.exposeInMainWorld("OPSEC", {
  updates: { check: () => ipcRenderer.invoke("upd:check"), mode: () => ipcRenderer.invoke("upd:mode"), scan: () => ipcRenderer.invoke("upd:scan"), apply: () => ipcRenderer.invoke("upd:apply"), restart: () => ipcRenderer.invoke("upd:restart") },
  setConfig: (cfg) => ipcRenderer.invoke("opsec:config", cfg),
  setState: (state) => ipcRenderer.send("opsec:state", state),
  getMemory: () => ipcRenderer.invoke("opsec:memory"),
  trimMemory: () => { trim(); return true; },
  panic: () => ipcRenderer.send("opsec:panic"),
  reload: () => ipcRenderer.send("opsec:reload"),
  lockIcons: () => ipcRenderer.invoke("opsec:lockicons"),
  logo: () => ipcRenderer.invoke("opsec:logo"),
  oauth: (url) => ipcRenderer.invoke("opx:oauth", String(url || "")),
  onPanic: (cb) => { panicHandler = typeof cb === "function" ? cb : null; },
  music: {
    call: (name, args) => ipcRenderer.invoke("music:call", name, args),
    onState: (cb) => { ipcRenderer.on("music:state", (e, st) => { try { cb(st); } catch {} }); }
  },
  link: {
    ready: () => ipcRenderer.send("link:ready"),
    check: (url) => ipcRenderer.send("link:check", String(url || "")),
    preview: (id) => ipcRenderer.send("link:preview", Number(id)),
    open: () => ipcRenderer.send("link:open"),
    copy: () => ipcRenderer.send("link:copy"),
    close: () => ipcRenderer.send("link:close"),
    onView: (cb) => { ipcRenderer.on("link:view", (e, d) => { try { cb(d); } catch {} }); }
  },
  translate: {
    run: (req) => ipcRenderer.invoke("tr:run", req),
    status: () => ipcRenderer.invoke("tr:status"),
    setKey: (key) => ipcRenderer.invoke("tr:setKey", String(key || "")),
    usage: () => ipcRenderer.invoke("tr:usage")
  },
  themes: {
    get: (url, as) => ipcRenderer.invoke("tl:get", { url: String(url || ""), as: as === "image" ? "image" : "text" }),
    baseCss: (off) => ipcRenderer.send("tl:basecss", !!off),
    backdrop: (mode) => ipcRenderer.invoke("tl:backdrop", String(mode || "none"))
  },
  spell: {
    check: (words) => ipcRenderer.invoke("sp:check", Array.isArray(words) ? words.slice(0, 200).map((w) => String(w).slice(0, 40)) : []),
    status: () => ipcRenderer.invoke("sp:status"),
    lint: (text) => ipcRenderer.invoke("sp:lint", String(text || "").slice(0, 4000))
  },
  ai: {
    status: () => ipcRenderer.invoke("ai:status"),
    setKey: (provider, key) => ipcRenderer.invoke("ai:setKey", String(provider), String(key || "")),
    models: (provider) => ipcRenderer.invoke("ai:models", String(provider)),
    ask: (id, o) => ipcRenderer.invoke("ai:ask", String(id), {
      provider: String(o?.provider || ""), model: String(o?.model || ""), system: String(o?.system || ""),
      messages: Array.isArray(o?.messages) ? o.messages.map((m) => ({ role: String(m.role), content: String(m.content) })) : []
    }),
    cancel: (id) => ipcRenderer.invoke("ai:cancel", String(id)),
    onChunk: (cb) => {
      const fn = (e, d) => { try { cb(d); } catch {} };
      ipcRenderer.on("ai:chunk", fn);
      return () => ipcRenderer.removeListener("ai:chunk", fn);
    }
  },
  compress: {
    available: () => ipcRenderer.invoke("cx:available"),
    pathFor: (file) => { try { return (webUtils && webUtils.getPathForFile(file)) || ""; } catch { return ""; } },
    begin: (o) => ipcRenderer.invoke("cx:begin", { name: String(o?.name || ""), filePath: String(o?.filePath || ""), size: Number(o?.size) || 0 }),
    chunk: (id, bytes) => ipcRenderer.invoke("cx:chunk", String(id), bytes),
    run: (id, o) => ipcRenderer.invoke("cx:run", String(id), { kind: String(o?.kind || ""), target: Number(o?.target) || 0, name: String(o?.name || "") }),
    cancel: (id) => ipcRenderer.invoke("cx:cancel", String(id)),
    onProgress: (cb) => {
      const fn = (e, d) => { try { cb(d); } catch {} };
      ipcRenderer.on("cx:progress", fn);
      return () => ipcRenderer.removeListener("cx:progress", fn);
    }
  },
  rec: {
    begin: (o) => ipcRenderer.invoke("rec:begin", o),
    write: (buf) => ipcRenderer.send("rec:chunk", buf),
    end: () => ipcRenderer.invoke("rec:end"),
    open: () => ipcRenderer.invoke("rec:open")
  }
});
