/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "NitroShield";
const FILES_CSS = `
.ns-fc{color-scheme:dark;display:flex;flex-direction:column;gap:0;width:min(440px,100%);margin:6px 0 2px;border-radius:10px;overflow:hidden;
  background:var(--background-base-lowest,#1e1f22);border:1px solid var(--border-subtle,rgba(255,255,255,.07));}
.ns-fc video,.ns-fc img{display:block;width:100%;max-height:360px;background:#000;object-fit:contain;}
.ns-fc img{cursor:zoom-in;}
.ns-fc-bar{display:flex;align-items:center;gap:12px;padding:10px 12px;}
.ns-fc-icon{flex:none;width:34px;height:34px;display:grid;place-items:center;font-size:20px;border-radius:8px;background:rgba(255,255,255,.05);}
.ns-fc-text{flex:1;min-width:0;}
.ns-fc-name{display:block;color:var(--text-link,#00a8fc)!important;font-weight:500;text-decoration:none!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ns-fc-size{font-size:12px;color:var(--text-muted,#949ba4);margin-top:1px;}
.ns-fc-dl{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:8px;color:var(--interactive-normal,#b5bac1)!important;}
.ns-fc-dl:hover{background:rgba(255,255,255,.07);color:#fff!important;}
.ns-fc audio{width:calc(100% - 24px);height:34px;margin:0 12px 12px;}
.ns-em{width:1.375em;height:1.375em;vertical-align:bottom;object-fit:contain;margin:0 .05em;}
.ns-em.ns-em-big{width:48px;height:48px;}
.ns-em.ns-sticker{display:block;width:160px;height:160px;margin:4px 0;}
.ns-upbox{position:fixed;right:18px;bottom:18px;z-index:9999;display:flex;flex-direction:column;gap:8px;width:290px;}
.ns-up{padding:11px 13px;border-radius:12px;background:rgba(18,18,23,.96);border:1px solid rgba(255,255,255,.1);box-shadow:0 12px 32px rgba(0,0,0,.5);
  color:#e9eaf0;font:13px/1.35 "gg sans","Segoe UI",sans-serif;animation:ns-up-in .18s ease-out;}
@keyframes ns-up-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.ns-up-name{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ns-up-info{font-size:12px;color:#9a9ba6;margin:2px 0 8px;}
.ns-up-track{height:5px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;}
.ns-up-fill{height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#6f82ff,#8b5cf6);transition:width .25s;}
.ns-up.ok .ns-up-fill{background:#23a55a;}
.ns-up.bad .ns-up-fill{background:#f23f43;width:100%!important;}
.ns-up.bad .ns-up-info{color:#ff9a9c;}
`;
const fmtSize = (b) => b >= 1073741824 ? (b / 1073741824).toFixed(2) + " GB" : b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : b >= 1024 ? Math.round(b / 1024) + " KB" : b + " B";
const HOVER_SEL = '[data-list-item-id]:hover,[class*="peopleListItem"]:hover,[class*="interactive"]:hover,[class*="nowPlayingColumn"] [class*="card"]:hover';

const KEYBIND_DEFAULTS = {
  panicKey: "Control+Alt+P",
  blurKey: "Control+Alt+B",
  centerKey: "Control+Alt+K",
  lockKey: "Control+Alt+L",
  linkKey: "Control+Alt+C",
  musicKey: "Control+Alt+M",
  recKey: "Control+Alt+R",
  fxToggle: "Control+Alt+E",
  fxTetris: "Control+Alt+T",
  trChannelKey: "Control+Alt+Y",
  trSendKey: "Control+Alt+O",
  trToggleKey: "Control+Alt+X",
  fixKey: "Control+Alt+Enter",
  hudKey: "Control+Alt+V"
};
const NEW_USER_DEFAULTS = {
  autoBlurShare: false,
  panicEnabled: false,
  hideTyping: false,
  randomizeFilenames: false,
  bigUploads: false,
  splitLongMessages: false,
  logDeleted: false,
  logEdits: false,
  ghostPingAlerts: false
};
const KEYBIND_MAIN = ["panicKey", "lockKey", "linkKey"];
const KEYBIND_LABELS = {
  panicKey: "Panic (hide + mute + blur)",
  blurKey: "Toggle blur mode",
  centerKey: "Open Control Center",
  lockKey: "PIN lock manager",
  linkKey: "Check link on clipboard",
  musicKey: "Music player",
  recKey: "Recorder (open / stop recording)",
  fxToggle: "Ambience: effects on / off",
  fxTetris: "Ambience: Tetris",
  trChannelKey: "Translator: auto-translate this channel",
  trSendKey: "Translator: translate what I send",
  trToggleKey: "Translator: on / off",
  fixKey: "Writing Assistant: fix all suggestions",
  hudKey: "Speaking Ring: speaker list"
};
const EXT_KEY_LABELS = {
  "SendLater:hotkey": "Send Later: schedule message",
  "SilentSend:hotkey": "Silent Send: on / off",
  "LinkChecker:hotkey": "Link Checker: open",
  "AIAssistant:hotkey": "AI Assistant: open",
  "AppLock:lockKey": "App Lock: lock",
  "AppLock:hideKey": "App Lock: hide",
  "AppLock:revealKey": "App Lock: reveal"
};
const ACCEL_MODS = ["control", "ctrl", "alt", "option", "shift", "super", "meta", "cmd", "command", "commandorcontrol", "cmdorctrl"];
const ACCEL_NAMED = ["space", "enter", "return", "tab", "escape", "esc", "up", "down", "left", "right", "backspace", "delete", "del", "insert", "ins", "home", "end", "pageup", "pagedown", "plus"];
function accelValid(a) {
  if (typeof a !== "string") return false;
  const parts = a.split("+").map((x) => x.trim()).filter(Boolean);
  if (parts.length < 1 || parts.length > 5) return false;
  const key = parts.pop().toLowerCase();
  if (!parts.every((m) => ACCEL_MODS.includes(m.toLowerCase()))) return false;
  const isF = /^f([1-9]|1\d|2[0-4])$/.test(key);
  if (!isF && !parts.length) return false;
  return isF || /^[a-z0-9]$/.test(key) || ACCEL_NAMED.includes(key);
}
const accelNorm = (a) => {
  const parts = String(a).split("+").map((x) => x.trim()).filter(Boolean);
  const key = (parts.pop() || "").toLowerCase();
  const mods = parts.map((m) => { m = m.toLowerCase(); return m === "ctrl" ? "control" : m === "option" ? "alt" : m === "cmd" || m === "command" ? "meta" : m; }).sort();
  return mods.concat(key).join("+");
};
function accelMatchEvent(e, accel) {
  if (!accelValid(accel)) return false;
  const parts = accel.split("+").map((x) => x.trim()).filter(Boolean);
  let key = parts.pop().toLowerCase();
  key = { space: " ", esc: "escape", up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright", plus: "+", return: "enter", del: "delete", ins: "insert" }[key] || key;
  const m = new Set(parts.map((x) => x.toLowerCase()));
  const wantCtrl = m.has("control") || m.has("ctrl") || m.has("commandorcontrol") || m.has("cmdorctrl");
  const wantAlt = m.has("alt") || m.has("option");
  const wantShift = m.has("shift");
  const wantMeta = m.has("meta") || m.has("super") || m.has("cmd") || m.has("command");
  if (!!e.ctrlKey !== wantCtrl || !!e.altKey !== wantAlt || !!e.shiftKey !== wantShift || !!e.metaKey !== wantMeta) return false;
  if (String(e.key || "").toLowerCase() === key) return true;
  return key.length === 1 && (e.code === "Key" + key.toUpperCase() || e.code === "Digit" + key);
}

const DEFAULTS = {
  ...KEYBIND_DEFAULTS,
  fakePremium: true,
  emojiLinks: true,
  stickerLinks: true,
  splitLongMessages: true,
  hideUpsells: true,
  compressBig: true,
  bigUploads: true,
  bigAsFiles: true,
  maxNativeMB: 20,
  splitLong: true,
  videoQuality: "high",
  uploadHost: "litterbox",
  litterboxTime: "72h",
  avatarUrl: "",
  backgroundUrl: "",
  bgFit: "fit",
  bgSharp: true,
  bgSmooth: 35,
  bgSharpen: 20,
  panelDark: 0,
  readOutline: true,
  readOutlineAmt: 60,
  readGlow: true,
  readGlowAmt: 30,
  badgesEnabled: true,
  opsexBadge: true,
  badgePresets: { nitro: true },
  badges: "",

  textColorOn: false,
  textColor: "#ffffff",
  textColorTarget: "all",
  textColorDim: true,

  blockTelemetry: true,
  hideTyping: true,
  stripLinkTrackers: true,
  stripExif: true,
  stripMedia: true,
  randomizeFilenames: true,
  blurMode: false,
  hideParts: {},
  blockReadAck: false,
  redactNotifications: false,

  panicEnabled: true,
  panicMute: true,
  panicHide: true,
  panicQuit: false,
  autoBlurUnfocus: false,
  autoBlurIdleMin: 0,
  autoBlurShare: true,
  contentProtection: false,
  watchdog: false,
  watchdogMB: 1500,

  logDeleted: true,
  logEdits: true,
  ignoreSelf: true,
  ignoreBots: false,
  ghostPingAlerts: true,
  persistLog: false,
  maxLogEntries: 300
};

const BADGE_CDN = "https://cdn.discordapp.com/badge-icons/";
const OPX_LOGO = "data:image/png;base64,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";
const PRESET_BADGES = [
  { key: "staff", name: "Discord Staff", hash: "5e74e9b61934fc1f67c65515d1f7e60d" },
  { key: "partner", name: "Partnered Server Owner", hash: "3f9748e53446a137a052f3454e2de41e" },
  { key: "modalumni", name: "Moderator Programs Alumni", hash: "fee1624003e2fee35cb398e125dc479b" },
  { key: "events", name: "HypeSquad Events", hash: "bf01d1073931f921909045f3a39fd264" },
  { key: "bravery", name: "HypeSquad Bravery", hash: "8a88d63823d8a71cd5e390baa45efa02" },
  { key: "brilliance", name: "HypeSquad Brilliance", hash: "011940fd013da3f7fb926e4a1cd2e618" },
  { key: "balance", name: "HypeSquad Balance", hash: "3aa41de486fa12454c3761e8e223442e" },
  { key: "bughunter", name: "Bug Hunter", hash: "2717692c7dca7289b35297368a940dd0" },
  { key: "bughuntergold", name: "Bug Hunter Gold", hash: "848f79194d4be5ff5f81505cbd0ce1e6" },
  { key: "activedev", name: "Active Developer", hash: "6bdc42827a38498929a4920da12695d9" },
  { key: "botdev", name: "Early Verified Bot Developer", hash: "6df5892e0f35b051f8b61eace34f4967" },
  { key: "earlysupporter", name: "Early Supporter", hash: "7060786766c9c840eb3019e725d2b358" },
  { key: "legacyname", name: "Originally known as (legacy username)", hash: "6de6d34650760ba5551a79732e98ed60" },
  { key: "quest", name: "Completed a Quest", hash: "7d9ae358c8c5e118768335dbe68b4fb8" },
  { key: "nitro", name: "Nitro", hash: "2ba85e8026a8614b640c2837bcdfe21b" },
  { key: "nitro_bronze", name: "Nitro Bronze (1 month)", hash: "4f33c4a9c64ce221936bd256c356f91f" },
  { key: "nitro_silver", name: "Nitro Silver (3 months)", hash: "4514fab914bdbfb4ad2fa23df76121a6" },
  { key: "nitro_gold", name: "Nitro Gold (6 months)", hash: "2895086c18d5531d499862e41d1155a6" },
  { key: "nitro_platinum", name: "Nitro Platinum (12 months)", hash: "0334688279c8359120922938dcb1d6f8" },
  { key: "nitro_diamond", name: "Nitro Diamond (24 months)", hash: "0d61871f72bb9a33a7ae568c1fb4f20a" },
  { key: "nitro_emerald", name: "Nitro Emerald (36 months)", hash: "11e2d339068b55d3a506cff34d3780f3" },
  { key: "nitro_ruby", name: "Nitro Ruby (60 months)", hash: "cd5e2cfd9d7f27a8cdcd3e8a8d5dc9f4" },
  { key: "nitro_opal", name: "Nitro Opal (72+ months)", hash: "5b154df19c53dce2af92c9b61e6be5e2" },
  { key: "boost1", name: "Server Booster (1 month)", hash: "51040c70d4f20a921ad6674ff86fc95c" },
  { key: "boost2", name: "Server Booster (2 months)", hash: "0e4080d1d333bc7ad29ef6528b6f2fb7" },
  { key: "boost3", name: "Server Booster (3 months)", hash: "72bed924410c304dbe3d00a6e593ff59" },
  { key: "boost6", name: "Server Booster (6 months)", hash: "df199d2050d3ed4ebf84d64ae83989f8" },
  { key: "boost9", name: "Server Booster (9 months)", hash: "996b3e870e8a22ce519b3a50e6bdd52f" },
  { key: "boost12", name: "Server Booster (12 months)", hash: "991c9f39ee33d7537d9f408c3e53141e" },
  { key: "boost15", name: "Server Booster (15 months)", hash: "cb3ae83c15e970e8f3d410bc62cb8b99" },
  { key: "boost18", name: "Server Booster (18 months)", hash: "7142225d31238f6387d9f09efaa02759" },
  { key: "boost24", name: "Server Booster (24 months)", hash: "ec92202290b48d0879b7413d2dde3bab" },
  { key: "commands", name: "Supports Commands", hash: "6f9e37f9029ff57aef81db857890005e" },
  { key: "automod", name: "Uses AutoMod", hash: "f2459b691ac7453ed6039bbcfaccbfcd" }
];

const TELEMETRY = [/\/api\/v\d+\/science/i, /\/api\/v\d+\/track/i, /sentry\.io/i];

const TRACKING_PARAMS = [
  /^utm_/i, /^fbclid$/i, /^gclid$/i, /^dclid$/i, /^msclkid$/i, /^igshid$/i, /^igsh$/i,
  /^mc_eid$/i, /^mc_cid$/i, /^_hsenc$/i, /^_hsmi$/i, /^ref_src$/i, /^ref_url$/i, /^yclid$/i, /^twclid$/i
];
const SI_HOSTS = /(^|\.)(youtube\.com|youtu\.be|spotify\.com)$/i;
const IMG_TYPES = /^image\/(jpeg|png|webp)$/;

const VIEW_CHANNEL = 1n << 10n;

const PERM_NAMES = [
  [0, "Create invite"], [1, "Kick members"], [2, "Ban members"], [3, "Administrator"], [4, "Manage channel"], [5, "Manage server"],
  [6, "Add reactions"], [7, "View audit log"], [8, "Priority speaker"], [9, "Stream"], [10, "View channel"], [11, "Send messages"],
  [12, "Send TTS"], [13, "Manage messages"], [14, "Embed links"], [15, "Attach files"], [16, "Read history"], [17, "Mention @everyone"],
  [18, "External emoji"], [20, "Connect"], [21, "Speak"], [22, "Mute members"], [23, "Deafen members"], [24, "Move members"],
  [25, "Voice activity"], [28, "Manage permissions"], [29, "Manage webhooks"], [31, "Use commands"], [32, "Request to speak"],
  [33, "Manage events"], [34, "Manage threads"], [35, "Create threads"], [36, "Create private threads"], [37, "External stickers"],
  [38, "Send in threads"], [39, "Activities"], [42, "Soundboard"], [46, "Voice messages"], [49, "Polls"]
].map(([b, n]) => [1n << BigInt(b), n]);
const permList = (v) => { let x; try { x = BigInt(v ?? 0); } catch { return []; } return PERM_NAMES.filter(([b]) => (x & b) !== 0n).map(([, n]) => n); };

const CHANNEL_TYPES = {
  0: "Text", 2: "Voice", 4: "Category", 5: "Announcement", 13: "Stage", 14: "Directory", 15: "Forum", 16: "Media"
};

const USER_FLAGS = [
  [1 << 0, "Discord Staff"], [1 << 1, "Partner"], [1 << 2, "HypeSquad Events"], [1 << 3, "Bug Hunter 1"],
  [1 << 6, "HypeSquad Bravery"], [1 << 7, "HypeSquad Brilliance"], [1 << 8, "HypeSquad Balance"],
  [1 << 9, "Early Supporter"], [1 << 10, "Team User"], [1 << 14, "Bug Hunter 2"], [1 << 16, "Verified Bot"],
  [1 << 17, "Early Verified Bot Dev"], [1 << 18, "Certified Moderator"], [1 << 19, "Bot (HTTP interactions)"],
  [1 << 22, "Active Developer"]
];

const h = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === "style") e.style.cssText = v;
    else if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
};

const HIDE_PARTS = [
  { key: "profilePanel", name: "DM profile sidebar", note: "The profile card on the right in DMs (banner, member since, wishlist).",
    sel: '[data-ns-panel],[class*="profilePanel"],[class*="userPanelOuter"]' },
  { key: "memberList", name: "Server member list", note: "The member list on the right in servers.",
    sel: '[class*="membersWrap"]' },
  { key: "activeNow", name: "Active Now column", note: "The Active Now / activity column on the Friends page.",
    sel: '[class*="nowPlayingColumn"]' },

  { key: "topBanner", name: "Top banner (\"Get the desktop app\")", note: "The green notice bar at the very top.",
    sel: '[class*="noticeRegion"],div[class*="notice_"]' },
  { key: "questPromo", name: "Quest / reward promo above your account", note: "The \"Get Reward!\" card at the bottom left.",
    sel: '[data-ns-quest]' },
  { key: "dmNitro", name: "Nitro Home (DM list)", sel: 'li:has([data-list-item-id^="private-channels"][data-list-item-id*="nitro"]),[data-list-item-id^="private-channels"][data-list-item-id*="nitro"]' },
  { key: "dmShop", name: "Shop (DM list)", sel: 'li:has([data-list-item-id^="private-channels"][data-list-item-id*="shop"]),[data-list-item-id^="private-channels"][data-list-item-id*="shop"]' },
  { key: "dmQuests", name: "Quests (DM list)", sel: 'li:has([data-list-item-id^="private-channels"][data-list-item-id*="quests"]),[data-list-item-id^="private-channels"][data-list-item-id*="quests"]' },
  { key: "dmLibrary", name: "Library (DM list)", sel: 'li:has([data-list-item-id^="private-channels"][data-list-item-id*="library"]),[data-list-item-id^="private-channels"][data-list-item-id*="library"]' },

  { key: "btnGif", name: "GIF button", note: "In the message box.",
    sel: '[class*="buttonContainer"]:has([aria-label="Open GIF picker"]),[aria-label="Open GIF picker"]' },
  { key: "btnSticker", name: "Sticker button", sel: '[class*="buttonContainer"]:has([aria-label="Open sticker picker"]),[aria-label="Open sticker picker"]' },
  { key: "btnEmoji", name: "Emoji button", sel: '[class*="buttonContainer"]:has([aria-label="Select emoji"]),[aria-label="Select emoji"]' },
  { key: "btnGift", name: "Gift button", sel: '[class*="buttonContainer"]:has([aria-label="Send a gift"]),[aria-label="Send a gift"]' },
  { key: "btnApps", name: "Apps button", sel: '[class*="buttonContainer"]:has([aria-label="Apps"]),[aria-label="Apps"]' },

  { key: "headerSearch", name: "Search bar", note: "The search box in the top right of the chat.",
    sel: '[class*="toolbar_"] [class*="search"],[class*="searchBar"]' },
  { key: "headerCalls", name: "Call / video buttons", note: "Voice call, video call, pins and add-friend icons in the chat header.",
    sel: '[aria-label="Start Voice Call"],[aria-label="Start Video Call"],[aria-label="Pinned Messages"],[aria-label="Add Friends to DM"]' },
  { key: "inboxHelp", name: "Inbox and Help icons", note: "Top-right corner of the window.",
    sel: '[aria-label="Inbox"],[aria-label="Help"]' },
  { key: "serverAdd", name: "Add server and Discover buttons", sel: '[class*="listItem"]:has([data-list-item-id="guildsnav___create-join-button"]),[class*="listItem"]:has([data-list-item-id="guildsnav___guild-discover-button"])' },
  { key: "serverList", name: "Whole server list (far left)", note: "You can still switch servers with Ctrl+K.",
    sel: 'nav[aria-label="Servers sidebar"]' },

  { key: "waveStuff", name: "Wave buttons and welcome sticker", note: "The Wave button in the DM list and the \"Wave to ...\" sticker in new chats.",
    sel: '[class*="waveButton"],[class*="welcomeSticker"],[class*="greetButton" i]' }
];

const HIDE_CATEGORY = (s) => ({
  type: "category", id: "hideUi", name: "Hide parts of Discord",
  settings: HIDE_PARTS.map((p) => ({
    type: "switch", id: `hide_${p.key}`, name: p.name, note: p.note, value: !!s.hideParts?.[p.key]
  }))
});

const snowflakeDate = (id) => {
  try { return new Date(Number((BigInt(id) >> 22n) + 1420070400000n)); } catch { return null; }
};
const fmtDate = (d) => (d ? d.toLocaleString() : "unknown");
const imgExt = (hash) => (hash.startsWith("a_") ? "gif" : "png");

const migrateLimit = (s) => { if (!s.limit20) { if (Number(s.maxNativeMB) === 10) s.maxNativeMB = 20; s.limit20 = true; } return s; };
const migrateBg = (st) => {
  if (!st.bgV3) {
    if (st.bgSmooth === 70) st.bgSmooth = DEFAULTS.bgSmooth;
    if ([30, 50, 60].includes(st.bgSharpen)) st.bgSharpen = DEFAULTS.bgSharpen;
    delete st.bgClean; delete st.bgBlend;
    st.bgV2 = true; st.bgV3 = true;
  }
  return st;
};

const BG_VERT = "#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const BG_FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D t;
uniform vec2 tex;
uniform vec2 outSz;
uniform float sharp;
uniform float smoothing;
uniform float fitMode;
uniform vec3 base;

float bc(float x, float B) {
  float C = (1. - B) * .5;
  x = abs(x);
  if (x < 1.) return ((12. - 9. * B - 6. * C) * x * x * x + (-18. + 12. * B + 6. * C) * x * x + (6. - 2. * B)) / 6.;
  if (x < 2.) return ((-B - 6. * C) * x * x * x + (6. * B + 30. * C) * x * x + (-12. * B - 48. * C) * x + (8. * B + 24. * C)) / 6.;
  return 0.;
}
vec2 bc2(vec2 x, float B) { return vec2(bc(x.x, B), bc(x.y, B)); }

vec4 cr(vec2 uv, float B) {
  vec2 sp = uv * tex;
  vec2 t1 = floor(sp - .5) + .5;
  vec2 f = sp - t1;
  vec2 w0 = bc2(1. + f, B);
  vec2 w1 = bc2(f, B);
  vec2 w2 = bc2(1. - f, B);
  vec2 w3 = bc2(2. - f, B);
  vec2 w12 = w1 + w2;
  vec2 o12 = w2 / w12;
  vec2 t0 = (t1 - 1.) / tex, t3 = (t1 + 2.) / tex, t12 = (t1 + o12) / tex;
  vec4 r = vec4(0.);
  r += texture(t, vec2(t0.x, t0.y)) * w0.x * w0.y;
  r += texture(t, vec2(t12.x, t0.y)) * w12.x * w0.y;
  r += texture(t, vec2(t3.x, t0.y)) * w3.x * w0.y;
  r += texture(t, vec2(t0.x, t12.y)) * w0.x * w12.y;
  r += texture(t, vec2(t12.x, t12.y)) * w12.x * w12.y;
  r += texture(t, vec2(t3.x, t12.y)) * w3.x * w12.y;
  r += texture(t, vec2(t0.x, t3.y)) * w0.x * w3.y;
  r += texture(t, vec2(t12.x, t3.y)) * w12.x * w3.y;
  r += texture(t, vec2(t3.x, t3.y)) * w3.x * w3.y;
  return clamp(r, 0., 1.);
}
float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }

