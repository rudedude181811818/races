// Entry dates for other running sites (Dec 22 2026): /races/entry-dates-table/ explains and offers the table three ways (embed, copy, CSV),
// /races/embed/entry-dates.html is the bare table that goes in an iframe. Built from races.facts.registration like the registration page,
// so an embedded table is rebuilt with the site. The embed has no tracker, no signup, no fonts and asks no other server for anything.
import { DAY, entryStatus } from "./entrystatus.mjs";

export const TABLE_PATH = "/entry-dates-table/";
export const EMBED_PATH = "/embed/entry-dates.html";
export const CSV_PATH = "/data/ultra-entry-dates-2027.csv";
const YEAR = "2027";
const NEXT = 40; // rows in "The next entry dates"

/** One row per ultra (27 miles or more) of the year that is still ahead: races with the nearest entry date first, then by race date. */
export function entryRows(races, { ORIGIN, BASE, distGroup, distTitle, shortName }) {
  return races.filter((r) => Number(r.distance_mi || 0) >= 27 && String(r.edition_date || "").startsWith(YEAR) && r.edition_date >= DAY).map((r) => {
    const s = entryStatus(r), next = [["opens", s.opens], ["closes", s.closes]].filter(([, d]) => d && d >= DAY && !["full", "closed", "done"].includes(s.key)).sort((a, b) => a[1].localeCompare(b[1]))[0] || null;
    const reg = r.facts?.registration;
    return { slug: r.slug, name: shortName(r), group: distGroup(r).slug, groupName: distTitle(distGroup(r)), distance: r.facts?.distance_label || r.distance_label || "", place: [r.city, r.state].filter(Boolean).join(", "),
      date: r.edition_date, estimated: !!r.date_estimated, lottery: s.lottery, opens: s.opens, closes: s.closes, status: s.text, key: s.key, checked: (reg && s.seen && reg.checked) || "", official: s.source, guide: `${ORIGIN}${BASE}/${r.slug}/`, next };
  }).sort((a, b) => String(a.next?.[1] || "9999").localeCompare(String(b.next?.[1] || "9999")) || a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

/** Is there enough for the page? The embed and the CSV are written even when they are empty, because other sites point at them. */
export const hasEntryTable = (races, h) => entryRows(races, h).length >= 3;

// A cell that starts with = + - @ would run as a formula in a spreadsheet.
const cell = (v) => { const s = String(v ?? "").replace(/\s+/g, " ").trim(), t = /^[=+\-@]/.test(s) ? `'${s}` : s; return /[",]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export function entryCsv(races, h) {
  const head = ["race", "distance", "place", "race_date", "race_date_expected_only", "entry_type", "entry_opens", "entry_closes", "status", "entry_checked", "official_page", "race_guide"];
  return `${[head, ...entryRows(races, h).map((x) => [x.name, x.distance, x.place, x.date, x.estimated ? "yes" : "no", x.lottery ? "lottery or application" : "first come", x.opens, x.closes, x.status, x.checked, x.official, x.guide])].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}

const dayText = (x, h) => (x ? h.fmtDate(x) : "");
export function entryEmbed(races, h) {
  const { esc, ORIGIN, BASE, fmtDate } = h, rows = entryRows(races, h);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${YEAR} ultra entry dates</title><meta name="description" content="When entry opens and closes for ${rows.length} US ultras in ${YEAR}."><meta name="robots" content="noindex"><link rel="canonical" href="${ORIGIN}${BASE}${EMBED_PATH}">
<style>:root{--b:#fff;--t:#1a1a1a;--m:#595959;--l:#ddd;--a:#4c6612}.dark{--b:#141414;--t:#f5f5f5;--m:#a3a3a3;--l:#333;--a:#92be2b}*{box-sizing:border-box}body{margin:0;background:var(--b);color:var(--t);font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
h1{font-size:18px;margin:12px 12px 6px}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:9px 12px;border-top:1px solid var(--l)}thead th{font-size:13px;color:var(--m)}tbody th{font-weight:700}small{color:var(--m);font-weight:400;font-size:13px}a{color:var(--a)}th,td,p{overflow-wrap:anywhere}p{margin:0;padding:10px 12px;border-top:1px solid var(--l);color:var(--m);font-size:13px}[hidden]{display:none!important}
@media(max-width:520px){thead{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}table,tbody,tr{display:block}tr{display:block;border-top:1px solid var(--l);padding:8px 0}th,td{display:block;border:0;padding:2px 12px}tbody th a{display:inline-block;padding:6px 0}td[data-l]:not(:empty)::before{content:attr(data-l) ": ";color:var(--m)}}</style></head>
<body><main><h1 id="t">${YEAR} ultra entry dates</h1>
<table aria-labelledby="t"><thead><tr><th scope="col">Race</th><th scope="col">Race day</th><th scope="col">Entry opens</th><th scope="col">Entry closes</th><th scope="col">Status</th></tr></thead><tbody>
${rows.map((x) => `<tr data-d="${esc(x.group)}" data-o="${x.next ? 1 : 0}"><th scope="row"><a href="${esc(x.guide)}" target="_blank" rel="noopener">${esc(x.name)}</a><br><small>${esc([x.distance, x.place].filter(Boolean).join(" · "))}</small></th><td data-l="Race day">${x.estimated ? "~" : ""}${esc(fmtDate(x.date))}</td><td data-l="Entry opens">${esc(dayText(x.opens, h))}</td><td data-l="Entry closes">${esc(dayText(x.closes, h))}</td><td data-l="Status">${esc(x.status)}</td></tr>`).join("\n")}
</tbody></table>
<p id="none" hidden>No race in this list right now.</p>
<p>~ means an expected race day. Built ${esc(fmtDate(DAY))} from each race's own pages, which can change: check the race page before you enter. Source: <a href="${ORIGIN}${BASE}${TABLE_PATH}" target="_blank" rel="noopener">100 Mile Supply</a></p></main>
<script>(function(){var q=new URLSearchParams(location.search),d=q.get("d"),n=parseInt(q.get("n"),10)||0,o=q.get("dates")==="1",k=0;if(q.get("theme")==="dark")document.body.className="dark";document.querySelectorAll("tbody tr").forEach(function(r){var ok=(!d||r.dataset.d===d)&&(!o||r.dataset.o==="1")&&(!n||k<n);if(ok)k++;r.hidden=!ok});document.getElementById("none").hidden=k>0})();</script></body></html>`;
}

export function entryTablePage(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, page } = h, rows = entryRows(races, h);
  const groups = [...new Map(rows.map((x) => [x.group, x.groupName])).entries()], dated = rows.filter((x) => x.next), checked = rows.map((x) => x.checked).filter(Boolean).sort();
  // Every opening and closing day ahead, in order: the one list the registration page does not have.
  const ahead = rows.flatMap((x) => (["full", "closed", "done"].includes(x.key) ? [] : [["opens", x.opens], ["closes", x.closes]].filter(([, d]) => d && d >= DAY).map(([what, d]) => ({ x, what, d })))).sort((a, b) => a.d.localeCompare(b.d) || a.x.name.localeCompare(b.x.name));
  const src = `${ORIGIN}${BASE}${EMBED_PATH}`, code = `<iframe src="${src}?n=10" title="${YEAR} ultra entry dates" width="100%" height="640" style="border:1px solid #ddd;border-radius:8px" loading="lazy"></iframe>`;
  const data = rows.map((x) => ({ g: x.group, o: x.next ? 1 : 0, n: x.name, k: x.distance, r: `${x.estimated ? "~" : ""}${x.date}`, a: x.opens || "", c: x.closes || "", s: x.status, u: x.official, h: x.guide }));
  const body = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · Free for running sites</div>
<h1>${YEAR} ultra entry dates for your own site</h1>
<p class="sub">When entry opens and closes for ${rows.length} US ultras, as a table you can embed, copy or download. For clubs, coaches, blogs and newsletters. Free, no account, no key.</p></section>

<h2 id="make">Make your table</h2>
<div class="calc noprint"><label>Races <select id="et-d"><option value="">All distances</option>${groups.map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join("")}</select></label>
<label>Show <select id="et-o"><option value="">Every race</option><option value="1">Only races with an entry date ahead</option></select></label>
<label>Rows <select id="et-n"><option>5</option><option selected>10</option><option>25</option><option value="0">All</option></select></label>
<label>Colors <select id="et-t"><option value="">Light</option><option value="dark">Dark</option></select></label></div>
<p><b>Embed it.</b> Paste this where your page takes HTML. The table is rebuilt with our site several times a day, so a date we correct is corrected on your page too.</p>
<textarea id="et-code" readonly rows="5" aria-label="Embed code" style="width:100%;background:#0f0f0f;border:1px solid var(--line);color:var(--text);border-radius:10px;padding:12px;font:16px/1.5 ui-monospace,Menlo,Consolas,monospace">${esc(code)}</textarea>
<p class="noprint" style="display:flex;flex-wrap:wrap;gap:10px"><button class="btn" type="button" data-copy="embed">Copy embed code</button><button class="btn ghost" type="button" data-copy="html">Copy as HTML table</button><button class="btn ghost" type="button" data-copy="tsv">Copy for a spreadsheet</button><button class="btn ghost" type="button" data-copy="md">Copy as Markdown</button><a class="btn ghost" href="${BASE}${CSV_PATH}" download>Download all as CSV</a></p>
<p class="note" id="et-msg" role="status"></p>
<h3>Preview</h3>
<iframe id="et-view" src="${BASE}${EMBED_PATH}?n=10" title="Preview: ${YEAR} ultra entry dates" width="100%" height="640" style="border:1px solid var(--line);border-radius:12px;background:#fff"></iframe>

<h2 id="next">The next entry dates</h2>
${ahead.length ? `<p>${ahead.length > NEXT ? `The next ${NEXT} of the ${ahead.length} opening and closing days` : "Every opening and closing day"} the ${dated.length} races with a date ahead have given, in order.${ahead.length > NEXT ? " The CSV has them all." : ""}</p>
<div style="overflow-x:auto"><table class="ettable"><thead><tr><th>Day</th><th>What happens</th><th>Race day</th></tr></thead><tbody>
${ahead.slice(0, NEXT).map(({ x, what, d }) => `<tr><td>${esc(fmtDate(d))}</td><td class="tap">${x.lottery ? "Lottery" : "Entry"} ${what}: <a href="${BASE}/${esc(x.slug)}/">${esc(x.name)}</a></td><td>${x.estimated ? "~" : ""}${esc(fmtDate(x.date))}</td></tr>`).join("\n")}
</tbody></table></div>` : `<p>No race we cover has announced an entry date that is still ahead. The table fills up again when they do.</p>`}

<h2>Where the dates come from</h2>
<p>Each date is one the race published on its own site or sign-up page. ${checked.length ? `We last checked them between ${esc(fmtDate(checked[0]))} and ${esc(fmtDate(checked.at(-1)))}; the CSV has the day for every race and a link to the page we used.` : ""} A race that has not announced a date has an empty cell: we don't guess. Races can change or fill up early, so tell your readers to check the race page before they plan around a date.</p>
<h2>Rules</h2>
<ul><li>Free to use on any site, newsletter or spreadsheet, also a commercial one.</li><li>Please keep the source line, so readers can check a date. It is not a condition, and on sites that mark outside links as nofollow that is fine.</li><li>A copied table does not update. Copy it again when you publish, or use the embed.</li><li>The embed sets no cookies, has no tracking and no signup form.</li><li>Found a wrong date? Write to <a href="mailto:support@100milesupply.com">support@100milesupply.com</a> and it changes everywhere the embed is used.</li></ul>
<p class="note"><a href="${BASE}/registration-2027/">Looking for a race for yourself? See how to get into each one</a></p>
<script type="application/json" id="et-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
<style>.ettable td{padding:9px 8px}.calc label{display:flex;flex-direction:column;gap:4px;font-size:14px;color:var(--muted)}@media(max-width:560px){.calc label,.calc select{width:100%}}</style>
<script>(function(){var R=JSON.parse(document.getElementById("et-data").textContent),$=function(i){return document.getElementById(i)},SRC=${JSON.stringify(src)},HOME=${JSON.stringify(`${ORIGIN}${BASE}${TABLE_PATH}`)};
function q(){var p=[];if($("et-d").value)p.push("d="+$("et-d").value);if($("et-o").value)p.push("dates=1");if($("et-n").value!=="0")p.push("n="+$("et-n").value);if($("et-t").value)p.push("theme=dark");return p.length?"?"+p.join("&"):""}
function rows(){var n=+$("et-n").value,l=R.filter(function(r){return(!$("et-d").value||r.g===$("et-d").value)&&(!$("et-o").value||r.o)});return n?l.slice(0,n):l}
function e(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function code(){return '<iframe src="'+e(SRC+q())+'" title="${YEAR} ultra entry dates" width="100%" height="'+($("et-n").value==="5"?400:640)+'" style="border:1px solid #ddd;border-radius:8px" loading="lazy"></iframe>'}
var now=$("et-view").getAttribute("src");
function draw(){$("et-code").value=code();var v=SRC.replace(/^https:\\/\\/[^/]+/,"")+q();if(v!==now){now=v;$("et-view").contentWindow.location.replace(v)}}/* replace: the back button leaves this page */
var H=["Race","Distance","Race day","Entry opens","Entry closes","Status"],V=function(r){return[r.n,r.k,r.r,r.a,r.c,r.s]};
var M={embed:function(){return $("et-code").value},
tsv:function(){return[H.concat("Race page")].concat(rows().map(function(r){return V(r).concat(r.u)})).map(function(l){return l.map(function(c){return/^[=+\\-@]/.test(c)?"'"+c:c}).join("\\t")}).join("\\n")},
md:function(){var l=function(a){return"| "+a.map(function(c){return String(c).replace(/\\|/g,"\\\\|")}).join(" | ")+" |"};return[l(H),l(H.map(function(){return"---"}))].concat(rows().map(function(r){var v=V(r);v[0]=r.u?"["+r.n+"]("+r.u+")":r.n;return l(v)})).join("\\n")+"\\n\\nSource: [100 Mile Supply]("+HOME+")"},
html:function(){return"<table>\\n<thead><tr>"+H.map(function(c){return"<th>"+c+"</th>"}).join("")+"</tr></thead>\\n<tbody>\\n"+rows().map(function(r){return"<tr>"+V(r).map(function(c,i){return"<td>"+(i===0&&r.u?'<a href="'+e(r.u)+'">'+e(c)+"</a>":e(c))+"</td>"}).join("")+"</tr>"}).join("\\n")+'\\n</tbody>\\n</table>\\n<p>Source: <a href="'+HOME+'">100 Mile Supply</a></p>'}};
["et-d","et-o","et-n","et-t"].forEach(function(i){$(i).addEventListener("change",draw)});
document.querySelectorAll("[data-copy]").forEach(function(b){b.addEventListener("click",function(){var k=b.dataset.copy,t=M[k](),n=rows().length,ok=function(){$("et-msg").textContent=k==="embed"?"Embed code copied.":"Copied "+n+(n===1?" race.":" races.");if(window.axEv)window.axEv("copy","entrytable:"+k)};
function old(){var a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();var y=false;try{y=document.execCommand("copy")}catch(x){}a.remove();if(y)ok();else $("et-msg").textContent="Your browser blocked the copy. Select the code in the box and copy it by hand."}
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,old);else old()})});draw()})();</script>`;
  return page({ title: `Free ${YEAR} Ultra Entry Dates Table to Embed or Copy`, path: `${BASE}${TABLE_PATH}`, plan: false, body,
    description: `Entry opening and closing dates for ${rows.length} US ultras in ${YEAR}, as a free table for your club, blog or newsletter. Embed it, copy it or download the CSV.`,
    jsonld: [{ "@context": "https://schema.org", "@type": "Dataset", name: `${YEAR} US ultramarathon entry dates`, description: `Race day, entry opening and closing dates and entry status for ${rows.length} US ultras in ${YEAR}, from each race's official pages.`, url: `${ORIGIN}${BASE}${TABLE_PATH}`,
      isAccessibleForFree: true, dateModified: DAY, creator: { "@type": "Organization", name: "100 Mile Supply" }, distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${ORIGIN}${BASE}${CSV_PATH}` }] }] });
}
