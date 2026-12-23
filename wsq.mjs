// "Western States qualifying races" hub (sprint job 307, Dec 17 2026): every race we have a guide for that is on the
// official Western States qualifying list, with the 2027 race date, the qualifying time limit and registration status.
// Hand facts are only the WSQ table below, copied from https://www.wser.org/qualifying-races/ on Dec 17 2026
// and re-read in full on Dec 22 2026 (job 745).
// Dec 23 2026 (nd-0040-f): the rows from A to "No Business" were read again and compared with all 136 guides. The rows after that would not load.
// For those the Dec 22 reading stands, and every one of them is also on the 2027 list with the same limit. Still open there: Siskiyou Out Back, Worlds End.
// Everything else (dates, registration, stats) comes from races.facts, so the page keeps itself current.
import { regType, entrySummary, entryStatus, DAY } from "./entrystatus.mjs";

export const WSQ_PATH = "/western-states-qualifiers/";
export const WSQ_SOURCE = "https://www.wser.org/qualifying-races/";

// 2028 lottery qualifying window (official): a finish between these dates counts.
export const WSQ_WINDOW = { lottery: 2028, from: "2026-11-09", to: "2027-11-07", nextLottery: 2029 };

// slug -> { d: distance class on the list, limit: qualifying time limit as listed, list: "2028" if seen on the 2028 list,
// "2027" if checked only on the 2027 list (shows a "confirm" note) }.
export const WSQ = {
  "angeles-crest-100-mile-endurance-run-ac100": { d: "100M", limit: "33 hours", list: "2028" },
  "arkansas-traveller-100": { d: "100M", limit: "30 hours", list: "2028" },
  "bear-100": { d: "100M", limit: "36 hours", list: "2028" },
  "bighorn-100": { d: "100M", limit: "35 hours", list: "2028" },
  "brazos-bend-100": { d: "100M", limit: "32 hours", list: "2028" },
  "brink-100": { d: "100M", limit: "38:40", list: "2028" },
  "burning-river-100": { d: "100M", limit: "32 hours", list: "2028" },
  "canyons-100": { d: "100M", limit: "35 hours", list: "2028" },
  "cascade-crest-100": { d: "100M", limit: "35 hours", list: "2028", note: "Cut-off updated for a course change" },
  "eastern-states-100": { d: "100M", limit: "36 hours", list: "2028" },
  "grindstone-100": { d: "100M", limit: "36 hours", list: "2028" },
  "hardrock-100": { d: "100M", limit: "48 hours", list: "2028" },
  "hellbender-100": { d: "100M", limit: "40 hours", list: "2028" },
  "hurt-100": { d: "100M", limit: "36 hours", list: "2028" },
  "hennepin-hundred": { d: "100M", limit: "30 hours", list: "2028" },
  "high-lonesome-100": { d: "100M", limit: "37 hours", list: "2028" },
  "imtuf-100": { d: "100M", limit: "36 hours", list: "2028" },
  "indiana-trail-100": { d: "100M", limit: "30 hours", list: "2028" },
  "javelina-jundred": { d: "100M", limit: "30 hours", list: "2028" },
  "kettle-moraine-100": { d: "100M", limit: "30 hours", list: "2028" },
  "kodiak-100": { d: "100M", limit: "36 hours", list: "2028" },
  "leadville-100": { d: "100M", limit: "30 hours", list: "2028" },
  "massanutten-mountain-trails-100-mile-run-mmt-100": { d: "100M", limit: "36 hours", list: "2028" },
  "mogollon-monster-100": { d: "100M", limit: "38 hours", list: "2028" },
  "mohican-100": { d: "100M", limit: "32 hours", list: "2028" },
  "mountain-lakes-100": { d: "100M", limit: "30 hours", list: "2028" },
  "cruel-jewel-100": { d: "106M", limit: "48 hours", list: "2028" },
  "cocodona-250": { d: "250M", limit: "125 hours", list: "2028" },
  "moab-240": { d: "238M", limit: "108 hours", list: "2028" },
  "bigfoot-200": { d: "206M", limit: "100 hours", list: "2028" },
  "black-canyon-100k": { d: "100K", limit: "17 hours", list: "2028" },
  "gorge-waterfalls-100k": { d: "100K", limit: "17 hours", list: "2028" },
  "miwok-100k-trail-race": { d: "100K", limit: "15:30:59", list: "2028" },
  "pinhoti-100": { d: "100M", limit: "32 hours", list: "2028" },
  "rio-del-lago-100": { d: "100M", limit: "30 hours", list: "2028" },
  "rocky-raccoon-100": { d: "100M", limit: "30 hours", list: "2028" },
  "run-rabbit-run-100": { d: "100M", limit: "38 hours", list: "2028" },
  "superior-100": { d: "100M", limit: "38 hours", list: "2028" },
  "tahoe-rim-trail-100": { d: "100M", limit: "36 hours", list: "2028" },
  "umstead-100": { d: "100M", limit: "30 hours", list: "2028" },
  "vermont-100": { d: "100M", limit: "30 hours", list: "2028" },
  "wasatch-100": { d: "100M", limit: "36 hours", list: "2028" },
  "zion-100": { d: "100M", limit: "36 hours", list: "2028" },
  "sean-obrien-100k": { d: "100K", limit: "17 hours", list: "2028" },
  "waldo-100k": { d: "100K", limit: "18 hours", list: "2028" },
  "canal-corridor-100": { d: "100M", limit: "30 hours", list: "2028" },
  "rabid-raccoon-100": { d: "100M", limit: "36 hours", list: "2028" },
  "san-diego-100": { d: "100M", limit: "32 hours", list: "2028", note: "The list still shows June; the 2027 race is April 30" },
  "yeti-100": { d: "100M", limit: "30 hours", list: "2028" },
  "never-summer-100k": { d: "100K", limit: "24 hours", list: "2028" },
  "quicksilver-100k": { d: "100K", limit: "17 hours", list: "2028" },
  "twisted-branch-100k": { d: "100K", limit: "20 hours", list: "2028" },
  "laurel-highlands-ultra": { d: "70.5M", limit: "22 hours", list: "2028" },
  // Read on the official 2028 list on Dec 23 2026. Georgia Death Race is only on the 2027 list (its 2026 race), so it is not here.
  // Neither is Lake Sonoma: the race says a 19-hour finish counts for 2028, but the official list had no such row in three readings. The Western
  // States page says "An event that is not on the list cannot be used as a qualifier". Put it back when the row is there.
  "co-canal-100": { d: "100M", limit: "30 hours", list: "2028" },
  "crazy-mountain-100": { d: "100M", limit: "36 hours", list: "2028" },
  "cuyamaca-100k": { d: "100K", limit: "17 hours", list: "2028" },
  "tahoe-200": { d: "202M", limit: "100 hours", list: "2028" },
};

