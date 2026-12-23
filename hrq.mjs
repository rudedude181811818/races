// "Hardrock 100 qualifiers you can still enter" hub (sprint job 261, Dec 21 2026): the official Hardrock qualifier list
// crossed with registration status, for runners who missed the 2027 draw and need a finish for the 2028 one.
// Hand facts are only the lists below, copied from the official "HRH Qualifiers" sheet embedded on
// https://hardrock100.com/hardrock-qualify.php (read Dec 21 2026, again row by row on Dec 23: no change). Dates, entry status and stats come from races.facts,
// so rows move between the tables by themselves as windows open and close. Plain text only: no logo, not affiliated.
import { regType, entrySummary, DAY } from "./entrystatus.mjs";

export const HRQ_PATH = "/hardrock-100-qualifiers/";
const CHECKED = "2026-12-23";
const LIST_PAGE = "https://hardrock100.com/hardrock-qualify.php";
const LOTTERY_PAGE = "https://hardrock100.com/hardrock-lottery.php";
const LOTTERY = 2028, COUNT_FROM = "2026-01-01", COUNT_TO = "2027-12-31";

// Our guides whose race has BOTH 2026 and 2027 in the "2028 Hardrock" columns.
const HRQ = ["cruel-jewel-100", "scout-mountain-ultras-100-mile", "high-lonesome-100", "cascade-crest-100", "wasatch-100",
  "mogollon-monster-100", "run-rabbit-run-100", "imtuf-100", "bear-100", "hellbender-100", "crazy-mountain-100", "wyoming-range-100", "dark-divide-100"];
// US races on the list, for the names we have no guide for yet: [slug that would cover it, name, month].
const US_OTHER = [["hellbender-100", "Hellbender 100", "May"], ["crazy-mountain-100", "Crazy Mountain 100", "July"], ["wyoming-range-100", "Wyoming Range 100", "August"], ["dark-divide-100", "Dark Divide 100", "September"]];
const ABROAD = [["March", "Northburn Station 100 (New Zealand)"], ["April", "Alpine Challenge 100 (Australia), Patagonia Run 100 (Argentina), Sandnes Ultra Trail 100 (Norway)"],
  ["May", "Hardcore 165K (Philippines)"], ["June", "Ultra Coahuila 163K (Mexico)"],
  ["August", "Fat Dog 120 (Canada), Swiss Alps 160K (Switzerland), UTMB (France), L'Echappée Belle 154K (France)"],
  ["September", "Ultra Tour Monte Rosa 170K (Switzerland), Pirin Ultra 160K (Bulgaria)"],
  ["October", "Lake Biwa 100 (Japan), Diagonale des Fous 170K (Réunion)"], ["November", "Ultra-Trail Cape Town (South Africa), Grampian Peaks 100 (Australia)"]];
// Last year that counts, for races the sheet has stopped listing.
const DROPPED = [["tahoe-200", "Tahoe 200", 2026], ["bighorn-100", "Bighorn 100", 2025], ["bigfoot-200", "Bigfoot 200", 2025], ["plain-100-endurance-runs", "Plain 100", 2025]];

export const isHrQualifier = (slug) => HRQ.includes(slug);

