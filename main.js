// MEDICI LT - design concept.
// 1. The heartbeat of their logo, drawn as one line across the opening and once more above the footer.
// 2. Their own line after the opening, whose words arrive one by one.
// 3. The "Industry focus" menu and the phone menu.

// The logo's heartbeat, measured from their logo file: x to the right, y upwards from the line it rests on.
// A small beat, a tall one, the tallest, with three equal dips: the "M" of MEDICI.
const BEAT = [[55, 0], [90, 116], [149, -164], [197, 194], [272, -164], [318, 231], [408, -157], [440, -39], [468, 0]];
const BEAT_UP = 231;   // its height above the line. (Its width, 468, is used by the stylesheet.)

function beatPath(width, baseline, start, scale) {
  let d = `M0 ${baseline} `;
  for (const [x, y] of BEAT) d += `L${(start + x * scale).toFixed(1)} ${(baseline - y * scale).toFixed(1)} `;
  return d + `L${width} ${baseline}`;
}

const hero = document.querySelector("[data-hero]");
const heroSvg = document.querySelector("[data-pulse-svg]");
// Are the headline's own letters there yet? (No answer from the browser counts as yes.)
const lettersIn = () => !document.fonts || !document.fonts.check || ["1em Newsreader", '1em "IBM Plex Sans"'].every((f) => document.fonts.check(f));
// A hidden ruler that reads the stylesheet's two values back as plain numbers: its width is where the heartbeat
// starts, its height a hundred units of the logo's drawing. The stylesheet works both out, the script draws from them.
const heroProbe = document.createElement("i");
heroProbe.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;width:var(--pulse-x);height:calc(var(--u) * 100)";
if (hero) hero.append(heroProbe);

function layoutHero() {
  if (!hero || !heroSvg) return;
  const W = hero.clientWidth;
  const narrow = matchMedia("(max-width: 899.98px)").matches;   // the stylesheet stacks the opening there
  hero.removeAttribute("data-stacked");
  if (!narrow && lettersIn()) {
    // Tell the stylesheet how wide the opening's words really are: the right edge of the widest line, from the
    // words' own left edge. (Before the letters are in, its own estimate stands: a stand-in typeface would give
    // a wrong measure for a moment.)
    const text = hero.querySelector("[data-hero-text]");
    const left = text.getBoundingClientRect().left;
    let right = 0;
    for (const el of text.querySelectorAll("h1 > span")) {
      const r = document.createRange();
      r.selectNodeContents(el);
      right = Math.max(right, r.getBoundingClientRect().right);
    }
    hero.style.setProperty("--line", `${(right - left).toFixed(1)}px`);
  }
  // Read the stylesheet's result back as plain numbers (styles.css, "Opening").
  const ruler = getComputedStyle(heroProbe);
  let start = parseFloat(ruler.width), scale = parseFloat(ruler.height) / 100;
  if (!narrow && scale < 0.6) {
    // No room beside the words (very large text): the heartbeat follows them instead, as on a phone.
    hero.setAttribute("data-stacked", "");
    start = parseFloat(ruler.width); scale = parseFloat(ruler.height) / 100;
  }
  hero.parentElement.style.setProperty("--hero-h", `${hero.offsetHeight}px`);
  const after = hero.parentElement.querySelector("[data-say]");   // their line's screen: held, and lit from the opening
  if (after) hero.parentElement.style.setProperty("--say-h", `${after.offsetHeight}px`);

  const baseline = BEAT_UP * scale + 13;
  const d = beatPath(W, baseline, start, scale);
  let len = 0;
  for (const p of heroSvg.querySelectorAll("[data-pulse-path]")) { p.setAttribute("d", d); len = len || p.getTotalLength(); }
  // With its unit: the travelling light is animated between two lengths, and a bare number would jump instead of glide.
  heroSvg.style.setProperty("--len", `${len.toFixed(1)}px`);
  // The colours run across the whole line, whatever the screen's width.
  for (const g of document.querySelectorAll("#signal, #signal-light")) g.setAttribute("x2", W);
}

// The light makes ONE pass along the line, once, when the page has arrived. It never runs again: not on coming
// back to the opening, not when the pointer reaches the line. Motion that starts again by itself would need a
// pause control (WCAG 2.2.2).
const pulse = document.querySelector(".pulse");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
if (pulse && !calm.matches) {
  pulse.addEventListener("animationend", (e) => { if (e.target.classList.contains("pulse-tail")) pulse.classList.remove("run"); });
  setTimeout(() => { pulse.style.setProperty("--run", "2500ms"); pulse.classList.add("run"); }, 2300);   // after the line has drawn; over by 4.8 s
}

