// /races/registration-2027/ : the next opening and closing days first, day by day, before the long tables.
// Everything is read from the page's own tables, so no date is written twice. Safe to run twice; other pages come back byte for byte.
// Use in the build:  html = nextDates(html)      Or on built files:  node nextdates.mjs <folder>
import fs from "node:fs";
import path from "node:path";
const REG = '<link rel="canonical" href="https://100milesupply.com/races/registration-2027/">';
const need = (x, what) => { if (!x) throw new Error("nextdates: " + what + " not found, page left alone"); return x };
const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const kind = t => /^100\s?mi/i.test(t) ? "100-mile" : /^50\s?mi/i.test(t) ? "50-mile" : /^100K/i.test(t) ? "100k" : /^50K/i.test(t) ? "50k" : "more";
// The opening hour, only when the race's own line names it right after that day ("Opens Jan 1, 2027 at 8:00 PM EST"). No hour there: "" and the day stands alone.
export function hour(note, day) {
  const d = new Date(day + "T00:00:00Z"), t = String(note).replace(/<[^>]+>/g, " ");
  const m = new RegExp(`(?<!(?:to|until|through|closes|ends) )\\b${MON[d.getUTCMonth()]}[a-z]* ${d.getUTCDate()}(?:, ${d.getUTCFullYear()})?,?(?: at)? \\(?(\\d{1,2})(?::(\\d\\d))? ([AP]M)\\b(?: (?:Arizona time \\()?([A-Z]{1,3}T)\\b)?`, "i").exec(t);
  if (!m) return "";
  const min = m[2] && m[2] !== "00" ? ":" + m[2] : "", half = m[3].toUpperCase(), zone = m[4] ? " " + m[4].toUpperCase() : "";
  return (+m[1] === 12 && !min ? (half === "AM" ? "12 AM" : "noon") : +m[1] + min + " " + half) + zone;
}
export function events(html) {
  const out = [];
  for (const s of html.split(/(?=<h2 id=")/).slice(1)) {
    const id = /^<h2 id="([^"]+)"/.exec(s)[1]; if (!["lottery", "opened", "notyet", "open", "more"].includes(id)) continue; // full and closed races: their dates help nobody
    for (const [, dist, r] of s.matchAll(/<tr data-dist="([^"]*)">([\s\S]*?)<\/tr>/g)) {
      const td = [...r.matchAll(/<td>([\s\S]*?)<\/td>/g)].map(m => m[1]), name = need(/<b>([^<]*)<\/b>/.exec(td[0]), "race name")[1], href = need(/href="([^"]+)"/.exec(td[0]), "race link")[1], small = (/<small>([^<]*)/.exec(td[0]) || ["", ""])[1];
      const lot = id === "lottery" || (id === "more" && /^\s*Lottery/i.test(td[3]));
      for (const line of td[2].split("<br>")) {
        const m = /^\s*(Opens|Closes) ([A-Z][a-z]+ \d+, \d{4})\s*$/.exec(line.replace(/<[^>]+>/g, "")); if (!m) continue;
        const d = new Date(m[2] + " UTC"); if (isNaN(d)) throw new Error("nextdates: strange date " + line);
        out.push({ day: d.toISOString().slice(0, 10), what: m[1], name, href: id === "more" ? "#more" : href + "#entry", lot, dist: dist === "more" ? kind(small) : dist, at: m[1] === "Opens" ? hour(td[3], d.toISOString().slice(0, 10)) : "" });
      }
    }
  }
  return out.sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : 0);
}
const CSS = `<style>.nd{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:0 0 14px;max-width:760px}.nd h2{font-size:19px;margin:0}.nd-h{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin:0 0 4px}.nd-h select{min-height:44px;padding:0 8px;font-size:16px;max-width:190px}
.nd ol{list-style:none;margin:0;padding:0}.nd li{border-top:1px solid var(--line);padding:8px 0;display:grid;grid-template-columns:94px 1fr;gap:2px 10px}.nd li>b{white-space:nowrap;font-weight:800;font-size:15px;line-height:1.5}.nd li>b small{display:block;color:var(--muted);font-weight:400;font-size:12px}.nd p{margin:0;font-size:15px;line-height:1.75}.nd p i{font-style:normal;color:#f5d08a;font-weight:700}.nd p i.o{color:var(--accent)}.nd small{color:var(--muted)}.nd p.nd-t{line-height:1.4}
.nd button{background:none;border:0;padding:0;min-height:44px;color:var(--accent);font:700 15px Inter,system-ui,sans-serif;text-decoration:underline;cursor:pointer}.nd [hidden]{display:none!important}@media (max-width:560px){.hero.ndh{padding-bottom:4px}.ndh .sub{margin:6px 0 10px}}</style>`;
const JS = `<script>(function(){var b=document.getElementById("next-dates");if(!b)return;var L=[].slice.call(b.querySelectorAll("li")),s=document.getElementById("regdist"),m=b.querySelector("button"),z=b.querySelector(".nd-z"),more=false,n=new Date(),t=Date.UTC(n.getFullYear(),n.getMonth(),n.getDate());
function draw(){var k=0,rest=0,v=s?s.value:"";L.forEach(function(li){var left=Math.round((Date.parse(li.dataset.d)-t)/864e5),any=false;li.querySelectorAll("p").forEach(function(p){var c=0;p.querySelectorAll("span").forEach(function(x){x.hidden=!!v&&x.dataset.k!==v;if(!x.hidden){x.querySelector("u").textContent=c?", ":"";c++}});p.hidden=!c;if(c)any=true});var ok=left>=0&&any;if(ok)k++;li.hidden=!ok||(!more&&k>5);if(ok&&li.hidden)rest++;li.querySelector("b small").textContent=left<0?"":left===0?"today":left===1?"tomorrow":left<21?"in "+left+" days":"in "+Math.round(left/7)+" weeks"});m.hidden=!rest;m.textContent="Show "+rest+(rest===1?" more day":" more days");z.hidden=k>0}
if(m)m.onclick=function(){more=true;draw()};if(s)s.addEventListener("change",draw);draw()})();</script>`;
export function nextDates(html) {
  if (!html.includes(REG) || html.includes('id="next-dates"')) return html;
  const ev = events(html); if (ev.length < 10) throw new Error("nextdates: only " + ev.length + " dates");
  const upd = need(/Updated ([A-Z][a-z]+ \d+, \d{4})\./.exec(html), "date of the last update")[1], built = new Date(upd + " UTC").toISOString().slice(0, 10), days = {};
  for (const e of ev) if (e.day >= built) (days[e.day] = days[e.day] || []).push(e);
  const keys = Object.keys(days).sort().slice(0, 40); if (keys.length < 3) throw new Error("nextdates: only " + keys.length + " days left");
  const line = (list, what) => { const l = list.filter(e => e.what === what); return l.length ? `<p><i${what === "Opens" ? ' class="o"' : ""}>${what}</i> ${l.map((e, i) => `<span data-k="${e.dist}"><u style="text-decoration:none">${i ? ", " : ""}</u><a href="${e.href}">${e.name}</a>${e.lot ? " <small>lottery</small>" : ""}${e.at ? ` <small>(${e.at})</small>` : ""}</span>`).join("")}</p>` : "" };
  const sel = need(/<p class="noprint"><label for="regdist">Distance: <\/label>(<select id="regdist">[\s\S]*?<\/select>)<\/p>\n?/.exec(html), "distance choice");
  const box = `${CSS}<div class="nd" id="next-dates"><div class="nd-h"><h2>Next dates</h2>${sel[1].replace("<select ", '<select aria-label="Distance" ')}</div>
<ol>${keys.map((k, i) => { const d = new Date(k + "T00:00:00Z"); return `<li data-d="${k}"${i > 4 ? " hidden" : ""}><b>${DAY[d.getUTCDay()]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}<small></small></b><div>${line(days[k], "Closes")}${line(days[k], "Opens")}</div></li>` }).join("\n")}</ol>
<button type="button" class="noprint" hidden></button><p class="nd-z" hidden>No date left for this distance. See the lists below.</p>${ev.some(e => e.at && !/T$/.test(e.at)) ? '<p class="nd-t"><small>Hours as each race gives them. No time zone shown means the sign-up page names none.</small></p>' : ""}</div>`;
  let h = html.replace(sel[0], "");
  const swap = (re, to, what) => { need(re.exec(h), what); h = h.replace(re, () => to) };
  const count = need(/How to get into (\d+) trail races and ultras in 2027/.exec(h), "number of races")[1];
  h = h.replace(/<p class="sub" id="next-deadlines">[\s\S]*?<\/p>\n?/, ""); // only there while a lottery is still to close
  swap(/<p class="sub">How to get into[^<]*<\/p>/, `<p class="sub">${count} trail races and ultras: lotteries, opening days, what is open now. Updated ${upd}.</p>`, "first lines");
  swap(/<section class="hero">/, '<section class="hero ndh">', "head");
  const cal = need(/<p class="calsub noprint">[\s\S]*?<\/p>(?=<\/section>)/.exec(h), "calendar line")[0]; h = h.replace(cal, () => "");
  h = h.replace(/(<section class="hero ndh">[\s\S]*?<\/section>)/, (m) => m + "\n" + box + "\n" + cal);
  swap(/<h2 id="lottery">/, JS + '\n<h2 id="lottery">', "Lottery list");
  return h;
}
export function walk(dir) {
  const done = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) done.push(...walk(p));
    else if (f.name.endsWith(".html")) { const a = fs.readFileSync(p, "utf8"), b = nextDates(a); if (a !== b) { fs.writeFileSync(p, b); done.push(p) } }
  }
  return done;
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1])) && process.argv[2]) { const d = walk(process.argv[2]); console.log(d.length + " pages changed\n" + d.join("\n")); }
