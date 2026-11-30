/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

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
const motionCss = (id, shown) => `
#${id}[data-glide]{transition:top .34s cubic-bezier(.34,1.42,.64,1),left .26s cubic-bezier(.2,.9,.3,1),right .26s cubic-bezier(.2,.9,.3,1),background .15s,color .15s,border-color .15s,box-shadow .15s;will-change:top}
#${id}.${shown}{animation:${id}-in .26s cubic-bezier(.34,1.5,.64,1)}
@keyframes ${id}-in{from{opacity:0;transform:translateY(10px) scale(.82)}to{opacity:1;transform:none}}
`;

const NAME = "VoiceMessages";
const DEFAULTS = { maxMinutes: 10, noiseSuppression: true, echoCancellation: true };
const RATE = 48000;

const CSS = `
#opx-vm-btn{position:fixed;z-index:999;display:none;align-items:center;justify-content:center;gap:6px;height:30px;min-width:30px;padding:0 8px;box-sizing:border-box;border-radius:8px;cursor:pointer;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#dbdee1;font:600 12.5px "gg sans","Segoe UI",sans-serif;transition:background .15s;}
#opx-vm-btn.on{display:flex;}
#opx-vm-btn:hover{background:rgba(255,255,255,.14);}
#opx-vm-btn.rec{background:rgba(242,63,67,.85);border-color:#f23f43;color:#fff;}
#opx-vm-btn.rec .dot{width:8px;height:8px;border-radius:50%;background:#fff;animation:opx-vm-blink 1s infinite;}
@keyframes opx-vm-blink{50%{opacity:.25}}
#opx-vm-btn svg{width:16px;height:16px;}
#opx-vm-pop{position:fixed;z-index:1000;display:none;width:330px;padding:12px;border-radius:12px;background:#17181d;border:1px solid rgba(255,255,255,.12);
  box-shadow:0 14px 40px rgba(0,0,0,.55);color:#e9eaf0;font:13px/1.4 "gg sans","Segoe UI",sans-serif;}
#opx-vm-pop.on{display:block;}
#opx-vm-pop .wave{display:flex;align-items:center;gap:2px;height:40px;margin:4px 0 10px;}
#opx-vm-pop .wave i{flex:1;background:#5865f2;border-radius:2px;min-height:2px;}
#opx-vm-pop audio{width:100%;height:32px;margin-bottom:10px;}
#opx-vm-pop .row{display:flex;gap:8px;justify-content:flex-end;align-items:center;}
#opx-vm-pop .row span{margin-right:auto;color:#9a9ba6;}
#opx-vm-pop button{all:unset;cursor:pointer;padding:7px 14px;border-radius:8px;font-weight:600;background:rgba(255,255,255,.09);}
#opx-vm-pop button.go{background:#5865f2;color:#fff;}
#opx-vm-pop button:disabled{opacity:.5;cursor:default;}
`;
const MIC = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zm7 9a1 1 0 1 0-2 0 5 5 0 0 1-10 0 1 1 0 1 0-2 0 7 7 0 0 0 6 6.92V20H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-2.08A7 7 0 0 0 19 11z"/></svg>';

const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let r = i << 24; for (let j = 0; j < 8; j++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1; t[i] = r >>> 0; } return t; })();
function oggPage(packets, granule, serial, seq, flags) {
  const lace = [];
  for (const p of packets) { let n = p.length; while (n >= 255) { lace.push(255); n -= 255; } lace.push(n); }
  const body = packets.reduce((s, p) => s + p.length, 0);
  const page = new Uint8Array(27 + lace.length + body);
  const v = new DataView(page.buffer);
  page.set([0x4f, 0x67, 0x67, 0x53]);
  page[5] = flags;
  v.setBigInt64(6, BigInt(granule), true);
  v.setUint32(14, serial, true);
  v.setUint32(18, seq, true);
  page[26] = lace.length;
  page.set(lace, 27);
  let o = 27 + lace.length;
  for (const p of packets) { page.set(p, o); o += p.length; }
  let c = 0;
  for (let i = 0; i < page.length; i++) c = ((c << 8) ^ CRC[((c >>> 24) ^ page[i]) & 0xff]) >>> 0;
  v.setUint32(22, c, true);
  return page;
}
function oggOpus(packets, preSkip) {
  const serial = (Math.random() * 0xffffffff) >>> 0;
  const head = new Uint8Array(19), hv = new DataView(head.buffer);
  head.set(new TextEncoder().encode("OpusHead"));
  head[8] = 1; head[9] = 1; hv.setUint16(10, preSkip, true); hv.setUint32(12, RATE, true); hv.setInt16(16, 0, true); head[18] = 0;
  const vendor = new TextEncoder().encode("OpsexCord");
  const tags = new Uint8Array(8 + 4 + vendor.length + 4), tv = new DataView(tags.buffer);
  tags.set(new TextEncoder().encode("OpusTags")); tv.setUint32(8, vendor.length, true); tags.set(vendor, 12); tv.setUint32(12 + vendor.length, 0, true);
  const pages = [oggPage([head], 0, serial, 0, 0x02), oggPage([tags], 0, serial, 1, 0)];
  let seq = 2, granule = 0, batch = [], segs = 0;
  packets.forEach((p, i) => {
    const need = Math.floor(p.data.length / 255) + 1;
    if (segs + need > 255) { pages.push(oggPage(batch, granule, serial, seq++, 0)); batch = []; segs = 0; }
    batch.push(p.data); segs += need; granule += p.frames;
    if (i === packets.length - 1) pages.push(oggPage(batch, granule, serial, seq++, 0x04));
  });
  return new Blob(pages, { type: "audio/ogg" });
}

