// The open race data page (Dec 23 2026, test 433): /races/data/ and one CSV with every ultra we cover: race day, place, distance, climb, time limit and,
// where a result list was counted, the finish rate. Race day, climb, limit and rate have the page they came from next to them. One without a page stays empty: nothing is guessed.
// Read Apr 1 2027: 100 Google views or one outside link = won; under 20 views and no link = no more work on it. The CSV's address never changes, others may point at it.
import { DAY, normStatus, isDay } from "./entrystatus.mjs";
import { CLIMB } from "./climbing.mjs";
import { toolFile, FINISH_RATES_PATH } from "./toolpages.mjs";
import { TABLE_PATH } from "./entrytable.mjs";

export const DATA_PATH = "/data/", DATA_CSV = "/data/ultra-race-data-2027.csv";
const YEAR = "2027", MIN_MI = 27;

// ---------- where a value comes from ----------
const host = (u) => { try { return new URL(u).hostname.replace(/^www\d?\./, "").toLowerCase(); } catch { return ""; } };
const SIGNUP = /(^|\.)(ultrasignup\.com|runsignup\.com|givesignup\.org|runreg\.com|racegoat\.com|raceroster\.com|race-monster\.com|webscorer\.com|opensplittime\.org)$/;
/** "race page" = the race's own site, "sign-up page" = where runners enter, "other listing" = somebody else's page. */
export function sourceType(url, r) {
  const h = host(url), own = host(r.facts?.official_website || r.website);
  if (own && (h === own || h.endsWith(`.${own}`) || own.endsWith(`.${h}`))) return "race page";
  return SIGNUP.test(h) ? "sign-up page" : "other listing";
}
const RANK = { "race page": 0, "sign-up page": 1, "other listing": 2 };
const nums = (s, unit) => [...String(s).replace(/(\d),(?=\d{3}\b)/g, "$1").matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\+?[ -]?(?:${unit})\\b`, "gi"))].map((m) => Number(m[1]));

// Does this source note speak about the value? A note that names other figures and not ours is no source for ours.
const SPEAKS = {
  date: (note, v) => {
    const years = [...note.matchAll(/\b20\d\d\b/g)].map((m) => m[0]);
    return /edition_date|\bdates?\b/i.test(note) && (!years.length || years.includes(v.slice(0, 4)));
  },
  climb: (note, v) => {
    if (!/elevation_gain|elevation gain|climbing|\bgain\b|\bclimb\b/i.test(note)) return false;
    const named = nums(note, "ft|feet").filter((n) => n >= 500);
    return !named.length || named.includes(v);
  },
  limit: (note, v, own) => {
    if (!/time_limit|time limit|\blimit\b|cut-?offs?\b/i.test(note)) return false;
    const named = nums(note, "h|hrs?|hours?");
    if (named.length) return named.includes(v);
    return /time_limit|time limit/i.test(note) || own; // "cutoffs" alone counts only on the race's own or its sign-up page
  },
};
/** The best page for a value as { url, type }, or null. The race's own page goes before the sign-up page, and that before somebody else's list. */
export function sourceOf(kind, value, r) {
  if (value == null || value === "") return null;
  const found = (Array.isArray(r.facts?.sources) ? r.facts.sources : []).filter((s) => /^https?:\/\//.test(s?.url || "")).map((s) => ({ url: s.url, type: sourceType(s.url, r), note: String(s.fields || "") }))
    .filter((s) => SPEAKS[kind](s.note, value, s.type !== "other listing"));
  found.sort((a, b) => RANK[a.type] - RANK[b.type]);
  return found[0] ? { url: found[0].url, type: found[0].type } : null;
}

// ---------- finish rates ----------
// Name in tools/100-mile-finish-rates-2026.csv -> guide. A race is only here when starters and finishers were counted.
export const RATE_SLUGS = { "Western States 100": "western-states-100", "Hardrock 100": "hardrock-100", "Burning River 100": "burning-river-100", "Run Rabbit Run 100": "run-rabbit-run-100", "Canyons 100M": "canyons-100", "Wasatch Front 100": "wasatch-100", "Leadville Trail 100": "leadville-100", "Superior 100": "superior-100", "Massanutten (MMT) 100": "massanutten-mountain-trails-100-mile-run-mmt-100", "Grindstone 100": "grindstone-100", "Eastern States 100": "eastern-states-100", "Kodiak 100": "kodiak-100", "HURT 100": "hurt-100" };
export function finishRates(csv = toolFile("100-mile-finish-rates-2026.csv")) {
  const [head, ...rows] = csv.trim().split(/\r?\n/).map((l) => l.split(","));
  return new Map(rows.map((c) => { const x = Object.fromEntries(head.map((k, i) => [k, c[i]])); return [RATE_SLUGS[x.race], { year: x.year, starters: Number(x.starters), finishers: Number(x.finishers), pct: Number(x.finish_rate_pct), climb: Number(x.climb_ft), url: x.source }]; }));
}

// ---------- entry ----------
/** How you get in, as stored: the reader's browser compares the dates with its own day (assets/tool-finish.js), so no status is worked out here. "open" or "full" without a page = empty. */
function entryOf(r) {
  const g = r.facts?.registration;
  if (!g || typeof g !== "object" || !g.status) return null;
  const status = normStatus(g), day = (d) => (isDay(d) ? d : null);
  if ((status === "open" || status === "full") && !g.source_url) return null;
  return { status: status === "open" && day(g.opens) && g.opens > DAY ? "not_open" : status, type: g.type || null, opens: day(g.opens), closes: day(g.closes) };
}

// ---------- rows ----------
const num = (v) => (Number(v) > 0 ? Number(v) : null);
/** The measured miles of the course (facts, "102.3"), as the guide uses for feet per mile; the race's own column is often the name's round number. */
const miles = (r) => num(r.facts?.distance_mi) || num(r.distance_mi) || 0;
/** One row per ultra of the year, by race day. A value is null when no page we can name gives it. */
export function dataRows(races, { ORIGIN, BASE, shortName }) {
  const rates = finishRates();
  return races.filter((r) => miles(r) >= MIN_MI && String(r.edition_date || "").startsWith(YEAR)).map((r) => {
    const f = r.facts || {}, c = CLIMB[r.slug], ft = num(f.elevation_gain_ft), hours = num(f.time_limit_hours), rate = rates.get(r.slug) || null;
    const date = sourceOf("date", r.edition_date, r), limit = sourceOf("limit", hours, r);
    // The 95 to 110 mile races have their climb checked by hand in climbing.mjs, so that page counts and nothing else.
    const climb = c ? (c.by !== "unproven" && c.ft === ft ? { url: c.url, type: sourceType(c.url, r) } : null) : sourceOf("climb", ft, r);
    const mi = miles(r);
    return { slug: r.slug, name: shortName(r), city: r.city || "", state: r.state || "", mi, guide: `${ORIGIN}${BASE}/${r.slug}/`,
      date: date ? r.edition_date : null, dateStatus: r.date_estimated ? "expected" : "confirmed", dateSrc: date,
      climb: climb ? ft : null, perMile: climb ? Math.round(ft / mi) : null, climbSrc: climb,
      limit: limit ? hours : null, pace: limit ? Math.floor((hours * 60) / mi * 10) / 10 : null, limitSrc: limit,
      rate, entry: entryOf(r), note: climb && rate && rate.climb !== ft ? `The ${rate.year} finish rate is from a course with ${rate.climb.toLocaleString("en-US")} ft of climbing.` : "" };
  }).sort((a, b) => String(a.date || "9999").localeCompare(String(b.date || "9999")) || a.name.localeCompare(b.name));
}

// ---------- the file ----------
// Column -> [value of a row, what it says]. The page prints this list, so file and explanation can't drift apart.
export const COLUMNS = [
  ["race", (x) => x.name, "Name of the race"],
  ["city", (x) => x.city, "Nearest town, or where the race starts"],
  ["state", (x) => x.state, "US state"],
  ["distance_mi", (x) => x.mi, "Length of the course in miles, which can differ from the number in the name. A race with several distances is listed once, with the one our guide covers"],
  ["race_date", (x) => x.date, `First day of the ${YEAR} race (year-month-day)`],
  ["race_date_status", (x) => (x.date ? x.dateStatus : ""), "confirmed = the race has published the day; expected = worked out from earlier years"],
  ["race_date_source", (x) => x.dateSrc?.url, "Page the day came from"],
  ["climb_ft", (x) => x.climb, "Total climbing in feet"],
  ["climb_ft_per_mile", (x) => x.perMile, "climb_ft divided by distance_mi"],
  ["climb_source", (x) => x.climbSrc?.url, "Page the climbing figure came from"],
  ["climb_source_type", (x) => x.climbSrc?.type, "race page, sign-up page or other listing"],
  ["time_limit_hours", (x) => x.limit, "Hours to finish, from the start to the final cutoff"],
  ["limit_pace_min_per_mile", (x) => x.pace, "Slowest average pace that still makes the limit, stops included, rounded down"],
  ["time_limit_source", (x) => x.limitSrc?.url, "Page the time limit came from"],
  ["time_limit_source_type", (x) => x.limitSrc?.type, "race page, sign-up page or other listing"],
  ["finish_rate_pct", (x) => x.rate?.pct, "Finishers divided by starters, only where we could read both"],
  ["finish_rate_year", (x) => x.rate?.year, "Year of that result"],
  ["starters", (x) => x.rate?.starters, "Runners who started that year"],
  ["finishers", (x) => x.rate?.finishers, "Runners who finished in time that year"],
  ["finish_rate_source", (x) => x.rate?.url, "Result list or report"],
  ["note", (x) => x.note, "Anything you need to know to read the row right"],
  ["guide", (x) => x.guide, "Our page about the race"],
  ["entry_status", (x) => x.entry?.status, "When we last looked: open, not_open, not_announced, full or closed. Compare it with the two dates; a race can fill up any day"],
  ["entry_type", (x) => x.entry?.type, "first-come, lottery or qualifier (you need an earlier finish to enter)"],
  ["entry_opens", (x) => x.entry?.opens, "Day entry or the lottery opens (year-month-day)"],
  ["entry_closes", (x) => x.entry?.closes, "Last day to enter (year-month-day)"],
];
// A cell that starts with = + - @ would run as a formula in a spreadsheet.
const cell = (v) => { const s = String(v ?? "").replace(/\s+/g, " ").trim(), t = /^[=+\-@]/.test(s) ? `'${s}` : s; return /[",]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export const dataCsv = (races, h) => `${[COLUMNS.map((c) => c[0]), ...dataRows(races, h).map((x) => COLUMNS.map((c) => c[1](x)))].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;

// ---------- the page ----------
const LICENSE = "https://creativecommons.org/licenses/by/4.0/";
export function raceDataPage(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, page } = h, rows = dataRows(races, h), n = (v) => Number(v).toLocaleString("en-US");
  const have = (k) => rows.filter((x) => x[k] != null), url = `${ORIGIN}${BASE}${DATA_PATH}`, csv = `${ORIGIN}${BASE}${DATA_CSV}`;
  const hundreds = rows.filter((x) => x.mi >= 95 && x.mi <= 110), top = (list, k, dir, count = 3) => [...list].filter((x) => x[k] != null).sort((a, b) => dir * (a[k] - b[k]) || a.name.localeCompare(b.name)).slice(0, count);
  const link = (x) => `<a href="${BASE}/${esc(x.slug)}/">${esc(x.name)}</a>`, src = (s, what) => (s ? `<br><a class="src" href="${esc(s.url)}" rel="nofollow noopener" target="_blank" aria-label="${esc(what)}: ${esc(s.type || "result list")}">${esc(s.type || "result list")}</a>` : "");
  const steep = top(hundreds, "perMile", -1), tight = top(hundreds, "pace", 1), rated = rows.filter((x) => x.rate).sort((a, b) => a.rate.pct - b.rate.pct);
  const facts = [
    steep.length === 3 && `<li><b>Most climbing per mile, 100-milers:</b> ${steep.map((x) => `${link(x)} (${n(x.perMile)} ft)`).join(", ")}.</li>`,
    tight.length === 3 && `<li><b>Tightest time limits, 100-milers:</b> ${tight.map((x) => `${link(x)} (${x.pace} minutes per mile)`).join(", ")}.</li>`,
    rated.length > 2 && `<li><b>Finish rates:</b> from ${rated[0].rate.pct}% at ${link(rated[0])} to ${rated.at(-1).rate.pct}% at ${link(rated.at(-1))}, in the ${rated.length} races where starters and finishers were counted.</li>`,
  ].filter(Boolean);
  const cite = `100 Mile Supply, US ultramarathon race data ${YEAR}, ${url}`;
  const body = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · Open data</div>
<h1>US ultramarathon race data, ${YEAR}</h1>
<p class="sub">Race day, distance, climbing and time limit for ${rows.length} US ultras in one table. Each race day, climb, time limit and finish rate links to the page it came from. Free to use, with credit.</p>
<p><a class="btn" href="${BASE}${DATA_CSV}" download>Download the CSV</a></p>
<p class="note">${rows.length} races · ${have("climb").length} with climbing · ${have("limit").length} with a time limit · ${rated.length} with a finish rate · Built ${esc(fmtDate(DAY))}</p></section>
${facts.length ? `<h2>What stands out</h2>\n<ul>${facts.join("\n")}</ul>` : ""}
<h2 id="table">The table</h2>
<p>An empty cell means we found no page that gives the number, not that there is none.</p>
<div class="dwrap" tabindex="0" role="region" aria-label="Race data table"><table class="dtable"><thead><tr><th scope="col">Race</th><th scope="col">Race day</th><th scope="col">Miles</th><th scope="col">Climb</th><th scope="col">Time limit</th><th scope="col">Finish rate</th></tr></thead><tbody>
${rows.map((x) => `<tr><th scope="row">${link(x)}<br><small>${esc([x.city, x.state].filter(Boolean).join(", "))}</small></th><td>${x.date ? `${x.dateStatus === "expected" ? "~" : ""}${esc(fmtDate(x.date))}${src(x.dateSrc, "Source of the race day")}` : ""}</td><td>${x.mi}</td><td>${x.climb ? `${n(x.climb)} ft${src(x.climbSrc, "Source of the climbing figure")}` : ""}</td><td>${x.limit ? `${x.limit} h${src(x.limitSrc, "Source of the time limit")}` : ""}</td><td>${x.rate ? `${x.rate.pct}%<br><small>${x.rate.year}</small>${src({ url: x.rate.url }, "Source of the finish rate")}` : ""}</td></tr>`).join("\n")}
</tbody></table></div>
<p class="note">~ means an expected race day.${rows.filter((x) => x.note).map((x) => ` ${esc(x.name)}: ${esc(x.note)}`).join("")}</p>
<h2 id="columns">What is in the CSV</h2>
<div style="overflow-x:auto"><table class="dcols"><thead><tr><th scope="col">Column</th><th scope="col">What it says</th></tr></thead><tbody>
${COLUMNS.map(([k, , d]) => `<tr><td><code>${k}</code></td><td>${esc(d)}</td></tr>`).join("\n")}
</tbody></table></div>
<h2 id="method">Where the numbers come from</h2>
<ul><li>We take a number from the race's own page when it is there, then from its sign-up page, then from somebody else's list. The CSV says which.</li>
<li>Races measure climbing in different ways, so treat small differences between two races as noise.</li>
<li>A time limit can belong to last year's race when the ${YEAR} rules are not out yet. The race's own page always wins.</li>
<li>These are the ultras we have written a guide for, not every ultra in the country.</li>
<li>The table is rebuilt from our race guides several times a day, so a correction shows up in both.</li></ul>
<h2 id="use">Use it</h2>
<p>The data is under <a href="${LICENSE}" rel="license noopener" target="_blank">Creative Commons Attribution 4.0</a>: use it anywhere, also commercially, change it, and name the source with a link to this page. For example:</p>
<p><code class="cite">${esc(cite)}</code></p>
<p>Found a wrong number? Write to <a href="mailto:support@100milesupply.com">support@100milesupply.com</a> with the page that has the right one.</p>
<p class="note">See also: <a href="${BASE}${FINISH_RATES_PATH}">how many people finish a 100-mile race</a>${h.table ? `, <a href="${BASE}${TABLE_PATH}">entry dates for your own site</a>` : ""}, <a href="${BASE}/registration-2027/">how to get into each race</a>.</p>
<p class="note">We're independent and not affiliated with any race.</p>
<style>.dwrap{overflow-x:auto;max-height:80vh;border:1px solid var(--line);border-radius:12px}.dtable{border-collapse:collapse;width:100%}.dtable th,.dtable td{text-align:left;vertical-align:top;padding:9px 10px;border-top:1px solid var(--line);font-weight:400}.dtable td{white-space:nowrap}.dtable tbody th{min-width:150px}.dtable thead th{position:sticky;top:0;background:var(--panel);font-weight:700;white-space:nowrap;border-top:0}.dtable tbody th>a{font-weight:700}.dtable small{color:var(--muted)}.dtable .src{font-size:13px;color:var(--muted);display:inline-block;padding:4px 0}.dcols td{padding:8px;vertical-align:top;border-top:1px solid var(--line)}.dcols th{text-align:left;padding:8px}.cite{overflow-wrap:anywhere}@media(max-width:640px){.dtable tbody th>a,.dtable .src{display:inline-flex;align-items:center;min-height:44px}}@media print{.dwrap{max-height:none;overflow:visible}}</style>`;
  const about = `Race day, place, distance, climbing, time limit and, where starters and finishers were counted, finish rate for ${rows.length} US ultramarathons in ${YEAR}. Race days, climbs, time limits and finish rates each have the page they came from next to them.`;
  return page({ title: `US Ultramarathon Race Data ${YEAR}: Free Table and CSV`, path: `${BASE}${DATA_PATH}`, plan: false, body,
    description: `Race day, distance, climbing and time limit for ${rows.length} US ultras in ${YEAR}, with the page each figure came from. Free table and CSV, CC BY 4.0.`,
    jsonld: [{ "@context": "https://schema.org", "@type": "Dataset", name: `US ultramarathon race data ${YEAR}`, alternateName: `100-mile and ultra race climbing, cutoffs and finish rates ${YEAR}`, description: about, url, license: LICENSE, isAccessibleForFree: true, dateModified: DAY,
      temporalCoverage: `${YEAR}-01-01/${YEAR}-12-31`, spatialCoverage: { "@type": "Place", name: "United States" }, keywords: ["ultramarathon", "100-mile race", "trail running", "elevation gain", "cutoff times", "finish rate"],
      creator: { "@type": "Organization", name: "100 Mile Supply", url: `${ORIGIN}/` }, variableMeasured: ["Distance (miles)", "Climbing (feet)", "Time limit (hours)", "Finish rate (percent)"],
      distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: csv }] },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` }, { "@type": "ListItem", position: 2, name: `Race data ${YEAR}`, item: url }] }] });
}
