// The 2027 calendar as a tool: pick distance, state, month and entry on the first phone screen, then the races.
// Two jobs, both safe to run twice, every other page comes back byte for byte:
//   1. /races/ultramarathon-calendar-2027/ : new title, heading and first lines, the filter box, month links at the end.
//   2. the month pages: their two links to the calendar say what it is called ("Ultramarathon calendar 2027").
// Use in the build:  html = calendarFirst(html)      Or on built files:  node calendarfirst.mjs <folder>
import fs from "node:fs";
import path from "node:path";
const V = "2026-12-27a"; // new stamp whenever tool-calendar.js changes
const CAL = '<link rel="canonical" href="https://100milesupply.com/races/ultramarathon-calendar-2027/">';
const MONTHS = "January February March April May June July August September October November December".split(" ");
const need = (x, what) => { if (!x) throw new Error("calendarfirst: " + what + " not found, page left alone"); return x };
const slug = s => s.toLowerCase().replace(/[^a-z]+/g, "-");
const CSS = `<style>.calp h2[id]{margin:20px 0 10px;font-size:20px}.calp .hero{padding-bottom:4px}.calp .sub{margin:8px 0 14px}.cf{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px;margin:0 0 6px;max-width:640px}
.cf-d{display:grid;grid-template-columns:.75fr 1fr 1fr 1.1fr 1.1fr 1.05fr;gap:6px;border:0;padding:0;margin:0 0 8px;min-width:0}.cf-d button{min-height:44px;padding:0 2px;border:1px solid #3a3a3a;border-radius:10px;background:#0f0f0f;color:var(--text);font:600 14px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}.cf-d button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:800}
.cf-s{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}.cf-s select{width:100%;min-width:0;min-height:44px;padding:0 6px;font-size:16px;border-color:#3a3a3a}.cf-n{display:flex;flex-wrap:wrap;align-items:center;gap:0 12px;margin:6px 0 0;font-size:15px;min-height:40px}.cf-n b{font-weight:800}
.cf-n button,.cf-0 button{background:none;border:0;padding:0;min-height:40px;color:var(--accent);font:700 15px Inter,system-ui,sans-serif;text-decoration:underline;cursor:pointer;text-align:left}.cf-a,.cf-0{margin:0;color:var(--muted);font-size:13px}.cf-0{font-size:16px;color:var(--text);margin:18px 0}.wk{color:var(--muted);font-size:12px;display:block}
.calp [hidden]{display:none!important}@media (max-width:640px){.calp .mt tr{grid-template-columns:1.05fr 1fr .8fr 1.25fr;gap:4px 8px;padding:12px}.calp .mt .d{grid-column:1/3}.calp .mt td[data-l="Entry"]{grid-column:3/-1;grid-row:1;text-align:right;font-size:14px}.calp .mt td[data-l="Entry"]::before{display:none}.calp .mt td[data-l]{font-size:14px}.wk{display:inline;margin-left:4px}}
@media print{.cf{display:none}}</style><noscript><style>.cf{display:none}</style></noscript>`;
export function calendarFirst(html) {
  if (/<title>[^<]*Ultramarathons in [A-Z][a-z]+ 2027/.test(html)) return html
    .replace(/(<a href="\/races\/ultramarathon-calendar-2027\/"[^>]*>)2027 ultra calendar</, "$1Ultramarathon calendar 2027<")
    .replace(/(<a href="\/races\/ultramarathon-calendar-2027\/">)Full 2027 calendar</, "$1Ultramarathon calendar 2027: every race, by distance and state<");
  if (!html.includes(CAL) || html.includes('id="cf"')) return html;
  const rows = [...html.matchAll(/<tr><td class="d">[\s\S]*?<\/tr>/g)].map(m => m[0]);
  const total = rows.length, open = rows.filter(r => r.includes('class="e-open"')).length;
  if (total < 50) throw new Error("calendarfirst: only " + total + " races");
  const state = {}, month = {};
  for (const r of rows) {
    const st = need(/<br><small>([^<]*)<\/small>/.exec(r), "place")[1].split(" · ")[0].split(",").pop().trim(), mo = need(/<td class="d"><b>([A-Z][a-z]{2}) /.exec(r), "date")[1];
    state[st] = (state[st] || 0) + 1; month[mo] = (month[mo] || 0) + 1;
  }
  const upd = need(/Updated ([A-Z][a-z]+ \d+), (\d{4})\./.exec(html), "date of the last update");
  const n100 = need(/(\d+) 100-milers/.exec(html), "number of 100-milers")[1], n50 = need(/(\d+) 50-milers/.exec(html), "number of 50-milers")[1], n50k = need(/(\d+) 50Ks/.exec(html), "number of 50Ks")[1];
  const title = `Ultramarathon Calendar 2027: ${total} US Races, 50K to 300+ Miles`;
  const desc = `Every date on one page: ${n100} 100-milers, ${n50} 50-milers, ${n50k} 50Ks and more. Pick your distance, state or month and see which races are still open.`;
  const opt = (v, t) => `<option value="${v}">${t}</option>`;
  const box = `<div class="cf noprint" id="cf"><div class="cf-d" role="group" aria-label="Distance">${[["", "All"], ["50k", "50K"], ["50", "50 mi"], ["100k", "100K"], ["100", "100 mi"], ["200", "200+"]].map(([v, t], i) => `<button type="button" data-d="${v}" aria-pressed="${!i}">${t}</button>`).join("")}</div>
<div class="cf-s"><select id="cf-state" aria-label="State">${opt("", "State")}${Object.keys(state).sort().map(s => opt(slug(s), `${s} (${state[s]})`)).join("")}</select><select id="cf-month" aria-label="Month">${opt("", "Month")}${MONTHS.filter(m => month[m.slice(0, 3)]).map(m => opt(m.toLowerCase(), `${m} (${month[m.slice(0, 3)]})`)).join("")}</select><select id="cf-entry" aria-label="Entry">${opt("", "Entry")}${opt("open", "Open now")}${opt("later", "Opens later or lottery")}${opt("not-full", "Not full or closed")}</select></div>
<p class="cf-n" id="cf-n" role="status"><span><b>${total} races</b></span></p><p class="cf-a" id="cf-a" hidden></p></div>
<div class="cf-0" id="cf-0" hidden></div>`;
  let h = html;
  const swap = (re, to, what) => { need(re.exec(h), what); h = h.replace(re, () => to) };
  swap(/<title>[^<]*<\/title>/, `<title>${title}</title>`, "title");
  swap(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${desc}">`, "description");
  swap(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`, "og:title");
  swap(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${desc}">`, "og:description");
  h = h.replace('"name":"2027 ultra calendar"', '"name":"Ultramarathon calendar 2027"');
  swap(/<main class="wrap">/, '<main class="wrap calp">', "main");
  swap(/<h1>[^<]*<\/h1>\n?<p class="sub">[^<]*<\/p>/, `<h1>Ultramarathon calendar 2027</h1>\n<p class="sub">${total} US races from 50K to 300+ miles. ${open} are open for entry as of ${upd[1]}.</p>`, "heading");
  const chips = need(/<p class="taps meta">(?:<a class="chip"[^>]*>[^<]*<\/a>)+<\/p>\n?/.exec(h), "month links")[0]; h = h.replace(chips, "");
  const note = need(/<p class="note">These are the ultras we have a full guide for[^<]*<\/p>\n?/.exec(h), "note")[0]; h = h.replace(note, "");
  swap(/<h2 id="january">/, `${CSS}\n${box}\n<h2 id="january">`, "January");
  swap(/<h2>Questions<\/h2>/, `<h2>2027 ultramarathons month by month</h2>\n${chips}${note}<h2>Questions</h2>`, "Questions");
  swap(/<script src="\/races\/assets\/race\.js/, `<script src="/races/assets/tool-calendar.js?v=${V}" defer></script><script src="/races/assets/race.js`, "script line");
  return h;
}
export function walk(dir) {
  const done = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) done.push(...walk(p));
    else if (f.name.endsWith(".html")) { const a = fs.readFileSync(p, "utf8"), b = calendarFirst(a); if (a !== b) { fs.writeFileSync(p, b); done.push(p) } }
  }
  return done;
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1])) && process.argv[2]) { const d = walk(process.argv[2]); console.log(d.length + " pages changed\n" + d.join("\n")); }
