// MEDICI LT - design concept.
// 1. The heartbeat of their logo, drawn as one line across the opening and once more above the footer.
// 2. The "Industry focus" menu and the phone menu.

// The logo's heartbeat, measured from their logo file: x to the right, y upwards from the line it rests on.
// A small beat, a tall one, the tallest, with three equal dips: the "M" of MEDICI.
const BEAT = [[55, 0], [90, 116], [149, -164], [197, 194], [272, -164], [318, 231], [408, -157], [440, -39], [468, 0]];
const BEAT_W = 468, BEAT_UP = 231;

function beatPath(width, baseline, start, scale) {
  let d = `M0 ${baseline} `;
  for (const [x, y] of BEAT) d += `L${(start + x * scale).toFixed(1)} ${(baseline - y * scale).toFixed(1)} `;
  return d + `L${width} ${baseline}`;
}

const hero = document.querySelector("[data-hero]");
const heroSvg = document.querySelector("[data-pulse-svg]");
// Are the headline's own letters there yet? (No answer from the browser counts as yes.)
const lettersIn = () => !document.fonts || !document.fonts.check || (document.fonts.check("1em Newsreader") && document.fonts.check("italic 1em Newsreader"));
// A hidden ruler that reads the stylesheet's two values back as plain numbers: its width is where the heartbeat
// starts, its height a hundred units of the logo's drawing.
const heroProbe = document.createElement("i");
heroProbe.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;width:var(--pulse-x);height:calc(var(--u) * 100)";
if (hero) hero.append(heroProbe);

function layoutHero() {
  if (!hero || !heroSvg) return;
  const W = hero.clientWidth;        // the line is drawn to this width
  const V = window.innerWidth;       // the stylesheet works from this one (100vw), so both give the same numbers
  const gutter = parseFloat(getComputedStyle(hero).paddingLeft) || 0;
  // The right edge of the headline's own words (its lines are blocks, so the words are measured). The opening may
  // be scaled down while the page is scrolled (the recede), so the measure is taken back to its real size.
  const box = hero.getBoundingClientRect();
  const k = box.width / hero.offsetWidth || 1;
  let right = 0;
  for (const el of hero.querySelectorAll("h1 span")) {
    const r = document.createRange();
    r.selectNodeContents(el);
    right = Math.max(right, (r.getBoundingClientRect().right - box.left) / k);
  }
  const edge = Math.max(24, V * 0.045);
  let start = Math.max(right + 44, gutter + (V - 2 * gutter) * 0.57);
  let scale = Math.min(1.08, (V - start - edge) / BEAT_W);
  const narrow = matchMedia("(max-width: 899.98px)").matches;   // the stylesheet stacks the opening there
  if (!narrow && !lettersIn()) {
    // The headline is still set in a stand-in typeface: its measure would be wrong for a moment. Until the letters
    // are in, the stylesheet's own estimate stands, and the line is drawn from that.
    hero.removeAttribute("data-stacked");
    hero.style.removeProperty("--u");
    hero.style.removeProperty("--pulse-x");
    const est = getComputedStyle(heroProbe);
    start = parseFloat(est.width);
    scale = parseFloat(est.height) / 100;
  } else {
    const stacked = narrow || scale < 0.6;
    if (stacked) {
      // No room beside the headline: the heartbeat follows it, towards the right.
      scale = Math.min(0.62, Math.max(0.4, V / 880));
      start = V - BEAT_W * scale - Math.max(20, V * 0.07);
    }
    hero.toggleAttribute("data-stacked", stacked);
    // As lengths: --u is one unit of the logo's drawing on the screen. The stylesheet holds the same two values
    // from the first paint (styles.css, "Opening"), so nothing moves when these arrive.
    hero.style.setProperty("--u", `${scale.toFixed(4)}px`);
    hero.style.setProperty("--pulse-x", `${start.toFixed(1)}px`);
  }
  hero.parentElement.style.setProperty("--hero-h", `${hero.offsetHeight}px`);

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

const footSvg = document.querySelector("[data-foot-svg]");
function layoutFoot() {
  if (!footSvg) return;
  const W = footSvg.parentElement.clientWidth;
  const scale = Math.min(0.26, Math.max(0.2, W / 4600));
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
function land(smooth) {
  const id = location.hash.length > 1 && decodeURIComponent(location.hash.slice(1));
  const target = id && document.getElementById(id);
  if (!target) return false;
  if (target.tagName === "DETAILS" && !target.open && focusBox) {
    focusBox.classList.add("still");
    target.open = true;
    requestAnimationFrame(() => requestAnimationFrame(() => focusBox.classList.remove("still")));
  }
  const behavior = smooth && !calm.matches ? "smooth" : "instant";
  if (target.hasAttribute("data-lift")) scrollTo({ top: document.documentElement.scrollHeight, behavior });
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
setTimeout(() => document.documentElement.classList.remove("arrive"), 1900);

// Layer two: the contact block waits under the page only when the whole of it fits under the header.
const foot = document.querySelector("[data-foot]");
function lift() {
  if (!foot) return;
  const room = document.documentElement.clientHeight - 80;   // the header bar, once the page has moved
  foot.toggleAttribute("data-lift", foot.offsetHeight <= room);
}
lift();
if (foot) new ResizeObserver(lift).observe(foot);
window.addEventListener("resize", lift);

// Keyboard focus never stays hidden under a layer (WCAG 2.4.11): if the element that took focus is covered,
// move the page until it is clear: back to the top for the opening, to the end for the contact block.
document.addEventListener("focusin", (e) => {
  const el = e.target;
  if (!(el instanceof Element) || !el.closest(".hero, .foot")) return;
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight) return;
    const hit = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2)));
    if (!hit || el.contains(hit) || hit.contains(el) || hit.closest(".top")) return;
    scrollTo({ top: el.closest(".hero") ? 0 : document.documentElement.scrollHeight, behavior: "instant" });
  });
});
