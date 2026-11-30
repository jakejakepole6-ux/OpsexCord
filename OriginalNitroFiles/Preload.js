/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const { contextBridge, ipcRenderer, webUtils, webFrame } = require("electron");

const trim = () => { try { webFrame.clearCache(); } catch {} };
ipcRenderer.on("opsec:trim", trim);

let panicHandler = null;
ipcRenderer.on("opsec:panic", () => { try { panicHandler && panicHandler(); } catch {} });

contextBridge.exposeInMainWorld("OPSEC", {
  setConfig: (cfg) => ipcRenderer.invoke("opsec:config", cfg),
  setState: (state) => ipcRenderer.send("opsec:state", state),
  getMemory: () => ipcRenderer.invoke("opsec:memory"),
  trimMemory: () => { trim(); return true; },
  panic: () => ipcRenderer.send("opsec:panic"),
  reload: () => ipcRenderer.send("opsec:reload"),
  lockIcons: () => ipcRenderer.invoke("opsec:lockicons"),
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