async function encodeOpus(pcm) {
  if (typeof AudioEncoder !== "function") throw new Error("this Electron version has no Opus encoder (WebCodecs)");
  const packets = [];
  let preSkip = 312, failed = null;
  const enc = new AudioEncoder({
    output: (chunk, meta) => {
      const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d);
      packets.push({ data: d, frames: Math.round((chunk.duration || 20000) * RATE / 1e6) });
      const desc = meta && meta.decoderConfig && meta.decoderConfig.description;
      if (desc && desc.byteLength >= 12) { try { preSkip = new DataView(desc instanceof ArrayBuffer ? desc : desc.buffer).getUint16(10, true); } catch {} }
    },
    error: (e) => { failed = e; }
  });
  enc.configure({ codec: "opus", sampleRate: RATE, numberOfChannels: 1, bitrate: 64000 });
  const step = RATE;
  for (let i = 0; i < pcm.length; i += step) {
    const part = pcm.subarray(i, Math.min(pcm.length, i + step));
    enc.encode(new AudioData({ format: "f32-planar", sampleRate: RATE, numberOfFrames: part.length, numberOfChannels: 1, timestamp: Math.round(i * 1e6 / RATE), data: part }));
  }
  await enc.flush();
  enc.close();
  if (failed) throw failed;
  return { packets, preSkip };
}
function waveform(pcm) {
  const n = Math.max(1, Math.min(256, Math.floor(pcm.length / 960))), size = Math.floor(pcm.length / n), out = new Uint8Array(n);
  let max = 0;
  const peaks = [];
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * size; j < (i + 1) * size; j++) s += pcm[j] * pcm[j]; const r = Math.sqrt(s / size); peaks.push(r); if (r > max) max = r; }
  peaks.forEach((p, i) => { out[i] = max ? Math.round((p / max) * 255) : 0; });
  return { b64: btoa(String.fromCharCode(...out)), bars: [...out] };
}