void main() {
  float sCover = max(outSz.x / tex.x, outSz.y / tex.y);
  float sFit = min(outSz.x / tex.x, outSz.y / tex.y);
  bool fit = fitMode > .5 && fitMode < 1.5;
  float s = fit ? sFit : sCover;
  vec2 pos = (v * outSz - .5 * outSz) / s + .5 * tex;
  if (fitMode > 1.5) pos = v * tex;
  vec2 uv = vec2(pos.x / tex.x, 1. - pos.y / tex.y);
  bool outside = fit && (pos.x < 0. || pos.y < 0. || pos.x > tex.x || pos.y > tex.y);

  vec2 p2 = (v * outSz - .5 * outSz) / sCover + .5 * tex;
  vec3 backdrop = textureLod(t, vec2(p2.x / tex.x, 1. - p2.y / tex.y), max(0., log2(max(tex.x, tex.y)) - 3.)).rgb * .45;

  float B = smoothing * clamp(s, 0., 1.);
  vec4 c = cr(uv, B);
  vec3 rgb = c.rgb;
  if (sharp > 0. && s > 1.) {
    vec2 px = 1. / (s * tex);
    float r = clamp(s * .45, .8, 2.2);
    vec3 n1 = texture(t, uv + vec2(r, 0.) * px).rgb;
    vec3 n2 = texture(t, uv - vec2(r, 0.) * px).rgb;
    vec3 n3 = texture(t, uv + vec2(0., r) * px).rgb;
    vec3 n4 = texture(t, uv - vec2(0., r) * px).rgb;
    vec3 b = (n1 + n2 + n3 + n4) * .25;
    vec3 d = rgb - b;
    float e = smoothstep(.012, .07, abs(luma(d)));
    vec3 sharpened = rgb + d * sharp * (.3 + .7 * e);
    vec3 lo = min(rgb, min(min(n1, n2), min(n3, n4)));
    vec3 hi = max(rgb, max(max(n1, n2), max(n3, n4)));
    rgb = clamp(sharpened, lo, hi);
  }
  o = vec4(outside ? backdrop : mix(base, rgb, c.a), 1.);
}`;

class SharpBackground {
  static supported() {
    return !!(window.ImageDecoder && window.WebGL2RenderingContext && window.createImageBitmap);
  }

  constructor(opts) {
    this.sharp = opts.sharp;
    this.smooth = opts.smooth == null ? 0.35 : opts.smooth;
    this.fit = opts.fit == null ? 1 : opts.fit;
    this.onFail = opts.onFail || (() => {});
    this.dead = false;
    this.dirty = true;
    this.cur = null;
    this.bitmaps = [];
    this.dec = null;
    this.raf = 0;
    this.w = this.h = 0;
  }

  setSharp(v) { if (v !== this.sharp) { this.sharp = v; this.dirty = true; } }
  setSmooth(v) { if (v !== this.smooth) { this.smooth = v; this.dirty = true; } }
  setFit(v) { if (v !== this.fit) { this.fit = v; this.dirty = true; } }

  static sniff(buf, fallback) {
    const b = new Uint8Array(buf, 0, Math.min(12, buf.byteLength));
    const s = String.fromCharCode(...b);
    if (s.startsWith("GIF8")) return "image/gif";
    if (b[0] === 0x89 && s.slice(1, 4) === "PNG") return "image/png";
    if (s.startsWith("RIFF") && s.slice(8, 12) === "WEBP") return "image/webp";
    if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
    return fallback || "";
  }

  async start(blob) {
    const buf = await blob.arrayBuffer();
    const type = SharpBackground.sniff(buf, blob.type);
    if (!type || !(await ImageDecoder.isTypeSupported(type))) throw new Error("image type not supported: " + type);

    const canvas = (this.canvas = document.createElement("canvas"));
    canvas.id = "ns-bg-canvas";
    canvas.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;";
    const gl = (this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false }));
    if (!gl) throw new Error("WebGL2 not available");
    const sh = (kind, src) => {
      const o = gl.createShader(kind); gl.shaderSource(o, src); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error("shader: " + gl.getShaderInfoLog(o));
      return o;
    };
    const prog = (this.prog = gl.createProgram());
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, BG_VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, BG_FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link: " + gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const buf2 = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf2);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of ["t", "tex", "outSz", "sharp", "smoothing", "fitMode", "base"]) this.u[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(this.u.t, 0);
    gl.uniform3f(this.u.base, 5 / 255, 6 / 255, 10 / 255);

    const dec = (this.dec = new ImageDecoder({ data: buf, type }));
    await dec.tracks.ready;
    await dec.completed;
    const track = dec.tracks.selectedTrack;
    const n = track ? track.frameCount : 1;
    const first = await dec.decode({ frameIndex: 0 });
    const fw = first.image.displayWidth, fh = first.image.displayHeight;
    const maxDim = Math.ceil(Math.max(screen.width || 1920, screen.height || 1080) * (window.devicePixelRatio || 1));
    const k = Math.min(1, maxDim / Math.max(fw, fh), gl.getParameter(gl.MAX_TEXTURE_SIZE) / Math.max(fw, fh));
    this.w = Math.max(1, Math.round(fw * k)); this.h = Math.max(1, Math.round(fh * k));
    this.rs = k < 1 ? { resizeWidth: this.w, resizeHeight: this.h, resizeQuality: "high" } : undefined;

    const levels = Math.floor(Math.log2(Math.max(this.w, this.h))) + 1;
    this.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, this.w, this.h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform2f(this.u.tex, this.w, this.h);

    if (this.rs) { const b = await createImageBitmap(first.image, this.rs); this.upload(b); b.close(); }
    else this.upload(first.image);
    const firstDur = first.image.duration;
    first.image.close?.();
    this.size();

    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.fail(new Error("WebGL context lost")); });
    this.onResize = () => { this.size(); this.dirty = true; };
    window.addEventListener("resize", this.onResize);
    document.body.prepend(canvas);
    this.draw();
    this.loop();

    if (n > 1) this.animate(dec, n, firstDur);
    else { dec.close(); this.dec = null; }
  }

  upload(src) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  size() {
    const dpr = window.devicePixelRatio || 1;
    let w = Math.max(1, Math.round(window.innerWidth * dpr)), h = Math.max(1, Math.round(window.innerHeight * dpr));
    const k = Math.min(1, 4096 / w, 4096 / h);
    w = Math.round(w * k); h = Math.round(h * k);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }

  draw() {
    const gl = this.gl;
    if (!gl || this.dead || gl.isContextLost()) return;
    if (this.cur) {
      this.upload(this.cur);
      if (this.curOwned) { try { this.cur.close(); } catch {} }
      this.cur = null; this.curOwned = false;
    }
    if (!this.canvas.isConnected) document.body.prepend(this.canvas);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.outSz, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.sharp, this.sharp);
    gl.uniform1f(this.u.smoothing, this.smooth);
    gl.uniform1f(this.u.fitMode, this.fit);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.dirty = false;
  }

  loop() {
    const tick = () => {
      if (this.dead) return;
      if (this.dirty && !document.hidden) { try { this.draw(); } catch (e) { return this.fail(e); } }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  frameMs(d) { const ms = (d || 0) / 1000; return ms < 20 ? 100 : ms; }

  async animate(dec, n, firstDur) {
    const keep = this.w * this.h * 4 * n <= 128 * 1024 * 1024;
    const durs = [this.frameMs(firstDur)];
    try {
      if (keep) {
        const f0 = (await dec.decode({ frameIndex: 0 })).image;
        this.bitmaps[0] = await createImageBitmap(f0, this.rs);
        f0.close();
        let decoded = 1, done = false;
        (async () => {
          try {
            for (let i = 1; i < n && !this.dead; i++) {
              const { image } = await dec.decode({ frameIndex: i });
              durs[i] = this.frameMs(image.duration);
              this.bitmaps[i] = await createImageBitmap(image, this.rs);
              image.close();
              decoded = i + 1;
            }
          } catch (e) { }
          done = true;
        })();
        while (!this.dead) {
          for (let i = 0; i < Math.max(1, decoded) && !this.dead; i++) {
            if (document.hidden) { await new Promise((r) => document.addEventListener("visibilitychange", r, { once: true })); }
            if (this.bitmaps[i]) { this.cur = this.bitmaps[i]; this.curOwned = false; this.dirty = true; }
            await this.sleep(durs[i] || 100);
            if (i === decoded - 1 && !done) { await this.sleep(20); i--; }
          }
        }
      } else {
        while (!this.dead) {
          for (let i = 0; i < n && !this.dead; i++) {
            const t0 = performance.now();
            const { image } = await dec.decode({ frameIndex: i });
            if (document.hidden) { await new Promise((r) => document.addEventListener("visibilitychange", r, { once: true })); }
            if (this.cur && this.curOwned) { try { this.cur.close(); } catch {} }
            if (this.rs) { this.cur = await createImageBitmap(image, this.rs); image.close(); } else this.cur = image;
            this.curOwned = true; this.dirty = true;
            await this.sleep(Math.max(0, this.frameMs(image.duration) - (performance.now() - t0)));
          }
        }
      }
    } catch (e) { if (!this.dead) this.fail(e); }
  }

  fail(e) { if (this.dead) return; console.warn("[NitroShield] sharp background stopped:", e); const f = this.onFail; this.dispose(); f(e); }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    if (this.onResize) window.removeEventListener("resize", this.onResize);
    for (const b of this.bitmaps) { try { b && b.close(); } catch {} }
    this.bitmaps = [];
    try { this.curOwned && this.cur && this.cur.close && this.cur.close(); } catch {}
    try { this.dec && this.dec.close(); } catch {}
    try { this.gl && this.gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch {}
    this.canvas?.remove();
  }
}

const ownNode = (n) => { const c = typeof n.className === "string" ? n.className : ""; return /(^|\s)(opx-|ns-)/.test(c) || /^(opx-|ns-)/.test(n.id || ""); };
const touched = (recs, sel) => {
  const seen = new Set();
  for (const r of recs) {
    if (!r.addedNodes.length || r.target.isContentEditable) continue;
    let any = false;
    for (const n of r.addedNodes) {
      if (n.nodeType !== 1 || ownNode(n)) continue;
      any = true;
      if (n.matches(sel) || (n.firstElementChild && n.querySelector(sel))) return true;
    }
    if (any && !seen.has(r.target)) { seen.add(r.target); if (r.target.nodeType === 1 && r.target.closest(sel)) return true; }
  }
  return false;
};

module.exports = class NitroShield {
  constructor() {
    this.s = migrateLimit(migrateBg(Object.assign({}, DEFAULTS, BdApi.Opsex?.newUser ? NEW_USER_DEFAULTS : {}, BdApi.Data.load(NAME, "settings"))));
    for (const k in KEYBIND_DEFAULTS) if (!accelValid(this.s[k])) this.s[k] = KEYBIND_DEFAULTS[k];
    this.localUrls = {};
    this.listeners = [];
    this.observer = null;
    this.rafPending = false;
    this.log = [];
    this.deletedIds = new Set();
    this.overlay = null;
    this.timers = {};
    this.autoBlur = new Set();
    this.sharing = false;
    this.privacyCleanup = [];
  }

  static early() {
    const tmp = Object.create(NitroShield.prototype);
    tmp.s = migrateLimit(migrateBg(Object.assign({}, DEFAULTS, BdApi.Data.load(NAME, "settings"))));
    tmp.localUrls = {};
    tmp.timers = {};
    tmp.UserStore = { getCurrentUser: () => null };
    NitroShield.__early = tmp;
    tmp.applyCss();
    tmp.applyTextColor();
    tmp.startTagObserver();
    tmp.refreshLocal().then(() => { if (NitroShield.__early === tmp) tmp.applyCss(); });
  }

  save() { BdApi.Data.save(NAME, "settings", this.s); }
  toast(msg, type = "info") { BdApi.UI.showToast(`${NAME}: ${msg}`, { type }); }

  start() {
    const W = BdApi.Webpack;
    const early = NitroShield.__early;
    if (early) {
      early.tagObs?.disconnect();
      early.clearObs?.disconnect();
      if (early.clearSoon) window.removeEventListener("resize", early.clearSoon);
      Object.values(early.timers).forEach(clearTimeout);
      this.localUrls = { ...early.localUrls };
      this.bgLuma = early.bgLuma;
      this.bgLumaSig = early.bgLumaSig;
      NitroShield.__early = null;
    }
    this.UserStore = W.getStore("UserStore");
    this.EmojiStore = W.getStore("EmojiStore");
    this.StickersStore = W.getStore("StickersStore") || W.getStore("StickerStore");
    this.SelectedGuildStore = W.getStore("SelectedGuildStore");
    this.SelectedChannelStore = W.getStore("SelectedChannelStore");
    this.MessageStore = W.getStore("MessageStore");
    this.ChannelStore = W.getStore("ChannelStore");
    this.GuildStore = W.getStore("GuildStore");
    this.GuildMemberStore = W.getStore("GuildMemberStore");
    this.PermissionStore = W.getStore("PermissionStore");
    this.VoiceStateStore = W.getStore("VoiceStateStore");
    this.UserProfileStore = W.getStore("UserProfileStore");
    this.MessageActions = W.getByKeys("sendMessage", "receiveMessage");
    this.Typing = W.getByKeys("startTyping", "stopTyping");
    this.Dispatcher = W.getByKeys("dispatch", "subscribe", "unsubscribe");
    this.UserFetch = W.getByKeys("getUser", "fetchCurrentUser");
    this.ProfileFetch = W.getByKeys("fetchProfile");

    if (this.s.persistLog) this.log = BdApi.Data.load(NAME, "log") || [];

    const run = (name, fn) => { try { fn(); } catch (e) { console.error(NAME, `${name} failed, continuing without it:`, e); } };
    run("patchPremium", () => this.patchPremium());
    run("patchTyping", () => this.patchTyping());
    run("patchNetwork", () => this.patchNetwork());
    run("patchSend", () => this.patchSend());
    run("patchFileInputs", () => this.patchFileInputs());
    this.cxOk = false;
    try { window.OPSEC?.compress?.available().then((ok) => { this.cxOk = !!ok; }, () => {}); } catch {}
    run("patchDispatcher", () => this.patchDispatcher());
    run("applyCss", () => this.applyCss());
    run("applyTextColor", () => this.applyTextColor());
    run("refreshLocal", () => this.refreshLocal().then(() => this.applyCss()).catch((e) => console.error(NAME, e)));
    run("deletedMessages", () => { for (const e of this.log) if (e.type === "delete" && e.raw) this.deletedIds.add(e.id); this.scheduleDeletedCss(); });
    run("patchProfileBadges", () => this.patchProfileBadges());
    run("startBadgeObserver", () => this.startBadgeObserver());
    run("opsexBadges", () => this.startOpsexBadges());
    run("startTagObserver", () => this.startTagObserver());
    run("startHoverCheck", () => this.startHoverCheck());
    run("addHotkeys", () => this.addHotkeys());
    run("patchNotifications", () => this.patchNotifications());
    run("startPrivacy", () => this.startPrivacy());
    run("patchVolumeMenu", () => this.patchVolumeMenu());
    run("filesCss", () => BdApi.DOM.addStyle(`${NAME}-files`, FILES_CSS));
    run("startFileCards", () => this.startFileCards());
    run("startPickerFix", () => this.startPickerFix());
    run("startLightCards", () => this.startLightCards());
  }

  stop() {
    this.lightObs?.disconnect(); this.lightObs = null;
    clearTimeout(this.lightT);
    BdApi.DOM.removeStyle(NAME + "-lightcard");
    document.querySelectorAll("[data-ns-lightcard]").forEach((e) => e.removeAttribute("data-ns-lightcard"));
    BdApi.DOM.removeStyle(NAME + "-emprev");
    this.pickObs?.disconnect(); this.pickObs = null;
    if (this.pickRaf) cancelAnimationFrame(this.pickRaf);
    BdApi.DOM.removeStyle(NAME + "-picker");
    document.querySelectorAll("[data-ns-pickclear]").forEach((e) => e.removeAttribute("data-ns-pickclear"));
    try { delete window.OPSEC_KEYS; } catch { window.OPSEC_KEYS = undefined; }
    this.unpatchVolumeMenu();
    BdApi.Patcher.unpatchAll(NAME);
    BdApi.Patcher.unpatchAll(NAME + "-badges");
    try { this.UPS?.emitChange?.(); } catch {}
    BdApi.DOM.removeStyle(NAME);
    BdApi.DOM.removeStyle(`${NAME}-deleted`);
    BdApi.DOM.removeStyle(`${NAME}-textcolor`);
    BdApi.DOM.removeStyle(`${NAME}-files`);
    document.body.classList.remove("ns-blur", "ns-bg-on", "ns-bg-canvas");
    if (NitroShield.__bg) { NitroShield.__bg.token++; NitroShield.__bg.r?.dispose(); NitroShield.__bg = null; }
    for (const [type, fn] of this.listeners) document.removeEventListener(type, fn, true);
    this.listeners = [];
    this.observer?.disconnect();
    this.observer = null;
    try { this.cardObs && this.cardObs.disconnect(); } catch {}
    this.cardObs = null;
    for (const e of document.querySelectorAll(".ns-fc, .ns-em")) e.remove();
    for (const e of document.querySelectorAll("[data-ns-em]")) { e.style.display = ""; delete e.dataset.nsEm; }
    for (const e of document.querySelectorAll("[data-ns-fc-hidden]")) { e.style.display = ""; delete e.dataset.nsFcHidden; }
    document.querySelector(".ns-upbox")?.remove();
    this.tagObs?.disconnect();
    this.tagObs = null;
    this.clearObs?.disconnect();
    this.clearObs = null;
    if (this.clearSoon) window.removeEventListener("resize", this.clearSoon);
    clearInterval(this.callIv);
    document.querySelectorAll("[data-ns-callbg]").forEach((e) => e.removeAttribute("data-ns-callbg"));
    document.querySelectorAll("[data-ns-callhide]").forEach((e) => e.removeAttribute("data-ns-callhide"));
    document.querySelectorAll("[data-ns-clear]").forEach((e) => e.removeAttribute("data-ns-clear"));
    document.querySelectorAll("[data-ns-flat]").forEach((e) => e.removeAttribute("data-ns-flat"));
    document.querySelectorAll("[data-ns-quest]").forEach((e) => e.removeAttribute("data-ns-quest"));
    document.querySelectorAll("[data-ns-noshadow]").forEach((e) => e.removeAttribute("data-ns-noshadow"));
    document.querySelectorAll("[data-ns-panel],[data-ns-mask]").forEach((e) => { e.removeAttribute("data-ns-panel"); e.removeAttribute("data-ns-mask"); });
    this.stopPrivacy();
    this.closeCenter();
    if (this.timers.clearRaf) cancelAnimationFrame(this.timers.clearRaf);
    Object.values(this.timers).forEach(clearTimeout);
    this.timers = {};
    this.removeBadges();
    clearTimeout(this.opxT); clearTimeout(this.opxQ); this.opxQ = 0;
    BdApi.DOM.removeStyle(NAME + "-opx");
    document.removeEventListener("animationiteration", this.opxIter, true);
    delete document.documentElement.dataset.opxI;
    document.querySelectorAll("[data-ns-opx]").forEach((n) => n.remove());
  }

  async memoryReport(m) {
    const MB = (b) => Math.round(b / 1048576);
    const js = performance.memory ? MB(performance.memory.usedJSHeapSize) : null;
    const nodes = document.getElementsByTagName("*").length;
    let canvasMB = 0;
    for (const c of document.querySelectorAll("canvas")) canvasMB += (c.width * c.height * 4) / 1048576;
    let imgMB = 0, imgs = 0;
    for (const i of document.images) if (i.complete && i.naturalWidth) { imgs++; imgMB += (i.naturalWidth * i.naturalHeight * 4) / 1048576; }
    const videos = document.querySelectorAll("video").length;
    const bg = NitroShield.__bg && NitroShield.__bg.r;
    const bgMB = bg ? MB(bg.w * bg.h * 4 * (1 + (bg.bitmaps || []).filter(Boolean).length) * 1.34) : 0;
    const known = m.gpuMB !== undefined;
    const urls = new Set();
    const grab = (v) => { for (const x of String(v || "").matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!/^data:image\/svg/.test(x[1])) urls.add(x[1]); };
    for (const el of [document.documentElement, document.body, ...document.querySelectorAll('body > *:not(script):not(style), #app-mount, #app-mount > *, [class*="bg_"], [class*="background"]')]) {
      if (!el) continue;
      grab(getComputedStyle(el).backgroundImage); grab(getComputedStyle(el, "::before").backgroundImage); grab(getComputedStyle(el, "::after").backgroundImage);
    }
    const cache = NitroShield.__bgSizes || (NitroShield.__bgSizes = new Map());
    const sizes = await Promise.all([...urls].slice(0, 6).map((u) => cache.has(u) ? cache.get(u) : new Promise((res) => {
      const i = new Image(); let done = false;
      const fin = (v) => { if (done) return; done = true; cache.set(u, v); i.onload = i.onerror = null; i.removeAttribute("src"); res(v); };
      i.onload = () => fin({ w: i.naturalWidth, h: i.naturalHeight, gif: /\.gif|image\/gif/i.test(u) });
      i.onerror = () => fin(null); setTimeout(() => fin(null), 3000); i.src = u;
    })));
    const bgPics = sizes.filter(Boolean).map((x) => `${x.w}\u00d7${x.h}${x.gif ? " GIF" : ""} (~${Math.round((x.w * x.h * 4) / 1048576)} MB)`);
    const lines = [
      `Discord page ${m.rendererMB} MB` + (js !== null ? ` (code ${js} MB, pictures ~${Math.round(imgMB)} MB in ${imgs}, ${nodes.toLocaleString()} page parts, ${videos} videos)` : ""),
      known ? `Graphics ${m.gpuMB} MB, OpsexCord core ${m.mainMB} MB${m.mainHeapMB != null ? ` (code ${m.mainHeapMB} MB${m.mainBuffersMB != null ? `, data buffers ${m.mainBuffersMB} MB` : ""})` : ""}, helpers ${m.helpersMB} MB` + (m.otherWindowsMB ? `, other windows ${m.otherWindowsMB} MB` : "") : "",
      `Background pictures: ${bgPics.length ? bgPics.join(", ") : "none found"}${bgMB ? `, sharp background ~${bgMB} MB` : ""}, effect canvases ~${Math.round(canvasMB)} MB`,
      m.processes && m.processes.length ? "Biggest: " + m.processes.slice(0, 3).map((p) => `${p.name || p.type} ${p.mb} MB`).join(", ") : "",
      `Whole app ${m.totalMB} MB`
    ].filter(Boolean);
    console.log(NAME, "memory:", lines.join(" | "), m.processes || "");
    BdApi.UI.showToast(lines.join("\n"), { type: "info", timeout: 12000 });
  }

  startLightCards() {
    BdApi.DOM.addStyle(NAME + "-lightcard", `html body [data-ns-lightcard],html body [data-ns-lightcard] *{--text-default:#060607 !important;--text-normal:#313338 !important;--text-strong:#060607 !important;--header-primary:#060607 !important;--header-secondary:#4e5058 !important;--text-muted:#5c5e66 !important;--text-secondary:#4e5058 !important;--text-subtle:#5c5e66 !important;--interactive-normal:#4e5058 !important;--interactive-hover:#313338 !important;--interactive-active:#060607 !important;--interactive-text-default:#4e5058 !important;--channels-default:#5c5e66 !important;text-shadow:none !important;}`);
    const CARD = '[class*="userPopoutOuter"], [class*="userPopout_"], [class*="user-profile-popout"], [class*="userProfileOuter"], [class*="profilePanel"], [class*="userPanelOuter"], [class*="userProfileModal"], [class*="outer_"][class*="custom-theme"], .custom-profile-theme';
    const probe = document.createElement("i");
    const rgbOf = (v) => {
      v = String(v || "").trim();
      if (!v) return null;
      probe.style.color = "";
      probe.style.color = v;
      if (!probe.style.color) return null;
      if (!probe.isConnected) { probe.style.display = "none"; document.body.append(probe); }
      const m = getComputedStyle(probe).color.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const p = m[1].split(",").map(Number);
      return p.length > 3 && p[3] < 0.35 ? null : p;
    };
    const lum = (p) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]); };
    const bgOf = (el) => {
      const cs = getComputedStyle(el);
      for (const name of ["--profile-gradient-primary-color", "--profile-body-background-color", "--custom-theme-background"]) { const p = rgbOf(cs.getPropertyValue(name)); if (p) return p; }
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        const c = getComputedStyle(e);
        const img = c.backgroundImage;
        if (img && img !== "none") { const m = img.match(/(rgba?\([^)]+\)|#[0-9a-f]{3,8}\b)/i); const p = m && rgbOf(m[1]); if (p) return p; }
        const p = rgbOf(c.backgroundColor);
        if (p) return p;
      }
      return null;
    };
    const check = () => {
      this.lightT = 0;
      for (const card of document.querySelectorAll(CARD)) {
        if (card.parentElement && card.parentElement.closest("[data-ns-lightcard]")) continue;
        const name = card.querySelector('[class*="displayName"], [class*="nickname"], h1, h2, [class*="username"]');
        if (!name) continue;
        const was = card.hasAttribute("data-ns-lightcard");
        if (was) card.removeAttribute("data-ns-lightcard");
        const bg = bgOf(name);
        const fg = rgbOf(getComputedStyle(name).color);
        const light = bg && fg && lum(bg) > 0.45 && lum(fg) > 0.45;
        if (light) card.setAttribute("data-ns-lightcard", "");
      }
    };
    const soon = () => { if (!this.lightT) this.lightT = setTimeout(check, 60); };
    this.lightObs = new MutationObserver((recs) => { if (touched(recs, CARD + ', [class*="displayName"]')) soon(); });
    this.lightObs.observe(document.body, { childList: true, subtree: true });
    soon();
  }

  startPickerFix() {
    BdApi.DOM.addStyle(NAME + "-picker", `html body [data-ns-pickclear][data-ns-pickclear],html body [data-ns-pickclear][data-ns-pickclear]::before,html body [data-ns-pickclear][data-ns-pickclear]::after{background:transparent !important;background-color:transparent !important;background-image:none !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;box-shadow:none !important;border-color:transparent !important;}`);
    const PANELS = "#gif-picker-tab-panel,#emoji-picker-tab-panel,#sticker-picker-tab-panel,#soundboard-picker-tab-panel";
    const fix = () => {
      this.pickRaf = 0;
      const tab = panel();
      if (!tab) return;
      let pick = tab;
      while (pick.parentElement && pick.parentElement !== document.body && pick.parentElement.getBoundingClientRect().width < 760) pick = pick.parentElement;
      const pr = pick.getBoundingClientRect();
      if (!pr.width) return;
      const mark = (el) => { if (el && el.nodeType === 1 && !el.hasAttribute("data-ns-pickclear")) el.setAttribute("data-ns-pickclear", ""); };
      for (let el = pick.parentElement; el && el !== document.body; el = el.parentElement) {
        if (el.matches('[class*="layerContainer"]') || el.id === "app-mount") break;
        if (el.getBoundingClientRect().width > pr.width + 40) mark(el);
      }
      const ys = [pr.top + 40, pr.top + pr.height / 2, pr.bottom - 30];
      const xs = [pr.left - 120, pr.left - 500, Math.max(10, pr.left - 1100)];
      for (const y of ys) for (const x of xs) {
        if (x < 0) continue;
        for (const el of document.elementsFromPoint(x, y)) {
          if (el === document.body || el === document.documentElement || el.id === "app-mount") break;
          if (el.contains(pick) || pick.contains(el)) continue;
          if (el.querySelector('[data-list-id="chat-messages"],[role="textbox"],nav,[class*="sidebar"]')) break;
          const r = el.getBoundingClientRect();
          if (Math.abs(r.top - pr.top) < 60 && Math.abs(r.bottom - pr.bottom) < 90 && r.width > pr.width + 200) mark(el);
        }
      }
    };
    const IDS = PANELS.split(",").map((x) => x.slice(1));
    const panel = () => { for (const id of IDS) { const e = document.getElementById(id); if (e) return e; } return null; };
    this.pickObs = new MutationObserver((muts) => {
      if (this.pickRaf || muts.every((m) => m.target.isContentEditable)) return;
      if (panel()) this.pickRaf = requestAnimationFrame(fix);
    });
    this.pickObs.observe(document.body, { childList: true, subtree: true });
  }

  patchPremium() {
    BdApi.Patcher.after(NAME, this.UserStore, "getCurrentUser", (_, __, user) => {
      if (!user) return;
      if (this.realPremium === undefined) this.realPremium = user.premiumType || 0;
      if (this.s.fakePremium) user.premiumType = 2;
    });
    this.patchEmojiLocks();
    this.patchStickerLocks();
    this.patchStreamLocks();
  }

  patchStreamLocks() {
    if (!this.s.fakePremium) return;
    const W = BdApi.Webpack, done = [];
    const mod = W.getByKeys("canStreamQuality") || W.getByKeys("canStreamHighQuality") || W.getByKeys("canStreamMidQuality");
    for (const k of ["canStreamQuality", "canStreamHighQuality", "canStreamMidQuality", "canUseHighVideoUploadQuality"]) {
      if (!mod || typeof mod[k] !== "function") continue;
      const before = mod[k];
      BdApi.Patcher.instead(NAME, mod, k, () => true);
      if (mod[k] !== before) done.push(k);
    }
    console.log(`[${NAME}] stream quality: ${done.length ? "unlocked via " + done.join(", ") : "Discord's quality checks weren't found (OpsexCord's own picker still raises the quality)"}`);
  }

  patchStickerLocks() {
    if (!this.s.stickerLinks) return;
    const W = BdApi.Webpack;
    const mod = W.getByKeys("getStickerSendability") || W.getByKeys("isSendableSticker");
    const done = [];
    if (mod && typeof mod.getStickerSendability === "function") {
      const real = mod.getStickerSendability.bind(mod);
      this.stickerOk = (sticker, user, channel) => { try { return real(sticker, user, channel) === 0; } catch { return false; } };
      const before = mod.getStickerSendability;
      BdApi.Patcher.instead(NAME, mod, "getStickerSendability", () => 0);
      if (mod.getStickerSendability !== before) done.push("getStickerSendability");
    }
    if (mod && typeof mod.isSendableSticker === "function") {
      const realIs = mod.isSendableSticker.bind(mod);
      if (!this.stickerOk) this.stickerOk = (sticker, user, channel) => { try { return !!realIs(sticker, user, channel); } catch { return false; } };
      const before = mod.isSendableSticker;
      BdApi.Patcher.instead(NAME, mod, "isSendableSticker", () => true);
      if (mod.isSendableSticker !== before) done.push("isSendableSticker");
    }
    console.log(`[${NAME}] sticker locks: ${done.length ? "unlocked via " + done.join(", ") : "Discord's sticker checks weren't found (picker stays locked)"}`);
  }

  stickerLinksFor(channelId, ids) {
    const keep = [], links = [];
    const user = this.UserStore.getCurrentUser();
    const channel = this.ChannelStore && this.ChannelStore.getChannel(channelId);
    for (const id of ids || []) {
      const st = this.StickersStore && this.StickersStore.getStickerById && this.StickersStore.getStickerById(id);
      const real = this.realPremium === undefined ? 0 : this.realPremium;
      const gid = st && (st.guild_id ?? st.guildId);
      const ok = !st ? true
        : this.stickerOk ? this.stickerOk(st, Object.assign(Object.create(Object.getPrototypeOf(user)), user, { premiumType: real }), channel)
        : (!!real || !gid || gid === (channel && (channel.guild_id ?? channel.guildId)));
      const fmt = st && (st.format_type ?? st.formatType);
      if (ok || !st || fmt === 3) { keep.push(id); if (!ok && fmt === 3) this.toast("That sticker is animated (Lottie) and can't be sent as a picture.", "warning"); continue; }
      links.push(`https://media.discordapp.net/stickers/${id}.${fmt === 4 ? "gif" : "png"}?size=160&name=${encodeURIComponent(st.name || "sticker")}`);
    }
    return { keep, links };
  }

  patchEmojiLocks() {
    if (!this.s.emojiLinks) return;
    const W = BdApi.Webpack;
    const done = [];
    const swap = (obj, key, fn) => {
      if (!obj || typeof obj[key] !== "function") return;
      const before = obj[key];
      BdApi.Patcher.instead(NAME, obj, key, fn);
      if (obj[key] !== before) done.push(key);
    };
    const perms = W.getByKeys("canUseEmojisEverywhere") || W.getByKeys("canUseAnimatedEmojis");
    for (const k of ["canUseEmojisEverywhere", "canUseAnimatedEmojis"]) swap(perms, k, () => true);
    swap(W.getByKeys("getEmojiUnavailableReason"), "getEmojiUnavailableReason", () => null);
    swap(W.getByKeys("isEmojiDisabled"), "isEmojiDisabled", () => false);
    swap(W.getByKeys("isEmojiPremiumLocked"), "isEmojiPremiumLocked", () => false);
    console.log(`[${NAME}] emoji locks: ${done.length ? "unlocked via " + done.join(", ") : "Discord's lock checks weren't found (picker stays locked, links still work)"}`);
    this.emojiUnlocked = done;
  }

  raiseMax(el, depth = 0) {
    const R = BdApi.React;
    if (!el || typeof el !== "object" || !el.props || depth > 8) return el;
    if (typeof el.props.maxValue === "number") {
      if (el.props.maxValue >= 200) return el;
      this.volFound = true;
      const extra = Array.isArray(el.props.markers) ? { markers: [0, 100, 200] } : {};
      return R.cloneElement(el, { maxValue: 200, ...extra });
    }
    const kids = el.props.children;
    if (Array.isArray(kids)) return R.cloneElement(el, undefined, ...kids.map((k) => this.raiseMax(k, depth + 1)));
    if (kids && typeof kids === "object") return R.cloneElement(el, undefined, this.raiseMax(kids, depth + 1));
    return el;
  }

  patchVolumeMenu() {
    this.volMenuCb = (tree) => {
      try {
        const isVol = (n) => n && n.props && typeof n.props.control === "function" && /volume/i.test(String(n.props.id || "") + " " + (typeof n.props.label === "string" ? n.props.label : ""));
        const item = BdApi.Utils.findInTree(tree, isVol, { walkable: ["props", "children"] });
        if (!item || item.props.__nsVol) return;
        item.props.__nsVol = true;
        const orig = item.props.control;
        item.props.control = (p, ref) => {
          this.volFound = false;
          const out = this.raiseMax(orig(p, ref));
          if (!this.volFound && !this.volWarned) { this.volWarned = true; console.warn(NAME, "found the volume menu item but not its slider's maxValue (already 200, or Discord changed the layout)"); }
          return out;
        };
      } catch (e) { console.warn(NAME, "volume slider patch failed:", e); }
    };
    if (!BdApi.ContextMenu || typeof BdApi.ContextMenu.patch !== "function") {
      console.warn(NAME, "this BetterDiscord version has no context menu API, so the 200% volume slider is unavailable");
      this.volMenuCb = null;
      return;
    }
    for (const nav of ["user-context", "stream-context"]) BdApi.ContextMenu.patch(nav, this.volMenuCb);
  }

  unpatchVolumeMenu() {
    if (!this.volMenuCb) return;
    for (const nav of ["user-context", "stream-context"]) { try { BdApi.ContextMenu?.unpatch(nav, this.volMenuCb); } catch {} }
    this.volMenuCb = null;
  }

  patchTyping() {
    if (!this.Typing) return console.warn(NAME, "typing module not found");
    BdApi.Patcher.instead(NAME, this.Typing, "startTyping", (that, args, orig) => {
      if (this.s.hideTyping) return;
      return orig.apply(that, args);
    });
  }

  patchNetwork() {
    const blocked = (url) => this.s.blockTelemetry && typeof url === "string" && TELEMETRY.some((r) => r.test(url));
    const swallowed = (method, url) => {
      if (typeof url !== "string" || String(method || "GET").toUpperCase() !== "POST") return false;
      if (this.s.hideTyping && /\/channels\/\d+\/typing(\?|$)/.test(url)) return true;
      if (this.s.blockReadAck && /\/(channels\/\d+\/messages\/\d+\/ack|read-states\/ack-bulk)(\?|$)/.test(url)) return true;
      return false;
    };

    BdApi.Patcher.instead(NAME, window, "fetch", (that, args, orig) => {
      const url = typeof args[0] === "string" ? args[0] : args[0]?.url;
      const method = args[1]?.method || (typeof args[0] === "object" ? args[0]?.method : "GET");
      if (blocked(url) || swallowed(method, url)) return Promise.resolve(new Response(null, { status: 204 }));
      if (args[1] && args[1].body != null) { const b = this.fixStickerBody(method, url, args[1].body); if (b !== args[1].body) args = [args[0], Object.assign({}, args[1], { body: b }), ...args.slice(2)]; }
      return orig.apply(that, args);
    });

    BdApi.Patcher.before(NAME, XMLHttpRequest.prototype, "open", (xhr, args) => {
      const url = String(args[1]);
      xhr.__nsBlocked = blocked(url);
      xhr.__nsFake = swallowed(args[0], url);
      xhr.__nsUrl = url;
      xhr.__nsMethod = args[0];
    });
    BdApi.Patcher.instead(NAME, XMLHttpRequest.prototype, "send", (xhr, args, orig) => {
      if (xhr.__nsBlocked) { try { xhr.abort(); } catch {} return; }
      if (xhr.__nsFake) return this.fakeXhrSuccess(xhr);
      if (args[0] != null) { const b = this.fixStickerBody(xhr.__nsMethod, xhr.__nsUrl, args[0]); if (b !== args[0]) args = [b]; }
      return orig.apply(xhr, args);
    });
  }

  fixStickerBody(method, url, body) {
    try {
      if (!this.s.stickerLinks || String(method || "").toUpperCase() !== "POST") return body;
      const m = /\/channels\/(\d+)\/messages(\?|$)/.exec(String(url || ""));
      if (!m) return body;
      const fix = (json) => {
        const data = JSON.parse(json);
        if (!data || !Array.isArray(data.sticker_ids) || !data.sticker_ids.length) return json;
        const { keep, links } = this.stickerLinksFor(m[1], data.sticker_ids);
        if (!links.length) return json;
        if (keep.length) data.sticker_ids = keep; else delete data.sticker_ids;
        data.content = [data.content || "", ...links].filter(Boolean).join("\n");
        return JSON.stringify(data);
      };
      if (typeof body === "string") return fix(body);
      if (typeof FormData !== "undefined" && body instanceof FormData && typeof body.get("payload_json") === "string") {
        const before = body.get("payload_json"), after = fix(before);
        if (after !== before) body.set("payload_json", after);
      }
    } catch (e) { console.warn(NAME, "sticker rewrite failed", e); }
    return body;
  }

  fakeXhrSuccess(xhr) {
    const def = (k, v) => { try { Object.defineProperty(xhr, k, { configurable: true, get: () => v }); } catch {} };
    def("readyState", 4);
    def("status", 204);
    def("statusText", "No Content");
    def("responseText", "");
    def("response", "");
    def("responseURL", xhr.__nsUrl || "");
    setTimeout(() => {
      for (const t of ["readystatechange", "load", "loadend"]) {
        try { xhr.dispatchEvent(new Event(t)); } catch {}
      }
    }, 0);
  }

  patchSend() {
    if (!this.MessageActions) return console.warn(NAME, "message module not found");

    if (this.s.stickerLinks && typeof this.MessageActions.sendStickers === "function") {
      BdApi.Patcher.instead(NAME, this.MessageActions, "sendStickers", (that, args, orig) => {
        const [channelId, ids, text, ...rest] = args;
        const { keep, links } = this.stickerLinksFor(channelId, ids);
        if (!links.length) return orig.apply(that, args);
        const content = [typeof text === "string" ? text : "", ...links].filter(Boolean).join("\n");
        if (keep.length) orig.call(that, channelId, keep, "", ...rest);
        return this.MessageActions.sendMessage(channelId, { content, tts: false, invalidEmojis: [], validNonShortcutEmojis: [] });
      });
    }

    BdApi.Patcher.instead(NAME, this.MessageActions, "sendMessage", (that, args, orig) => {
      const [channelId, msg, ...rest] = args;
      if (!msg || typeof msg.content !== "string") return orig.apply(that, args);

      let content = msg.content;
      if (this.s.stickerLinks) {
        const opt = rest[1];
        if (opt && Array.isArray(opt.stickerIds) && opt.stickerIds.length) {
          const { keep, links } = this.stickerLinksFor(channelId, opt.stickerIds);
          if (links.length) {
            content = [content, ...links].filter(Boolean).join("\n");
            rest[1] = Object.assign({}, opt, { stickerIds: keep });
          }
        }
      }

      if (this.s.stripLinkTrackers) {
        content = content.replace(/https?:\/\/[^\s<>]+/g, (link) => this.cleanUrl(link));
      }

      if (this.s.emojiLinks) {
        const currentGuild = this.SelectedGuildStore.getGuildId();
        const urls = [];
        const text = content.replace(/<(a?):(\w+):(\d+)>/g, (m, animated, name, id) => {
          const emoji = this.EmojiStore.getCustomEmojiById?.(id);
          if (this.realPremium) return m;
          if (emoji && emoji.guildId === currentGuild && !animated) return m;
          urls.push({ name, url: `https://cdn.discordapp.com/emojis/${id}.${animated ? "gif" : "webp"}?size=48&name=${name}` });
          return "\u0000" + (urls.length - 1) + "\u0000";
        });
        if (!urls.length) content = text;
        else if (urls.length > 3) content = text.replace(/\u0000(\d+)\u0000/g, (m, i) => `[${urls[+i].name}](${urls[+i].url})`);
        else {
          const bare = text.replace(/\u0000\d+\u0000/g, "").replace(/[ \t]{2,}/g, " ").trim();
          const parts = [...(bare ? [bare] : []), ...urls.map((u) => u.url)];
          if (parts.length === 1) content = parts[0];
          else {
            (async () => {
              for (let i = 0; i < parts.length; i++) {
                const m = { ...msg, content: parts[i] };
                if (i > 0) delete m.messageReference;
                await orig.call(that, channelId, m, ...rest);
              }
            })();
            return Promise.resolve();
          }
        }
      }

      if (this.s.splitLongMessages && content.length > 2000) {
        const chunks = this.splitText(content, 2000);
        (async () => {
          for (let i = 0; i < chunks.length; i++) {
            const m = { ...msg, content: chunks[i] };
            if (i > 0) delete m.messageReference;
            await orig.call(that, channelId, m, ...rest);
          }
        })();
        return Promise.resolve();
      }

      return orig.call(that, channelId, { ...msg, content }, ...rest);
    });
  }

  cleanUrl(link) {
    try {
      const u = new URL(link);
      let changed = false;
      for (const key of [...u.searchParams.keys()]) {
        const isTracker = TRACKING_PARAMS.some((r) => r.test(key)) || (key === "si" && SI_HOSTS.test(u.hostname));
        if (isTracker) { u.searchParams.delete(key); changed = true; }
      }
      return changed ? u.toString() : link;
    } catch {
      return link;
    }
  }

  splitText(text, max) {
    const out = [];
    while (text.length > max) {
      let cut = text.lastIndexOf("\n", max);
      if (cut < max * 0.5) cut = text.lastIndexOf(" ", max);
      if (cut < max * 0.5) cut = max;
      out.push(text.slice(0, cut));
      text = text.slice(cut).replace(/^\s+/, "");
    }
    if (text) out.push(text);
    return out;
  }

  patchFileInputs() {
    const handler = async (e) => {
      if (e.__nsHandled) return;

      let files;
      if (e.type === "drop") files = e.dataTransfer?.files;
      else if (e.type === "paste") files = e.clipboardData?.files;
      else if (e.type === "change") {
        if (!(e.target instanceof HTMLInputElement) || e.target.type !== "file") return;
        files = e.target.files;
      }
      if (!files?.length) return;

      const limit = this.s.maxNativeMB * 1024 * 1024;
      const isBig = (f) => (this.s.compressBig || this.s.bigUploads) && f.size > limit;
      const needsClean = (f) => this.s.stripExif && IMG_TYPES.test(f.type);
      const needsStrip = (f) => this.s.stripMedia && this.cxOk && this.mediaKind(f) && this.mediaKind(f) !== "gif";

      const list = [...files];
      if (!list.some((f) => isBig(f) || needsClean(f) || needsStrip(f))) return;

      e.preventDefault();
      e.stopImmediatePropagation();
      const target = e.target;
      const type = e.type;
      const channelId = this.SelectedChannelStore.getChannelId();

      const cleaned = [];
      for (const f of list) {
        try {
          if (isBig(f)) cleaned.push(f);
          else if (needsClean(f)) cleaned.push(await this.cleanFile(f));
          else if (needsStrip(f)) cleaned.push(await this.stripMediaFile(f, limit));
          else cleaned.push(f);
        }
        catch (err) { console.error(NAME, err); cleaned.push(f); }
      }

      const small = cleaned.filter((f) => !isBig(f));
      const big = [];
      for (const f of cleaned.filter(isBig)) {
        if (!this.s.compressBig) { big.push(f); continue; }
        const bar = this.uploadBar(f, "Compressing");
        try {
          const out = await this.compressFile(f, Math.floor(limit * 0.95), (p) => bar.set(p));
          small.push(...out.files);
          const total = out.files.reduce((n, x) => n + x.size, 0);
          bar.done(`Shrunk to ${fmtSize(total)}${out.note ? " (" + out.note + ")" : ""}`);
        } catch (err) {
          console.warn(NAME, "couldn't compress", f.name, err);
          if (this.s.bigUploads) { bar.fail(`${err.message}. Uploading it as a link instead.`); big.push(f); }
          else bar.fail(err.message);
        }
      }

      if (small.length) this.giveToDiscord(small, type, target, channelId);
      else if (type === "change") target.value = "";

      for (const file of big) {
        const bar = this.uploadBar(file);
        try {
          const url = await this.uploadExternal(file, (p) => bar.set(p));
          const info = { n: file.name.slice(0, 120), s: String(file.size), t: file.type || "" };
          let link = url;
          if (/^video\//.test(file.type) && file.size > 95 * 1048576) {
            try { const w = await this.videoPage(file, url); link = w.page; info.v = url; if (w.thumb) info.p = w.thumb; }
            catch (e) { console.warn(NAME, "couldn't make the video page, sending the plain link", e); }
          }
          bar.sending();
          await this.sendLink(channelId, this.s.bigAsFiles || info.v ? `${link}#${new URLSearchParams(info)}` : link);
          bar.done();
        } catch (err) {
          console.error(NAME, err);
          bar.fail(err.message);
        }
      }
    };

    for (const t of ["drop", "paste", "change"]) {
      document.addEventListener(t, handler, true);
      this.listeners.push([t, handler]);
    }
  }

  giveToDiscord(files, type, target, channelId) {
    const dt = new DataTransfer();
    files.forEach((f) => dt.items.add(f));
    if (channelId && this.SelectedChannelStore.getChannelId() !== channelId) {
      BdApi.UI.showToast("Switched channels while compressing \u2014 drop the file again", { type: "warning" });
      return;
    }
    let ev;
    if (type === "change" && target?.isConnected) {
      target.files = dt.files;
      ev = new Event("change", { bubbles: true });
    } else {
      if (!target?.isConnected || type === "change") target = document.querySelector('[class*="channelTextArea"] [role="textbox"]') || document.querySelector('[role="textbox"]');
      if (!target) { BdApi.UI.showToast("Couldn't find the chat box to add the file to", { type: "error" }); return; }
      ev = type === "drop"
        ? new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt })
        : new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dt });
    }
    ev.__nsHandled = true;
    target.dispatchEvent(ev);
  }

  mediaKind(file) {
    const t = file.type || "";
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    return t === "image/gif" || ext === "gif" ? "gif"
      : /^video\//.test(t) || /^(mp4|mov|mkv|webm|avi|m4v|wmv|flv|ts|3gp)$/.test(ext) ? "video"
      : /^audio\//.test(t) || /^(mp3|wav|flac|m4a|ogg|opus|aac|wma)$/.test(ext) ? "audio" : null;
  }

  async stripMediaFile(file, limit) {
    const cx = window.OPSEC?.compress;
    const job = await cx.begin({ name: file.name, filePath: cx.pathFor(file), size: file.size });
    try {
      if (!job?.ok) throw new Error(job?.error || "couldn't start");
      if (job.needBytes) {
        const CH = 8 * 1048576;
        for (let i = 0; i < file.size; i += CH) await cx.chunk(job.id, new Uint8Array(await file.slice(i, i + CH).arrayBuffer()));
      }
      const r = await cx.run(job.id, { kind: "strip", target: limit, name: file.name, type: file.type });
      if (!r?.ok || !Array.isArray(r.files) || !r.files[0]) throw new Error(r?.error || "cleaning failed");
      const x = r.files[0];
      let name = file.name;
      if (this.s.randomizeFilenames) name = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("") + "." + (file.name.split(".").pop() || "mp4").toLowerCase();
      return new File([x.data], name, { type: file.type || x.type, lastModified: Date.now() });
    } catch (err) {
      if (job?.ok) cx.cancel(job.id);
      BdApi.UI.showToast(`Couldn't remove hidden info from ${file.name}, sent as is`, { type: "warning" });
      throw err;
    }
  }

  async compressFile(file, target, onProgress) {
    const t = file.type || "";
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (/^image\//.test(t) && t !== "image/gif" && ext !== "gif") return this.compressImage(file, target, onProgress);
    const kind = t === "image/gif" || ext === "gif" ? "gif"
      : /^video\//.test(t) || /^(mp4|mov|mkv|webm|avi|m4v|wmv|flv|ts)$/.test(ext) ? "video"
      : /^audio\//.test(t) || /^(mp3|wav|flac|m4a|ogg|opus|aac|wma)$/.test(ext) ? "audio" : null;
    if (!kind) throw new Error("This kind of file can't be shrunk");
    const cx = window.OPSEC?.compress;
    if (!cx || !(await cx.available())) throw new Error("Video compression needs ffmpeg (run: npm install ffmpeg-static, then restart)");
    const job = await cx.begin({ name: file.name, filePath: cx.pathFor(file), size: file.size });
    if (!job?.ok) throw new Error(job?.error || "Couldn't start compressing");
    const off = cx.onProgress((d) => { if (d.id === job.id) onProgress(d.p); });
    try {
      if (job.needBytes) {
        const CH = 8 * 1048576;
        for (let i = 0; i < file.size; i += CH) {
          if (!(await cx.chunk(job.id, new Uint8Array(await file.slice(i, i + CH).arrayBuffer())))) throw new Error("Couldn't read the file");
        }
      }
      const r = await cx.run(job.id, { kind, target, name: file.name, quality: this.s.videoQuality, maxParts: this.s.splitLong ? 10 : 1 });
      if (!r?.ok) throw new Error(r?.error || "Compression failed");
      if (!Array.isArray(r.files)) {
        BdApi.UI.showToast("compress.js is outdated: fully close OpsexCord (tray too) and reopen it", { type: "warning", timeout: 8000 });
        r.files = [{ data: r.data, name: r.name, type: r.type }];
      }
      console.log(NAME, "compressed", file.name, "->", r.files.map((x) => `${x.name} ${fmtSize(x.data.byteLength ?? x.data.length)}`), r.note);
      return { files: r.files.map((x) => new File([x.data], x.name, { type: x.type, lastModified: Date.now() })), note: r.note };
    } catch (err) {
      cx.cancel(job.id);
      throw err;
    } finally { off?.(); }
  }

  async compressImage(file, target, onProgress) {
    const bmp = await createImageBitmap(file);
    const base = file.name.replace(/\.[^.]+$/, "") || "image";
    try {
      for (const scale of [1, 0.85, 0.7, 0.55, 0.42, 0.32, 0.24]) {
        const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
        const c = new OffscreenCanvas(w, h);
        const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, w, h);
        for (const quality of [0.9, 0.8, 0.68]) {
          onProgress(Math.min(0.95, (1 - scale) + quality * 0.05));
          const blob = await c.convertToBlob({ type: "image/webp", quality });
          if (blob.size <= target) {
            return { files: [new File([blob], base + (blob.type === "image/webp" ? ".webp" : ".png"), { type: blob.type, lastModified: Date.now() })], note: scale < 1 ? `${w}\u00d7${h}` : "" };
          }
        }
      }
    } finally { bmp.close?.(); }
    throw new Error("Couldn't get the picture small enough");
  }

  async cleanFile(file) {
    if (!IMG_TYPES.test(file.type)) return file;
    const bmp = await createImageBitmap(file);
    const canvas = new OffscreenCanvas(bmp.width, bmp.height);
    canvas.getContext("2d").drawImage(bmp, 0, 0);
    bmp.close?.();
    const blob = await canvas.convertToBlob({ type: file.type, quality: 0.95 });

    let name = file.name;
    if (this.s.randomizeFilenames) {
      const ext = (file.name.split(".").pop() || "png").toLowerCase();
      const rnd = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");
      name = `${rnd}.${ext}`;
    }
    return new File([blob], name, { type: blob.type, lastModified: Date.now() });
  }

  uploadBar(file, verb) {
    let box = document.querySelector(".ns-upbox");
    if (!box) { box = document.createElement("div"); box.className = "ns-upbox"; document.body.append(box); }
    const row = document.createElement("div"); row.className = "ns-up";
    const name = document.createElement("div"); name.className = "ns-up-name"; name.textContent = file.name;
    const info = document.createElement("div"); info.className = "ns-up-info"; info.textContent = `${fmtSize(file.size)} \u00b7 starting\u2026`;
    const track = document.createElement("div"); track.className = "ns-up-track";
    const fill = document.createElement("div"); fill.className = "ns-up-fill"; track.append(fill);
    row.append(name, info, track); box.append(row);
    const end = (cls, text, ms) => { row.classList.add(cls); info.textContent = text; setTimeout(() => { row.remove(); if (!box.childElementCount) box.remove(); }, ms); };
    return {
      set: (p) => { fill.style.width = Math.round(p * 100) + "%"; info.textContent = `${fmtSize(file.size)} \u00b7 ${verb ? verb + " " : ""}${Math.round(p * 100)}%`; },
      sending: () => { fill.style.width = "100%"; info.textContent = `${fmtSize(file.size)} \u00b7 uploaded, sending\u2026`; },
      done: (m) => { fill.style.width = "100%"; end("ok", m || "Sent", m ? 4000 : 2500); },
      fail: (m) => end("bad", "Failed: " + String(m || "").slice(0, 160), 8000)
    };
  }

  async sendLink(channelId, content) {
    const has = () => { try { const ms = this.MessageStore && this.MessageStore.getMessages(channelId); const arr = ms && (ms.toArray ? ms.toArray() : ms._array) || []; return arr.some((m) => typeof m.content === "string" && m.content.includes(content.split("#")[0]) && m.state !== "SEND_FAILED"); } catch { return false; } };
    let err = null;
    try { await this.MessageActions.sendMessage(channelId, { content, tts: false, invalidEmojis: [], validNonShortcutEmojis: [] }); }
    catch (e) { err = e; console.warn(NAME, "Discord's send failed, trying the API directly", e); }
    if (!err) {
      for (let i = 0; i < 16 && !has(); i++) await new Promise((r) => setTimeout(r, 250));
      if (has()) return;
      console.warn(NAME, "link didn't show up in the chat; posting it directly");
    }
    const auth = BdApi.Webpack.getByKeys("getToken", "getId") || BdApi.Webpack.getByKeys("getToken");
    let token = null;
    try { token = auth && auth.getToken(); } catch {}
    const res = await fetch(`/api/v9/channels/${channelId}/messages`, { method: "POST", credentials: "include",
      headers: Object.assign({ "Content-Type": "application/json" }, token ? { Authorization: token } : {}),
      body: JSON.stringify({ content, nonce: ((BigInt(Date.now()) - 1420070400000n) << 22n).toString(), tts: false, flags: 0 }) });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new Error(`Discord refused the message (${res.status}${j && j.message ? ": " + j.message : ""})`);
    }
  }

  async videoPage(file, videoUrl) {
    const probe = await new Promise((resolve) => {
      const v = document.createElement("video");
      const src = URL.createObjectURL(file);
      const done = (r) => { URL.revokeObjectURL(src); resolve(r); };
      v.muted = true; v.preload = "auto"; v.src = src;
      v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); };
      v.onseeked = () => {
        try {
          const scale = Math.min(1, 1280 / (v.videoWidth || 1280));
          const c = document.createElement("canvas");
          c.width = Math.round((v.videoWidth || 1280) * scale); c.height = Math.round((v.videoHeight || 720) * scale);
          c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
          c.toBlob((b) => done({ w: v.videoWidth, h: v.videoHeight, blob: b }), "image/jpeg", 0.85);
        } catch { done({ w: v.videoWidth, h: v.videoHeight, blob: null }); }
      };
      v.onerror = () => done({ w: 1280, h: 720, blob: null });
      setTimeout(() => done({ w: v.videoWidth || 1280, h: v.videoHeight || 720, blob: null }), 15000);
    });
    let thumb = "";
    if (probe.blob) { try { thumb = await this.uploadExternal(new File([probe.blob], "thumb.jpg", { type: "image/jpeg" })); } catch {} }
    const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const t = esc(file.name), v = esc(videoUrl), type = esc(file.type || "video/mp4");
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${t}</title>` +
      `<meta property="og:title" content="${t}"><meta property="og:type" content="video.other">` +
      (thumb ? `<meta property="og:image" content="${esc(thumb)}">` : "") +
      `<meta property="og:video" content="${v}"><meta property="og:video:url" content="${v}"><meta property="og:video:secure_url" content="${v}">` +
      `<meta property="og:video:type" content="${type}"><meta property="og:video:width" content="${probe.w || 1280}"><meta property="og:video:height" content="${probe.h || 720}">` +
      `<meta name="twitter:card" content="player"><meta name="theme-color" content="#5865f2"></head>` +
      `<body style="margin:0;background:#000"><video src="${v}" controls style="width:100%;max-height:100vh"></video></body></html>`;
    const page = await this.uploadExternal(new File([html], "video.html", { type: "text/html" }));
    if (!/\.html?$/i.test(new URL(page).pathname)) throw new Error("the host changed the page into another file type");
    return { page, thumb };
  }

  async uploadExternal(file, onProgress) {
    const fd = new FormData();
    fd.append("reqtype", "fileupload");
    let url;
    if (this.s.uploadHost === "catbox") {
      url = "https://catbox.moe/user/api.php";
    } else {
      url = "https://litterbox.catbox.moe/resources/internals/api.php";
      fd.append("time", this.s.litterboxTime);
    }
    fd.append("fileToUpload", file, file.name);

    const text = await new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open("POST", url);
      x.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
      x.onload = () => (x.status >= 200 && x.status < 300 ? resolve(String(x.responseText || "").trim()) : reject(new Error(`the host answered ${x.status}: ${String(x.responseText || "").slice(0, 80)}`)));
      x.onerror = () => reject(new Error("couldn't reach the host (update main.js and fully restart)"));
      x.send(fd);
    });
    if (!text.startsWith("http")) throw new Error(text.slice(0, 120) || "no link returned");
    return text;
  }

  startFileCards() {
    if (!this.s.bigAsFiles && !this.s.emojiLinks && !this.s.stickerLinks) return;
    const run = () => {
      this.cardT = 0;
      try { if (this.s.bigAsFiles) this.drawFileCards(); } catch (e) { console.error(NAME, "file cards", e); }
      try { if (this.s.emojiLinks || this.s.stickerLinks) this.drawFakeEmoji(); } catch (e) { console.error(NAME, "fake emoji", e); }
    };
    const SEL = 'a[href*="catbox.moe/"], a[href*="/emojis/"], a[href*="/stickers/"], [id^="message-accessories-"]';
    const emojiOn = this.s.emojiLinks || this.s.stickerLinks;
    this.cardObs = new MutationObserver((recs) => {
      if (!touched(recs, SEL)) return;
      if (emojiOn) {
        const lis = new Set();
        for (const r of recs) for (const n of (r.target.isContentEditable ? [] : r.addedNodes)) {
          if (n.nodeType !== 1) continue;
          const li = n.closest('[id^="chat-messages-"]');
          if (li) lis.add(li);
          else if (n.querySelector) for (const x of n.querySelectorAll('[id^="chat-messages-"]')) if (x.querySelector('a[href*="/emojis/"], a[href*="/stickers/"]')) lis.add(x);
        }
        for (const li of lis) { try { this.drawFakeEmoji(li); } catch (e) { console.error(NAME, "fake emoji", e); } }
      }
      if (!this.cardT) this.cardT = setTimeout(run, 120);
    });
    this.cardObs.observe(document.body, { childList: true, subtree: true });
    run();
  }
  drawFakeEmoji(root = document) {
    for (const a of root.querySelectorAll('[id^="message-content-"] a[href*="/emojis/"], [id^="message-content-"] a[href*="/stickers/"]')) {
      if (a.dataset.nsEm || a.closest(".ns-fc")) continue;
      let u;
      try { u = new URL(a.href); } catch { continue; }
      const em = /^\/emojis\/(\d+)\.(\w+)$/.exec(u.pathname), st = /^\/stickers\/(\d+)\.(\w+)$/.exec(u.pathname);
      if (!/(^|\.)discordapp\.(com|net)$/.test(u.hostname) || (!em && !st)) continue;
      a.dataset.nsEm = "1";
      const box = a.closest('[id^="message-content-"]');
      const name = u.searchParams.get("name") || "emoji";
      const img = document.createElement("img");
      img.alt = em ? `:${name}:` : name; img.title = img.alt; img.draggable = false;
      if (em) {
        const rest = [...box.childNodes].filter((n) => !(n.nodeType === 1 && (n.matches("a[href*='/emojis/']") || n.classList.contains("ns-em")))).map((n) => n.textContent).join("").trim();
        img.className = "ns-em emoji" + (rest ? "" : " jumboable ns-em-big");
        img.src = `https://cdn.discordapp.com/emojis/${em[1]}.${em[2] === "gif" ? "gif" : "webp"}?size=${rest ? 48 : 96}&quality=lossless`;
      } else {
        img.className = "ns-em ns-sticker";
        img.src = u.origin + u.pathname + "?size=320";
      }
      a.style.display = "none";
      a.after(img);
    }
    for (const a of root.querySelectorAll('[id^="message-content-"] a[data-ns-em]:not([data-ns-em-done])')) {
      const li = a.closest('[id^="chat-messages-"]');
      const id = (/\/(?:emojis|stickers)\/(\d+)\./.exec(a.href) || [])[1];
      if (!li || !id) continue;
      const acc = li.querySelector('[id^="message-accessories-"]');
      if (!acc) continue;
      for (const e of acc.children) {
        if (e.dataset.nsFcHidden || !e.querySelector(`[src*="${id}"]`)) continue;
        e.dataset.nsFcHidden = "1"; e.style.display = "none"; a.dataset.nsEmDone = "1";
      }
    }
  }
  drawFileCards() {
    for (const a of document.querySelectorAll('[id^="message-content-"] a[href*="catbox.moe/"]')) {
      if (a.dataset.nsFcHidden || a.closest(".ns-fc")) continue;
      let u;
      try { u = new URL(a.href); } catch { continue; }
      if (!/^(files|litter)\.catbox\.moe$/.test(u.hostname) || !/^\/[\w-]+\.[\w]+$/.test(u.pathname)) continue;
      const meta = new URLSearchParams(u.hash.slice(1));
      const file = /^https:\/\/(files|litter)\.catbox\.moe\//.test(meta.get("v") || "") ? meta.get("v") : u.origin + u.pathname;
      const poster = /^https:\/\/(files|litter)\.catbox\.moe\//.test(meta.get("p") || "") ? meta.get("p") : "";
      const name = meta.get("n") || u.pathname.slice(1);
      const size = Number(meta.get("s")) || 0;
      const ext = (u.pathname.split(".").pop() || "").toLowerCase();
      const type = meta.get("t") || "";
      const kind = meta.get("v") || /^video\//.test(type) || /^(mp4|webm|mov|m4v|mkv)$/.test(ext) ? "video"
        : /^audio\//.test(type) || /^(mp3|ogg|wav|flac|m4a|opus|aac)$/.test(ext) ? "audio"
        : /^image\//.test(type) || /^(png|jpe?g|gif|webp|avif)$/.test(ext) ? "image" : "file";
      if (a.nextElementSibling && a.nextElementSibling.classList.contains("ns-fc")) { a.dataset.nsFcHidden = "1"; a.style.display = "none"; continue; }
      const card = this.fileCard(kind, file, name, size, u.hostname.startsWith("litter"), poster);
      a.dataset.nsFcHidden = "1";
      a.style.display = "none";
      a.after(card);
      const li = a.closest('[id^="chat-messages-"]');
      if (li) for (const em of li.querySelectorAll('[class*="embedWrapper"], [class*="embed_"], [class*="imageWrapper"]')) {
        if (em.closest(".ns-fc")) continue;
        const html = em.innerHTML;
        const ids = [u.pathname.slice(1), new URL(file).pathname.slice(1)];
        if (ids.some((x) => html.includes(x))) { em.dataset.nsFcHidden = "1"; em.style.display = "none"; }
      }
    }
  }
  fileCard(kind, url, name, size, temporary, poster) {
    const el = (t, cls, text) => { const e = document.createElement(t); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const wrap = el("div", "ns-fc ns-fc-" + kind);
    if (kind === "video") {
      const v = el("video"); v.controls = true; v.preload = "metadata"; v.src = url; v.playsInline = true;
      if (poster) v.poster = poster;
      wrap.append(v);
    } else if (kind === "image") {
      const i = el("img"); i.src = url; i.alt = name; i.loading = "lazy";
      i.addEventListener("click", () => window.open(url, "_blank"));
      wrap.append(i);
    }
    const bar = el("div", "ns-fc-bar");
    const icon = el("div", "ns-fc-icon", kind === "video" ? "\uD83C\uDFAC" : kind === "audio" ? "\uD83C\uDFB5" : kind === "image" ? "\uD83D\uDDBC\uFE0F" : "\uD83D\uDCC4");
    const txt = el("div", "ns-fc-text");
    const nm = el("a", "ns-fc-name", name); nm.href = url; nm.target = "_blank"; nm.rel = "noreferrer noopener";
    txt.append(nm, el("div", "ns-fc-size", (size ? fmtSize(size) : "") + (temporary ? (size ? " \u00b7 " : "") + "temporary link" : "")));
    const dl = el("a", "ns-fc-dl"); dl.href = url; dl.target = "_blank"; dl.rel = "noreferrer noopener"; dl.title = "Download";
    dl.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M12 3a1 1 0 0 1 1 1v9.59l3.3-3.3a1 1 0 1 1 1.4 1.42l-5 5a1 1 0 0 1-1.4 0l-5-5a1 1 0 1 1 1.4-1.42l3.3 3.3V4a1 1 0 0 1 1-1zM5 19a1 1 0 1 0 0 2h14a1 1 0 1 0 0-2H5z"/></svg>';
    bar.append(icon, txt, dl);
    if (kind === "audio") { const au = el("audio"); au.controls = true; au.preload = "metadata"; au.src = url; wrap.append(bar, au); }
    else wrap.append(bar);
    return wrap;
  }

  patchDispatcher() {
    if (!this.Dispatcher) return console.warn(NAME, "dispatcher not found; message logger disabled");

    BdApi.Patcher.instead(NAME, this.Dispatcher, "dispatch", (that, args, orig) => {
      const action = args[0];
      try {
        if (action?.type === "MESSAGE_DELETE" && this.s.logDeleted) {
          if (this.handleDelete(action.id, action.channelId)) return Promise.resolve();
        } else if (action?.type === "MESSAGE_DELETE_BULK" && this.s.logDeleted) {
          const remaining = (action.ids || []).filter((id) => !this.handleDelete(id, action.channelId));
          if (!remaining.length) return Promise.resolve();
          return orig.call(that, { ...action, ids: remaining });
        } else if (action?.type === "MESSAGE_UPDATE" && this.s.logEdits) {
          this.handleEdit(action.message);
        } else if (action?.type === "LOAD_MESSAGES_SUCCESS" && this.s.logDeleted) {
          args[0] = this.restoreDeleted(action);
        }
      } catch (e) {
        console.error(NAME, "logger error", e);
      }
      return orig.apply(that, args);
    });
  }

  toRaw(m, channelId) {
    try {
      const a = m.author || {};
      const iso = (t) => { try { return t ? new Date(t).toISOString() : null; } catch { return null; } };
      const raw = {
        id: m.id,
        channel_id: channelId,
        type: m.type,
        content: m.content || "",
        author: {
          id: a.id, username: a.username, global_name: a.globalName ?? a.global_name ?? null,
          discriminator: a.discriminator ?? "0", avatar: a.avatar ?? null, bot: !!a.bot
        },
        timestamp: iso(m.timestamp),
        edited_timestamp: null,
        tts: false,
        pinned: false,
        mention_everyone: !!m.mentionEveryone,
        mention_roles: m.mentionRoles || [],
        mentions: (m.mentions || []).map((u) => {
          if (u && typeof u === "object") return u;
          const user = this.UserStore.getUser(u);
          return { id: u, username: user?.username || "unknown", discriminator: "0", avatar: user?.avatar ?? null };
        }),
        attachments: (m.attachments || []).map((x) => ({
          id: x.id, filename: x.filename, url: x.url, proxy_url: x.proxy_url || x.url,
          size: x.size, content_type: x.content_type, width: x.width, height: x.height
        })),
        embeds: []
      };
      if (m.messageReference) {
        raw.message_reference = {
          channel_id: m.messageReference.channel_id, message_id: m.messageReference.message_id, guild_id: m.messageReference.guild_id
        };
      }
      return raw;
    } catch (e) {
      console.error(NAME, "toRaw failed", e);
      return null;
    }
  }

  restoreDeleted(action) {
    try {
      const saved = this.log.filter(
        (e) => e.type === "delete" && e.channelId === action.channelId && e.raw?.id && e.raw.author?.id && e.raw.timestamp
      );
      if (!saved.length || !Array.isArray(action.messages) || !action.messages.length) return action;

      const ids = action.messages.map((x) => BigInt(x.id));
      const newest = ids.reduce((a, b) => (a > b ? a : b));
      const oldest = ids.reduce((a, b) => (a < b ? a : b));
      const have = new Set(action.messages.map((x) => x.id));

      const extra = saved
        .map((e) => e.raw)
        .filter((r) => {
          if (have.has(r.id)) return false;
          const id = BigInt(r.id);
          if (action.hasMoreBefore !== false && id < oldest) return false;
          if (action.hasMoreAfter !== false && id > newest) return false;
          return true;
        });
      if (!extra.length) return action;

      for (const r of extra) this.deletedIds.add(r.id);
      this.scheduleDeletedCss();
      const messages = [...action.messages, ...extra].sort((a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : -1));
      return { ...action, messages };
    } catch (e) {
      console.error(NAME, "restoreDeleted failed", e);
      return action;
    }
  }

  messageInfo(m, channelId) {
    const channel = this.ChannelStore.getChannel(channelId);
    const guild = channel?.guild_id ? this.GuildStore.getGuild(channel.guild_id) : null;
    return {
      id: m.id,
      channelId,
      channelName: channel?.name || "",
      guildName: guild?.name || "",
      authorId: m.author?.id,
      authorName: m.author?.globalName || m.author?.username || "",
      at: Date.now()
    };
  }

  handleDelete(id, channelId) {
    const m = this.MessageStore.getMessage(channelId, id);
    if (!m) return false;
    const me = this.UserStore.getCurrentUser()?.id;
    if (this.s.ignoreSelf && m.author?.id === me) return false;
    if (this.s.ignoreBots && m.author?.bot) return false;
    if (m.type !== 0 && m.type !== 19) return false;

    const mentionsMe =
      !!m.mentionEveryone ||
      (Array.isArray(m.mentions) && m.mentions.some((u) => (u?.id ?? u) === me));

    this.addLog({
      ...this.messageInfo(m, channelId),
      type: "delete",
      content: m.content || "",
      attachments: (m.attachments || []).map((a) => ({ name: a.filename, url: a.url })),
      ghost: mentionsMe,
      raw: this.toRaw(m, channelId)
    });

    this.deletedIds.add(id);
    this.scheduleDeletedCss();

    if (mentionsMe && this.s.ghostPingAlerts) {
      const who = m.author?.globalName || m.author?.username || "someone";
      this.toast(`Ghost ping: ${who} pinged you and deleted the message`, "warning");
    }
    return true;
  }

  handleEdit(msg) {
    if (!msg || msg.content === undefined || !msg.edited_timestamp) return;
    const old = this.MessageStore.getMessage(msg.channel_id, msg.id);
    if (!old || old.content === msg.content) return;
    const me = this.UserStore.getCurrentUser()?.id;
    if (this.s.ignoreSelf && old.author?.id === me) return;
    if (this.s.ignoreBots && old.author?.bot) return;

    this.addLog({
      ...this.messageInfo(old, msg.channel_id),
      type: "edit",
      before: old.content || "",
      after: msg.content || ""
    });
  }

  addLog(entry) {
    this.log.unshift(entry);
    const max = Math.max(10, Number(this.s.maxLogEntries) || 300);
    if (this.log.length > max) this.log.length = max;
    this.persistLog();
  }

  persistLog() {
    if (!this.s.persistLog) return;
    clearTimeout(this.timers.persist);
    this.timers.persist = setTimeout(() => BdApi.Data.save(NAME, "log", this.log), 1000);
  }

  scheduleDeletedCss() {
    clearTimeout(this.timers.deleted);
    this.timers.deleted = setTimeout(() => {
      const ids = [...this.deletedIds].slice(-300);
      const css = ids
        .map(
          (id) =>
            `[id^="chat-messages-"][id$="-${id}"]{background:rgba(240,71,71,.08) !important;box-shadow:inset 3px 0 0 #f04747;}\n` +
            `[id^="chat-messages-"][id$="-${id}"] [id^="message-content-"]::after{content:" (deleted)";color:#f04747;font-size:.75rem;font-weight:600;}`
        )
        .join("\n");
      BdApi.DOM.removeStyle(`${NAME}-deleted`);
      if (css) BdApi.DOM.addStyle(`${NAME}-deleted`, css);
    }, 100);
  }

  openCenter(tab = "log") {
    this.closeCenter();

    const tabs = {
      log: ["Message log", () => this.tabLog()],
      hidden: ["Hidden channels", () => this.tabHidden()],
      voice: ["Voice overview", () => this.tabVoice()]
    };

    const body = h("div", { class: "ns-body" });
    const tabBar = h("div", { class: "ns-tabs" });

    const show = (key) => {
      body.replaceChildren();
      try {
        body.append(tabs[key][1]());
      } catch (err) {
        console.error(NAME, err);
        body.append(h("div", { class: "ns-muted" }, `Something went wrong: ${err.message}`));
      }
      [...tabBar.children].forEach((b) => (b.dataset.active = b.dataset.key === key ? "1" : "0"));
    };

    for (const [key, [label]] of Object.entries(tabs)) {
      tabBar.append(h("button", { class: "ns-tab", "data-key": key, onclick: () => show(key) }, label));
    }

    const panel = h(
      "div",
      { class: "ns-panel", onclick: (e) => e.stopPropagation() },
      h("div", { class: "ns-head" }, tabBar, h("button", { class: "ns-btn", onclick: () => this.closeCenter() }, "Close")),
      body
    );
    this.overlay = h("div", { class: "ns-overlay", onclick: () => this.closeCenter() }, panel);
    document.body.append(this.overlay);

    this.escHandler = (e) => { if (e.key === "Escape") { e.stopPropagation(); this.closeCenter(); } };
    document.addEventListener("keydown", this.escHandler, true);

    show(tab);
  }

  closeCenter() {
    this.overlay?.remove();
    this.overlay = null;
    if (this.escHandler) document.removeEventListener("keydown", this.escHandler, true);
    this.escHandler = null;
  }

  tabLog() {
    const wrap = h("div");
    let filter = "all";
    const list = h("div");

    const render = () => {
      list.replaceChildren();
      const items = this.log.filter((e) => filter === "all" || e.type === filter);
      if (!items.length) {
        list.append(h("div", { class: "ns-muted" }, "Nothing logged yet. Deleted and edited messages from chats you have open will show up here."));
      }
      for (const e of items.slice(0, 200)) list.append(this.logCard(e));
    };

    const filterBtn = (label, val) => h("button", { class: "ns-btn", onclick: () => { filter = val; render(); } }, label);
    const clear = h("button", {
      class: "ns-btn ns-danger",
      onclick: () => {
        this.log = [];
        this.deletedIds.clear();
        this.scheduleDeletedCss();
        if (this.s.persistLog) BdApi.Data.save(NAME, "log", this.log);
        render();
      }
    }, "Clear log");

    wrap.append(
      h("div", { class: "ns-row" },
        filterBtn("All", "all"), filterBtn("Deleted", "delete"), filterBtn("Edited", "edit"),
        h("span", { class: "ns-muted", style: "flex:1" }, `${this.log.length} entries · ${this.s.persistLog ? "saved to disk" : "memory only (cleared on restart)"}`),
        clear
      ),
      list
    );
    render();
    return wrap;
  }

  logCard(e) {
    const loc = `${e.guildName ? e.guildName + " › " : ""}#${e.channelName || e.channelId}`;
    const card = h("div", { class: "ns-card" },
      h("div", { class: "ns-muted" }, `${e.type === "delete" ? "🗑 Deleted" : "✏️ Edited"} · ${new Date(e.at).toLocaleString()} · ${loc}`),
      h("div", { class: "ns-strong" }, e.authorName || e.authorId || "unknown", e.ghost ? h("span", { class: "ns-tag" }, "👻 pinged you") : null)
    );
    if (e.type === "delete") {
      if (e.content) card.append(h("div", { class: "ns-pre" }, e.content));
      for (const a of e.attachments || []) {
        card.append(h("div", {}, "📎 ", h("a", { href: a.url, target: "_blank", rel: "noreferrer noopener" }, a.name || a.url)));
      }
    } else {
      card.append(
        h("div", { class: "ns-muted" }, "Before"), h("div", { class: "ns-pre" }, e.before || "(empty)"),
        h("div", { class: "ns-muted" }, "After"), h("div", { class: "ns-pre" }, e.after || "(empty)")
      );
    }
    return card;
  }

  tabHidden() {
    const wrap = h("div", { class: "ns-hid" });
    const guilds = Object.values(this.GuildStore.getGuilds?.() ?? {}).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    if (!guilds.length) return h("div", { class: "ns-muted" }, "No server data available.");
    const ADMIN = 1n << 3n;
    const big = (v) => { try { return BigInt(v ?? 0); } catch { return 0n; } };
    const chansOf = (gid) => Object.values(this.ChannelStore.getMutableGuildChannelsForGuild?.(gid) ?? {});
    const hiddenOf = (gid) => chansOf(gid).filter((c) => { if (c.type === 4) return false; try { return !this.PermissionStore.can(VIEW_CHANNEL, c); } catch { return false; } });
    const iconOf = (g, size = 32) => g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.${String(g.icon).startsWith("a_") ? "gif" : "webp"}?size=${size}` : null;
    const gIcon = (g) => { const u = iconOf(g); return u ? h("img", { class: "ns-gi", src: u, alt: "" }) : h("span", { class: "ns-gi ns-gi-txt" }, String(g.name || "?").split(/\s+/).map((w) => w[0] || "").join("").slice(0, 3)); };
    const counts = new Map();
    const countOf = (g) => { if (!counts.has(g.id)) counts.set(g.id, hiddenOf(g.id).length); return counts.get(g.id); };
    const ago = (t) => {
      if (!t) return null;
      const s2 = Math.max(0, (Date.now() - t.getTime()) / 1000);
      return s2 < 3600 ? Math.round(s2 / 60) + " min ago" : s2 < 86400 ? Math.round(s2 / 3600) + " h ago" : s2 < 86400 * 60 ? Math.round(s2 / 86400) + " days ago" : s2 < 86400 * 730 ? Math.round(s2 / 2592000) + " months ago" : Math.round(s2 / 31536000) + " years ago";
    };
    const hex = (n) => (n ? "#" + Number(n).toString(16).padStart(6, "0") : null);

    let gid = this.SelectedGuildStore.getGuildId() || guilds[0].id;
    if (!guilds.some((g) => g.id === gid)) gid = guilds[0].id;
    const btn = h("button", { class: "ns-gsel", type: "button" });
    const menu = h("div", { class: "ns-gmenu" });
    const search = h("input", { class: "ns-gsearch", placeholder: "Search servers", spellcheck: "false" });
    const onlyHid = h("input", { type: "checkbox" });
    const list = h("div", { class: "ns-glist" });
    menu.append(search, h("label", { class: "ns-gonly" }, onlyHid, "Only servers with hidden channels"), list);
    const out = h("div", { class: "ns-hid-out" });
    const close = () => { menu.classList.remove("on"); document.removeEventListener("mousedown", outside, true); };
    const outside = (e) => { if (!btn.isConnected || (!menu.contains(e.target) && !btn.contains(e.target))) close(); };
    const drawBtn = () => {
      const g = guilds.find((x) => x.id === gid);
      btn.replaceChildren(gIcon(g), h("span", { class: "ns-gname" }, g.name), h("span", { class: "ns-gcount" }, countOf(g) + " hidden"), h("span", { class: "ns-chev" }));
    };
    const drawList = () => {
      const q = search.value.trim().toLowerCase();
      list.replaceChildren();
      for (const g of guilds) {
        if (q && !String(g.name).toLowerCase().includes(q)) continue;
        const n = countOf(g);
        if (onlyHid.checked && !n) continue;
        list.append(h("button", { class: "ns-gitem" + (g.id === gid ? " on" : ""), type: "button", onclick: () => { gid = g.id; close(); drawBtn(); render(); } },
          gIcon(g), h("span", { class: "ns-gname" }, g.name), n ? h("span", { class: "ns-gcount" }, String(n)) : null));
      }
      if (!list.childElementCount) list.append(h("div", { class: "ns-muted", style: "padding:10px" }, "No servers match."));
    };
    btn.addEventListener("click", () => {
      if (menu.classList.contains("on")) return close();
      menu.classList.add("on"); search.value = ""; drawList(); search.focus();
      document.addEventListener("mousedown", outside, true);
    });
    search.addEventListener("input", drawList);
    search.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } });
    onlyHid.addEventListener("change", drawList);

    const chip = (text, color, title) => h("span", { class: "ns-chip", title: title || "", style: color ? `--c:${color}` : "" }, color ? h("i", { class: "ns-dot" }) : null, text);
    const render = () => {
      out.replaceChildren();
      const all = chansOf(gid).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      if (!all.length) { out.append(h("div", { class: "ns-muted" }, "Discord hasn't sent channel data for this server yet. Open the server once, then come back.")); return; }
      const roles = this.GuildStore.getRoles?.(gid) ?? {};
      const guild = this.GuildStore.getGuild?.(gid);
      const hidden = hiddenOf(gid);
      out.append(h("div", { class: "ns-hid-sum" },
        h("b", {}, String(hidden.length)), ` hidden of ${all.filter((c) => c.type !== 4).length} channels`,
        h("span", { class: "ns-muted" }, " · names, permissions and activity only. Messages in hidden channels can't be read.")));
      if (!hidden.length) { out.append(h("div", { class: "ns-empty" }, "You can see every channel in this server.")); return; }
      const admins = Object.values(roles).filter((r) => (big(r.permissions) & ADMIN) !== 0n && r.id !== gid);
      const roleCount = new Map();
      let loaded = 0;
      try {
        for (const m of this.GuildMemberStore.getMembers?.(gid) ?? []) { loaded++; for (const r of m.roles || []) roleCount.set(r, (roleCount.get(r) || 0) + 1); }
      } catch {}
      if (loaded) out.append(h("div", { class: "ns-muted", style: "margin:-6px 2px 10px" }, `Role numbers count the ${loaded.toLocaleString()} members Discord has loaded on this PC, not the whole server.`));
      let events = [];
      try {
        const ES = this.EventStore || (this.EventStore = BdApi.Webpack.getStore("GuildScheduledEventStore"));
        events = ES?.getGuildScheduledEventsForGuild?.(gid) ?? [];
      } catch {}
      const SIS = this.StageStore || (this.StageStore = BdApi.Webpack.getStore("StageInstanceStore"));
      for (const c of hidden) {
        const parent = c.parent_id ? this.ChannelStore.getChannel(c.parent_id) : null;
        const own = Object.values(c.permissionOverwrites ?? {});
        const synced = parent && own.length && JSON.stringify(own.map((o) => [o.id, String(o.allow), String(o.deny)]).sort()) === JSON.stringify(Object.values(parent.permissionOverwrites ?? {}).map((o) => [o.id, String(o.allow), String(o.deny)]).sort());
        const ow = own.length ? own : Object.values(parent?.permissionOverwrites ?? {});
        const allowR = [], denyR = [], allowU = [];
        let everyoneDenied = false;
        for (const o of ow) {
          const isRole = o.type === 0 || o.type === "role";
          const a = (big(o.allow) & VIEW_CHANNEL) !== 0n, d = (big(o.deny) & VIEW_CHANNEL) !== 0n;
          if (isRole && o.id === gid) { if (d) everyoneDenied = true; continue; }
          if (isRole) { const r = roles[o.id]; const n2 = roleCount.get(o.id); const name = "@" + (r?.name ?? "deleted role") + (loaded && n2 ? " \u00b7 " + n2 : ""); if (a) allowR.push([name, hex(r?.color)]); else if (d) denyR.push([name, hex(r?.color)]); }
          else if (a) { const u = this.UserStore.getUser(o.id); allowU.push(u ? (u.globalName || u.username) : "user " + o.id); }
        }
        const last = c.lastMessageId ? snowflakeDate(c.lastMessageId) : null;
        const isVoice = c.type === 2 || c.type === 13;
        let inVoice = [];
        if (isVoice) {
          try {
            inVoice = Object.values(this.VoiceStateStore.getVoiceStatesForChannel?.(c.id) ?? {}).map((v) => {
              const u = this.UserStore.getUser(v.userId);
              if (!u) return null;
              const tags = [v.selfStream ? "LIVE" : "", v.selfVideo ? "camera" : "", v.selfDeaf || v.deaf ? "deafened" : v.selfMute || v.mute ? "muted" : ""].filter(Boolean);
              return (u.globalName || u.username) + (tags.length ? " (" + tags.join(", ") + ")" : "");
            }).filter(Boolean);
          } catch {}
        }
        let stageTopic = null;
        try { stageTopic = c.type === 13 ? SIS?.getStageInstanceByChannel?.(c.id)?.topic : null; } catch {}
        const evs = events.filter((ev) => (ev.channel_id ?? ev.channelId) === c.id && (ev.status === 1 || ev.status === 2));
        const pin = c.lastPinTimestamp ? new Date(c.lastPinTimestamp) : null;
        const permRows = ow.map((o) => {
          const isRole = o.type === 0 || o.type === "role";
          const who = isRole ? (o.id === gid ? "@everyone" : "@" + (roles[o.id]?.name ?? "deleted role")) : (() => { const u = this.UserStore.getUser(o.id); return u ? (u.globalName || u.username) : "user " + o.id; })();
          const al = permList(o.allow), de = permList(o.deny);
          if (!al.length && !de.length) return null;
          return h("div", { class: "ns-prow" }, h("div", { class: "ns-pwho", style: isRole && roles[o.id]?.color ? `color:${hex(roles[o.id].color)}` : "" }, who),
            al.length ? h("div", { class: "ns-pal" }, h("span", {}, "Allowed"), al.join(", ")) : null,
            de.length ? h("div", { class: "ns-pde" }, h("span", {}, "Blocked"), de.join(", ")) : null);
        }).filter(Boolean);
        const copy = h("button", { class: "ns-mini", type: "button", onclick: (e) => { navigator.clipboard.writeText(c.id).then(() => { e.target.textContent = "Copied"; setTimeout(() => { e.target.textContent = "Copy ID"; }, 1200); }).catch(() => {}); } }, "Copy ID");
        const facts = [
          last ? `Last message ${ago(last)}` : (isVoice ? null : "No messages yet"),
          pin ? `Last pin ${ago(pin)}` : null,
          c.rateLimitPerUser ? `Slowmode ${c.rateLimitPerUser}s` : null,
          c.defaultThreadRateLimitPerUser ? `Thread slowmode ${c.defaultThreadRateLimitPerUser}s` : null,
          c.defaultAutoArchiveDuration ? `Threads hide after ${c.defaultAutoArchiveDuration >= 1440 ? c.defaultAutoArchiveDuration / 1440 + " day" + (c.defaultAutoArchiveDuration > 1440 ? "s" : "") : c.defaultAutoArchiveDuration / 60 + " h"}` : null,
          isVoice && c.userLimit ? `Limit ${c.userLimit} people` : null,
          isVoice && c.bitrate ? `${Math.round(c.bitrate / 1000)} kbps` : null,
          isVoice ? `Region ${c.rtcRegion || "automatic"}` : null,
          isVoice && c.videoQualityMode === 2 ? "720p video" : null,
          `Created ${fmtDate(snowflakeDate(c.id))}`
        ].filter(Boolean);
        out.append(h("div", { class: "ns-hcard" },
          h("div", { class: "ns-htop" },
            h("span", { class: "ns-hname" }, (isVoice ? "🔊 " : "#") + c.name),
            h("span", { class: "ns-tag" }, CHANNEL_TYPES[c.type] ?? `Type ${c.type}`),
            c.nsfw ? h("span", { class: "ns-tag ns-tag-red" }, "NSFW") : null,
            h("span", { style: "flex:1" }), copy),
          parent ? h("div", { class: "ns-hsub" }, "in ", h("b", {}, parent.name), synced ? h("span", { class: "ns-muted" }, " · same permissions as the category") : own.length ? null : h("span", { class: "ns-muted" }, " · uses the category's permissions")) : null,
          c.topic ? h("div", { class: "ns-htopic" }, c.topic) : null,
          h("div", { class: "ns-hrow" }, h("span", { class: "ns-hlbl" }, "Who can see it"),
            h("div", { class: "ns-chips" },
              ...allowR.map(([n, col]) => chip(n, col)),
              ...allowU.map((n) => chip(n, null, "Given access directly")),
              ...(admins.length ? [chip(admins.length === 1 ? admins[0].name + " (admin)" : admins.length + " admin roles", "#f0b232", admins.map((r) => "@" + r.name).join(", "))] : []),
              ...(!allowR.length && !allowU.length ? [h("span", { class: "ns-muted" }, everyoneDenied ? "Nobody is given access here directly. Only admins, or roles with access set on the whole server." : "Set by server-wide role permissions, not on this channel.")] : []))),
          denyR.length ? h("div", { class: "ns-hrow" }, h("span", { class: "ns-hlbl" }, "Blocked for"), h("div", { class: "ns-chips" }, ...denyR.map(([n, col]) => chip(n, col)))) : null,
          inVoice.length ? h("div", { class: "ns-hrow" }, h("span", { class: "ns-hlbl" }, "In it now"), h("div", { class: "ns-chips" }, ...inVoice.map((n) => chip(n, "#23a55a")))) : null,
          stageTopic ? h("div", { class: "ns-hrow" }, h("span", { class: "ns-hlbl" }, "Stage topic"), h("div", { class: "ns-chips" }, chip(stageTopic, "#23a55a"))) : null,
          evs.length ? h("div", { class: "ns-hrow" }, h("span", { class: "ns-hlbl" }, "Events"), h("div", { class: "ns-chips" }, ...evs.map((ev) => chip(ev.name + " \u00b7 " + (ev.status === 2 ? "happening now" : fmtDate(new Date(ev.scheduled_start_time ?? ev.scheduledStartTime))), ev.status === 2 ? "#23a55a" : "#5865f2")))) : null,
          Array.isArray(c.availableTags) && c.availableTags.length ? h("div", { class: "ns-hrow" }, h("span", { class: "ns-hlbl" }, "Forum tags"), h("div", { class: "ns-chips" }, ...c.availableTags.slice(0, 12).map((t) => chip(t.name)))) : null,
          h("div", { class: "ns-hfacts" }, facts.join("  \u00b7  ")),
          permRows.length ? h("details", { class: "ns-perms" }, h("summary", {}, "Permission details (" + permRows.length + ")" + (own.length ? "" : " from the category")), ...permRows) : null
        ));
      }
      if (guild && guild.ownerId) {
        const o = this.UserStore.getUser(guild.ownerId);
        out.append(h("div", { class: "ns-muted", style: "margin-top:6px" }, "The server owner" + (o ? ` (${o.globalName || o.username})` : "") + " can always see every channel."));
      }
    };

    drawBtn();
    wrap.append(h("div", { class: "ns-gpick" }, btn, menu), out);
    render();
    return wrap;
  }

  tabVoice() {
    const wrap = h("div");
    let all = {};
    try { all = this.VoiceStateStore.getAllVoiceStates?.() ?? {}; } catch {}

    let any = false;
    for (const [gid, users] of Object.entries(all)) {
      const byChannel = {};
      for (const st of Object.values(users || {})) {
        if (!st?.channelId) continue;
        (byChannel[st.channelId] ??= []).push(st);
      }
      const channelIds = Object.keys(byChannel);
      if (!channelIds.length) continue;
      any = true;

      const g = this.GuildStore.getGuild(gid);
      wrap.append(h("div", { class: "ns-strong", style: "margin:10px 0 6px" }, g?.name ?? (gid === "@me" ? "Direct messages / calls" : gid)));

      for (const cid of channelIds) {
        const ch = this.ChannelStore.getChannel(cid);
        const card = h("div", { class: "ns-card" }, h("div", { class: "ns-muted" }, `🔊 ${ch?.name ?? cid} · ${byChannel[cid].length} connected`));
        for (const st of byChannel[cid]) {
          const u = this.UserStore.getUser(st.userId);
          const flags = [
            st.selfMute || st.mute ? "🔇" : "",
            st.selfDeaf || st.deaf ? "🙉" : "",
            st.selfStream ? "📺 streaming" : "",
            st.selfVideo ? "📷 camera" : ""
          ].filter(Boolean).join(" ");
          card.append(h("div", {}, `${u?.globalName ?? u?.username ?? st.userId} ${flags}`));
        }
        wrap.append(card);
      }
    }
    if (!any) wrap.append(h("div", { class: "ns-muted" }, "Your client doesn't know about anyone in a voice channel right now. (Very large servers may not report everyone.)"));
    return wrap;
  }

  copy(text) {
    try {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text);
      else DiscordNative?.clipboard?.copy?.(text);
      this.toast("Copied", "success");
    } catch {
      this.toast("Couldn't copy", "error");
    }
  }

  localUrl(v) {
    if (!v) return "";
    if (typeof v === "string" && v.startsWith("local:")) return this.localUrls[v.split(":")[1]] || "";
    return v;
  }

  async refreshLocal() {
    for (const v of [this.s.avatarUrl, this.s.backgroundUrl]) {
      if (typeof v === "string" && v.startsWith("local:")) {
        const key = v.split(":")[1];
        try { this.localUrls[key] = await BdApi.Files.getUrl(key); }
        catch (e) { console.error(NAME, "couldn't load local image", e); }
      }
    }
  }

  syncBackground(url, key) {
    const want = this.s.bgSharp !== false && !!url && SharpBackground.supported();
    const sig = want ? url : "";
    const S = NitroShield.__bg || (NitroShield.__bg = { sig: "", r: null, token: 0 });
    const amount = Math.min(100, Math.max(0, Number(this.s.bgSharpen) || 0)) / 100 * 1.4;
    const smooth = Math.min(100, Math.max(0, Number(this.s.bgSmooth) || 0)) / 100;
    const fit = { fill: 0, fit: 1, stretch: 2 }[this.s.bgFit] ?? 1;
    if (S.sig === sig) { if (S.r) { S.r.setSharp(amount); S.r.setSmooth(smooth); S.r.setFit(fit); } return; }
    S.token++;
    const token = S.token;
    S.r?.dispose();
    S.r = null;
    S.sig = sig;
    document.body.classList.remove("ns-bg-canvas");
    if (!want) return;
    (async () => {
      let blob = null;
      try { if (key && BdApi.Files?.getBlob) blob = await BdApi.Files.getBlob(key); } catch {}
      if (!blob) { const res = await fetch(url); if (!res.ok) throw new Error("HTTP " + res.status); blob = await res.blob(); }
      if (S.token !== token) return;
      const r = new SharpBackground({
        sharp: amount,
        smooth,
        fit,
        onFail: () => { if (S.r === r) { S.r = null; document.body.classList.remove("ns-bg-canvas"); } }
      });
      try { await r.start(blob); } catch (e) { r.dispose(); throw e; }
      if (S.token !== token) { r.dispose(); return; }
      S.r = r;
      document.body.classList.add("ns-bg-canvas");
    })().catch((e) => console.warn(NAME, "sharp background unavailable, using the plain background:", e && e.message ? e.message : e));
  }

  applyCss() {
    const me = this.UserStore.getCurrentUser()?.id;
    const q = (u) => u.replace(/"/g, "%22");
    const avatar = this.localUrl(this.s.avatarUrl);
    const themed = document.body.classList.contains("opx-theme-on");
    const background = themed ? "" : this.localUrl(this.s.backgroundUrl);
    const bgRaw = themed ? "" : this.s.backgroundUrl;
    const bgKey = typeof bgRaw === "string" && bgRaw.startsWith("local:") ? bgRaw.split(":")[1] : null;
    this.syncBackground(background, bgKey);
    this.measureBackground(background, bgKey);
    let css = "";

    if (avatar && me) {
      css += `img[src*="/avatars/${me}/"]{content:url("${q(avatar)}") !important;object-fit:cover;}\n`;
    }
    document.body.classList.toggle("ns-bg-on", !!background);
    if (background) this.clearSoon?.(300);
    if (background) {
      const tint = `rgba(10,11,15,${this.panelAlpha()})`;
      css += `html{background:#05060a !important;}
html body,html #app-mount{background:transparent !important;}
body.ns-bg-on::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:url("${q(background)}") center/${ { fill: "cover", fit: "contain", stretch: "100% 100%" }[this.s.bgFit] || "contain" } no-repeat;}
body.ns-bg-canvas::before{display:none !important;}
body.ns-bg-on,body.ns-bg-on .theme-dark:not(.custom-profile-theme),body.ns-bg-on .theme-darker:not(.custom-profile-theme),body.ns-bg-on .theme-midnight:not(.custom-profile-theme){
  --background-base-lowest:transparent !important;--background-base-lower:${tint} !important;--background-base-low:${tint} !important;
  --background-surface-high:${tint} !important;--background-surface-higher:${tint} !important;--background-primary:transparent !important;
  --background-secondary:${tint} !important;--background-secondary-alt:${tint} !important;--background-tertiary:transparent !important;
  --chat-background-default:transparent !important;--bg-base-primary:transparent !important;--bg-base-secondary:${tint} !important;--bg-base-tertiary:transparent !important;
  --chat-background:transparent !important;--channel-background-default:transparent !important;--panel-bg:${tint} !important;--bg-surface-raised:${tint} !important;
  --background-surface-highest:${tint} !important;--app-frame-background:transparent !important;--channeltextarea-background:${tint} !important;
  --background-mod-subtle:rgba(255,255,255,.04) !important;--background-mod-muted:rgba(255,255,255,.06) !important;}

body.ns-bg-on [data-ns-clear]{background-color:transparent !important;background-image:none !important;}
body.ns-bg-on #app-mount *:not([class*="layerContainer"] *),body.ns-bg-on #app-mount *:not([class*="layerContainer"] *)::before,body.ns-bg-on #app-mount *:not([class*="layerContainer"] *)::after{border-color:transparent !important;box-shadow:none !important;}
body.ns-bg-on :is(hr,[role="separator"],[class*="divider"]:empty){background:transparent !important;border-color:transparent !important;}
body.ns-bg-on ::-webkit-scrollbar-thumb{background:transparent !important;}
body.ns-bg-on *:hover::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2) !important;}
body.ns-bg-on [data-ns-flat]{background:transparent !important;box-shadow:none !important;border-color:transparent !important;backdrop-filter:none !important;}
body.ns-bg-on [data-ns-callbg],body.ns-bg-on [data-ns-callbg]::before,body.ns-bg-on [data-ns-callbg]::after{background:transparent !important;background-color:transparent !important;background-image:none !important;box-shadow:none !important;}
body.ns-bg-on [data-ns-callhide]{opacity:0 !important;}
body.ns-bg-on :is([class*="callContainer"],[class*="voiceCallWrapper"],[class*="privateChannelCall"],[class*="callWrapper"],[class*="callBody"],[class*="callHeader"],[class*="videoGrid"],[class*="participantsGrid"],[class*="voiceChannelEffects"],[class*="fullScreenLayers"],[class*="noChat"]){background:transparent !important;background-color:transparent !important;background-image:none !important;}
body.ns-bg-on :is([class*="callContainer"],[class*="voiceCallWrapper"],[class*="privateChannelCall"]) :is([class*="gradientTop"],[class*="gradientBottom"],[class*="gradientContainer"]){background:none !important;opacity:0 !important;}
`;
    }
    {
      const amt = (v, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : d; };
      const shadows = [];
      if (background && this.s.readOutline !== false) {
        const k = amt(this.s.readOutlineAmt, 60) / 100;
        if (k > 0) {
          const lightHalo = this.s.textColorOn && /^#[0-9a-f]{6}$/i.test(String(this.s.textColor)) && this.hexLuma(this.s.textColor) < 0.08;
          const c = `${lightHalo ? "rgba(255,255,255," : "rgba(0,0,0,"}${Math.min(1, 0.4 + 0.75 * k).toFixed(2)})`;
          shadows.push(`0 0.5px 2.5px ${c}`);
        }
      }
      const g = this.s.readGlow !== false && !themed && background ? amt(this.s.readGlowAmt, 30) : 0;
      if (g > 0) {
        const r = (3 + g * 0.12).toFixed(1), pct = Math.round(35 + g * 0.45);
        const plain = [...shadows, `0 0 ${r}px currentColor`].join(",");
        const mixed = [...shadows, `0 0 ${r}px color-mix(in srgb, currentColor ${pct}%, transparent)`].join(",");
        css += `#app-mount *{text-shadow:${plain};text-shadow:${mixed};}\n`;
      } else if (shadows.length) {
        css += `#app-mount *{text-shadow:${shadows.join(",")};}\n`;
      }
    }
    this.shadowOn = /#app-mount \*\{text-shadow/.test(css);
    css += `body [data-ns-noshadow],body :is(.theme-light,.custom-profile-theme) *{text-shadow:none !important;}\n`;
    if (this.s.hideUpsells) {
      css += `[class*="premiumPromo"],[class*="nitroUpsell"],[class*="upsell"]{display:none !important;}\n`;
    }
    for (const p of HIDE_PARTS) {
      if (this.s.hideParts?.[p.key]) css += `:is(${p.sel}){display:none !important;}\n`;
    }
    css += `body.ns-blur [data-ns-mask],body.ns-blur [data-ns-mask] *:not(button):not(button *){color:transparent !important;-webkit-text-fill-color:transparent !important;text-shadow:0 0 13px rgba(255,255,255,.5) !important;user-select:none !important;}\n`;
    css += `body.ns-blur [data-ns-mask] :is(img,canvas,video,svg,[style*="background-image"],[class*="avatar"],[class*="banner"],[class*="wishlist" i]){filter:blur(16px) brightness(.35) !important;}\n`;
    css += `.ns-badge{width:22px;height:22px;margin-left:2px;object-fit:contain;vertical-align:middle;}\n`;
    css += `.ns-opx-badge,img[src*="/badge-icons/opsexcord"]{animation:ns-opx-spin 4s linear infinite;filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}img[src*="/badge-icons/opsexcord"]{content:url("${OPX_LOGO}") !important;object-fit:contain}.ns-opx-badge{margin:0 2px 0 0;cursor:default}@keyframes ns-opx-spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.ns-opx-badge,img[src*="/badge-icons/opsexcord"]{animation:none}}\n`;

    const blurSel = [
      '[class*="username_"]', '[class*="messageContent_"]', '[class*="avatar_"]',
      '[class*="channelName_"]', '[class*="guildIcon"]', '[class*="markup_"]',
      '[class*="embedWrapper"]', '[class*="imageWrapper"]'
    ].join(",");
    css += `body.ns-blur :is(${blurSel}){filter:blur(7px);transition:filter .15s;}\n`;
    css += `body.ns-blur :is(${blurSel}):hover{filter:none;}\n`;

    css += `
.ns-overlay{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;}
.ns-panel{--ns-bg:var(--background-surface-high,var(--background-secondary,#2b2d31));--ns-bg2:var(--background-base-lower,var(--background-tertiary,#1e1f22));--ns-text:var(--text-default,var(--text-normal,#dbdee1));--ns-muted:var(--text-muted,#949ba4);--ns-head:var(--header-primary,#fff);--ns-border:rgba(255,255,255,.08);
  width:min(840px,92vw);height:min(660px,86vh);display:flex;flex-direction:column;background:var(--ns-bg);color:var(--ns-text);border-radius:10px;box-shadow:0 8px 40px rgba(0,0,0,.5);font-size:14px;}
.ns-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-bottom:1px solid var(--ns-border);}
.ns-tabs{display:flex;gap:6px;flex-wrap:wrap;}
.ns-tab,.ns-btn{background:var(--ns-bg2);color:var(--ns-text);border:1px solid var(--ns-border);border-radius:6px;padding:5px 12px;cursor:pointer;font-size:13px;}
.ns-tab:hover,.ns-btn:hover{filter:brightness(1.25);}
.ns-tab[data-active="1"]{background:var(--brand-500,#5865f2);color:#fff;border-color:transparent;}
.ns-danger{color:#f04747;}
.ns-body{flex:1;overflow:auto;padding:14px;}
.ns-card{background:var(--ns-bg2);border-radius:8px;padding:10px 12px;margin-bottom:8px;display:flex;flex-direction:column;gap:3px;}
.ns-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;}
.ns-muted{color:var(--ns-muted);font-size:12px;}
.ns-strong{color:var(--ns-head);font-weight:600;}
.ns-pre{white-space:pre-wrap;word-break:break-word;}
.ns-code{background:rgba(0,0,0,.25);padding:8px;border-radius:6px;max-height:300px;overflow:auto;font-family:monospace;font-size:12px;}
.ns-tag{margin-left:8px;padding:1px 6px;border-radius:4px;background:rgba(255,255,255,.1);font-size:11px;font-weight:500;}
.ns-input{background:var(--ns-bg2);color:var(--ns-text);border:1px solid var(--ns-border);border-radius:6px;padding:6px 10px;}
.ns-panel a{color:var(--text-link,#00a8fc);}
.ns-panel{--ns-bg:#0b0b0d;--ns-bg2:#131316;--ns-text:#e4e4e7;--ns-muted:#8b8b94;--ns-head:#fff;--ns-border:#1f1f24;border:1px solid #1f1f24;border-radius:16px;box-shadow:0 30px 90px rgba(0,0,0,.75);font-family:"gg sans","Segoe UI",system-ui,sans-serif;}
.ns-panel .ns-head{padding:12px 14px;border-bottom:1px solid #1c1c21;}
.ns-panel .ns-tab,.ns-panel .ns-btn{background:#151518;border:1px solid #232328;border-radius:9px;color:#a1a1aa;font-weight:600;padding:6px 13px;}
.ns-panel .ns-tab:hover,.ns-panel .ns-btn:hover{filter:none;color:#fff;background:#1c1c21;}
.ns-panel .ns-tab[data-active="1"]{background:#fff;color:#000;border-color:#fff;}
.ns-panel .ns-card{background:#121215;border:1px solid #1f1f24;border-radius:12px;}
.ns-panel .ns-input{background:#151518;border:1px solid #232328;border-radius:9px;color:#e4e4e7;}
.ns-panel .ns-body::-webkit-scrollbar,.ns-glist::-webkit-scrollbar{width:10px}
.ns-panel .ns-body::-webkit-scrollbar-thumb,.ns-glist::-webkit-scrollbar-thumb{background:#2a2a30;border-radius:10px;border:3px solid #0b0b0d}
.ns-gpick{position:relative;margin-bottom:12px;}
.ns-gsel{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;background:#131316;border:1px solid #232328;cursor:pointer;color:#fff;font-weight:600;}
.ns-gsel:hover{border-color:#34343c;}
.ns-gi{width:28px;height:28px;border-radius:9px;flex:none;object-fit:cover;background:#1f1f24;}
.ns-gi-txt{display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#d4d4d8;}
.ns-gname{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ns-gcount{font-size:11.5px;font-weight:700;color:#d4d4d8;background:#232328;border-radius:99px;padding:2px 8px;flex:none;}
.ns-chev{width:8px;height:8px;border-right:2px solid #8b8b94;border-bottom:2px solid #8b8b94;transform:rotate(45deg) translateY(-3px);flex:none;margin:0 4px;}
.ns-gmenu{display:none;position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:5;background:#0f0f12;border:1px solid #26262c;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.7);padding:8px;}
.ns-gmenu.on{display:block;animation:ns-gm-in .12s ease-out;}
@keyframes ns-gm-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.ns-gsearch{box-sizing:border-box;width:100%;background:#151518;border:1px solid #26262c;border-radius:10px;padding:9px 12px;color:#fff;font:inherit;outline:none;}
.ns-gsearch:focus{border-color:#fff;}
.ns-gonly{display:flex;align-items:center;gap:8px;color:#a1a1aa;font-size:12.5px;padding:8px 4px 6px;cursor:pointer;}
.ns-gonly input{accent-color:#fff;}
.ns-glist{max-height:320px;overflow:auto;display:flex;flex-direction:column;gap:2px;}
.ns-gitem{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:9px;cursor:pointer;color:#d4d4d8;font-weight:500;}
.ns-gitem:hover{background:#1a1a1f;color:#fff;}
.ns-gitem.on{background:#232328;color:#fff;}
.ns-hid-sum{color:#d4d4d8;margin:2px 2px 12px;font-size:13.5px;}
.ns-hid-sum b{color:#fff;}
.ns-empty{padding:30px;text-align:center;color:#8b8b94;}
.ns-hcard{background:#121215;border:1px solid #1f1f24;border-radius:14px;padding:12px 14px;margin-bottom:10px;display:flex;flex-direction:column;gap:7px;}
.ns-htop{display:flex;align-items:center;gap:6px;}
.ns-hname{color:#fff;font-weight:700;font-size:15px;}
.ns-panel .ns-tag{margin-left:2px;background:#232328;color:#d4d4d8;border-radius:6px;padding:2px 7px;font-weight:600;}
.ns-tag-red{background:rgba(242,63,67,.18) !important;color:#ff8a8c !important;}
.ns-mini{all:unset;cursor:pointer;font-size:12px;font-weight:600;color:#a1a1aa;padding:4px 9px;border-radius:7px;background:#18181c;border:1px solid #26262c;}
.ns-mini:hover{color:#fff;border-color:#3a3a42;}
.ns-hsub{color:#a1a1aa;font-size:12.5px;}
.ns-hsub b{color:#e4e4e7;font-weight:600;}
.ns-htopic{color:#c4c4cc;font-size:13px;background:#0e0e11;border-radius:9px;padding:7px 10px;white-space:pre-wrap;word-break:break-word;}
.ns-hrow{display:flex;gap:10px;align-items:flex-start;}
.ns-hlbl{flex:none;width:104px;color:#71717a;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding-top:5px;}
.ns-chips{display:flex;flex-wrap:wrap;gap:5px;align-items:center;}
.ns-chip{display:inline-flex;align-items:center;gap:6px;background:#18181c;border:1px solid #26262c;border-radius:99px;padding:3px 10px;font-size:12.5px;color:#e4e4e7;font-weight:500;}
.ns-dot{width:8px;height:8px;border-radius:50%;background:var(--c,#8b8b94);flex:none;}
.ns-hfacts{color:#71717a;font-size:12px;}
.ns-perms{border-top:1px solid #1c1c21;padding-top:7px;}
.ns-perms summary{cursor:pointer;color:#a1a1aa;font-size:12.5px;font-weight:600;list-style:none;user-select:none;}
.ns-perms summary::-webkit-details-marker{display:none;}
.ns-perms summary::before{content:"";display:inline-block;width:6px;height:6px;border-right:2px solid #8b8b94;border-bottom:2px solid #8b8b94;transform:rotate(-45deg);margin:0 9px 1px 2px;transition:transform .12s;}
.ns-perms[open] summary::before{transform:rotate(45deg);}
.ns-perms summary:hover{color:#fff;}
.ns-prow{margin-top:8px;padding:8px 10px;border-radius:9px;background:#0e0e11;display:flex;flex-direction:column;gap:3px;font-size:12.5px;}
.ns-pwho{font-weight:700;color:#e4e4e7;}
.ns-pal,.ns-pde{color:#c4c4cc;line-height:1.45;}
.ns-pal span,.ns-pde span{display:inline-block;width:62px;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;}
.ns-pal span{color:#3ddc84;}.ns-pde span{color:#ff6b70;}
`;

    BdApi.DOM.removeStyle(NAME);
    BdApi.DOM.addStyle(NAME, css);
    this.updateBlur();
  }

  applyTextColor() {
    const id = `${NAME}-textcolor`;
    BdApi.DOM.removeStyle(id);
    const hex = String(this.s.textColor || "");
    if (document.body.classList.contains("opx-theme-on")) return;
    if (!this.s.textColorOn || !/^#[0-9a-f]{6}$/i.test(hex)) return;
    const n = parseInt(hex.slice(1), 16);
    const rgb = `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
    const dim = this.s.textColorDim ? `rgba(${rgb},.62)` : hex;
    const faint = this.s.textColorDim ? `rgba(${rgb},.42)` : hex;
    let css = "";
    if (this.s.textColorTarget !== "chat") {
      css += `body,body :is(.theme-dark,.theme-darker,.theme-midnight){` +
        `--text-default:${hex} !important;--text-normal:${hex} !important;--text-strong:${hex} !important;--header-primary:${hex} !important;` +
        `--text-muted:${dim} !important;--text-secondary:${dim} !important;--header-secondary:${dim} !important;--channels-default:${dim} !important;--text-subtle:${faint} !important;` +
        `--interactive-text-default:${hex} !important;--interactive-text-hover:${hex} !important;--interactive-text-active:${hex} !important;` +
        `--interactive-normal:${hex} !important;--interactive-hover:${hex} !important;--interactive-active:${hex} !important;--interactive-muted:${dim} !important;}\n`;
      css += `body :is(${HOVER_SEL}),body :is(${HOVER_SEL}) *:not(svg):not(path){color:${hex} !important;-webkit-text-fill-color:${hex} !important;text-shadow:none !important;}\n`;
    }
    css += `body:not(.ns-blur) :is([id^="message-content-"],[class*="markup_"],[class*="messageContent_"]):not(:is(.theme-light,.custom-profile-theme) *){color:${hex} !important;}\n`;
    BdApi.DOM.addStyle(id, css);
  }

  async measureBackground(url, key) {
    if (!url) { this.bgLuma = null; this.bgLumaSig = ""; return; }
    if (this.bgLumaSig === url) return;
    this.bgLumaSig = url;
    try {
      let blob = null;
      try { if (key && BdApi.Files?.getBlob) blob = await BdApi.Files.getBlob(key); } catch {}
      if (!blob) blob = await (await fetch(url)).blob();
      const bmp = await createImageBitmap(blob);
      const c = new OffscreenCanvas(32, 32);
      const g = c.getContext("2d");
      g.drawImage(bmp, 0, 0, 32, 32);
      bmp.close?.();
      const d = g.getImageData(0, 0, 32, 32).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (this.bgLumaSig !== url) return;
      this.bgLuma = sum / (1024 * 255);
      this.applyCss();
    } catch (e) { console.warn(NAME, "couldn't measure the background brightness:", e); }
  }

  panelAlpha() {
    const d = Math.min(100, Math.max(0, Number(this.s.panelDark) || 0));
    return (d / 100 * 0.8).toFixed(2);
  }

  hexLuma(hex) {
    const n = parseInt(String(hex).slice(1), 16);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  }

  resetKeybinds() {
    Object.assign(this.s, KEYBIND_DEFAULTS);
    this.save();
    this.pushConfig();
    this.publishKeys();
    this.toast("Keybinds reset to defaults.", "success");
  }

  extKeybinds() {
    const out = [];
    const insts = (window.NitroLoader && window.NitroLoader.instances) || [];
    const seen = new Set();
    const add = (plugin, id, inst) => {
      const k = plugin + ":" + id;
      if (seen.has(k)) return;
      seen.add(k);
      const known = EXT_KEY_LABELS[k];
      const pretty = String(id).replace(/(hot)?key$/i, "").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
      out.push({
        plugin, id, inst,
        label: known || (plugin.replace(/([a-z])([A-Z])/g, "$1 $2") + (pretty ? ": " + pretty.toLowerCase() : "")),
        get: () => {
          const live = inst && inst.s && inst.s[id];
          if (typeof live === "string") return live;
          const saved = BdApi.Data.load(plugin, "settings");
          return saved && typeof saved[id] === "string" ? saved[id] : "";
        }
      });
    };
    for (const inst of insts) {
      if (!inst || inst === this || !inst.s || typeof inst.s !== "object") continue;
      const plugin = inst.constructor && inst.constructor.name;
      if (!plugin || plugin === NAME) continue;
      for (const id of Object.keys(inst.s)) {
        if (!/(hotkey|Key)$/.test(id) || /api/i.test(id)) continue;
        const v = inst.s[id];
        if (typeof v === "string" && (v === "" || /^[\w+]+$/.test(v))) add(plugin, id, inst);
      }
    }
    return out;
  }

  setExtKeybind(plugin, id, value) {
    const ext = this.extKeybinds().find((x) => x.plugin === plugin && x.id === id);
    if (!ext) return false;
    if (value) {
      const n = accelNorm(value);
      const own = Object.keys(KEYBIND_DEFAULTS).find((k) => accelNorm(this.s[k]) === n);
      const other = this.extKeybinds().find((x) => !(x.plugin === plugin && x.id === id) && x.get() && accelNorm(x.get()) === n);
      const clash = own ? KEYBIND_LABELS[own] : other ? other.label : null;
      if (clash) { this.toast(value.replace(/Control/g, "Ctrl") + " is already used for \"" + clash + "\".", "warning"); return false; }
    }
    if (ext.inst && ext.inst.s) {
      ext.inst.s[id] = value;
      if (typeof ext.inst.save === "function") ext.inst.save();
      else BdApi.Data.save(plugin, "settings", ext.inst.s);
    } else {
      BdApi.Data.save(plugin, "settings", { ...(BdApi.Data.load(plugin, "settings") || {}), [id]: value });
    }
    return true;
  }

  publishKeys() {
    const get = (id) => (this.s && accelValid(this.s[id]) ? this.s[id] : KEYBIND_DEFAULTS[id]);
    window.OPSEC_KEYS = {
      match: (e, id) => !!KEYBIND_DEFAULTS[id] && accelMatchEvent(e, get(id)),
      label: (id) => (KEYBIND_DEFAULTS[id] ? get(id).replace(/^Control/i, "Ctrl").replace(/\+Control/gi, "+Ctrl") : ""),
      accel: get
    };
  }

  addHotkeys() {
    this.publishKeys();
    const onKey = (e) => {
      if (!e.ctrlKey && !e.altKey && !e.metaKey && !/^F\d/.test(e.key || "")) return;
      if (accelMatchEvent(e, this.s.blurKey)) {
        e.preventDefault();
        this.s.blurMode = !this.s.blurMode;
        this.save();
        this.updateBlur();
      } else if (accelMatchEvent(e, this.s.centerKey)) {
        e.preventDefault();
        this.overlay ? this.closeCenter() : this.openCenter("log");
      }
    };
    document.addEventListener("keydown", onKey, true);
    this.listeners.push(["keydown", onKey]);
  }

  updateBlur() {
    const auto = this.autoBlur && this.autoBlur.size > 0;
    document.body.classList.toggle("ns-blur", !!this.s.blurMode || !!auto);
  }

  setAutoBlur(reason, on) {
    if (!this.autoBlur) this.autoBlur = new Set();
    if (on) this.autoBlur.add(reason); else this.autoBlur.delete(reason);
    this.updateBlur();
  }

  patchNotifications() {
    const Orig = window.Notification;
    if (!Orig || window.__nsNotifOrig) return;
    const self = this;
    window.__nsNotifOrig = Orig;
    window.Notification = new Proxy(Orig, {
      construct(target, args) {
        if (self.s.redactNotifications) {
          const opts = Object.assign({}, args[1] || {});
          args = ["OpsexCord", Object.assign(opts, { body: "New message", icon: undefined, image: undefined, badge: undefined })];
        }
        return Reflect.construct(target, args);
      }
    });
  }

  restoreNotifications() {
    if (window.__nsNotifOrig) {
      window.Notification = window.__nsNotifOrig;
      delete window.__nsNotifOrig;
    }
  }

  get bridge() { return window.OPSEC; }

  pushConfig() {
    const b = this.bridge;
    if (!b) return Promise.resolve(null);
    const s = this.s;
    return b.setConfig({
      panicEnabled: s.panicEnabled, panicKey: s.panicKey, lockKey: s.lockKey, linkKey: s.linkKey, panicHide: s.panicHide, panicQuit: s.panicQuit,
      contentProtection: s.contentProtection, watchdog: s.watchdog, watchdogMB: s.watchdogMB
    }).then((res) => {
      if (res && res.panicKeyOk === false) this.toast("Panic hotkey couldn't be registered (invalid format or already used by another app).", "warning");
      return res;
    }).catch(() => null);
  }

  reportState() {
    try {
      const inCall = !!this.SelectedChannelStore?.getVoiceChannelId?.();
      this.bridge?.setState({ inCall, sharing: !!this.sharing });
    } catch {}
  }

  muteMic() {
    try {
      const store = BdApi.Webpack.getStore("MediaEngineStore");
      const actions = BdApi.Webpack.getByKeys("toggleSelfMute");
      if (store && actions && !store.isSelfMute()) actions.toggleSelfMute();
    } catch (err) { console.warn(NAME, "couldn't mute mic:", err); }
  }

  doPanic() {
    this.s.blurMode = true;
    this.save();
    this.updateBlur();
    if (this.s.panicMute) this.muteMic();
  }

  startPrivacy() {
    this.autoBlur = new Set();
    this.privacyCleanup = [];
    const on = (target, type, fn, opts) => {
      target.addEventListener(type, fn, opts);
      this.privacyCleanup.push(() => target.removeEventListener(type, fn, opts));
    };

    this.pushConfig();
    this.bridge?.onPanic(() => this.doPanic());

    on(window, "blur", () => { if (this.s.autoBlurUnfocus) this.setAutoBlur("unfocus", true); });
    on(window, "focus", () => this.setAutoBlur("unfocus", false));

    let last = Date.now();
    const bump = () => { last = Date.now(); if (this.autoBlur.has("idle")) this.setAutoBlur("idle", false); };
    for (const t of ["mousemove", "mousedown", "keydown", "wheel", "touchstart"]) on(document, t, bump, { capture: true, passive: true });
    const idleTimer = setInterval(() => {
      const m = this.s.autoBlurIdleMin;
      if (m > 0 && Date.now() - last > m * 60000) this.setAutoBlur("idle", true);
    }, 10000);
    this.privacyCleanup.push(() => clearInterval(idleTimer));

    const onShare = (e) => {
      this.sharing = !!(e.detail && e.detail.active);
      this.setAutoBlur("share", this.sharing && !!this.s.autoBlurShare);
      this.reportState();
    };
    on(window, "opsec-share", onShare);
    if (window.__nsSharing) onShare({ detail: { active: true } });

    this.reportState();
    const stateTimer = setInterval(() => this.reportState(), 10000);
    this.privacyCleanup.push(() => clearInterval(stateTimer));
  }

  stopPrivacy() {
    for (const fn of this.privacyCleanup || []) { try { fn(); } catch {} }
    this.privacyCleanup = [];
    this.bridge?.onPanic(null);
    this.restoreNotifications();
  }

  onPrivacyChange(key) {
    if (["panicEnabled", "panicKey", "lockKey", "linkKey", "panicHide", "panicQuit", "contentProtection", "watchdog", "watchdogMB"].includes(key)) this.pushConfig();
    if (key === "blurMode") this.updateBlur();
    if (key === "autoBlurShare") this.setAutoBlur("share", this.sharing && !!this.s.autoBlurShare);
    if (key === "autoBlurUnfocus" && !this.s.autoBlurUnfocus) this.setAutoBlur("unfocus", false);
    if (key === "autoBlurIdleMin" && !(this.s.autoBlurIdleMin > 0)) this.setAutoBlur("idle", false);
  }

  parseBadges() {
    const presets = PRESET_BADGES
      .filter((b) => this.s.badgePresets?.[b.key])
      .map((b) => ({ title: b.name, icon: BADGE_CDN + b.hash + ".png" }));

    const custom = String(this.s.badges || "")
      .split(/\s*;\s*|\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [title, icon] = l.split("|").map((x) => x.trim());
        return { title, icon };
      })
      .filter((b) => b.icon);

    const seen = new Set();
    return [...presets, ...custom].filter((b) => !seen.has(b.icon) && seen.add(b.icon));
  }

  checkFill(el, force) {
    if (!el || el.nodeType !== 1) return;
    if (!this.shadowOn) return;
    if (document.body.classList.contains("ns-blur")) return;
    const seen = this.fillSeen || (this.fillSeen = new WeakSet());
    if (!force && seen.has(el)) return;
    seen.add(el);
    const cs = getComputedStyle(el);
    const clear = (c) => c === "rgba(0, 0, 0, 0)" || c === "transparent";
    el.toggleAttribute("data-ns-noshadow", clear(cs.webkitTextFillColor) || clear(cs.color) || cs.backgroundClip === "text" || cs.webkitBackgroundClip === "text");
  }

  recheckHover(root) {
    if (!root || !root.querySelectorAll) return;
    let n = 0;
    for (const el of root.querySelectorAll("span,div,h1,h2,h3,a,strong")) {
      if (n >= 150) break;
      const own = [...el.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim() && c.nodeValue.length <= 60);
      if (!own) continue;
      n++;
      this.checkFill(el, true);
    }
  }

  startHoverCheck() {
    let last = null;
    const onOver = (e) => {
      if (!this.shadowOn) return;
      const t = e.target;
      if (!t || !t.closest) return;
      const root = t.closest('[id^="chat-messages-"]') || t.closest("section") || t.closest("li");
      if (!root || root === last) return;
      last = root;
      const run = () => { try { this.recheckHover(root); } catch (err) { console.error(NAME, "hover check failed", err); } };
      requestAnimationFrame(run);
      setTimeout(run, 150);
      setTimeout(run, 450);
    };
    const onLeave = () => { last = null; };
    document.addEventListener("mouseover", onOver, true);
    document.addEventListener("mouseleave", onLeave, true);
    this.listeners.push(["mouseover", onOver], ["mouseleave", onLeave]);
  }

  tagLandmarks(scope = document.body) {
    if (!scope) return;
    const tag = (el, ...attrs) => { for (const a of attrs) if (!el.hasAttribute(a)) el.setAttribute(a, ""); };
    const w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const panelHits = [], introHits = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n.nodeValue;
      if (!t || t.length > 120) continue;
      this.checkFill(n.parentElement);
      const v = t.trim();
      if (v === "View Full Profile" || v === "Member Since") panelHits.push(n.parentElement);
      else if (v.includes("beginning of your direct message history")) introHits.push(n.parentElement);
    }

    for (const start of panelHits) {
      let el = start, found = null;
      while (el && el !== document.body) {
        const r = el.getBoundingClientRect();
        if (r.width > 480) break;
        if (r.width >= 250 && r.height >= window.innerHeight * 0.5) found = el;
        el = el.parentElement;
      }
      if (found) tag(found, "data-ns-panel", "data-ns-mask");
    }

    for (const start of introHits) {
      let el = start, depth = 0;
      while (el.parentElement && el.parentElement !== document.body && depth++ < 8) {
        const p = el.parentElement;
        if (p.querySelector('[id^="chat-messages-"],[data-list-id="chat-messages"],[role="textbox"],textarea,form')) break;
        el = p;
      }
      tag(el, "data-ns-mask");
    }

    if (scope === document.body) this.tagAccountArea();
  }

  clearCheck(el) {
    if (el.nodeType !== 1 || el.hasAttribute("data-ns-clear")) return;
    if (!/^(DIV|SECTION|NAV|ASIDE|MAIN|HEADER|UL|OL|FORM)$/.test(el.tagName)) return;
    if (!el.closest("#app-mount")) return;
    const callArea = /call/i.test(el.className && el.className.baseVal === undefined ? el.className : "");
    if (!callArea && el.closest('[class*="layerContainer"],[role="dialog"],[class*="popout"],[class*="modal"],[class*="tooltip"],[class*="menu"],[id^="popout"]')) return;
    const r = el.getBoundingClientRect();
    const column = r.width >= 48 && r.width < 200 && r.height >= window.innerHeight * 0.5;
    if (!column && (r.width < 200 || r.height < 36)) return;
    if (!column && r.width < 600 && r.width * r.height < 40000) return;
    const cs = getComputedStyle(el);
    const img = cs.backgroundImage;
    if (img !== "none") {
      if (img.includes("url(") || !img.includes("gradient")) return;
      el.setAttribute("data-ns-clear", "");
      return;
    }
    const parts = this.rgba(cs.backgroundColor);
    if (!parts) return;
    const alpha = parts[3];
    if (alpha < (column ? 0.05 : 0.9)) {
      const dark = parts[0] < 60 && parts[1] < 60 && parts[2] < 60;
      if (!dark || alpha < 0.03 || !el.closest('main[class*="chatContent"], [class*="messagesWrapper"], [data-list-id="chat-messages"]')) return;
      if (el.closest('form, [class*="embed"], [class*="code"], [class*="attachment"], [class*="reaction"], [class*="poll"], [class*="spoiler"], [class*="mention"], [class*="voiceMessage"], [class*="file"], [class*="searchResult"], [class*="newMessagesBar"], [class*="jumpToPresent"], [class*="typing"], [role="button"], button')) return;
      if (el.querySelector('[role="textbox"]') || el.matches('li[id^="chat-messages-"], [class*="message_"], [class*="messageListItem"]')) return;
    }
    el.setAttribute("data-ns-clear", "");
  }

  rgba(str) {
    const cache = this.rgbaCache || (this.rgbaCache = new Map());
    let v = cache.get(str);
    if (v !== undefined) return v;
    const m = /^rgba?\(([^)]+)\)$/.exec(str);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      v = [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    } else {
      const c = this.rgbaCtx || (this.rgbaCtx = document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
      c.clearRect(0, 0, 1, 1);
      c.fillStyle = "rgba(0,0,0,0)";
      c.fillStyle = str;
      c.fillRect(0, 0, 1, 1);
      const d = c.getImageData(0, 0, 1, 1).data;
      v = d[3] ? [Math.round(d[0] * 255 / d[3]), Math.round(d[1] * 255 / d[3]), Math.round(d[2] * 255 / d[3]), d[3] / 255] : [0, 0, 0, 0];
    }
    if (cache.size > 500) cache.clear();
    cache.set(str, v);
    return v;
  }

  clearOpaque() {
    const root = document.getElementById("app-mount");
    if (!root || !document.body.classList.contains("ns-bg-on")) return;
    for (const el of root.querySelectorAll("div,section,nav,aside,main,header,ul,ol,form")) this.clearCheck(el);
    this.clearCallArea();
  }

  clearCallArea() {
    const root = document.getElementById("app-mount");
    if (!root) return;
    const alphaOf = (cs) => { const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/); return m ? (m[1].split(",").map(Number)[3] ?? 1) : 0; };
    const solid = (el) => { const cs = getComputedStyle(el); return alphaOf(cs) > 0.3 || (cs.backgroundImage !== "none" && !cs.backgroundImage.includes("url(")); };
    const pseudoSolid = (el) => ["::before", "::after"].some((p) => { const cs = getComputedStyle(el, p); return cs.content !== "none" && (alphaOf(cs) > 0.3 || cs.backgroundImage !== "none"); });
    const hangups = [...root.querySelectorAll('[aria-label="Disconnect"],[aria-label="Leave Call"],[aria-label="Hang Up"],[aria-label="End Call"],[aria-label="Leave call"]')]
      .filter((b) => !b.closest('[class*="panels_"],[class*="sidebar_"]') && b.getBoundingClientRect().width > 0);
    const found = [];
    for (const btn of hangups) {
      const br = btn.getBoundingClientRect();
      let col = btn.parentElement;
      while (col && col !== root && !col.querySelector('[data-list-id="chat-messages"]')) col = col.parentElement;
      if (!col || col === root) continue;
      const cr = col.getBoundingClientRect();
      const ys = [Math.max(cr.top + 12, br.top - 60), br.top + br.height / 2, Math.max(cr.top + 8, br.top - 110)];
      const xs = [cr.left + 24, cr.right - 24, cr.left + cr.width * 0.25];
      for (const y of ys) for (const x of xs) {
        for (const el of document.elementsFromPoint(x, y)) {
          if (el === col || el.contains(col) || el === document.body || el === document.documentElement) break;
          if (el.closest('[class*="layerContainer"]')) continue;
          if (el.hasAttribute("data-ns-callbg") || el.hasAttribute("data-ns-callhide")) continue;
          const r = el.getBoundingClientRect();
          if (/^(CANVAS|VIDEO)$/.test(el.tagName)) {
            if (r.width > cr.width * 0.8 && !(el.tagName === "VIDEO" && el.srcObject)) { el.setAttribute("data-ns-callhide", ""); found.push(el); }
            continue;
          }
          if (solid(el) || pseudoSolid(el)) { el.setAttribute("data-ns-callbg", ""); found.push(el); }
        }
      }
      for (let el = btn.parentElement; el && el !== col; el = el.parentElement) {
        if (!el.hasAttribute("data-ns-callbg") && (solid(el) || pseudoSolid(el))) { el.setAttribute("data-ns-callbg", ""); found.push(el); }
      }
      if ((solid(col) || pseudoSolid(col)) && !col.hasAttribute("data-ns-callbg")) { col.setAttribute("data-ns-callbg", ""); found.push(col); }
    }
    if (found.length) console.log(NAME, "cleared call screen layers:", found.map((e) => e.tagName.toLowerCase() + "." + String(e.className && e.className.baseVal === undefined ? e.className : "").split(" ").join(".")));
  }

  tagAccountArea() {
    const root = document.getElementById("app-mount");
    const btn = root && root.querySelector('[aria-label="User Settings"],[aria-label="Mute"],[aria-label="Unmute"],[aria-label="Deafen"],[aria-label="Undeafen"]');
    if (!btn) return;
    let el = btn.parentElement, last = null;
    while (el && el !== root) {
      const r = el.getBoundingClientRect();
      if (r.height > 100 || r.width > 420) break;
      el.setAttribute("data-ns-flat", "");
      last = el;
      el = el.parentElement;
    }
    if (!el || !last || el === root) return;
    if (el.getBoundingClientRect().height > 400 || el.querySelector('[data-list-item-id^="private-channels"]')) return;
    for (const child of el.children) {
      if (child === last) break;
      const isVoice = child.querySelector('[aria-label="Disconnect"]') || /connected/i.test(child.textContent || "");
      if (!isVoice) child.setAttribute("data-ns-quest", "");
    }
  }

  startTagObserver() {
    const run = () => { this.timers.tag = null; try { this.tagLandmarks(); } catch (e) { console.error(NAME, "tagLandmarks failed", e); } };
    const pending = new Set();
    const flush = () => {
      this.timers.tagBatch = null;
      const nodes = [...pending]; pending.clear();
      const set = new Set(nodes);
      for (const n of nodes) {
        if (!n.isConnected) continue;
        let up = n.parentElement, covered = false;
        while (up) { if (set.has(up)) { covered = true; break; } up = up.parentElement; }
        if (covered) continue;
        try { this.tagLandmarks(n); } catch (e) { console.error(NAME, "tagLandmarks failed", e); }
      }
    };
    this.tagObs = new MutationObserver((recs) => {
      for (const rec of recs) { if (rec.target.isContentEditable) continue; for (const n of rec.addedNodes) { const el = n.nodeType === 1 ? n : n.parentElement; if (el && !ownNode(el)) pending.add(el); } }
      if (pending.size > 400) { pending.clear(); if (!this.timers.tag) this.timers.tag = setTimeout(run, 400); return; }
      if (!this.timers.tagBatch) this.timers.tagBatch = setTimeout(flush, 150);
      const now = Date.now();
      if (location.pathname !== this.tagPath) { this.tagPath = location.pathname; this.tagFull = now; clearTimeout(this.timers.tag); this.timers.tag = setTimeout(run, 600); }
      else if (!this.timers.tag && now - (this.tagFull || 0) > 15000) { this.tagFull = now; this.timers.tag = setTimeout(run, 1500); }
    });
    this.tagObs.observe(document.body, { childList: true, subtree: true });
    const clear = () => { this.timers.clear = null; try { this.clearOpaque(); } catch (e) { console.error(NAME, "clearOpaque failed", e); } };
    this.clearSoon = (ms = 1200) => { if (!this.timers.clear) this.timers.clear = setTimeout(clear, ms); };
    const later = new Set();
    let lastPath = location.pathname, lastFull = 0;
    const runLater = () => {
      this.timers.clearRaf = 0;
      const list = [...later]; later.clear();
      for (const el of list) {
        if (!el.isConnected) continue;
        this.clearCheck(el);
        if (el.__nsNew) { el.__nsNew = false; for (const d of el.querySelectorAll("div,section,nav,aside,main,header,ul,ol,form")) this.clearCheck(d); }
      }
      if (location.pathname !== lastPath) { lastPath = location.pathname; lastFull = Date.now(); this.clearSoon(250); }
      else if (Date.now() - lastFull > 10000) { lastFull = Date.now(); this.clearSoon(1200); }
    };
    const queue = (el, isNew) => {
      if (later.size >= 1500) return;
      if (isNew) el.__nsNew = true;
      later.add(el);
      if (!this.timers.clearRaf) this.timers.clearRaf = requestAnimationFrame(runLater);
    };
    this.clearObs = new MutationObserver((recs) => {
      if (!document.body.classList.contains("ns-bg-on")) return;
      for (const rec of recs) {
        if (rec.type === "attributes") { if (rec.target.nodeType === 1 && !rec.target.hasAttribute("data-ns-clear")) queue(rec.target, false); continue; }
        for (const n of rec.addedNodes) if (n.nodeType === 1 && !ownNode(n)) queue(n, true);
      }
    });
    this.clearObs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
    window.addEventListener("resize", this.clearSoon);
    this.callIv = setInterval(() => { if (document.body.classList.contains("ns-bg-on")) this.clearCallArea(); }, 2000);
    run();
    this.clearSoon(300);
  }

  startBadgeObserver() {
    const SEL = '[class*="userPopout"], [class*="userProfile"], [class*="profilePanel"], [class*="profileCard"], [role="dialog"], [class*="badgeList"], [class*="userPanel"]';
    this.observer = new MutationObserver((recs) => {
      if (this.rafPending || !(this.s.badgesEnabled || this.s.opsexBadge) || !touched(recs, SEL)) return;
      this.rafPending = true;
      setTimeout(() => requestAnimationFrame(() => { this.rafPending = false; this.injectBadges(); this.injectOpsexBadges(); }), 300);
    });
    this.observer.observe(document.body, { childList: true, subtree: true });
  }

  patchProfileBadges() {
    const UPS = BdApi.Webpack.getStore("UserProfileStore");
    if (!UPS || typeof UPS.getUserProfile !== "function") { console.warn(NAME, "UserProfileStore not found, using the fallback badges"); return; }
    this.UPS = UPS;
    this.badgeCache = new WeakMap();
    BdApi.Patcher.after(NAME + "-badges", UPS, "getUserProfile", (_, args, ret) => {
      if (!ret) return ret;
      const me = this.UserStore.getCurrentUser()?.id;
      const uid = args[0];
      const opx = this.hasOpsex(uid, me);
      const presets = uid === me && this.s.badgesEnabled;
      if (!opx && !presets) return ret;
      const hit = this.badgeCache.get(ret);
      if (hit && hit.sig === this.badgeSig) return hit.out;
      const mine = presets ? PRESET_BADGES.filter((b) => this.s.badgePresets?.[b.key]).map((b) => ({ id: "opx_" + b.key, description: b.name, icon: b.hash })) : [];
      if (opx) mine.unshift({ id: "opx_opsexcord", description: "OpsexCord", icon: "opsexcord" });
      const real = (ret.badges || []).filter((b) => !String(b.id).startsWith("opx_"));
      const have = new Set(real.map((b) => b.icon));
      const out = Object.assign(Object.create(Object.getPrototypeOf(ret)), ret, { badges: [...real, ...mine.filter((b) => !have.has(b.icon))] });
      this.badgeCache.set(ret, { sig: this.badgeSig, out });
      return out;
    });
    this.badgeSig = Date.now();
    this.profileBadgesOk = true;
  }
  refreshProfileBadges() {
    this.badgeSig = Date.now();
    try { this.UPS?.emitChange?.(); } catch {}
  }
  isMyProfile(el, me) {
    for (let n = el, i = 0; n && i < 8; n = n.parentElement, i++) {
      const k = Object.keys(n).find((x) => x.startsWith("__reactFiber$"));
      for (let f = k && n[k], j = 0; f && j < 40; f = f.return, j++) {
        const p = f.memoizedProps;
        if (!p || typeof p !== "object") continue;
        const id = p.user?.id || p.userId || p.displayProfile?.userId;
        if (typeof id === "string" && /^\d{15,21}$/.test(id)) return id === me;
      }
    }
    return false;
  }

  injectBadges() {
    if (!this.s.badgesEnabled) return;
    const me = this.UserStore.getCurrentUser()?.id;
    if (!me) return;
    let badges = this.parseBadges();
    if (this.profileBadgesOk) badges = badges.filter((b) => !b.icon.startsWith(BADGE_CDN));
    if (!badges.length) return;

    document.querySelectorAll('[aria-label="User Badges"], [class*="profileBadges"], [class*="badgeList"], [class*="badges_"][role="group"]').forEach((c) => {
      if (c.querySelector("[data-ns-badge]")) return;
      const root = c.closest('[role="dialog"], [class*="userPopout"], [class*="userProfile"], [class*="profile"]') || c.parentElement?.parentElement;
      const mine = this.isMyProfile(c, me) || (root && root.querySelector(`img[src*="/avatars/${me}/"], img[src*="${me}"]`));
      if (!mine) return;
      for (const b of badges) {
        const img = document.createElement("img");
        img.className = "ns-badge";
        img.src = b.icon;
        img.title = b.title || "";
        img.setAttribute("data-ns-badge", "1");
        img.onerror = () => { img.style.display = "none"; console.warn(NAME, "badge picture didn't load:", b.title); };
        c.appendChild(img);
      }
    });
  }

  themeLib() {
    const L = window.NitroLoader;
    const t = L && L.instances && L.instances.find((i) => i && i.constructor && i.constructor.name === "ThemeLibrary");
    return t && typeof t.sb === "function" && t.sbOn && t.sbOn() ? t : null;
  }
  hasOpsex(uid, me) {
    if (!this.s.opsexBadge || !this.opxCache || typeof uid !== "string") return false;
    if (uid === me) return true;
    const h = this.opxCache.get(uid);
    if (!h || h.at < Date.now() - 10 * 60 * 1000) { this.lookupOpsex(uid); return !!(h && h.v); }
    return h.v;
  }
  async startOpsexBadges() {
    this.opxCache = new Map();
    this.opxWant = new Set();
    this.opxTries = 0;
    this.opxLogo = OPX_LOGO;
    this.opxT = setTimeout(() => this.syncOpsexShare(), 8000);
    let icons = [];
    try { icons = window.OPSEC && window.OPSEC.lockIcons ? await window.OPSEC.lockIcons() : []; } catch {}
    icons = (icons || []).filter((u) => typeof u === "string" && /^data:image\/(png|webp|jpeg|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(u));
    if (!icons.length) return;
    this.opxIcons = icons.length;
    const SEL = 'img[src*="/badge-icons/opsexcord"],img.ns-opx-badge';
    const scoped = (i) => SEL.split(",").map((x) => `html[data-opx-i="${i}"] ${x}`).join(",");
    BdApi.DOM.addStyle(NAME + "-opx",
      `${SEL}{animation:ns-opx-turn 2.4s cubic-bezier(.5,0,.25,1) infinite !important}\n` +
      `@keyframes ns-opx-turn{0%{transform:rotate(0)}72%,100%{transform:rotate(360deg)}}\n` +
      icons.map((u, i) => `${scoped(i)}{content:url("${u}") !important}`).join("\n") +
      `\n@media (prefers-reduced-motion:reduce){${SEL}{animation:none !important}}`);
    let i = 0, last = 0;
    document.documentElement.dataset.opxI = "0";
    document.removeEventListener("animationiteration", this.opxIter, true);
    this.opxIter = (e) => {
      if (e.animationName !== "ns-opx-turn") return;
      const now = performance.now();
      if (now - last < 1200) return;
      last = now;
      i = (i + 1) % icons.length;
      document.documentElement.dataset.opxI = String(i);
    };
    document.addEventListener("animationiteration", this.opxIter, true);
    this.refreshProfileBadges();
    document.querySelectorAll("[data-ns-opx]").forEach((n) => n.remove());
    this.injectOpsexBadges();
  }
  async syncOpsexShare() {
    const tl = this.themeLib(), me = this.UserStore?.getCurrentUser?.()?.id;
    if (!tl || !me) { if ((this.opxTries = (this.opxTries || 0) + 1) < 6) this.opxT = setTimeout(() => this.syncOpsexShare(), 10000); return; }
    try {
      await tl.sb(this.s.opsexBadge ? "rpc/opsex_register" : "rpc/opsex_unregister", { method: "POST", auth: true, body: { d: me } });
    } catch (e) { console.warn(NAME, "couldn't update OpsexCord badge listing", e); }
  }
  profileUserId(el) {
    for (let n = el, i = 0; n && i < 8; n = n.parentElement, i++) {
      const k = Object.keys(n).find((x) => x.startsWith("__reactFiber$"));
      for (let f = k && n[k], j = 0; f && j < 40; f = f.return, j++) {
        const p = f.memoizedProps;
        if (!p || typeof p !== "object") continue;
        const id = p.user?.id || p.userId || p.displayProfile?.userId;
        if (typeof id === "string" && /^\d{15,21}$/.test(id)) return id;
      }
    }
    return "";
  }
  lookupOpsex(id) {
    if (!this.opxWant || this.opxWant.has(id)) return;
    this.opxWant.add(id);
    if (this.opxQ) return;
    this.opxQ = setTimeout(async () => {
      this.opxQ = 0;
      const ids = [...this.opxWant].slice(0, 100);
      this.opxWant.clear();
      const tl = this.themeLib();
      if (!tl) return;
      try {
        const rows = await tl.sb("rpc/opsex_check", { method: "POST", body: { ids } });
        const yes = new Set((rows || []).map((r) => (typeof r === "string" ? r : r && (r.opsex_check || r.discord_id))));
        let changed = false;
        for (const id of ids) { const was = this.opxCache.get(id); if (!was || was.v !== yes.has(id)) changed = true; this.opxCache.set(id, { v: yes.has(id), at: Date.now() }); }
        if (changed) this.refreshProfileBadges();
        this.injectOpsexBadges();
      } catch { for (const id of ids) this.opxCache.set(id, { v: false, at: Date.now() - 9 * 60 * 1000 }); }
    }, 150);
  }
  injectOpsexBadges() {
    if (this.profileBadgesOk || !this.s.opsexBadge || !this.opxLogo || !this.opxCache) return;
    const fresh = Date.now() - 10 * 60 * 1000;
    document.querySelectorAll('[aria-label="User Badges"], [class*="profileBadges"], [class*="badgeList"], [class*="badges_"][role="group"]').forEach((c) => {
      if (c.querySelector("[data-ns-opx]")) return;
      const id = this.profileUserId(c);
      if (!id) return;
      const me = this.UserStore?.getCurrentUser?.()?.id;
      const hit = id === me ? { v: true, at: Date.now() } : this.opxCache.get(id);
      if (!hit || hit.at < fresh) return this.lookupOpsex(id);
      if (!hit.v) return;
      const img = document.createElement("img");
      img.className = "ns-badge ns-opx-badge";
      img.src = this.opxLogo;
      img.alt = "OpsexCord";
      img.title = "OpsexCord user";
      img.setAttribute("aria-label", "OpsexCord user");
      img.setAttribute("data-ns-opx", "1");
      c.prepend(img);
    });
  }

  removeBadges() {
    document.querySelectorAll("[data-ns-badge]").forEach((n) => n.remove());
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        HIDE_CATEGORY(this.s),
        {
          type: "category", id: "nitro", name: "Nitro-style features", collapsible: true, shown: true,
          settings: [
            { type: "switch", id: "fakePremium", name: "Unlock Nitro UI (client-side)", note: "Bigger text box, emoji picker, and Discord's own screen share quality options (1080p / 1440p / Source, 60 fps). Server-side checks are not changed. Restart after changing.", value: this.s.fakePremium },
            { type: "switch", id: "stickerLinks", name: "Stickers everywhere", note: "Removes the Nitro locks in the sticker picker, and sends other servers' stickers as image links. Animated vector (Lottie) stickers can't be turned into pictures. Restart after changing.", value: this.s.stickerLinks },
            { type: "switch", id: "emojiLinks", name: "Emoji everywhere", note: "Removes the Nitro locks in the emoji picker, and sends other servers' / animated emoji as image links (they show as a small picture). Restart after changing.", value: this.s.emojiLinks },
            { type: "switch", id: "splitLongMessages", name: "Long messages (up to 4000 chars)", note: "Auto-splits into multiple 2000-char messages.", value: this.s.splitLongMessages },
            { type: "switch", id: "hideUpsells", name: "Hide Nitro upsells", value: this.s.hideUpsells }
          ]
        },
        {
          type: "category", id: "uploads", name: "Big file uploads", collapsible: true, shown: false,
          settings: [
            { type: "switch", id: "compressBig", name: "Shrink big files to fit Discord's limit", note: "Videos, pictures, GIFs and audio over the threshold are compressed on your computer, then sent as normal Discord attachments everyone can watch. Videos need ffmpeg (npm install ffmpeg-static).", value: this.s.compressBig },
            { type: "switch", id: "splitLong", name: "Split long videos into parts", note: "Instead of squeezing a long video into one blurry file, it's cut into parts (up to 10) that each keep good quality, sent together in one message.", value: this.s.splitLong },
            { type: "dropdown", id: "videoQuality", name: "Video quality", note: "High: sharpest that every device plays, but slower to make. AV1: sharpest of all at the same size, but some older phones can't play it.", value: this.s.videoQuality, options: [{ label: "Balanced (faster)", value: "balanced" }, { label: "High", value: "high" }, { label: "AV1 (sharpest, newer devices)", value: "av1" }] },
            { type: "switch", id: "bigUploads", name: "Upload to external host if it can't be shrunk", note: "Files that can't be compressed (zips, or videos too long to fit) go to Catbox/Litterbox and the link is sent. Off = they're just not sent.", value: this.s.bigUploads },
            { type: "switch", id: "bigAsFiles", name: "Show them as files", note: "Big-file links show as a video player, picture, or file card with a download button (only in OpsexCord; others see the link and Discord's preview). Restart after changing.", value: this.s.bigAsFiles },
            { type: "number", id: "maxNativeMB", name: "Threshold (MB)", note: "Discord's free limit is 20 MB per file (it was 10 MB before August 2026).", value: this.s.maxNativeMB },
            {
              type: "dropdown", id: "uploadHost", name: "Host", value: this.s.uploadHost,
              options: [
                { label: "Litterbox (temporary, up to 1GB)", value: "litterbox" },
                { label: "Catbox (permanent, up to 200MB)", value: "catbox" }
              ]
            },
            {
              type: "dropdown", id: "litterboxTime", name: "Litterbox expiry", value: this.s.litterboxTime,
              options: [
                { label: "1 hour", value: "1h" },
                { label: "12 hours", value: "12h" },
                { label: "24 hours", value: "24h" },
                { label: "72 hours", value: "72h" }
              ]
            }
          ]
        },
        {
          type: "category", id: "readCat", name: "Text readability", collapsible: true, shown: true,
          settings: [
            { type: "number", id: "panelDark", name: "Panel darkness (0 to 100)", note: "How dark the panels behind the text are over your background image. 0 = fully see-through, higher = darker.", value: this.s.panelDark },
            { type: "switch", id: "readOutline", name: "Outline text on a background image", note: "A thin outline around text so it stays readable on busy or bright backgrounds. Only used when you have a background image.", value: this.s.readOutline },
            { type: "number", id: "readOutlineAmt", name: "Outline strength (0 to 100)", value: this.s.readOutlineAmt },
            { type: "switch", id: "readGlow", name: "Glow text a little", note: "Every piece of text glows softly in its own color, with or without a background image.", value: this.s.readGlow },
            { type: "number", id: "readGlowAmt", name: "Glow strength (0 to 100)", note: "30 is subtle. Above 60 text starts to look fuzzy.", value: this.s.readGlowAmt }
          ]
        },
        {
          type: "category", id: "textcolor", name: "Text color", collapsible: true, shown: false,
          settings: [
            { type: "switch", id: "textColorOn", name: "Use a custom text color", note: "Off = Discord's normal colors. Links, mentions and role-colored names keep their own colors.", value: this.s.textColorOn },
            { type: "color", id: "textColor", name: "Text color", note: "Click a dot, use the color picker, or type a hex code.", value: this.s.textColor, colors: ["#ffffff", "#e8e6ff", "#7c5cff", "#4fd1c5", "#7ee787", "#ffd166", "#ff7eb6", "#ff6b6b"] },
            {
              type: "dropdown", id: "textColorTarget", name: "Apply to", value: this.s.textColorTarget,
              options: [
                { label: "Whole app (messages, channels, menus)", value: "all" },
                { label: "Chat messages only", value: "chat" }
              ]
            },
            { type: "switch", id: "textColorDim", name: "Keep secondary text dimmer", note: "Timestamps, hints and section labels use a softer shade of your color so the layout still reads clearly.", value: this.s.textColorDim }
          ]
        },
        {
          type: "category", id: "badgeCat", name: "Client-side badges", collapsible: true, shown: false,
          settings: [
            { type: "switch", id: "badgesEnabled", name: "Show custom badges on my profile", note: "Only you see these, in OpsexCord. Discord gives out real badges itself, so other people can't see added ones.", value: this.s.badgesEnabled },
            ...PRESET_BADGES.map((b) => ({
              type: "switch", id: `badge_${b.key}`, name: b.name, value: !!this.s.badgePresets?.[b.key]
            })),
            { type: "switch", id: "opsexBadge", name: "OpsexCord badge", note: "A spinning OpsexCord badge on your profile and on everyone else who uses OpsexCord. Turn off to hide it for you and others.", value: this.s.opsexBadge },
            { type: "text", id: "badges", name: "Extra custom badges", note: "Optional. Format: Name|IconURL. Separate multiple badges with semicolons. Only you see them.", value: this.s.badges }
          ]
        },
        {
          type: "category", id: "keybinds", name: "Keybinds", collapsible: true, shown: true,
          settings: [
            ...Object.keys(KEYBIND_DEFAULTS).map((id) => ({ type: "keybind", id, name: KEYBIND_LABELS[id], value: this.s[id], live: () => this.s[id] })),
            ...this.extKeybinds().map((x) => ({ type: "keybind", id: "ext:" + x.plugin + ":" + x.id, name: x.label, value: x.get(), live: x.get })),
            ...[
              ["Settings (Ambience)", "Ctrl+Alt+S"], ["Reload Discord", "Ctrl+R"], ["Music play / pause", "Media Play/Pause key"],
              ["Music next / previous", "Media Next / Previous keys"], ["Discord quick switcher", "Ctrl+K"], ["Tetris pause / exit", "P / Esc"]
            ].map(([name, key]) => ({ type: "button", id: "kbf_" + key, name, label: key, onClick: () => {} }))
          ]
        },
        {
          type: "category", id: "privacy", name: "Privacy", collapsible: true, shown: false,
          settings: [
            { type: "switch", id: "blockTelemetry", name: "Block telemetry & crash reports", note: "Blocks Discord analytics and Sentry requests. Reload Discord (Ctrl+R) after changing.", value: this.s.blockTelemetry },
            { type: "switch", id: "hideTyping", name: "Hide my typing indicator", value: this.s.hideTyping },
            { type: "switch", id: "stripLinkTrackers", name: "Strip tracking from links I send", note: "Removes utm_*, fbclid, gclid, igshid, YouTube/Spotify \"si\", etc.", value: this.s.stripLinkTrackers },
            { type: "switch", id: "stripExif", name: "Strip image metadata before upload", note: "Removes EXIF/GPS/camera info from JPEG, PNG, WebP. JPEG/WebP are re-compressed slightly.", value: this.s.stripExif },
            { type: "switch", id: "stripMedia", name: "Strip video and audio metadata before upload", note: "Removes the GPS location, phone model and recording date that phones put in videos and voice clips. No quality loss. Needs ffmpeg (npm install ffmpeg-static).", value: this.s.stripMedia },
            { type: "switch", id: "randomizeFilenames", name: "Randomize image filenames", value: this.s.randomizeFilenames },
            { type: "switch", id: "blurMode", name: "Blur mode", note: "Blurs names, messages, avatars and images until you hover.", value: this.s.blurMode },
            { type: "switch", id: "blockReadAck", name: "Don't mark channels as read on Discord's servers", note: "Channels show as unread again after a restart and on your other devices. If unread badges act strange, switch it off.", value: this.s.blockReadAck },
            { type: "switch", id: "redactNotifications", name: "Redact notification text", note: "Shows \"OpsexCord: New message\" instead of the sender and the message.", value: this.s.redactNotifications },
            { type: "switch", id: "contentProtection", name: "Hide window from screenshots & screen capture", note: "The window shows up black in captures, including your own \"share entire screen\". Needs the updated main.js + preload.js.", value: this.s.contentProtection },
            { type: "switch", id: "panicEnabled", name: "Panic hotkey (hide + mute + blur)", note: "Works even when the window isn't focused. Press it again (or click the tray icon) to bring the window back.", value: this.s.panicEnabled },
            { type: "switch", id: "panicMute", name: "Panic: mute my mic", note: "Panic also turns blur mode on, and it stays on until you switch it off.", value: this.s.panicMute },
            { type: "switch", id: "panicHide", name: "Panic: hide window to the tray", note: "Off = just minimize it.", value: this.s.panicHide },
            { type: "switch", id: "panicQuit", name: "Panic: close the app instead", note: "Overrides hide / minimize.", value: this.s.panicQuit },
            { type: "button", id: "testPanic", name: "Test panic now", note: "Use the hotkey or the tray icon to get the window back.", label: "Test", onClick: () => (window.OPSEC ? window.OPSEC.panic() : this.doPanic()) },
            { type: "switch", id: "autoBlurUnfocus", name: "Auto-blur when the window loses focus", value: this.s.autoBlurUnfocus },
            { type: "number", id: "autoBlurIdleMin", name: "Auto-blur after being idle (minutes)", note: "0 = off. Max 240.", value: this.s.autoBlurIdleMin },
            { type: "switch", id: "autoBlurShare", name: "Auto-blur while screen sharing", note: "Turns on as a share starts and off when it ends, so viewers don't see names or avatars.", value: this.s.autoBlurShare }
          ]
        },
        {
          type: "category", id: "memory", name: "Memory", collapsible: true, shown: false,
          settings: [
            { type: "switch", id: "watchdog", name: "Memory watchdog", note: "Reloads the Discord page when it grows past the limit, but only while the window is hidden, minimized or unfocused, and never during a call or screen share. An unsent draft could be lost.", value: this.s.watchdog },
            { type: "number", id: "watchdogMB", name: "Limit (MB)", note: "Memory used by the Discord page. 500 to 8000.", value: this.s.watchdogMB },
            {
              type: "button", id: "showMemory", name: "Current memory use", note: "Shows the Discord page and the whole app.", label: "Check",
              onClick: () => {
                if (!window.OPSEC) return this.toast("Desktop bridge not loaded. Update main.js and preload.js.", "warning");
                window.OPSEC.getMemory().then((m) => m && this.memoryReport(m)).catch((e) => console.error(NAME, e));
              }
            },
            {
              type: "button", id: "trimNow", name: "Free memory now", label: "Free",
              onClick: () => {
                if (!window.OPSEC || !window.OPSEC.trimMemory) return this.toast("Update main.js and preload.js first.", "warning");
                window.OPSEC.trimMemory();
                setTimeout(() => window.OPSEC.getMemory().then((m) => m && this.memoryReport(m)).catch(() => {}), 2500);
              }
            },
            { type: "button", id: "reloadNow", name: "Reload Discord now", label: "Reload", onClick: () => (window.OPSEC ? window.OPSEC.reload() : location.reload()) }
          ]
        },
        {
          type: "category", id: "inspector", name: "Message logger", collapsible: true, shown: true,
          settings: [
            { type: "switch", id: "logDeleted", name: "Keep deleted messages", note: "Deleted messages you had loaded stay visible (marked red) and are saved to the log.", value: this.s.logDeleted },
            { type: "switch", id: "logEdits", name: "Log message edits", value: this.s.logEdits },
            { type: "switch", id: "ignoreSelf", name: "Ignore my own messages", value: this.s.ignoreSelf },
            { type: "switch", id: "ignoreBots", name: "Ignore bot messages", value: this.s.ignoreBots },
            { type: "switch", id: "ghostPingAlerts", name: "Ghost ping alerts", note: "Shows a notice when someone pings you and deletes the message.", value: this.s.ghostPingAlerts },
            { type: "switch", id: "persistLog", name: "Save log to disk", note: "Off by default. When on, logged messages are stored as plain text in your BetterDiscord data folder.", value: this.s.persistLog },
            { type: "number", id: "maxLogEntries", name: "Max log entries", value: this.s.maxLogEntries }
          ]
        }
      ],
      onChange: (_, id, value) => {
        if (id.startsWith("ext:")) {
          const [, plugin, key] = id.split(":");
          if (!this.setExtKeybind(plugin, key, String(value || "").trim())) window.dispatchEvent(new CustomEvent("opsex-keys-changed"));
          return;
        }
        if (id.startsWith("hide_")) {
          this.s.hideParts = { ...this.s.hideParts, [id.slice(5)]: value };
          this.save();
          this.tagLandmarks();
          this.applyCss();
          return;
        }
        if (id.startsWith("badge_")) {
          this.s.badgePresets = { ...this.s.badgePresets, [id.slice(6)]: value };
          this.save();
          this.refreshProfileBadges();
          this.removeBadges();
          this.injectBadges();
          return;
        }
        if (id.startsWith("read")) {
          if (id.endsWith("Amt")) value = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
          this.s[id] = value;
          this.save();
          this.applyCss();
          return;
        }
        if (id.startsWith("textColor")) {
          if (id === "textColor" && !/^#[0-9a-f]{6}$/i.test(String(value))) return;
          this.s[id] = value;
          this.save();
          this.applyTextColor();
          return;
        }
        if (id === "bgSharpen" || id === "bgSmooth" || id === "panelDark") value = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
        if (id === "autoBlurIdleMin") value = Math.min(240, Math.max(0, Math.round(value)));
        if (id === "watchdogMB") value = Math.min(8000, Math.max(500, Math.round(value)));
        if (KEYBIND_DEFAULTS[id]) {
          value = String(value).trim();
          const revert = () => window.dispatchEvent(new CustomEvent("opsex-keys-changed"));
          if (!accelValid(value)) { if (value) this.toast("That key can't be used for this one. Try Ctrl/Alt + a letter, number or F-key.", "warning"); revert(); return; }
          const n = accelNorm(value);
          const own = Object.keys(KEYBIND_DEFAULTS).find((k) => k !== id && accelNorm(this.s[k]) === n);
          const ext = !own && this.extKeybinds().find((x) => x.get() && accelNorm(x.get()) === n);
          const clash = own ? KEYBIND_LABELS[own] : ext ? ext.label : null;
          if (clash) { this.toast(value.replace(/Control/g, "Ctrl") + " is already used for \"" + clash + "\".", "warning"); revert(); return; }
        }
        this.s[id] = value;
        this.save();
        if (KEYBIND_DEFAULTS[id]) this.publishKeys();
        this.onPrivacyChange(id);
        if (id === "avatarUrl" || id === "backgroundUrl") this.refreshLocal().then(() => this.applyCss());
        else if (["hideUpsells", "blurMode", "bgFit", "bgSharp", "bgSmooth", "bgSharpen", "panelDark"].includes(id)) this.applyCss();
        if (id === "opsexBadge") { this.syncOpsexShare(); this.refreshProfileBadges(); document.querySelectorAll("[data-ns-opx]").forEach((n) => n.remove()); this.injectOpsexBadges(); }
        if (id === "badges" || id === "badgesEnabled") {
          this.refreshProfileBadges();
          this.removeBadges();
          this.injectBadges();
        }
        if (id === "persistLog") {
          if (value) BdApi.Data.save(NAME, "log", this.log);
          else BdApi.Data.delete(NAME, "log");
        }
      }
    });
  }
};