export function hrqPage(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page } = h;
  const today = DAY;
  const have = new Map(races.map((r) => [r.slug, r]));
  const reg = (r) => (r.facts?.registration && typeof r.facts.registration === "object" ? r.facts.registration : {});
  const byDate = (a, b) => String(a.edition_date || "9999").localeCompare(String(b.edition_date || "9999"));
  const rows = HRQ.map((s) => have.get(s)).filter((r) => r && r.edition_date >= COUNT_FROM && r.edition_date <= COUNT_TO).sort(byDate);
  if (rows.length < 4) return null;

  // Where can you get in? A lottery is only useful while its window is open or still ahead.
  const bucket = (r) => {
    const t = regType(r);
    if (t === "lottery") return reg(r).closes ? "lottery" : "gone";
    return { open: "open", opened: "opened", notyet: "soon" }[t] || "gone";
  };
  const pick = (b) => rows.filter((r) => bucket(r) === b);
  const open = pick("open"), lott = pick("lottery").sort((a, b) => reg(a).closes.localeCompare(reg(b).closes)), just = pick("opened"), soon = pick("soon"), gone = pick("gone");

  const date = (r) => (r.date_estimated ? `~${fmtDate(r.edition_date)}` : fmtDate(r.edition_date));
  const where = (r) => [r.city, r.state].filter(Boolean).join(", ");
  const n0 = (n) => Number(n).toLocaleString("en-US");
  const hard = (r) => { const f = r.facts || {}; return [f.elevation_gain_ft ? `${n0(f.elevation_gain_ft)} ft of climb` : null, f.time_limit_hours ? `${f.time_limit_hours} h limit` : null].filter(Boolean).join("<br>") || "See guide"; };
  const regLink = (r) => { const u = reg(r).source_url || r.facts?.official_website || r.website; return u ? ` <a href="${esc(u)}" rel="nofollow noopener" target="_blank">Official site</a>` : ""; };
  const table = (list) => `<div style="overflow-x:auto"><table class="regtable"><thead><tr><th>Race</th><th>Race date</th><th>How hard</th><th>How to get in</th></tr></thead><tbody>
${list.map((r) => `<tr><td><a href="${BASE}/${esc(r.slug)}/"><b>${esc(shortName(r))}</b></a><br><small>${esc(where(r))}</small></td>
<td>${esc(date(r))}</td><td>${hard(r)}</td><td>${esc(entrySummary(r))}${regLink(r)}</td></tr>`).join("\n")}
</tbody></table></div>`;
  const names = (list) => list.map((r) => shortName(r)).join(", ").replace(/, ([^,]*)$/, " and $1");
  const listA = `<a href="${LIST_PAGE}" rel="noopener" target="_blank">official qualifying list</a>`;
  const lotA = `<a href="${LOTTERY_PAGE}" rel="noopener" target="_blank">official lottery page</a>`;
  const usOther = US_OTHER.filter(([s]) => !have.has(s));
  const usTotal = rows.length + usOther.length;
  const link = (s, n) => (have.has(s) ? `<a href="${BASE}/${s}/">${esc(n)}</a>` : esc(n));

  const faq = [
    { q: `Which races qualify for the Hardrock ${LOTTERY} lottery?`, a: `Any race on Hardrock's official list that you finish in 2026 or 2027, inside that race's normal cutoff. The US races we cover are ${names(rows)}.${usOther.length ? ` Also on the list in the US: ${usOther.map((x) => x[1]).join(", ")}.` : ""} A Hardrock finish from 2025, 2026 or 2027 counts too.` },
    { q: "Does my 2026 finish still count?", a: `Yes, if the race is on the list. The official sheet gives each current race two years for the ${LOTTERY} lottery: 2026 and 2027. So a 2026 finish that got you into the 2027 draw also works for ${LOTTERY}.` },
    ...(open.length || lott.length ? [{ q: "Which Hardrock qualifiers can I still enter for 2027?", a: `${open.length ? `Open now, first come: ${names(open)} (spots left and entry rules are in each row above).` : ""}${lott.length ? ` Lotteries still taking entries: ${lott.map((r) => `${shortName(r)} (${reg(r).opens > today ? `opens ${fmtDate(reg(r).opens)}, ` : ""}closes ${fmtDate(reg(r).closes)})`).join(", ")}.` : ""}${just.length ? ` Opened, check the race page: ${names(just)}.` : ""}${soon.length ? ` Not open yet: ${soon.map((r) => `${shortName(r)}${reg(r).opens ? ` (opens ${fmtDate(reg(r).opens)})` : ""}`).join(", ")}.` : ""}`.trim() }] : []),
    { q: "When does the Hardrock 2028 lottery open?", a: "Hardrock has not posted the 2028 application dates. For the 2027 race, applications ran October 1 to 14, 2026, and the draw was December 5, 2026." },
    { q: "What are the odds of getting into Hardrock?", a: "Low for a first-timer. The race says it picks its starters from about 3,000 applicants, and for the 2026 race it drew 147 people: 64 from the pool of past finishers and 83 from everyone else. Tickets in the never-finished pool double with each past year you applied and didn't start, so applying every year matters." },
    { q: "Are Bighorn, Bigfoot 200 and Plain 100 Hardrock qualifiers?", a: `Not for finishes in 2026 or later, going by the official sheet: 2025 is the last year it lists for all three. Tahoe 200 is listed for 2026 but not for 2027.` },
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) };
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: `Hardrock 100 ${LOTTERY} qualifying races in the US`, itemListElement: rows.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${r.slug}/`, name: shortName(r) })) };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` },
    { "@type": "ListItem", position: 2, name: "Hardrock 100 qualifiers", item: `${ORIGIN}${BASE}${HRQ_PATH}` }] };

  const body = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · 100 milers</div>
<h1>Hardrock 100 qualifiers you can still enter for 2027</h1>
<p class="sub">Missed the 2027 draw, or never had a qualifier? To apply for Hardrock ${LOTTERY} you need a 2026 or 2027 finish at a race on its official list. ${usTotal} of those races are in the US. Here is which ones you can still get into, how hard each one is, and what closes first. Updated ${esc(fmtDate(today))}.</p>
<p class="meta">${lott.length ? `<a class="chip" href="#lotteries">Lotteries open (${lott.length})</a>` : ""}${open.length ? `<a class="chip" href="#open">Open now (${open.length})</a>` : ""}${just.length ? `<a class="chip" href="#opened">Opened, check (${just.length})</a>` : ""}${soon.length ? `<a class="chip" href="#soon">Opening soon (${soon.length})</a>` : ""}<a class="chip" href="#dropped">No longer count</a><a class="chip" href="#abroad">Outside the US</a></p>
<div class="capture noprint"><p><b>Need a qualifier?</b> Get an email when registration opens, prices rise or lotteries close for the races we cover. Free.</p>${signupBox("", "Send me registration alerts", "hub:hrq:top")}</div></section>

