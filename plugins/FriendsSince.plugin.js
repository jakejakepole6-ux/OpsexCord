/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "FriendsSince";
const CSS = `.opx-fs{margin-top:12px;}`;

function userIdFrom(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const fk = Object.keys(n).find((k) => k.startsWith("__reactFiber$"));
    let f = fk && n[fk];
    for (let i = 0; f && i < 12; i++, f = f.return) {
      const p = f.memoizedProps;
      const id = p && ((p.user && p.user.id) || p.userId);
      if (typeof id === "string" && /^\d{15,21}$/.test(id)) return id;
    }
  }
  return null;
}

const ownNode = (n) => { const c = typeof n.className === "string" ? n.className : ""; return /(^|\s)(opx-|ns-)/.test(c) || /^(opx-|ns-)/.test(n.id || ""); };
const touched = (recs, sel) => {
  for (const r of recs) for (const n of (r.target.isContentEditable ? [] : r.addedNodes)) {
    if (n.nodeType !== 1 || ownNode(n)) continue;
    if (n.matches(sel) || n.querySelector(sel) || n.closest(sel)) return true;
  }
  return false;
};

module.exports = class FriendsSince {
  start() {
    const W = BdApi.Webpack;
    this.RelationshipStore = W.getStore("RelationshipStore");
    this.UserStore = W.getStore("UserStore");
    BdApi.DOM.addStyle(NAME, CSS);
    const SEL = '[class*="userPopout"], [class*="userProfile"], [class*="profilePanel"], [class*="user-profile"], [class*="profileCard"], [role="dialog"], [class*="userPanel"]';
    this.mo = new MutationObserver((recs) => { if (!this.t && touched(recs, SEL)) this.t = setTimeout(() => { this.t = 0; this.scan(); }, 120); });
    this.mo.observe(document.body, { childList: true, subtree: true });
    this.scan();
  }
  stop() {
    try { this.mo.disconnect(); } catch {}
    clearTimeout(this.t);
    for (const e of document.querySelectorAll(".opx-fs")) e.remove();
    BdApi.DOM.removeStyle(NAME);
  }

  since(id) {
    const R = this.RelationshipStore;
    try {
      if (!R || (R.isFriend && !R.isFriend(id))) return null;
      const s = R.getSince ? R.getSince(id) : (R.getSinces && R.getSinces()[id]);
      const d = s ? new Date(s) : null;
      return d && !isNaN(d) ? d : null;
    } catch { return null; }
  }
  scan() {
    const boxes = document.querySelectorAll('[class*="userPopout"], [class*="userProfile"], [class*="profilePanel"], [class*="user-profile"], [class*="profileCard"], [role="dialog"], aside [class*="userPanel"], aside [class*="profile"]');
    const heads = [];
    for (const b of boxes) for (const h of b.querySelectorAll("h1, h2, h3, div")) if (!h.childElementCount && h.textContent.length < 20) heads.push(h);
    for (const h of heads) {
      if (h.childElementCount || h.textContent.trim().toLowerCase() !== "member since") continue;
      const section = h.parentElement;
      if (!section || section.nextElementSibling?.classList.contains("opx-fs") || section.querySelector(".opx-fs")) continue;
      const id = userIdFrom(section);
      const d = id && this.since(id);
      if (!d) continue;
      const dateEl = h.nextElementSibling || section.querySelector("div:not(:first-child)");
      const box = document.createElement("div");
      box.className = "opx-fs " + section.className;
      const title = document.createElement(h.tagName.toLowerCase());
      title.className = h.className;
      title.textContent = "Friends Since";
      const val = document.createElement("div");
      val.className = dateEl ? dateEl.className : "";
      val.textContent = d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
      val.title = d.toLocaleString();
      box.append(title, val);
      section.after(box);
    }
  }
};
module.exports.displayName = "Friends Since";