export const isWsQualifier = (slug) => Object.prototype.hasOwnProperty.call(WSQ, slug);

/** "36 hours" -> 36, "38:40" -> 38.67, "15:30:59" -> 15.52 */
export const limitHours = (limit) => { const c = String(limit || "").match(/^(\d+):(\d\d)/), h = String(limit || "").match(/^([\d.]+) hours/); return c ? +c[1] + +c[2] / 60 : h ? +h[1] : null; };
const limitWords = (limit) => { const c = String(limit || "").match(/^(\d+):(\d\d)/); return c ? `${+c[1]} hours ${+c[2]} minutes` : limit; };
/** The race's own limit when it is longer than the Western States one: finish in between and you get a medal but no qualifier. */
export const longerRaceLimit = (r) => { const own = Number(r.facts?.time_limit_hours), ws = limitHours(WSQ[r.slug]?.limit); return isWsQualifier(r.slug) && ws && own > ws + 0.05 ? own : null; };

/** One line for the race's own guide: the time that counts, and which lottery the next edition is for. "" when the race is not in the table. */
export function qualifierLine(r) {
  if (!isWsQualifier(r.slug)) return "";
  const W = WSQ_WINDOW, d = r.edition_date, limit = limitWords(WSQ[r.slug].limit), own = longerRaceLimit(r);
  const gap = own ? ` The race itself gives you ${own} hours, so a slower finish does not count.` : "";
  if (d && d > W.to) return `Western States qualifier: this race is on the ${W.lottery} list with a limit of ${limit}, but its next date is after that window closes. It can only count for the ${W.nextLottery} lottery, and that list is not out yet.${gap}`;
  return `Western States qualifier: finish within ${limit} and it counts for the ${W.lottery} lottery.${gap}`;
}

