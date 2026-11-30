/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "ReverseImageSearch";
const ENGINES = [
  ["Google Lens", (u) => "https://lens.google.com/uploadbyurl?url=" + u],
  ["Yandex", (u) => "https://yandex.com/images/search?rpt=imageview&url=" + u],
  ["Bing", (u) => "https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:" + u],
  ["TinEye", (u) => "https://tineye.com/search?url=" + u],
  ["SauceNAO (anime / art)", (u) => "https://saucenao.com/search.php?url=" + u]
];
const CSS = `
.opx-ris-sep{height:1px;margin:4px 8px;background:var(--background-modifier-accent,rgba(255,255,255,.08));}
.opx-ris-item{display:flex;align-items:center;min-height:32px;padding:6px 8px;margin:2px 0;border-radius:4px;cursor:pointer;font-size:14px;font-weight:500;color:var(--interactive-normal,#b5bac1);box-sizing:border-box;}
.opx-ris-item:hover{background:var(--brand-500,#5865f2);color:#fff;}
.opx-ris-head{padding:6px 8px 2px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.02em;color:var(--header-secondary,#949ba4);}
`;

function imageUrl(t) {
  const img = t.closest("img") || t.closest('[class*="imageWrapper"], [class*="mediaMosaic"], [class*="clickableWrapper"]')?.querySelector("img");
  const vid = !img && t.closest("video");
  const a = t.closest("a[href]");
  let src = (img && (img.currentSrc || img.src)) || (vid && vid.poster) || (a && /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(a.href) ? a.href : "");
  if (!/^https:\/\//i.test(src)) return "";
  try {
    const u = new URL(src);
    for (const k of ["width", "height", "size", "quality", "format"]) u.searchParams.delete(k);
    if (/(^|\.)discordapp\.(net|com)$/.test(u.hostname) && /\/avatars\/|\/icons\/|\/emojis\//.test(u.pathname)) u.searchParams.set("size", "1024");
    return u.href;
  } catch { return ""; }
}

module.exports = class ReverseImageSearch {
  start() {
    BdApi.DOM.addStyle(NAME, CSS);
    this.target = null;
    this.ctx = (e) => { const u = imageUrl(e.target); this.target = u ? { url: u, at: Date.now() } : null; };
    document.addEventListener("contextmenu", this.ctx, true);
    this.mo = new MutationObserver(() => {
      if (!this.target || Date.now() - this.target.at > 1500) return;
      const menu = document.querySelector('[role="menu"]');
      if (!menu || menu.querySelector(".opx-ris-item")) return;
      this.addItems(menu, this.target.url);
    });
    this.mo.observe(document.body, { childList: true, subtree: true });
  }
  stop() {
    document.removeEventListener("contextmenu", this.ctx, true);
    try { this.mo.disconnect(); } catch {}
    BdApi.DOM.removeStyle(NAME);
  }
  addItems(menu, url) {
    const host = menu.querySelector('[class*="scroller"]') || menu;
    const box = document.createElement("div");
    box.append(Object.assign(document.createElement("div"), { className: "opx-ris-sep" }), Object.assign(document.createElement("div"), { className: "opx-ris-head", textContent: "Search image with" }));
    for (const [name, make] of ENGINES) {
      const it = Object.assign(document.createElement("div"), { className: "opx-ris-item", textContent: name, role: "menuitem", tabIndex: -1 });
      it.addEventListener("click", (e) => {
        e.preventDefault(); e.stopPropagation();
        window.open(make(encodeURIComponent(url)), "_blank");
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
      });
      box.append(it);
    }
    host.append(box);
  }
};
module.exports.displayName = "Reverse Image Search";