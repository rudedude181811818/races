// Finish and cutoff planner at /races/planner/: pick a race, a goal time and a slowdown, see each arrival and cutoff, print a crew sheet.
// Everything it needs is written into the page at build time (planData), so it works with the database down. The maths is assets/pace.js,
// the same file the calculator on each guide uses, so the two always agree.
import "./assets/pace.js";
import { DAY } from "./entrystatus.mjs";
import { finishToolLine } from "./toolpages.mjs";
const P = globalThis.RacePace;
export const PLANNER_PATH = "/planner/";

// The year a station list belongs to, read from the research notes next to its sources ("2026 aid stations, miles, cutoffs", ".../Cutoffs-2024.pdf").
// null = the notes don't say. A race date next to the list does not count, nor does "no 2027 table found" or "check the 2027 guide".
// Wider words (edition, listing, course) are only trusted to say that a list is old, never that it is this year's.
const YEAR = "\\b(20\\d\\d)(?:[-/](20\\d\\d))?(?:\\s+[\\w'’-]+){0,3}?\\s+";
const LIST = new RegExp(`${YEAR}(?:aid|cut-?offs?|(?:pace )?charts?|guides?|manuals?|handbooks?|tables?|lists?|text)\\b`, "gi"), WIDER = new RegExp(`${YEAR}(?:edition|listing|course)\\b`, "gi");
const ABOUT = /\baid[ _-]?(?:stations?|chart|table|list|miles)|\bcut-?offs?\b|\bstations\b/i;
const NOT_IT = /^\W*check\b|\b(?:may|can) change\b|\bno 20\d\d\b|\bnot (?:been |yet )?(?:found|out|published|posted|available|confirmed|yet)\b|\b(?:null|empty)\b/i;
export function listYear(f, raceYear) {
  const years = [];
  const read = (text) => {
    for (const part of String(text).split(/[.;](?=\s)/)) {
      if (NOT_IT.test(part)) continue;
      for (const m of part.matchAll(LIST)) years.push(Number(m[2] || m[1]));
      if (ABOUT.test(part)) for (const m of part.matchAll(WIDER)) if (Number(m[1]) < raceYear) years.push(Number(m[1]));
    }
  };
  if (f.aid_list_note) read(f.aid_list_note);
  for (const s of f.sources || []) {
    if (!ABOUT.test(s.fields || "")) continue;
    read(s.fields);
    const file = String(s.url || "").split(/[?#]/)[0].replace(/\/$/, "").split("/").pop();
    if (/aid|cut-?off|chart|guide|manual/i.test(file)) for (const m of file.matchAll(/(?<!\d)(20[12]\d)(?!\d)/g)) years.push(Number(m[1]));
  }
  return years.length ? Math.max(...years) : null;
}

// US daylight saving starts on the second Sunday of March and ends on the first Sunday of November, both at 2:00 AM. Arizona and Hawaii never change.
// No US state on file = no shift, because other countries change on other days.
const NO_DST = new Set(["AZ", "HI"]);
const sunday = (year, month, n) => Date.UTC(year, month, 1 + ((7 - new Date(Date.UTC(year, month, 1)).getUTCDay()) % 7) + 7 * (n - 1));
/** The clock change a race runs through, as { at: minutes after 0:00 on race day, by }, or null. hours = the time limit, or a safe guess. */
export function clockShift(r, startAt, hours) {
  if (!r.edition_date || !/^[A-Z]{2}$/.test(r.state || "") || NO_DST.has(r.state) || (r.country && !/^(?:us|usa|united states)$/i.test(r.country))) return null;
  const day = Date.parse(`${r.edition_date.slice(0, 10)}T00:00:00Z`), year = Number(r.edition_date.slice(0, 4)), begin = startAt ?? 360;
  for (const [t, by] of [[sunday(year, 2, 2), 60], [sunday(year, 10, 1), -60]]) { const at = (t - day) / 60000 + 120; if (begin < at && begin + hours * 60 > at) return { at, by }; }
  return null;
}

/** What the calculator needs to know about one race. rows = aidRows(r). */
export function planData(r, rows) {
  const f = r.facts, raceYear = r.edition_date ? Number(r.edition_date.slice(0, 4)) : null;
  const distance = Number(f.distance_mi || r.distance_mi || 0), limit = Number(f.time_limit_hours) || null, start = f.start_time || null;
  const shift = clockShift(r, P.start({ start, date: r.edition_date, limit, distance, aids: rows }).at, limit || distance / 2.5);
  return {
    distance, start, date: r.edition_date || null, limit, ...(shift ? { shift } : {}),
    aids: rows.map((a) => ({ name: a.name, mile: a.mile, cutoff: a.cutoff || null })),
    ...(f.aid_list_note ? { partial: 1 } : {}), ...(r.date_estimated ? { est: 1 } : {}), ...(r.edition_date && r.edition_date < DAY ? { past: 1 } : {}),
    year: rows.length ? listYear(f, raceYear || 9999) : null, raceYear,
  };
}
export const fadeOptions = (picked) => P.fades.map(([v, t]) => `<option value="${v}"${v === picked ? " selected" : ""}>${t}</option>`).join("");

export function plannerPage(races, h) {
  const { BASE, ORIGIN, esc, page, aidRows, shortName, distGroup, fmtDate, buildTime, week, app = "" } = h, v = buildTime.slice(0, 10), path = `${BASE}${PLANNER_PATH}`;
  const all = races.map((r) => ({ slug: r.slug, name: shortName(r), group: distGroup(r), day: r.edition_date ? `${r.date_estimated ? "expected " : ""}${fmtDate(r.edition_date)}` : "", ...planData(r, aidRows(r)) }))
    .filter((r) => r.distance > 0).sort((a, b) => a.name.localeCompare(b.name));
  if (!all.length) return null;
  const order = ["200-plus", "100-mile", "100k", "50-mile", "50k", "marathon", "half-and-shorter"], stations = all.filter((r) => r.aids.length).length;
  const options = order.map((g) => { const l = all.filter((r) => r.group.slug === g); return l.length ? `<optgroup label="${esc(l[0].group.label)}">${l.map((r) => `<option value="${esc(r.slug)}">${esc(r.name)}</option>`).join("")}</optgroup>` : ""; }).join("");
  const data = Object.fromEntries(all.map(({ slug, group, ...r }) => [slug, r]));
  const title = "Race Finish and Cutoff Planner with Printable Crew Sheet";
  const description = "Pick your race, a goal time and how much you slow down. See when you reach each aid station, how far ahead of each cutoff you are, and print a crew sheet.";
  const body = `<style>
.pform{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;align-items:end;margin:4px 0 18px}.pform label,.pform fieldset{display:flex;flex-direction:column;gap:5px;font-size:14px;color:var(--muted);min-width:0}
.pform fieldset{border:0;padding:0;margin:0}.pform legend{padding:0;margin-bottom:5px}.pform .hm{display:flex;gap:8px}.pform .hm label{flex-direction:row;align-items:center}.pform .hm input{width:72px}.pform select,.pform>label>input{width:100%}.pform input,.pform select{min-height:44px;font-size:16px}
:where(.pform,#pl-out) :is(input,select,button,a):focus-visible{outline:3px solid var(--accent);outline-offset:2px}
#pl-say{font-size:17px;font-weight:700;margin:0 0 10px}#pl-say:empty{display:none}.pl-notes{border-left:4px solid #f5b041;padding:2px 14px;margin:0 0 16px}.pl-notes li{margin:6px 0}.pl-notes ul{margin:0;padding-left:16px}
#pl-table td small,#pl-table th small{display:block;color:var(--muted);font-weight:400;text-transform:none;letter-spacing:0;font-size:12.5px;line-height:1.4}#pl-table th[scope=row]{color:var(--text);font-size:14px;text-transform:none;letter-spacing:0;overflow-wrap:anywhere}#pl-table td:nth-child(2) b{white-space:nowrap}
#pl-table td.c{padding:0}#pl-table td.c label{display:flex;align-items:center;justify-content:center;min-width:48px;min-height:48px;cursor:pointer}#pl-table input[type=checkbox]{width:22px;height:22px;min-height:0;accent-color:var(--accent)}
.pl-tools{display:flex;gap:10px 18px;flex-wrap:wrap;align-items:center;margin:16px 0}.pl-tools label{display:inline-flex;align-items:center;gap:9px;min-height:44px}.pl-tools input{width:22px;height:22px;accent-color:var(--accent)}.paper{display:none}
@media (max-width:560px){#pl-table th,#pl-table td{padding:9px 7px}}
@media print{.paper{display:block}th.paper,td.paper{display:table-cell}#pl-sheet h2{margin:0 0 2px;font-size:16pt}#pl-sheet .paper p{margin:2px 0}#pl-table th[scope=row]{color:#000}#pl-table td small,#pl-table th small{color:#333}#pl-table td,#pl-table th{border-bottom:1px solid #999}#pl-table td.write{width:34%}#pl-table tr{height:26px}
.crewonly tr:not(.crew):not(.head){display:none}tr.crew{background:#eee;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pl-notes{border-color:#000;margin:8px 0}.pl-notes li{margin:1px 0;font-size:8.5pt}#pl-say{font-size:10pt;margin:6px 0}.lines{display:flex!important;gap:18px;margin:6px 0 2px}.lines span{flex:1;border-bottom:1px solid #000;padding-bottom:3px;min-height:22px}}
@media screen{#pl-form,#pl-out{color-scheme:dark}}#pl-table th.c{text-align:center}#pl-table tr.mark th[scope=row]{white-space:nowrap}
@media print{#pl-table{line-height:1.2}#pl-table td,#pl-table th{padding:2px 6px}#pl-table td small,#pl-table th small{font-size:8pt;line-height:1.2}#pl-table th[scope=row]{font-size:9.5pt}}
</style>
<section class="hero noprint"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · Free tool</div>
<h1>Finish and cutoff planner</h1>
<p class="sub">Pick your race, your goal time and how much you expect to slow down. You see when you reach each aid station and how far ahead of each cutoff you are. Then print it for your crew.</p></section>
<noscript><p>The planner needs JavaScript. Every <a href="${BASE}/">race guide</a> lists its aid stations and cutoffs without it.</p></noscript>
<p class="note noprint" style="margin:0 0 14px">${finishToolLine().replace("to aim for?", "goal time to type?")}</p>
<form class="pform noprint" id="pl-form" autocomplete="off">
<label for="pl-race">Race<select id="pl-race"><option value="">Choose a race</option>${options}</select></label>
<fieldset><legend>Goal finish time</legend><div class="hm"><label><input id="pl-h" type="text" inputmode="numeric" maxlength="3"> hours</label><label><input id="pl-m" type="text" inputmode="numeric" maxlength="2"> minutes</label></div></fieldset>
<label for="pl-fade">How much you slow down<select id="pl-fade">${fadeOptions(20)}</select></label>
<label for="pl-start">Your start time<input id="pl-start" type="time"></label>
<label for="pl-name">Runner's name for the crew sheet (optional)<input id="pl-name" type="text" maxlength="60"></label>
</form>
<div id="pl-out" hidden>
<div id="pl-sheet"><div class="paper" id="pl-head"></div>
<h2 class="noprint" id="pl-title"></h2><p class="note noprint" id="pl-sub"></p>
<p id="pl-say" role="status"></p><div class="pl-notes" id="pl-notes"></div>
<table id="pl-table"></table>
<div class="paper lines"><span>Crew phone:</span><span>Runner's phone:</span><span>Bib:</span></div>
<p class="note">Times are estimates by distance only: climbs, heat, night and long stops will move them. Time spent at aid stations is part of your goal time. Some races count the time you leave, not the time you arrive. The official runner guide always wins.</p></div>
<div class="pl-tools noprint"><button class="btn" id="pl-print" type="button">Print the crew sheet</button><label><input id="pl-only" type="checkbox"> Print only the crew stops</label></div>
${week ? `<div class="card noprint" style="margin-bottom:14px"><h3>Now train for it: your first week, free</h3><p>Say what you run now and get seven dated training days for this race and goal. No email. It also tells you if there is still time to train.</p><p style="margin-top:12px"><a class="btn" id="pl-week" href="${BASE}/first-week/">Get my first week</a></p></div>` : ""}
${app}
<p class="note noprint">Your choices are kept in this page's web address, so you can save it or send it to your crew. The runner's name is not.</p>
</div>
<div class="noprint"><h2>How the slowdown works</h2>
<p>Almost everyone runs the second half of an ultra slower than the first. "20% longer" means that if the first half takes you 10 hours, the second half takes 12. Your pace drifts a little every mile, and you still finish at your goal time. It is a guess, so try two settings and pack for both.</p>
<p>A bigger slowdown puts you further ahead of the early cutoffs, because the plan starts faster. That is not a reason to start fast. Read <a href="${BASE}/guides/how-to-pace-a-100-mile-race/">how to pace a 100-mile race</a> first.</p>
<h2>Where the stations and cutoffs come from</h2>
<p>From what each race has published, the same list as on its guide. We have stations for ${stations} of ${all.length} races. When a list is missing, not complete or from an earlier year, the planner says so above the times and on the printed sheet.</p>
<p>Crewing for the first time? Read the <a href="${BASE}/guides/first-time-crew-guide/">first-time crew guide</a> and pack with the <a href="${BASE}/guides/crew-car-checklist/">crew car checklist</a>.</p></div>
<script type="application/json" id="pl-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
<script src="${BASE}/assets/pace.js?v=${v}" defer></script><script src="${BASE}/assets/planner.js?v=${v}" defer></script>`;
  const url = `${ORIGIN}${path}`;
  return page({ title, description, path, body, jsonld: [
    { "@context": "https://schema.org", "@type": "WebApplication", name: "Finish and cutoff planner", url, description, applicationCategory: "SportsApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` }, { "@type": "ListItem", position: 2, name: "Finish and cutoff planner", item: url }] }] });
}