// Their own line arrives word by word, once, when it has come into view. The words wait only where this script
// runs and motion is welcome: without either, the sentence simply stands there.
const say = document.querySelector("[data-say]");
if (say && !calm.matches && "IntersectionObserver" in window) {
  const line = say.querySelector("p");
  const words = line.textContent.trim().split(/\s+/);
  line.textContent = "";
  words.forEach((word, i) => {
    const w = document.createElement("span");
    w.className = "w"; w.style.setProperty("--i", i); w.textContent = word;
    line.append(w, i < words.length - 1 ? " " : "");
  });
  say.setAttribute("data-wait", "");
  // "In view": three quarters of the sentence stand clear of the window's lowest sixth. (Not "all of it": a
  // browser that counts 99.99 % of it would never tell us, and the words would wait for ever.)
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    say.removeAttribute("data-wait"); say.setAttribute("data-said", "");
    io.disconnect();
  }, { rootMargin: "0px 0px -16% 0px", threshold: .75 }).observe(line);
}

const footSvg = document.querySelector("[data-foot-svg]");
function layoutFoot() {
  if (!footSvg) return;
  const W = footSvg.parentElement.clientWidth;
  // As large as the width asks for, and never taller than its box (which gives way on a low window): the beat's
  // height above the line, its deepest dip under it, and the 8 px above it.
  const scale = Math.min(0.26, Math.max(0.2, W / 4600), (footSvg.parentElement.clientHeight - 8) / (BEAT_UP + 164));
  const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pad")) || 0;
  const left = parseFloat(getComputedStyle(footSvg.closest(".foot")).paddingLeft) || pad;
  footSvg.querySelector("[data-foot-path]").setAttribute("d", beatPath(W, BEAT_UP * scale + 8, left - 55 * scale, scale));
  footSvg.querySelector("#signal-foot").setAttribute("x2", W);
}

function layout() { layoutHero(); layoutFoot(); }
layout();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", layout);   // the letters have arrived
let raf = 0;
window.addEventListener("resize", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); });

// The "Industry focus" menu. A pointer opens it by hovering, the keyboard and touch by pressing the word.
// The press that follows a hover leaves it open (the hover had just opened it), the next press closes it.
for (const menu of document.querySelectorAll("[data-menu]")) {
  const button = menu.querySelector("button");
  const hovers = matchMedia("(hover: hover)");
  let byHover = false;
  const isOpen = () => button.getAttribute("aria-expanded") === "true";
  const set = (open) => button.setAttribute("aria-expanded", String(open));
  button.addEventListener("click", () => {
    if (byHover && isOpen()) { byHover = false; return; }
    set(!isOpen());
  });
  menu.addEventListener("mouseenter", () => { if (hovers.matches && !isOpen()) { byHover = true; set(true); } });
  menu.addEventListener("mouseleave", () => { if (hovers.matches) { byHover = false; set(false); } });
  menu.addEventListener("keydown", (e) => { if (e.key === "Escape") { set(false); button.focus(); } });
  document.addEventListener("click", (e) => { if (!menu.contains(e.target)) set(false); });
  menu.addEventListener("focusout", (e) => { if (!menu.contains(e.relatedTarget)) set(false); });
  menu.querySelector("ul").addEventListener("click", (e) => { if (e.target.closest("a")) { byHover = false; set(false); } });
}

// The phone menu.
const burger = document.querySelector(".burger");
const sheet = document.getElementById("sheet");
if (burger && sheet) {
  const set = (open) => {
    sheet.hidden = !open;
    burger.setAttribute("aria-expanded", String(open));
    burger.textContent = open ? "Close" : "Menu";
    document.documentElement.style.overflow = open ? "hidden" : "";
    for (const el of document.querySelectorAll("main, footer, .skip")) el.inert = open;
  };
  burger.addEventListener("click", () => set(sheet.hidden));
  sheet.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) { set(false); burger.focus(); } });
}

// The header turns into a slim night bar once the page has moved (a watcher, nothing runs on scroll).
const bar = document.querySelector(".top");
if (bar && "IntersectionObserver" in window) {
  const mark = document.createElement("div");
  mark.style.cssText = "position:absolute;top:0;left:0;width:1px;height:90px;pointer-events:none";
  document.body.prepend(mark);
  new IntersectionObserver(([e]) => bar.toggleAttribute("data-solid", !e.isIntersecting)).observe(mark);
}

