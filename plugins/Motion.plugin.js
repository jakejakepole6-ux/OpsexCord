/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "Motion";
const DEFAULTS = { level: "full", speed: "fast" };
const SPEED = { instant: 0.35, fast: 0.6, normal: 1, relaxed: 1.35 };

const css = (s) => {
  const k = s.level === "off" ? 0 : SPEED[s.speed] || 1;
  const full = s.level === "full";
  return `
@layer opx-motion {
  :root{--opx-motion-speed:${k};--opx-ease:cubic-bezier(.2,.9,.25,1);--opx-ease-spring:cubic-bezier(.34,1.45,.64,1);--opx-ease-out:cubic-bezier(.16,1,.3,1)}

  @keyframes opx-m-pop{from{opacity:0;scale:.96;translate:0 4px}to{opacity:1;scale:1;translate:0 0}}
  @keyframes opx-m-tip{from{opacity:0;translate:0 3px}to{opacity:1;translate:0 0}}
  @keyframes opx-m-fade{from{opacity:0}to{opacity:1}}
  @keyframes opx-m-rise{from{opacity:0;translate:0 10px}to{opacity:1;translate:0 0}}
  @keyframes opx-m-slide{from{opacity:0;translate:-6px 0}to{opacity:1;translate:0 0}}

  @media (prefers-reduced-motion: no-preference) {
    [class*="layerContainer_"] > [class*="layer_"]{animation:opx-m-pop calc(170ms * var(--opx-motion-speed)) var(--opx-ease-spring) backwards;transform-origin:center}
    [class*="layerContainer_"] > [class*="layer_"]:has(> [class*="tooltip_"]){animation:opx-m-tip calc(120ms * var(--opx-motion-speed)) var(--opx-ease) backwards}
    [class*="submenuContainer_"] [role="menu"]{animation:opx-m-slide calc(150ms * var(--opx-motion-speed)) var(--opx-ease) backwards}

    ${full ? `
    li.opx-m-new{animation:opx-m-rise calc(260ms * var(--opx-motion-speed)) var(--opx-ease-spring) backwards}
    [class*="attachedBars_"], [class*="channelAttachmentArea_"], [class*="typing_"]{animation:opx-m-rise calc(200ms * var(--opx-motion-speed)) var(--opx-ease-spring) backwards}
    [class*="userPopoutOuter_"], [class*="userPanelOuter_"]{animation:opx-m-pop calc(200ms * var(--opx-motion-speed)) var(--opx-ease-spring) backwards}
    ` : ""}

    [class*="sidebar_"] [class*="interactive_"], [class*="sidebar_"] [class*="link_"], [class*="privateChannels_"] [class*="interactive_"],
    [class*="members_"] [class*="member_"], [class*="message_"][class*="cozy_"], [role="menuitem"], [class*="tabBar_"] [class*="item_"],
    [class*="iconWrapper_"], [class*="toolbar_"] [class*="clickable_"]{
      transition:background-color calc(140ms * var(--opx-motion-speed)) var(--opx-ease),color calc(140ms * var(--opx-motion-speed)) var(--opx-ease),opacity calc(140ms * var(--opx-motion-speed)) var(--opx-ease)
    }
    button[class*="button_"]:not(:disabled), [role="button"][class*="button_"]{transition:scale calc(120ms * var(--opx-motion-speed)) var(--opx-ease-spring),background-color calc(150ms * var(--opx-motion-speed)) var(--opx-ease),filter calc(150ms * var(--opx-motion-speed))}
    button[class*="button_"]:not(:disabled):active, [role="button"][class*="button_"]:active{scale:.965}
    ${full ? `[class*="guilds_"] [class*="listItem_"] [class*="wrapper_"]{transition:translate calc(160ms * var(--opx-motion-speed)) var(--opx-ease-spring)}
    [class*="guilds_"] [class*="listItem_"]:hover [class*="wrapper_"]{translate:0 -1px}` : ""}
  }
}`;
};

module.exports = class Motion {
  constructor() {
    const saved = BdApi.Data.load(NAME, "settings") || {};
    this.s = Object.assign({}, DEFAULTS, saved);
    if (!saved.speedV2) { if (this.s.speed === "normal") this.s.speed = "fast"; this.s.speedV2 = true; BdApi.Data.save(NAME, "settings", this.s); }
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  apply() {
    BdApi.DOM.removeStyle(NAME);
    if (this.s.level !== "off") BdApi.DOM.addStyle(NAME, css(this.s));
    document.documentElement.classList.toggle("opx-motion-off", this.s.level === "off");
  }
  start() { this.apply(); this.watchMessages(); }
  stop() {
    BdApi.DOM.removeStyle(NAME); document.documentElement.classList.remove("opx-motion-off");
    clearInterval(this.attIv); this.mo?.disconnect(); this.ol = null;
  }

  watchMessages() {
    const attach = () => {
      const ol = document.querySelector('ol[data-list-id="chat-messages"]');
      if (ol === this.ol) return;
      this.mo?.disconnect();
      this.ol = ol;
      if (!ol) return;
      this.mo = new MutationObserver((muts) => {
        if (this.s.level !== "full") return;
        const added = [];
        for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1 && n.matches('li[id^="chat-messages-"]')) added.push(n);
        if (!added.length || added.length > 3) return;
        for (const li of added) if (!li.nextElementSibling || !li.nextElementSibling.matches("li")) this.animateNew(li);
      });
      this.mo.observe(ol, { childList: true });
    };
    this.attIv = setInterval(attach, 1000);
    attach();
  }
  animateNew(li) {
    const text = (li.querySelector('[id^="message-content-"]')?.textContent || "").trim().slice(0, 300);
    const files = li.querySelectorAll('[class*="attachment"], [class*="imageWrapper"]').length;
    const key = text + "|" + files;
    const now = Date.now();
    this.burst = (this.burst || []).filter((t) => now - t < 1500);
    this.burst.push(now);
    if (this.burst.length > 3) { this.last = { key, t: now }; return; }
    if (this.last && this.last.key === key && now - this.last.t < 8000) return;
    this.last = { key, t: now };
    li.classList.add("opx-m-new");
    setTimeout(() => li.classList.remove("opx-m-new"), 700);
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        { type: "dropdown", id: "level", name: "Animations", note: "Themes can always override these. They also turn off if Windows' animation effects are off.", value: this.s.level,
          options: [{ label: "Full", value: "full" }, { label: "Subtle (menus, popouts, hovers only)", value: "subtle" }, { label: "Off", value: "off" }] },
        { type: "dropdown", id: "speed", name: "Speed", value: this.s.speed,
          options: [{ label: "Instant", value: "instant" }, { label: "Fast", value: "fast" }, { label: "Normal", value: "normal" }, { label: "Relaxed", value: "relaxed" }] }
      ],
      onChange: (c, id, v) => { if (id in DEFAULTS) { this.s[id] = v; this.save(); this.apply(); } }
    });
  }
};
module.exports.displayName = "Motion";