<h2>What counts for the ${LOTTERY} lottery</h2>
<div class="cards">
<div class="card"><h3>2026 or 2027</h3><p>The finish years that count for the ${LOTTERY} lottery. Already finished a listed race in 2026? You have your qualifier.</p></div>
<div class="card"><h3>Inside the cutoff</h3><p>Your finish has to be within the race's normal time limit to count.</p></div>
<div class="card"><h3>Tickets double</h3><p>Never finished Hardrock? Each past year you applied and didn't start doubles your tickets.</p></div>
</div>
<p class="note">Qualifiers: the ${listA}. Tickets and pools: the ${lotA}. Both checked ${esc(fmtDate(CHECKED))}; the official pages always win. We're independent and not affiliated with Hardrock or any race.</p>

${lott.length ? `<h2 id="lotteries">Lotteries still taking entries (${lott.length})</h2>
<p>These have a deadline, so look here first.</p>
${table(lott)}` : ""}

${open.length ? `<h2 id="open">Open now, first come (${open.length})</h2>
<p>No draw. Some ask for a past finish or volunteer hours; the rule is in each row.</p>
${table(open)}` : ""}

${just.length ? `<h2 id="opened">Opened, check the race page (${just.length})</h2>
<p>The opening day the race gave has passed and we have not confirmed what is left, so check the race page.</p>
${table(just)}` : ""}

${soon.length ? `<h2 id="soon">Not open yet (${soon.length})</h2>
${table(soon)}` : ""}

${gone.length ? `<h2 id="closed">On the list, but 2027 entry is over (${gone.length})</h2>
<p>A finish here still counts if you already have a spot, or finished in 2026.</p>
${table(gone)}` : ""}

${usOther.length ? `<h2>Other US races on the list</h2>
<p>We don't have a guide for these yet, so check each race's own site for entry: ${usOther.map((x) => `<b>${esc(x[1])}</b> (${x[2]})`).join(", ")}.</p>` : ""}

<h2 id="dropped">Races that no longer count</h2>
<p>Older lists still name these, but the official sheet gives them no credit for a 2027 finish:</p>
<ul>${DROPPED.map(([s, n, y]) => `<li>${link(s, n)}: ${y} is the last finish year listed${y >= 2026 ? `, so a ${y} finish works for ${LOTTERY} but a 2027 finish does not` : ""}.</li>`).join("")}</ul>

<h2 id="abroad">Qualifiers outside the US</h2>
<ul>${ABROAD.map(([m, n]) => `<li><b>${m}:</b> ${esc(n)}</li>`).join("")}</ul>

<h2>Questions</h2>
${faq.map((q) => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join("\n")}

<div class="card capture noprint" style="margin-top:20px"><p><b>Picked your qualifier?</b> Every guide has the course, cutoffs, aid station gaps and a free pace calculator. Leave your email for registration alerts and new guides.</p>${signupBox("", "Send me registration alerts", "hub:hrq:end")}</div>
<p class="noprint" style="margin-top:14px"><a href="${BASE}/hardrock-100/">Hardrock 100 race guide</a> · <a href="${BASE}/100-mile-races-still-open-2027/">All 100s still open for 2027</a> · <a href="${BASE}/western-states-qualifiers/">Western States qualifiers</a> · <a href="${BASE}/registration-2027/">All 2027 registration and lottery dates</a></p>
<style>.regtable td{vertical-align:top;padding:10px 8px;border-top:1px solid var(--line)}.regtable th{text-align:left;padding:8px;color:var(--muted);font-weight:600}.regtable td:first-child{min-width:150px}.regtable td:nth-child(2),.regtable td:nth-child(3){white-space:nowrap}@media (max-width:560px){.regtable thead{display:none}.regtable tr{display:block;border-top:1px solid var(--line);padding:8px 0}.regtable td{display:block;border:0;padding:3px 0;white-space:normal!important}}</style>
<script src="${BASE}/assets/race.js?v=${today}" defer></script>`;

  return page({
    title: `Hardrock 100 Qualifiers: Races You Can Still Enter for 2027`,
    description: `The ${usTotal} US races that qualify you for the Hardrock ${LOTTERY} lottery, which are still open for 2027, which lotteries close first, and which races no longer count.`,
    path: `${BASE}${HRQ_PATH}`, body, jsonld: [faqLd, listLd, crumbs],
  });
}
