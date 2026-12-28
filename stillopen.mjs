// /races/100-mile-races-still-open-2027/ : the first races stand on the first phone screen. One short line instead of the long paragraph, a tighter row on phones.
// No race, date or price changes. Safe to run twice, other pages come back byte for byte; a part that is not found leaves the page as it was, with a warning.
// One new link: the page where a runner chooses by weekly miles (firstpick.mjs), so publish both together.
// Use: html = stillOpen(html) beside firstPick.
const PAGE = /<link rel="canonical" href="https:\/\/100milesupply\.com\/races\/100-mile-races-still-open-\d{4}\/">/;
const CSS = `<style>.openp .hero{padding-bottom:0}.openp .sub{margin:8px 0 10px}.openp h2[id]{font-size:21px;margin:18px 0 6px}
@media (max-width:640px){.openp .taps.meta{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:8px;margin:0;padding-bottom:4px}.openp .taps.meta .chip{flex:none;margin:0}.openp .regtable tbody tr{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;padding:12px 0}.openp .regtable tbody td{padding:0;border:0}.openp .regtable tbody td:nth-child(1),.openp .regtable tbody td:nth-child(4){grid-column:1/-1}.openp .regtable tbody td:nth-child(3){text-align:right;color:var(--muted)}}</style>`;
export function stillOpen(html) {
  if (!PAGE.test(html) || html.includes('class="wrap openp"')) return html;
  const m = /<p class="sub">Didn't get into Western States[^<]*?the (\d+) US 100-milers[^<]*?the (\d+) lotter(?:y|ies) still taking entries[^<]*?Updated ([^<]*?)\.<\/p>/.exec(html);
  if (!m || !html.includes('<main class="wrap">') || !html.includes('<h2 id="open">')) { console.warn("stillopen: the first lines not found, the page goes out as it was"); return html }
  return html.replace(m[0], () => `<p class="sub">${m[1]} US 100-milers you can sign up for today and ${m[2]} ${m[2] === "1" ? "lottery" : "lotteries"} still taking entries. Updated ${m[3]}.</p>`).replace('<p class="taps meta"><a class="chip" href="#open">', '<p class="taps meta"><a class="chip" href="/races/first-100-mile-races/">Choose by your miles</a><a class="chip" href="#open">').replace('<main class="wrap">', () => CSS + '<main class="wrap openp">');
}
