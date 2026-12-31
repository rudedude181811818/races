// /races/first-100-mile-races/ : the races a first-timer can still enter come first, and one tap ("How many miles a week do you run?") lists the
// races there is time for, each with a button to the first two weeks of that race's plan. No new page, no new facts: everything is read from the page's own table.
// Safe to run twice, every other page comes back byte for byte. If a part is not found the page goes out as it was, with a warning.
// Use in the build, after answerFirst:  html = firstPick(html)      Or on built files:  node firstpick.mjs <built page>
import fs from "node:fs";
import path from "node:path";
const V = "2026-12-31a"; // new stamp whenever tool-firstpick.js changes
const PAGE = '<link rel="canonical" href="https://100milesupply.com/races/first-100-mile-races/">';
const STATES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
const shut = e => /^full|closed|sold out|cancel/i.test(e); // cannot be entered for this year any more
const wait = e => /^not open yet/i.test(e); // no entry yet and no day named: not one "you can still enter"
const CSS = `<style>.fpick .hero{padding-bottom:4px}.fpick .sub{margin:8px 0 14px}.fp{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 12px 10px;margin:0 0 6px;max-width:640px}.fp h2{font-size:18px;margin:0 0 10px}#fp-ten h2{font-size:21px;margin:20px 0 10px}
.fp-m{display:grid;grid-template-columns:1.25fr 1fr 1fr 1fr .8fr;gap:6px}.fp-m button{min-height:46px;padding:0 2px;border:1px solid #3a3a3a;border-radius:10px;background:#0f0f0f;color:var(--text);font:600 14px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}.fp-m button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:800}
.fp-s{display:flex;align-items:center;gap:10px;margin:8px 0 0;font-size:15px;color:var(--muted)}.fp-s select{flex:1;min-width:0;min-height:44px;font-size:16px;padding:0 8px;border-color:#3a3a3a}.fp-n{margin:10px 0 0;font-size:16px}.fp-n:empty{display:none}.fp-n a{display:inline-block;padding:10px 0}
.fp-r h3{margin:0}.fp-r p{margin:8px 0 0}.fp-r .btn{display:block;text-align:center;margin-top:12px}.fp-e{margin:0 0 6px;font-size:15px}.fp-w{color:#f0b050}.fp-more{margin:16px 0 0}.fpick [hidden]{display:none!important}@media print{.fp{display:none}}</style><noscript><style>.fp{display:none}</style></noscript>`;
const text = s => s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
export function rows(html) { // the ranking table, in its own order
  return [...html.matchAll(/<tr><td class="n">\d+<\/td>[\s\S]*?<\/tr>/g)].map(([t]) => {
    const c = [...t.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1]), a = /href="\/races\/([^/"]+)\/"/.exec(c[1] || ""), n = /<td data-n="([^"]*)">/.exec(t), w = /<small>(~?)([A-Z][a-z]+ \d+, \d{4}) · ([A-Z]{2})<\/small>/.exec(c[1] || "");
    return a && w && c.length === 9 ? { slug: a[1], name: /<b>([\s\S]*?)<\/b>/.exec(c[1])[1], est: w[1], day: w[2], st: w[3], limit: text(c[2]), climb: text(c[3]), format: text(c[4]), gap: text(c[5]), entry: text(c[7]), note: n ? n[1] : "", score: Number(text(c[8]).replace("−", "-")) } : null;
  }).filter(Boolean);
}
function card(r) { // for a race that moves into the ten: the same kind of card, from its table row
  const li = (k, t) => `<li class="${k}-li">${t}</li>`, l = parseInt(r.limit), c = parseInt(r.climb), g = parseFloat(r.gap), f = { Loops: "Loop course: you pass the same aid stations and your drop bag every lap", "Out and back": "Out-and-back: the second half is trail you have already seen" }[r.format];
  const out = [li("ok", (l >= 32 ? "Generous " : "") + l + "-hour time limit"), Number.isFinite(c) ? li(c < 140 ? "ok" : "warn", c + " ft of climbing per mile") : "", f ? li("ok", f) : "", g <= 8 ? li("ok", "Aid every " + g + " miles or less") : "", /qualifier/.test(r.entry) ? li("warn", "Needs a qualifying race finish to enter (details in the guide)") : "", r.note ? "" : li("ok", "2027 entry: " + r.entry.replace(/ · qualifier/, "").toLowerCase().replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/g, m => m[0].toUpperCase() + m.slice(1)))];
  return `<div class="card f100"><div class="pill">${r.score >= 5 ? "Great first 100" : "Good with the right training"}</div>\n<h3 style="margin-top:8px"><a href="/races/${r.slug}/">${r.name}</a></h3>\n<small class="note">${r.est}${r.day} · ${STATES[r.st] || r.st}</small>\n<ul>${out.join("")}</ul>\n<a href="/races/${r.slug}/">Course, cutoffs and pace chart →</a></div>`;
}
const priced = (c, r) => r.note ? c.replace(/<li class="ok-li">(Open registration|First-come entry), no lottery<\/li>/, "").replace("</ul>", () => `</ul>\n<p class="fp-e"><b>Entry:</b> ${/no lottery/.test(c) && !/lottery/i.test(r.note) ? "No lottery. " : ""}${r.note}</p>`) : c;
export function firstPick(html, today = new Date().toISOString().slice(0, 10)) {
  if (!html.includes(PAGE) || html.includes('id="fp"')) return html;
  const no = what => { console.warn("firstpick: " + what + ", the page goes out in its old order"); return html };
  const all = rows(html), start = html.indexOf("<h2>The top 10 for a first 100</h2>"), end = html.indexOf('<div class="capture noprint"', start), year = (/for (\d{4})<\/h1>/.exec(html) || [])[1];
  if (all.length < 30) return no("only " + all.length + " rows in the table");
  if (start < 0 || end < start || !year) return no("the top 10 not found");
  const old = {}; for (const m of html.slice(start, end).matchAll(/<div class="card f100">[\s\S]*?<\/ul>\s*<a [^>]*>[^<]*<\/a><\/div>/g)) { const s = /href="\/races\/([^/"]+)\/"/.exec(m[0]); if (s) old[s[1]] = m[0].replace(/(<div class="pill">)#\d+ · /, "$1") }
  if (Object.keys(old).length !== 10) return no(Object.keys(old).length + " cards instead of 10");
  const iso = r => new Date(r.day + " 12:00 UTC").toISOString().slice(0, 10), live = all.filter(r => iso(r) >= today && !shut(r.entry)), ten = live.filter(r => !wait(r.entry)).slice(0, 10), later = live.slice(0, live.indexOf(ten[9]) + 1).filter(r => wait(r.entry)), full = all.slice(0, 10).filter(r => iso(r) >= today && shut(r.entry));
  if (ten.length < 10) return no("only " + ten.length + " races left to enter");
  const sub = /<p class="sub">We scored all (\d+) US 100-mile races in our guides[^<]*?Updated ([^<]*?)\.<\/p>/.exec(html); if (!sub) return no("the first lines not found");
  const js = /<script src="\/races\/assets\/race\.js[^"]*" defer><\/script>/.exec(html); if (!js) return no("the script line not found");
  const st = {}; for (const r of live) st[r.st] = (st[r.st] || 0) + 1;
  const box = `<div class="fp noprint" id="fp"><h2 id="fp-q">How many miles a week do you run?</h2><div class="fp-m" role="group" aria-labelledby="fp-q">${[[0, "Under 15"], [15, "15–19"], [20, "20–29"], [30, "30–39"], [40, "40+"]].map(([v, t]) => `<button type="button" data-mi="${v}" aria-pressed="false">${t}</button>`).join("")}</div>
<label class="fp-s"><span>Where</span><select id="fp-st"><option value="">Any state</option>${Object.keys(st).map(s => [STATES[s] || s, s]).sort().map(([n, s]) => `<option value="${s}">${n} (${st[s]})</option>`).join("")}</select></label><div class="fp-n" id="fp-n" role="status"></div></div>
<div id="fp-out" hidden></div>`;
  const list = `<div id="fp-ten"><h2>10 you can still enter</h2>\n<div class="cards">${ten.map(r => priced(old[r.slug] || card(r), r)).join("")}</div>${full.length ? `\n<p class="note"><b>Full for ${year}, worth planning for ${+year + 1}:</b> ${full.map(r => `<a href="/races/${r.slug}/">${r.name}</a>`).join(", ")}.</p>` : ""}${later.length ? `\n<p class="note"><b>Entry not open yet, no day named:</b> ${later.map(r => `<a href="/races/${r.slug}/">${r.name}</a>`).join(", ")}.</p>` : ""}</div>\n\n`;
  let h = html.slice(0, start) + CSS + "\n" + box + "\n" + list + html.slice(end);
  h = h.replace(sub[0], () => `<p class="sub">${sub[1]} US 100-milers, scored for a first-timer. Updated ${sub[2]}.</p>`).replace('<main class="wrap">', '<main class="wrap fpick">');
  return h.replace(js[0], () => `<script src="/races/assets/firstweek.js?v=${V}" defer></script><script src="/races/assets/tool-firstpick.js?v=${V}" defer></script>` + js[0]);
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1])) && process.argv[2]) { const a = fs.readFileSync(process.argv[2], "utf8"), b = firstPick(a); if (a !== b) fs.writeFileSync(process.argv[2], b); console.log(a === b ? "unchanged" : "changed"); }
