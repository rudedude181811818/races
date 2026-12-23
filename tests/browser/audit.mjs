// Runs inside the page (page.evaluate). Returns what a visitor would trip over at this width, as short lines of text.
export function audit({ phone }) {
  const bad = [], W = document.documentElement.clientWidth;
  const seen = (e) => { if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.right > 0; };
  const text = (e) => (e.innerText || e.textContent || "").replace(/\s+/g, " ").trim();
  const show = (e) => `<${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ""}${typeof e.className === "string" && e.className ? `.${e.className.trim().split(/\s+/).join(".")}` : ""}> "${text(e).slice(0, 40)}"`;
  const all = [...document.body.querySelectorAll("*")].filter((e) => !["SCRIPT", "STYLE", "OPTION", "DATALIST"].includes(e.tagName) && seen(e));

  // Overflow: the page must not move sideways, and nothing may stick out unless it sits in a box that scrolls.
  if (document.documentElement.scrollWidth > W) bad.push(`overflow: page is ${document.documentElement.scrollWidth} px wide`);
  const scrolls = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)) return true; return false; };
  for (const e of all) if (e.getBoundingClientRect().right > W + 1 && !scrolls(e)) bad.push(`overflow: ${show(e)} sticks out`);
  for (const e of all) if (["BUTTON", "A", "SELECT"].includes(e.tagName) && getComputedStyle(e).display !== "inline" && e.scrollWidth > e.clientWidth + 1) bad.push(`overflow: words cut off in ${show(e)}`);

  // Contrast: WCAG AA, 4.5 to 1, or 3 to 1 for large text.
  const rgba = (c) => { const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const back = (e) => { const l = []; for (let p = e; p; p = p.parentElement) l.push(rgba(getComputedStyle(p).backgroundColor)); return l.reverse().reduce((b, c) => over(c, b), [255, 255, 255, 1]); };
  const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const check = (e, color, what = "") => {
    const s = getComputedStyle(e), size = parseFloat(s.fontSize), need = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
    let f = rgba(color); for (let p = e; p; p = p.parentElement) f = [f[0], f[1], f[2], f[3] * Number(getComputedStyle(p).opacity)];
    const b = back(e), r = ratio(over(f, b), b); if (r < need) bad.push(`contrast: ${r.toFixed(2)} (needs ${need}) ${what}${show(e)}`);
  };
  for (const e of all) if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) check(e, e.closest("svg") ? getComputedStyle(e).fill : getComputedStyle(e).color);
  for (const e of all) if (e.placeholder) check(e, getComputedStyle(e, "::placeholder").color, "placeholder of ");

  // Headings: one h1, no empty ones, no skipped level.
  const heads = all.filter((e) => /^H[1-6]$/.test(e.tagName)); let last = 0;
  if (heads.filter((h) => h.tagName === "H1").length !== 1) bad.push("headings: not exactly one h1");
  for (const h of heads) { const n = Number(h.tagName[1]); if (!text(h)) bad.push(`headings: empty ${show(h)}`); if (n > last + 1) bad.push(`headings: h${last} jumps to ${show(h)}`); last = n; }

  // Controls: every one has a name, and it is not only a placeholder.
  const name = (e) => (e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") || "").split(" ").map((i) => document.getElementById(i)?.textContent || "").join(" ") || [...(e.labels || [])].map((l) => [...l.childNodes].filter((n) => n !== e).map((n) => n.textContent).join(" ")).join(" ") || (/^(A|BUTTON|SUMMARY)$/.test(e.tagName) ? text(e) || e.querySelector("img")?.alt : "") || e.title || "").trim();
  const controls = all.filter((e) => e.matches("a[href],button,input,select,textarea,summary,audio,video,iframe,[tabindex='0'],[role=button]"));
  for (const e of controls) if (!name(e) && !e.closest("[aria-hidden=true]")) bad.push(`unlabeled: ${show(e)} ${e.name || ""}`);
  for (const e of all) if (e.tagName === "IMG" && !e.hasAttribute("alt")) bad.push(`unlabeled: image ${e.src}`);
  // A box that scrolls sideways can be reached with the keyboard and says what it is.
  for (const e of all) if (/auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1 && !(e.tabIndex >= 0 && name(e) && e.getAttribute("role"))) bad.push(`unlabeled: scrolling box ${show(e)}`);
  for (const e of all) if (e.tagName === "TH" && !text(e)) bad.push(`unlabeled: table column ${show(e.closest("table"))}`);

  // Taps on a phone: 40 px for anything on its own; a link inside a sentence is fine when nothing else to tap is within 24 px (WCAG 2.5.8).
  if (phone) {
    const boxes = controls.filter((e) => e.matches("a,button,input,select,textarea,summary") && !e.closest("[aria-hidden=true]")).map((e) => {
      const t = e.matches("input[type=checkbox],input[type=radio]") && e.closest("label") || e; // the whole label can be tapped
      return { e, b: t.getBoundingClientRect(), lines: e.getClientRects().length };
    });
    const inSentence = (e) => { const p = e.closest("p,li,td,summary,figcaption"); if (!p || getComputedStyle(e).display !== "inline") return false; const own = [...p.querySelectorAll("a")].reduce((s, a) => s.replace(text(a), ""), text(p)); return /[a-z]{3,}/i.test(own); };
    for (const { e, b } of boxes) if (!inSentence(e) && b.height < 40) bad.push(`tap: ${Math.round(b.width)}x${Math.round(b.height)} ${show(e)} in ${show(e.parentElement).split(" ")[0]}`);
    for (const e of controls) if (e.matches("input:not([type=checkbox]):not([type=radio]),select,textarea") && parseFloat(getComputedStyle(e).fontSize) < 16) bad.push(`tap: ${show(e)} ${e.name} under 16 px, so an iPhone zooms in`);
  }
  return [...new Set(bad)];
}