module.exports = class VoiceMessages {
  constructor() { this.s = Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings")); }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  toast(m, t) { BdApi.UI.showToast(m, { type: t || "info" }); }

  start() {
    const W = BdApi.Webpack;
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.PendingReplyStore = W.getStore("PendingReplyStore");
    this.HTTP = W.getByKeys("getAPIBaseURL", "get", "post") || W.getByKeys("get", "post", "put", "del", "patch");
    this.Auth = W.getByKeys("getToken", "getId") || W.getByKeys("getToken");
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    BdApi.DOM.addStyle(NAME + "-motion", motionCss("opx-vm-btn", "on"));
    BdApi.DOM.addStyle(NAME, CSS);
    this.btn = Object.assign(document.createElement("div"), { id: "opx-vm-btn", title: "Record a voice message" });
    this.btn.addEventListener("click", () => (this.rec ? this.stopRec() : this.startRec()));
    this.pop = Object.assign(document.createElement("div"), { id: "opx-vm-pop" });
    document.body.append(this.btn, this.pop);
    this.esc = (e) => { if (e.key === "Escape" && this.rec) { e.stopPropagation(); this.cancel(); } };
    document.addEventListener("keydown", this.esc, true);
    this.unfollow = followBox(() => this.place(), () => this.btn);
    this.drawBtn();
  }
  stop() {
    this.unfollow?.();
    this.cancel();
    document.removeEventListener("keydown", this.esc, true);
    this.btn?.remove(); this.pop?.remove();
    BdApi.DOM.removeStyle(NAME);
    BdApi.DOM.removeStyle(NAME + "-motion");
  }

  place() {
    const box = visibleBox();
    const ch = this.SelectedChannelStore.getChannelId();
    if (!box || !ch) { if (!this.rec) this.btn.classList.remove("on"); this.pop.style.visibility = "hidden"; return; }
    this.pop.style.visibility = "";
    const r = box.getBoundingClientRect();
    const lock = document.querySelector("#opx-sc-btn.on");
    this.btn.classList.add("on");
    this.btn.style.top = (r.top - 36) + "px";
    this.btn.style.left = "auto";
    this.btn.style.right = (innerWidth - r.right + (lock ? 38 : 4)) + "px";
    if (this.pop.classList.contains("on")) {
      this.pop.style.right = (innerWidth - r.right + 4) + "px";
      this.pop.style.top = Math.max(8, r.top - (this.pop.offsetHeight || 150) - 44) + "px";
    }
  }
  drawBtn() {
    if (this.rec) {
      const t = Math.floor((Date.now() - this.rec.at) / 1000);
      this.btn.className = "on rec";
      this.btn.innerHTML = '<span class="dot"></span>';
      this.btn.append(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}  Stop`);
      this.btn.title = "Click to stop (Esc cancels)";
    } else {
      this.btn.className = "on";
      this.btn.innerHTML = MIC;
      this.btn.title = "Record a voice message";
    }
  }

  async startRec() {
    if (this.busy) return;
    this.closePop();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: !!this.s.noiseSuppression, echoCancellation: !!this.s.echoCancellation, channelCount: 1 } });
    } catch (e) { return this.toast("Couldn't use the microphone: " + ((e && e.message) || e), "error"); }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 128000 } : undefined);
    const chunks = [];
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    this.rec = { mr, stream, chunks, at: Date.now(), channelId: this.SelectedChannelStore.getChannelId(), cancelled: false };
    mr.onstop = () => this.finish(this.rec);
    mr.start(250);
    this.tick = setInterval(() => {
      this.drawBtn();
      if (this.rec && Date.now() - this.rec.at > this.s.maxMinutes * 60000) { this.toast(`Stopped at ${this.s.maxMinutes} minutes`); this.stopRec(); }
    }, 250);
    this.drawBtn();
  }
  stopRec() { if (this.rec && this.rec.mr.state !== "inactive") this.rec.mr.stop(); }
  cancel() {
    if (!this.rec) return this.closePop();
    this.rec.cancelled = true;
    this.stopRec();
  }
  async finish(rec) {
    clearInterval(this.tick);
    rec.stream.getTracks().forEach((t) => t.stop());
    this.rec = null;
    this.drawBtn();
    if (rec.cancelled) return;
    const secs = (Date.now() - rec.at) / 1000;
    if (secs < 0.6) return this.toast("Too short. Click the mic, talk, then click again to stop.");
    this.busy = true;
    try {
      const ctx = new AudioContext({ sampleRate: RATE });
      const buf = await ctx.decodeAudioData(await new Blob(rec.chunks).arrayBuffer());
      ctx.close();
      const pcm = new Float32Array(buf.length);
      for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) pcm[i] += d[i] / buf.numberOfChannels; }
      const { packets, preSkip } = await encodeOpus(pcm);
      const ogg = oggOpus(packets, preSkip);
      const wf = waveform(pcm);
      this.clip = { ogg, wave: wf.b64, bars: wf.bars, duration: Math.round(buf.duration * 100) / 100, channelId: rec.channelId };
      this.showPreview();
    } catch (e) {
      console.error(NAME, e);
      this.toast("Couldn't prepare the voice message: " + ((e && e.message) || e), "error");
    }
    this.busy = false;
  }

  showPreview() {
    const c = this.clip;
    const url = URL.createObjectURL(c.ogg);
    const wave = document.createElement("div"); wave.className = "wave";
    const bars = c.bars.length > 60 ? c.bars.filter((_, i) => i % Math.ceil(c.bars.length / 60) === 0) : c.bars;
    for (const v of bars) { const i = document.createElement("i"); i.style.height = Math.max(6, (v / 255) * 100) + "%"; wave.append(i); }
    const audio = document.createElement("audio"); audio.controls = true; audio.src = url;
    const len = document.createElement("span"); len.textContent = `${Math.floor(c.duration / 60)}:${String(Math.round(c.duration % 60)).padStart(2, "0")} · ${(c.ogg.size / 1024).toFixed(0)} KB`;
    const discard = document.createElement("button"); discard.textContent = "Discard";
    discard.addEventListener("click", () => this.closePop());
    const send = document.createElement("button"); send.className = "go"; send.textContent = "Send";
    send.addEventListener("click", async () => { send.disabled = discard.disabled = true; send.textContent = "Sending…"; if (await this.send()) this.closePop(); else { send.disabled = discard.disabled = false; send.textContent = "Send"; } });
    const row = document.createElement("div"); row.className = "row"; row.append(len, discard, send);
    this.pop.replaceChildren(wave, audio, row);
    this.pop.dataset.url = url;
    this.pop.classList.add("on");
    this.place();
  }
  closePop() {
    if (this.pop.dataset.url) { URL.revokeObjectURL(this.pop.dataset.url); delete this.pop.dataset.url; }
    this.pop.classList.remove("on");
    this.clip = null;
  }

  async api(method, url, body) {
    const H = this.HTTP;
    if (H && typeof H[method] === "function") {
      try {
        const r = await H[method]({ url, body });
        if (r && r.body !== undefined && r.body !== null) return r.body;
        console.warn(NAME, "request module gave no body for", url, r);
      } catch (e) {
        if (e && (e.status || e.body)) throw e;
        console.warn(NAME, "request module failed for", url, e);
      }
    }
    let token = null;
    try { token = this.Auth && this.Auth.getToken(); } catch {}
    const res = await fetch("/api/v9" + url, { method: method.toUpperCase(), credentials: "include",
      headers: Object.assign({ "Content-Type": "application/json" }, token ? { Authorization: token } : {}), body: JSON.stringify(body) });
    const j = await res.json().catch(() => null);
    if (!res.ok) throw { status: res.status, body: j };
    return j;
  }

  async send() {
    const c = this.clip;
    if (!c) return false;
    const ch = c.channelId;
    try {
      const slot = await this.api("post", `/channels/${ch}/attachments`, { files: [{ filename: "voice-message.ogg", file_size: c.ogg.size, id: "0", is_clip: false }] });
      const att = slot && slot.attachments && slot.attachments[0];
      if (!att || !att.upload_url) { console.warn(NAME, "upload slot answer:", slot); throw new Error("Discord didn't give an upload slot (details in the console)"); }
      const put = await fetch(att.upload_url, { method: "PUT", body: c.ogg, headers: { "Content-Type": "audio/ogg" } });
      if (!put.ok) throw new Error("upload failed (" + put.status + ")");
      const body = {
        flags: 1 << 13,
        channel_id: ch, content: "", sticker_ids: [], type: 0,
        nonce: ((BigInt(Date.now()) - 1420070400000n) << 22n).toString(),
        attachments: [{ id: "0", filename: "voice-message.ogg", uploaded_filename: att.upload_filename, duration_secs: c.duration, waveform: c.wave }]
      };
      try {
        const pr = this.PendingReplyStore && this.PendingReplyStore.getPendingReply(ch);
        if (pr && pr.message) {
          const chan = this.ChannelStore.getChannel(ch);
          body.message_reference = { channel_id: ch, message_id: pr.message.id, guild_id: chan && chan.guild_id || undefined };
          if (pr.shouldMention === false) body.allowed_mentions = { parse: ["users", "roles", "everyone"], replied_user: false };
          this.Dispatcher && this.Dispatcher.dispatch({ type: "DELETE_PENDING_REPLY", channelId: ch });
        }
      } catch {}
      await this.api("post", `/channels/${ch}/messages`, body);
      return true;
    } catch (e) {
      console.error(NAME, e);
      const why = (e && e.body && e.body.message) || (e && e.message) || String(e);
      this.toast("Voice message not sent: " + why, "error");
      return false;
    }
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "number", id: "maxMinutes", name: "Longest recording (minutes)", note: "Recording stops by itself after this. 1 to 20.", value: this.s.maxMinutes },
        { type: "switch", id: "noiseSuppression", name: "Noise suppression", value: this.s.noiseSuppression },
        { type: "switch", id: "echoCancellation", name: "Echo cancellation", value: this.s.echoCancellation }
      ],
      onChange: (c, id, v) => {
        if (!(id in DEFAULTS)) return;
        this.s[id] = id === "maxMinutes" ? Math.min(20, Math.max(1, Math.round(Number(v)) || 10)) : v;
        this.save();
      }
    });
  }
};
module.exports.displayName = "Voice Messages";