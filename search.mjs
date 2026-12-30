// What a search result shows for each page, worked out from the race data (Dec 22 2026): titles, descriptions, the table on the
// distance and state pages, and questions whose answer is only "not published". Nothing in here writes a fact of its own.
import { searchDesc } from "./lotteryodds.mjs";
import { DAY, isDay, entryStatus, isLottery, regType } from "./entrystatus.mjs";

const MAX_TITLE = 60, MAX_DESC = 160;
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MON[m - 1]} ${d}, ${y}`; };
/** The year a guide is about, while that edition is still ahead. */
export const guideYear = (r) => (isDay(r.edition_date) && r.edition_date >= DAY ? r.edition_date.slice(0, 4) : "");

/** A title too long for a search result loses items from the end of its list ("X: a, b, c and d" -> "X: a, b"). */
export function fitTitle(t, max = MAX_TITLE) {
  let s = String(t);
  const colon = s.indexOf(": ");
  while (s.length > max && colon > 0 && s.lastIndexOf(", ") > colon) s = s.slice(0, Math.max(s.lastIndexOf(", "), s.lastIndexOf(" and "), s.lastIndexOf(" & "))).replace(/,$/, "");
  return s.length > max ? String(t) : s;
}

// Guides Google already shows on its first two pages and nobody opens (test 434, Dec 23 2026): a title that names what runners look for.
// Each part of a title is only said while the race's own data has it; otherwise the guide falls back to the normal title below.
// Read about Jan 21 2027. Lost? Take the line out and the old title is back.
const hasCutoffs = (rows) => rows.slice(0, -1).some((a) => a.cutoff && a.mile > 0);
const hasCrew = (rows) => rows.some((a) => /\bcrew\b/i.test(String(a.name).replace(/no crew/gi, "")));
/** The race itself says it has none (Keys 100): its rows are timing points, and no title may promise aid stations. */
const noAid = (r) => /\bno aid stations\b/i.test(r.facts?.aid_list_note || "");
const TITLES = {
  "high-lonesome-100": (y, r, rows) => isLottery(r) && hasCutoffs(rows) && `High Lonesome 100 ${y}: Lottery Tickets, Wait List, Cutoffs`,
  "wasatch-100": (y, r, rows) => isLottery(r) && hasCutoffs(rows) && `Wasatch 100 ${y}: Lottery Dates, Cutoffs, Aid Stations`,
  "gorge-waterfalls-100k": (y, r, rows) => hasCutoffs(rows) && hasCrew(rows) && `Gorge Waterfalls 100K ${y}: Cutoffs, Aid Stations, Crew`,
  "zion-100": (y, r, rows) => hasCrew(rows) && `Zion Ultras 100 Mile ${y}: Aid Stations, Crew and Pacers`,
  // Job 1165, read Jan 21 2027: "brink 100 mile trail run" and "the brink 100" stood at 8 to 9 with nobody opening the page.
  "brink-100": (y, r, rows) => hasCutoffs(rows) && hasCrew(rows) && `Brink 100 Mile Trail Run ${y}: Cutoffs, Aid Stations, Crew`,
  // Job 1403, read Jan 28 2027: shown on Google's first two pages, nobody opened them.
  "keys-100": (y, r, rows) => noAid(r) && hasCutoffs(rows) && `Keys 100 ${y}: Crew Rules, Cutoffs, No Aid Stations`,
  "midstate-massive-ultra-trail-100-mile": (y, r, rows) => hasCutoffs(rows) && hasCrew(rows) && `Midstate Massive 100 ${y}: Cutoffs, Aid Stations, Crew`,
  "georgia-death-race": (y, r, rows) => hasCutoffs(rows) && hasCrew(rows) && r.facts?.gear && `Georgia Death Race ${y}: Cutoffs, Crew Rules, Required Gear`,
  // Job 1496, read Jan 13 2027: races in the next six weeks that Google shows (95 times Dec 18 to 28, 1 click) under a title that says "Race Guide".
  "sean-obrien-100k": (y, r, rows) => hasCutoffs(rows) && hasCrew(rows) && `Sean O'Brien 100K ${y}: Cutoffs, Aid Stations, Crew`,
  "rocky-raccoon-100": (y, r, rows) => hasCutoffs(rows) && isFull(r) && `Rocky Raccoon 100 ${y}: Cutoffs, Aid Stations, Waitlist`,
  "black-canyon-100k": (y, r, rows) => hasCutoffs(rows) && hasCrew(rows) && `Black Canyon 100K ${y}: Cutoffs, Aid Stations, Crew`,
};
const isFull = (r) => r.facts?.registration?.status === "full";
const n0 = (n) => Number(n).toLocaleString("en-US");
/** Descriptions of the same three pages: the race day first ("when is black canyon 100k"), numbers from the race's facts. */
const DESCS = {
  "sean-obrien-100k": (day, f) => f.elevation_gain_ft && f.time_limit_hours && `Sean O'Brien 100K is ${day}. Every cutoff by mile, drop bags, the one crew stop, ${n0(f.elevation_gain_ft)} ft of climb and the ${f.time_limit_hours}-hour limit.`,
  "rocky-raccoon-100": (day, f, r) => isFull(r) && f.time_limit_hours && `Rocky Raccoon 100 is ${day}. Five 20-mile laps: aid stations by mile, last-lap cutoffs, drop bags, the waitlist and the ${f.time_limit_hours}-hour limit.`,
  "black-canyon-100k": (day, f) => f.elevation_gain_ft && f.time_limit_hours && `Black Canyon 100K is ${day}. Wave 1 cutoffs by mile, aid stations, crew stops, ${n0(f.elevation_gain_ft)} ft of climb and the ${f.time_limit_hours}-hour limit.`,
};