export function wsqPage(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page } = h;
  const today = DAY;
  const W = WSQ_WINDOW;
  const rows = races.filter((r) => isWsQualifier(r.slug)).map((r) => ({ r, q: WSQ[r.slug] }));
  if (rows.length < 5) return null;
  const inWindow = (r) => r.edition_date && r.edition_date >= W.from && r.edition_date <= W.to;
  const byDate = (a, b) => String(a.r.edition_date || "9999").localeCompare(String(b.r.edition_date || "9999"));
  const cls = (x) => (x.q.d === "100K" ? "100k" : x.q.d === "100M" ? "100m" : "long");
  const counts = rows.filter((x) => inWindow(x.r)).sort(byDate);
  const later = rows.filter((x) => !inWindow(x.r)).sort(byDate);
  const c100 = counts.filter((x) => cls(x) === "100m"), c100k = counts.filter((x) => cls(x) === "100k"), cLong = counts.filter((x) => cls(x) === "long");
  const openNow = counts.filter((x) => regType(x.r) === "open");
  const soonest = openNow.filter((x) => x.r.edition_date >= today).slice(0, 5);
  const tighter = rows.filter((x) => longerRaceLimit(x.r)).sort(byDate);
  const unconfirmed = rows.filter((x) => x.q.list !== "2028");

  const date = (r) => r.edition_date ? (r.date_estimated ? `~${fmtDate(r.edition_date)}` : fmtDate(r.edition_date)) : "Date TBA";
  const where = (r) => [r.city, r.state].filter(Boolean).join(", ");
  const regLink = (r) => { const u = r.facts?.registration?.source_url || r.facts?.official_website || r.website; return u ? ` <a href="${esc(u)}" rel="nofollow noopener" target="_blank">Official site</a>` : ""; };
  const limitCell = (r, q) => `${q.limit ? `<b>${esc(q.limit)}</b>${paceText(q) ? `<br><small>${paceText(q)} with stops</small>` : ""}` : "See official list"}${q.list !== "2028" ? `<br><small class="note">On the ${WSQ_WINDOW.lottery - 1} list; confirm for ${W.lottery}</small>` : ""}${q.note ? `<br><small class="note">${esc(q.note)}</small>` : ""}${longerRaceLimit(r) ? `<br><small class="note">The race gives you ${longerRaceLimit(r)} hours</small>` : ""}`;
  // Pace the listed limit asks for, from the distance class on the official list.
  const miles = (q) => { const m = parseFloat(q.d); return Number.isFinite(m) ? (/K$/.test(q.d) ? m * 0.621371 : m) : null; };
  const mins = (q) => { const h = limitHours(q.limit); return h ? h * 60 : null; };
  const pace = (q) => { const m = miles(q), t = mins(q); return m && t ? t / m : null; };
  const paceText = (q) => { const p = pace(q); if (p == null) return ""; const s = Math.floor(p * 60 + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}/mi`; };
  const table = (list) => `<div style="overflow-x:auto"><table class="regtable"><thead><tr><th>Race</th><th>Race date</th><th>Finish within</th><th>Registration</th></tr></thead><tbody>
${list.map(({ r, q }) => `<tr><td><a href="${BASE}/${esc(r.slug)}/"><b>${esc(shortName(r))}</b></a><br><small>${esc(q.d)} · ${esc(where(r))}</small></td>
<td>${esc(date(r))}</td><td>${limitCell(r, q)}</td><td><b>${esc(entryStatus(r).text)}</b><br><small>${esc(entrySummary(r, 180))}</small>${regLink(r)}</td></tr>`).join("\n")}
</tbody></table></div>`;
  const roomiest = openNow.filter((x) => cls(x) === "100m" && pace(x.q)).sort((a, b) => pace(b.q) - pace(a.q)).slice(0, 3);
  const names = (list) => list.map((x) => shortName(x.r)).join(", ").replace(/, ([^,]*)$/, " and $1");
  const srcA = `<a href="${WSQ_SOURCE}" rel="noopener" target="_blank">official qualifying list</a>`;

  const faq = [
    { q: `What is the qualifying window for the ${W.lottery} Western States lottery?`, a: `A finish counts if the race is run between ${fmtDate(W.from)} and ${fmtDate(W.to)}, per the official qualifying list. Only events on that list count, within each race's listed time limit, and virtual events don't count.` },
    { q: `Which 100-milers qualify for Western States ${W.lottery}?`, a: `From the races we cover, these 100-milers fall in the ${W.lottery} window and are on the official list: ${names(c100)}. The full list has many more, including races outside the US.` },
    ...(c100k.length ? [{ q: "Can a 100K qualify for Western States?", a: `Yes. 100K races on the official list count if you finish inside their listed limit, often 17 to 20 hours. From our guides: ${names(c100k)}.` }] : []),
    ...(openNow.length ? [{ q: "Which Western States qualifiers can I still sign up for?", a: `Open now, first come, from the races we cover: ${names(openNow)}. Each row links to the official registration page.` }] : []),
    { q: "Does finishing inside the race's own cutoff always count?", a: `Not always. Western States sets its own time limit for each qualifier.${tighter.length ? ` These are tighter than the race's own cutoff: ${tighter.map((x) => `${shortName(x.r)} (${x.q.limit}, the race gives ${longerRaceLimit(x.r)})`).join(", ")}.` : ""} Check the Finish within column and the official list.` },
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) };
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: `Western States ${W.lottery} qualifying races`, itemListElement: counts.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${x.r.slug}/`, name: shortName(x.r) })) };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` },
    { "@type": "ListItem", position: 2, name: "Western States qualifiers", item: `${ORIGIN}${BASE}${WSQ_PATH}` }] };

  const body = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · 100 milers</div>
<h1>Western States qualifying races for the ${W.lottery} lottery</h1>
<p class="sub">To enter the Western States lottery you need a finish at a race on the official qualifying list, inside its time limit. For the ${W.lottery} lottery the window is ${esc(fmtDate(W.from))} to ${esc(fmtDate(W.to))}. Here are the ${counts.length} qualifiers we have full guides for that fall in that window, with the time you need, the race date and whether you can sign up today. Updated ${esc(fmtDate(today))}.</p>
<p class="meta"><a class="chip" href="#q100">100-milers (${c100.length})</a>${c100k.length ? `<a class="chip" href="#q100k">100Ks (${c100k.length})</a>` : ""}${cLong.length ? `<a class="chip" href="#qlong">Other distances (${cLong.length})</a>` : ""}${later.length ? `<a class="chip" href="#later">Next window (${later.length})</a>` : ""}</p>
<div class="capture noprint"><p><b>Chasing a Western States ticket?</b> Get an email when registration opens, prices rise or lotteries close for the qualifiers we cover. Free.</p>${signupBox("", "Send me registration alerts", "hub:wsq:top")}</div></section>

<h2>What counts for the ${W.lottery} lottery</h2>
<div class="cards">
<div class="card"><h3>${esc(fmtDate(W.from))} to ${esc(fmtDate(W.to))}</h3><p>Your qualifying finish must fall in this window for the ${W.lottery} lottery.</p></div>
<div class="card"><h3>Inside the listed limit</h3><p>Western States sets a time for each qualifier. Some are tighter than the race's own cutoff.</p></div>
<div class="card"><h3>${openNow.length} open now</h3><p>Qualifiers in the window you can sign up for today, first come.</p></div>
</div>
<p class="note">Qualifier list and time limits: the ${srcA}, checked ${esc(fmtDate("2026-12-22"))}. The official list always wins. We're independent and not affiliated with Western States or any race.</p>

${soonest.length ? `<h2 id="next">Soonest qualifiers you can still enter</h2>
<ol>${soonest.map((x) => `<li><a href="${BASE}/${esc(x.r.slug)}/"><b>${esc(shortName(x.r))}</b></a>, ${esc(date(x.r))}: finish in ${esc(x.q.limit)}${paceText(x.q) ? ` (${paceText(x.q)})` : ""}</li>`).join("")}</ol>` : ""}
${roomiest.length ? `<p><b>Most time per mile among the open 100-milers:</b> ${roomiest.map((x) => `${esc(shortName(x.r))} (${paceText(x.q)})`).join(", ")}. More time does not mean an easier race, so check the climb in each guide.</p>` : ""}

<h2 id="q100">100-mile qualifiers (${c100.length})</h2>
<p>Sorted by race date. The Finish within column is the Western States time limit, not always the race's own cutoff.</p>
${table(c100)}

${c100k.length ? `<h2 id="q100k">100K qualifiers (${c100k.length})</h2>
<p>A shorter way in: finish one of these 100Ks inside the listed time.</p>
${table(c100k)}` : ""}

${cLong.length ? `<h2 id="qlong">Other distances that also qualify (${cLong.length})</h2>
<p>From 70 miles up to 250. These races are on the list too.</p>
${table(cLong)}` : ""}

${later.length ? `<h2 id="later">Run after ${esc(fmtDate(W.to))}: counts for ${W.nextLottery} (${later.length})</h2>
<p>These qualifiers fall outside the ${W.lottery} window on their next date, so a finish there counts toward the ${W.nextLottery} lottery instead.</p>
${table(later)}` : ""}

${unconfirmed.length ? `<p class="note">Rows marked "confirm" were on the official list for the ${W.lottery - 1} lottery; we could not yet read them on the ${W.lottery} list, so check the official list before you rely on them.</p>` : ""}

<h2>Questions</h2>
${faq.map((q) => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join("\n")}

<div class="card capture noprint" style="margin-top:20px"><p><b>Picked your qualifier?</b> Every guide has the course, cutoffs, aid station gaps and a free pace calculator. Leave your email for registration alerts and new guides.</p>${signupBox("", "Send me registration alerts", "hub:wsq:end")}</div>
<p class="noprint" style="margin-top:14px"><a href="${BASE}/western-states-100/">Western States 100 race guide</a> · <a href="${BASE}/100-mile-races-still-open-2027/">100s still open for 2027</a> · <a href="${BASE}/registration-2027/">All 2027 registration and lottery dates</a> · <a href="${BASE}/first-100-mile-races/">Best first 100-mile races</a></p>
<style>.regtable td{vertical-align:top;padding:10px 8px;border-top:1px solid var(--line)}.regtable th{text-align:left;padding:8px;color:var(--muted);font-weight:600}.regtable td:first-child{min-width:150px}.regtable td:nth-child(2){white-space:nowrap}@media (max-width:560px){.regtable thead{display:none}.regtable tr{display:block;border-top:1px solid var(--line);padding:8px 0}.regtable td{display:block;border:0;padding:3px 0;white-space:normal!important}}</style>
<script src="${BASE}/assets/race.js?v=${today}" defer></script>`;

  return page({
    title: `Western States Qualifying Races ${W.lottery}: Dates, Time Limits, Open Now`,
    description: `${counts.length} Western States qualifiers in the ${W.lottery} lottery window (${fmtDate(W.from)} to ${fmtDate(W.to)}): race dates, the time you need, and which you can enter today.`,
    path: `${BASE}${WSQ_PATH}`, body, jsonld: [faqLd, listLd, crumbs],
  });
}