// Landing on a part of the page: from a link, from an address that names a part, after a reload.
// An industry is opened first, without its glide, so the place we scroll to no longer moves.
// The browser's own "back where you were" is switched off: after a reload the first industry is open again,
// so the old position would point at the wrong text.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const focusBox = document.querySelector(".focus");
// Pressing an industry opens it in place. Only one is open at a time, so opening one closes the one before it, and
// if that one was higher up, its closing text pulled the pressed title up the screen (by more than a screen on a
// phone). So on every frame of the glide the page moves by exactly as much as the layout has moved the title since
// the press: the title stays under the finger. Only the layout's own shift is taken back (the title's place in the
// page, not on the screen), so the reader's own scrolling is left alone.
let hold = 0;
function letGo() {
  cancelAnimationFrame(hold);
  hold = 0;
  document.documentElement.style.scrollBehavior = "";
}
if (focusBox) {
  focusBox.addEventListener("click", (e) => {
    const summary = e.target.closest("summary");
    if (!summary || !focusBox.contains(summary)) return;
    e.preventDefault();   // we open and close it ourselves, in this same moment, so nothing is painted in between
    letGo();
    document.documentElement.style.scrollBehavior = "auto";   // each small move below is made at once, in every browser
    const place = summary.getBoundingClientRect().top + scrollY;   // where the title is in the page, at the press
    let given = 0;                                                  // how far we have moved the page for it so far
    summary.parentElement.open = !summary.parentElement.open;
    const start = performance.now();
    const keep = () => {
      const owed = summary.getBoundingClientRect().top + scrollY - place - given;
      if (Math.abs(owed) > .25) { const before = scrollY; scrollBy(0, owed); given += scrollY - before; }
      if (performance.now() - start < 750) hold = requestAnimationFrame(keep); else letGo();
    };
    keep();
  });
  // A finger that drags the page has the last word (moving the page under a finger would fight it).
  addEventListener("touchmove", () => { if (hold) letGo(); }, { passive: true });
}
function land(smooth) {
  const id = location.hash.length > 1 && decodeURIComponent(location.hash.slice(1));
  const target = id && document.getElementById(id);
  if (!target) return false;
  letGo();   // an industry that was just pressed no longer holds the page: we are going somewhere else
  if (focusBox) {
    // No glide while we go there: a text that is still gliding stands at its end at once, and the industry we go to
    // opens at once, so the place we scroll to no longer moves.
    focusBox.classList.add("still");
    if (target.tagName === "DETAILS" && !target.open) target.open = true;
    requestAnimationFrame(() => requestAnimationFrame(() => focusBox.classList.remove("still")));
  }
  const behavior = smooth && !calm.matches ? "smooth" : "instant";
  if (target.hasAttribute("data-lift")) scrollTo({ top: document.documentElement.scrollHeight - target.offsetHeight, behavior });   // the block's top at the window's top
  else target.scrollIntoView({ block: "start", behavior });
  return true;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute("href") === "#main" || !document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)))) return;
  e.preventDefault();
  if (location.hash !== a.getAttribute("href")) history.pushState(null, "", a.getAttribute("href"));
  land(true);
});
window.addEventListener("popstate", () => { if (!land(false)) scrollTo(0, 0); });
if (land(false)) {
  // The page still settles while its fonts arrive: land once more when they are in.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => land(false));
  window.addEventListener("load", () => land(false));
}

// The opening has arrived: take the mark off, so its words never replay (on a resize, for one).
setTimeout(() => document.documentElement.classList.remove("arrive"), 2300);

// Layer two: at the end the page holds while the contact block slides up over it. The stylesheet needs two heights
// for that: the page's (the page holds once its foot has reached the window's foot) and the block's (for the
// dimming). ("data-lift" tells the landing code further down where the block is to be found.)
const foot = document.querySelector("[data-foot]");
const pageEl = document.querySelector("main");
let pageH = 0, footH = 0;
function lift() {
  if (!foot || !pageEl) return;
  // Only when a height has changed: the page's changes on every frame while an industry opens.
  if (pageEl.offsetHeight !== pageH) { pageH = pageEl.offsetHeight; pageEl.style.setProperty("--main-h", `${pageH}px`); }
  if (foot.offsetHeight !== footH) { footH = foot.offsetHeight; pageEl.style.setProperty("--foot-h", `${footH}px`); }
  foot.setAttribute("data-lift", "");
}
lift();
if (foot && pageEl) { const watch = new ResizeObserver(lift); watch.observe(foot); watch.observe(pageEl); }
window.addEventListener("resize", lift);

// Keyboard focus never stays hidden under a layer (WCAG 2.4.11). An element at the page's end can take focus while
// the contact block lies over it: the browser glides to where the element would stand if the page did not hold.
// The page then moves back until the block has left it. Looked at once at the focus, and twice more while the
// browser's own glide comes to rest. A reader who scrolls in that moment has the last word.
function uncover(el) {
  if (!pageEl || !pageEl.contains(el) || document.activeElement !== el) return;
  const r = el.getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= innerHeight) return;
  const hit = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2)));
  if (!hit || el.contains(hit) || hit.contains(el) || !hit.closest(".foot")) return;
  scrollTo({ top: pageEl.offsetHeight - innerHeight, behavior: "instant" });
}
let looks = [];
const stopLooking = () => { looks.forEach(clearTimeout); looks = []; };
document.addEventListener("focusin", (e) => {
  const el = e.target;
  if (!(el instanceof Element)) return;
  stopLooking();
  requestAnimationFrame(() => uncover(el));
  looks = [450, 900].map((ms) => setTimeout(() => uncover(el), ms));
});
addEventListener("wheel", stopLooking, { passive: true });
addEventListener("touchstart", stopLooking, { passive: true });