/**
 * Title of a race guide. A stored title that only says "Bear 100 Race Guide" gets what the page really has (lottery, cutoffs, aid
 * stations); every title gets the year of the edition when it fits. rows: aidRows(r); name: shortName(r).
 */
export function guideTitle(r, name, rows, brand = " | 100 Mile Supply") {
  let t = String(r.content?.title || name).replace(brand, "").trim();
  const year = guideYear(r), has = (y) => !y || t.includes(y);
  const picked = year && TITLES[r.slug]?.(year, r, rows);
  if (picked) return picked;
  // Nothing after the race's name but a label: "Race Guide", "Training Plan & Course Guide", "2027 Race Guide".
  const rest = t.startsWith(name) ? t.slice(name.length) : null;
  if (rest != null && /^[\s(]*(?:20\d\d\)?\s*)?(?:(?:Race|Course|Training) Guide|Training Plan|Guide|\s|&|and\b)*(?:20\d\d)?$/.test(rest)) {
    const named = name;
    const parts = [isLottery(r) ? "Lottery" : "", "Course", hasCutoffs(rows) ? "Cutoffs" : "", rows.length && !noAid(r) ? "Aid Stations" : "", "Training Plan"].filter(Boolean);
    let best = "";
    for (const lead of [`${named}${year ? ` ${year}` : ""} Race Guide: `, `${named}${year ? ` ${year}` : ""}: `]) {
      if (best) break;
      for (let n = 2; n <= Math.min(3, parts.length); n++) { const x = lead + parts.slice(0, n).join(", "); if (x.length <= MAX_TITLE) best = x; }
    }
    if (best) return best;
  }
  if (!has(year) && t.startsWith(name)) { const x = `${name} ${year}${t.slice(name.length)}`; if (fitTitle(x).length <= MAX_TITLE) t = fitTitle(x); }
  return (t + brand).length <= MAX_TITLE ? t + brand : t;
}

/** A description too long for a search result ends on a whole sentence, else on a whole word that is not a dangling "with an 8". */
export function fitDesc(d, max = MAX_DESC) {
  d = String(d || "").replace(/\s+/g, " ").trim();
  if (d.length <= max) return d;
  const cut = d.slice(0, max), stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (stop >= 90) return cut.slice(0, stop + 1);
  let s = cut.slice(0, max - 3).replace(/[\s,;:.\-]+\S*$/, "");
  for (let was = ""; was !== s;) { was = s; s = s.replace(/[\s,;:.\-]+(?:an?|the|and|or|of|in|on|at|to|for|by|with|plus|about|over|around|its?|\d[\d.,]*)$/i, ""); }
  return `${s}...`;
}
/** The stored description, with the race date added when it has no year and there is room. */
export function guideDesc(r) {
  const own = guideYear(r) && !r.date_estimated && DESCS[r.slug]?.(longDate(r.edition_date), r.facts || {}, r);
  if (own) return own;
  const d = String(searchDesc(r) || r.content?.meta_description || r.content?.intro || "").replace(/\s+/g, " ").trim(), year = guideYear(r);
  if (!year || r.date_estimated || d.includes(year) || !d) return d;
  const x = `${d.replace(/([^.!?])$/, "$1.")} Race day: ${longDate(r.edition_date)}.`;
  return x.length <= MAX_DESC ? x : d;
}

const EMPTY_ANSWER = /^(?:(?:The|Its?) [\w' -]{2,60}? (?:is|are) not (?:published|listed|announced)(?: yet)?\.\s*)+$/i;
/** Questions with an answer. "The finish rate is not published." helps nobody, so that question is left out. */
export const realFaq = (faq) => (faq || []).filter((q) => !EMPTY_ANSWER.test(String(q.a || "").trim()));

// ---------- distance and state pages ----------
const miles = (r) => Number(r.facts?.distance_mi || r.distance_mi) || 0;
const limitH = (r) => Number(r.facts?.time_limit_hours) || 0;
/** Minutes a mile the time limit asks for. */
const need = (r) => (miles(r) && limitH(r) ? (limitH(r) * 60) / miles(r) : 0);
const paceText = (m) => { const s = Math.floor(m * 60 + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}/mi`; };
export const joinNames = (l) => l.join(", ").replace(/, ([^,]*)$/, " and $1");

/** "6 races in Texas: A, B and 4 more. Dates, climb ...": as many names as fit in a search result. */
export function listDesc(lead, names, tail) {
  let best = `${lead}. ${tail}`;
  for (let n = 1; n <= names.length; n++) { const rest = names.length - n, x = `${lead}: ${rest ? `${names.slice(0, n).join(", ")} and ${rest} more` : joinNames(names)}. ${tail}`; if (x.length <= MAX_DESC) best = x; }
  return best;
}

/** The part of a distance or state page that is only on that page: what stands out, and every race side by side. */
export function compareBlock(items, { BASE, esc, shortName }) {
  const list = [...items].sort((a, b) => String(a.edition_date || "9999").localeCompare(String(b.edition_date || "9999")));
  const link = (r) => `<a href="${BASE}/${esc(r.slug)}/">${esc(shortName(r))}</a>`;
  const top = (pool, by) => (pool.length > 1 ? pool.reduce((a, b) => (by(b) > by(a) ? b : a)) : null);
  const ahead = list.filter((r) => r.edition_date && r.edition_date >= DAY), climbed = list.filter((r) => r.facts?.elevation_gain_ft > 0 && miles(r)), timed = list.filter(need), cold = list.filter((r) => r.weather?.avg_low_f != null);
  const perMile = (r) => r.facts.elevation_gain_ft / miles(r), open = list.filter((r) => regType(r) === "open");
  const steep = top(climbed, perMile), flat = top(climbed, (r) => -perMile(r)), roomy = top(timed, need), tight = top(timed, (r) => -need(r)), hot = top(list.filter((r) => r.weather?.avg_high_f != null), (r) => r.weather.avg_high_f), icy = top(cold, (r) => -r.weather.avg_low_f);
  const facts = [
    ahead[0] ? `<b>Next on the calendar:</b> ${link(ahead[0])}, ${ahead[0].date_estimated ? "expected " : ""}${longDate(ahead[0].edition_date)}.` : "",
    `<b>Open for entry when we last checked:</b> ${open.length ? `${open.length} of ${list.length}: ${joinNames(open.slice(0, 6).map(link))}${open.length > 6 ? ", and more below" : ""}.` : "none that we could confirm."}`,
    steep && steep !== flat ? `<b>Most and least climbing:</b> ${link(steep)} has ${n0(Math.round(perMile(steep)))} ft a mile, ${link(flat)} has ${n0(Math.round(perMile(flat)))}.` : "",
    roomy && roomy !== tight ? `<b>Most and least time:</b> the limit at ${link(roomy)} works out to ${paceText(need(roomy))} with stops, at ${link(tight)} to ${paceText(need(tight))}.` : "",
    hot && icy && hot !== icy ? `<b>Warmest and coldest usual weather:</b> ${link(hot)} averages a high of ${hot.weather.avg_high_f}°F, ${link(icy)} a low of ${icy.weather.avg_low_f}°F, measured in the start town.` : "",
  ].filter(Boolean);
  const row = (r) => { const f = r.facts || {}, w = r.weather, st = entryStatus(r); return `<tr><td class="tap">${link(r).replace(">", "><b>").replace("</a>", "</b></a>")}<br><small>${esc([f.distance_label || r.distance_label, [r.city, r.state].filter(Boolean).join(", ")].filter(Boolean).join(" · "))}</small></td>
<td>${r.edition_date ? `${r.date_estimated ? "~" : ""}${longDate(r.edition_date)}` : "Date TBA"}${w?.avg_high_f != null && w?.avg_low_f != null ? `<br><small>usually ${w.avg_low_f} to ${w.avg_high_f}°F</small>` : ""}</td>
<td>${f.elevation_gain_ft ? `${n0(f.elevation_gain_ft)} ft` : "No climb figure yet"}<br><small>${limitH(r) ? `${limitH(r)} h limit, ${paceText(need(r))}` : "No time limit on file"}</small></td><td>${esc(st.text)}</td></tr>`; };
  return `<h2>What stands out</h2>
<ul>${facts.map((x) => `<li>${x}</li>`).join("")}</ul>
<h2 id="compare">All ${list.length} side by side</h2>
<div style="overflow-x:auto"><table class="regtable"><thead><tr><th>Race</th><th>Race date</th><th>Climb and time</th><th>Entry</th></tr></thead><tbody>
${list.map(row).join("\n")}
</tbody></table></div>
<p class="note">Pace is the time limit divided by the distance, stops included. A date with ~ is expected, not announced. These are the races we have a full guide for, not every race there is.</p>
<style>.regtable td{vertical-align:top;padding:10px 8px;border-top:1px solid var(--line)}.regtable th{text-align:left;padding:8px;color:var(--muted);font-weight:600}.regtable td:first-child{min-width:150px}@media (max-width:560px){.regtable thead{display:none}.regtable tr{display:block;border-top:1px solid var(--line);padding:8px 0}.regtable td{display:block;border:0;padding:3px 0}}</style>`;
}
