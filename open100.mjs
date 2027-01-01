// "Didn't get into Western States? 100-mile races still open for 2027": post-lottery hub (test 151, job 196, Dec 17 2026).
// Built only from races.facts.registration (same data as registration-2027) plus the first-100 scoring, so it updates itself:
// open races drop off when they close or fill, lotteries drop off when their window ends. The only hand-written facts are the
// 2027 lottery numbers below, each with its source.
import { gelAsk } from "./gelask.mjs";
import { DRAWS_PATH, DRAWS_UNTIL } from "./toolpages.mjs";
import { regType, entrySummary, DAY } from "./entrystatus.mjs";
import { twoWeeks, racePicker, priceBox } from "./liststep.mjs";
import { rankFirst100 } from "./first100.mjs";

export const OPEN100_PATH = "/100-mile-races-still-open-2027/";
// Same page for the UTMB lottery crowd (test 165, Dec 17 2026): results come out Feb 2 2027, the page is live before that.
export const UTMB100_PATH = "/missed-utmb-lottery-2027/";

const LOTTERY = {
  entrants: 11747, tickets: 119853, starters: 369, drawnLastYear: 254, odds: "1 in 420", drawDate: "2026-12-05",
  source: "https://marathonhandbook.com/western-states-lottery-2027-record-entrants/", sourceName: "Marathon Handbook",
  official: "https://www.wser.org/",
};

// UTMB 2027 facts, each checked on the official race page or UTMB's own published figures (Dec 17 2026).
// Plain factual mentions only: no logo, no implied link with the race (trademark lesson Dec 16).
const UTMB = {
  preregOpen: "2027-01-19", preregClose: "2027-01-28", results: "2027-02-02", raceStart: "2027-08-25",
  prereg2026: "Nearly 10,400",
  official: "https://montblanc.utmb.world/races/utmb", officialName: "official race page",
  dataSource: "https://run247.com/running-news/trail/utmb-chamonix-draws-2026-data-findings", dataName: "RUN247, citing UTMB's figures",
};

const r1 = (n) => Math.round(n * 10) / 10;
const n0 = (n) => Number(n).toLocaleString("en-US");

export function open100Page(races, h, variant = "wser") {
  const { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page, aidRows, crewUrl, planUrl } = h, step = variant !== "utmb" && h.offers ? h : null;
  const isU = variant === "utmb";
  const PATH = isU ? UTMB100_PATH : OPEN100_PATH;
  const today = DAY;
  const { scored } = rankFirst100(races, aidRows);
  const bySlug = new Map(scored.map((s) => [s.r.slug, s]));
  const reg = (r) => (r.facts?.registration && typeof r.facts.registration === "object" ? r.facts.registration : {});
  const pool = scored.map((s) => s.r);
  const byDate = (a, b) => String(a.edition_date || "9999").localeCompare(String(b.edition_date || "9999"));

  const open = pool.filter((r) => regType(r) === "open" && !bySlug.get(r.slug).blocked).sort(byDate);
  const openFree = open.filter((r) => !bySlug.get(r.slug).qualifier);
  const openQual = open.filter((r) => bySlug.get(r.slug).qualifier);
  const lotteries = pool.filter((r) => regType(r) === "lottery" && reg(r).closes && !bySlug.get(r.slug).blocked)
    .sort((a, b) => String(reg(a).closes).localeCompare(String(reg(b).closes)));
  const soon = pool.filter((r) => regType(r) === "notyet" && reg(r).opens && reg(r).opens >= today)
    .sort((a, b) => String(reg(a).opens).localeCompare(String(reg(b).opens)));
  const just = pool.filter((r) => regType(r) === "opened").sort((a, b) => String(reg(b).opens).localeCompare(String(reg(a).opens)));
  const picks = scored.filter((s) => !s.blocked && !s.qualifier && open.includes(s.r)).sort((a, b) => b.score - a.score).slice(0, 3);
  if (!open.length) return null;

  const date = (r) => r.edition_date ? (r.date_estimated ? `~${fmtDate(r.edition_date)}` : fmtDate(r.edition_date)) : "Date TBA";
  const where = (r) => [r.city, r.state].filter(Boolean).join(", ");
  const regLink = (r) => { const u = reg(r).source_url || r.facts?.official_website || r.website; return u ? ` <a href="${esc(u)}" rel="nofollow noopener" target="_blank">Official site</a>` : ""; };
  const stats = (r) => { const s = bySlug.get(r.slug); return [s.tl ? `${r1(s.tl)} h limit` : null, s.gpm != null ? `${s.gpm} ft climb/mi` : null].filter(Boolean).join(" · "); };
  const names = (list) => list.map((r) => shortName(r)).join(", ").replace(/, ([^,]*)$/, " and $1");

  const table = (list, third, cell) => `<div style="overflow-x:auto"><table class="regtable"><thead><tr><th>Race</th><th>2027 race date</th><th>${third}</th><th>How to get in</th></tr></thead><tbody>
${list.map((r) => `<tr><td><a href="${BASE}/${esc(r.slug)}/"><b>${esc(shortName(r))}</b></a><br><small>${esc(where(r))}${stats(r) ? ` · ${esc(stats(r))}` : ""}</small>${step ? twoWeeks(r, step) : ""}</td>
<td>${esc(date(r))}</td><td>${cell(r)}</td><td>${esc(entrySummary(r))}${regLink(r)}</td></tr>`).join("\n")}
</tbody></table></div>`;
  const closesCell = (r) => reg(r).closes ? `Closes ${esc(fmtDate(reg(r).closes))}` : "Until full";

  const pick = (s, i) => `<div class="card f100"><div class="pill">Pick ${i + 1} · score ${s.score}</div>
<h3 style="margin-top:8px"><a href="${BASE}/${esc(s.r.slug)}/">${esc(shortName(s.r))}</a></h3>
<small class="note">${esc(date(s.r))} · ${esc(where(s.r))}</small>
<ul>${s.pros.slice(0, 4).map((p) => `<li class="ok-li">${esc(p)}</li>`).join("")}${s.cons.slice(0, 2).map((c) => `<li class="warn-li">${esc(c)}</li>`).join("")}</ul>
<a href="${BASE}/${esc(s.r.slug)}/">Course, cutoffs and pace chart →</a></div>`;

  const L = LOTTERY;
  const srcA = `<a href="${L.source}" rel="noopener" target="_blank">${L.sourceName}</a>`;
  const U = UTMB;
  const uSrc = `<a href="${U.dataSource}" rel="noopener" target="_blank">${U.dataName}</a>`;
  const uOff = `<a href="${U.official}" rel="noopener" target="_blank">${U.officialName}</a>`;
  const uPending = today < U.results;
  const faq = [
    ...(isU ? [
      { q: "When are the UTMB 2027 lottery results?", a: `Pre-registration for the 2027 UTMB lottery runs ${fmtDate(U.preregOpen)} to ${fmtDate(U.preregClose)}, and results are announced ${fmtDate(U.results)} at 11:00 CET, per the official race page. The race starts ${fmtDate(U.raceStart)} in Chamonix.` },
      { q: "How many people enter the UTMB lottery?", a: `For the 2026 race, ${U.prereg2026.toLowerCase()} runners pre-registered for the UTMB itself, up 16% on the year before, and the number of bibs has stayed the same since 2006 (${U.dataName}). Most entrants hear no.` },
    ] : [{ q: "What were the odds in the 2027 Western States lottery?", a: `${n0(L.entrants)} runners entered the 2027 lottery with ${n0(L.tickets)} tickets between them, a record. The race starts ${L.starters} runners in all, and last year's draw filled ${L.drawnLastYear} places, so a first-time entrant with one ticket had about a ${L.odds} chance (${L.sourceName}'s estimate). The draw was ${fmtDate(L.drawDate)}.` }]),
    { q: isU ? "Which US 100-mile races can I enter in 2027 if I miss the UTMB lottery?" : "Which 100-mile races can I still sign up for in 2027 without a lottery?", a: `Open now, first come, with no lottery and no qualifying race needed, from the races we cover: ${names(openFree)}. Each row above links to the official registration page.` },
    ...(lotteries.length ? [{ q: "Which 100-mile lotteries are still open for 2027?", a: `Still taking entries: ${lotteries.map((r) => `${shortName(r)} (${reg(r).opens > today ? `opens ${fmtDate(reg(r).opens)}, ` : ""}closes ${fmtDate(reg(r).closes)})`).join(", ")}. Several also ask for a qualifying finish; check each row.` }] : []),
    ...(picks.length ? [{ q: "What is a good first 100-miler that is still open?", a: `By our first-100 scoring (time limit, climbing per mile, course format, aid spacing, altitude), the best open choices are ${names(picks.map((s) => s.r))}. ${shortName(picks[0].r)} scores best: ${picks[0].pros.slice(0, 2).join("; ").toLowerCase()}.` }] : []),
    ...(openQual.length ? [{ q: "Which open 100s need a qualifying race?", a: `${names(openQual)} are open now but ask for a qualifying finish, anywhere from a 50K to a 100-miler. Each guide has the exact rule.` }] : []),
    ...(just.length ? [{ q: "Which 100-mile races have opened registration recently?", a: just.map((r) => `${shortName(r)} opened ${fmtDate(reg(r).opens)}`).join(", ") + ", going by the date each race gave. Check the race page for what is left." }] : []),
    ...(soon.length ? [{ q: "Which 100-mile races open registration soon?", a: soon.map((r) => `${shortName(r)} opens ${fmtDate(reg(r).opens)}`).join(", ") + ". Popular races can fill fast, so set a reminder." }] : []),
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) };
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: isU ? "US 100-mile races to enter if you miss the UTMB lottery" : "100-mile races still open for 2027", itemListElement: open.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${r.slug}/`, name: shortName(r) })) };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` },
    { "@type": "ListItem", position: 2, name: isU ? "Missed the UTMB lottery?" : "100-mile races still open for 2027", item: `${ORIGIN}${BASE}${PATH}` }] };

  const body = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · 100 milers</div>
${isU ? `<h1>Missed the UTMB lottery? US 100-milers you can still enter for 2027</h1>
<p class="sub">${uPending ? `The 2027 UTMB lottery results come out ${esc(fmtDate(U.results))}. If you are one of the many who hear no, you don't have to wait a year.` : `The 2027 UTMB lottery results came out ${esc(fmtDate(U.results))}, and most entrants heard no.`} ${U.prereg2026} runners pre-registered for the 2026 race, for a field that hasn't grown since 2006.` : `<h1>100-mile races still open for registration in 2027</h1>
<p class="sub">Didn't get into Western States, or just late to pick a race?`} Here are the ${open.length} US 100-milers ${isU ? "" : "from our guides "}you can still sign up for today, ${lotteries.length ? `the ${lotteries.length} lotteries still taking entries, ` : ""}and the best open picks for a first 100. Built from each race's official registration page. Updated ${esc(fmtDate(today))}.</p>
<p class="meta"><a class="chip" href="#open">Open now (${openFree.length})</a>${openQual.length ? `<a class="chip" href="#qualifier">Open with a qualifier (${openQual.length})</a>` : ""}${lotteries.length ? `<a class="chip" href="#lotteries">Lotteries still open (${lotteries.length})</a>` : ""}${just.length ? `<a class="chip" href="#opened">Opened, check (${just.length})</a>` : ""}${soon.length ? `<a class="chip" href="#soon">Opening soon (${soon.length})</a>` : ""}<a class="chip" href="#picks">First-100 picks</a></p>
<div class="capture noprint"><p><b>Still choosing your 2027 100?</b> Get an email when registration opens, prices rise or lotteries close for the races we cover. Free.</p>${signupBox("", "Send me registration alerts", `hub:open100-${variant}:top`)}</div></section>

${isU ? `<h2>The UTMB 2027 lottery dates</h2>
<div class="cards">
<div class="card"><h3>${esc(fmtDate(U.preregOpen))} to ${esc(fmtDate(U.preregClose))}</h3><p>Pre-registration window for the lottery (closes 23:59 CET).</p></div>
<div class="card"><h3>${esc(fmtDate(U.results))}</h3><p>Results announced at 11:00 CET. Running Stones add tickets to your draw.</p></div>
<div class="card"><h3>${U.prereg2026}</h3><p>Runners who pre-registered for the 2026 UTMB, up 16% on 2025. Bib numbers are unchanged since 2006.</p></div>
</div>
<p class="note">Dates: ${uOff}. Entrant figure: ${uSrc}. ${buildTime.slice(0, 10) <= DRAWS_UNTIL ? `<a href="${BASE}${DRAWS_PATH}#utmb">All results days</a>. ` : ""}We're independent and not affiliated with UTMB or any race.</p>
<p class="noprint">Training for a 100 either way? Start with the <a href="${esc(planUrl)}">free 100-mile training plan</a> and the <a href="${esc(crewUrl)}">free crew sheet</a>.</p>` : ""}

${step ? priceBox(openFree, h) : ""}
<h2 id="open">Open now: no lottery, no qualifier (${openFree.length})</h2>
<p>Sign up today, first come. Many raise prices on set dates, listed in each row.</p>
${table(openFree, "Registration", closesCell)}

${openQual.length ? `<h2 id="qualifier">Open now, but you need a qualifying race (${openQual.length})</h2>
<p>First come, no lottery, but you need a past finish (from a 50K up to a 100-miler, depending on the race) to enter. The rule is in each row.</p>
${table(openQual, "Registration", closesCell)}` : ""}

${lotteries.length ? `<h2 id="lotteries">Lotteries still taking entries (${lotteries.length})</h2>
<p>Another lottery, another chance. Enter before the window closes.</p>
${table(lotteries, "Lottery window", (r) => [reg(r).opens ? `${reg(r).opens > today ? "Opens" : "Opened"} ${esc(fmtDate(reg(r).opens))}` : null, `Closes ${esc(fmtDate(reg(r).closes))}`].filter(Boolean).join("<br>"))}` : ""}

${just.length ? `<h2 id="opened">Opened, check the race page (${just.length})</h2>
<p>The opening day the race gave has passed and we have not confirmed what is left. Popular ones can fill in hours, so check the race page.</p>
${table(just, "Opened", (r) => esc(fmtDate(reg(r).opens)))}` : ""}

${soon.length ? `<h2 id="soon">Registration opens soon (${soon.length})</h2>
<p>These open on a set day. Popular ones can fill in hours.</p>
${table(soon, "Opens", (r) => esc(fmtDate(reg(r).opens)))}` : ""}

${picks.length ? `<h2 id="picks">Best open picks for a first 100</h2>
<p>From our <a href="${BASE}/first-100-mile-races/">first-100 ranking</a>, limited to races open now with no lottery or qualifier.</p>
<div class="cards">${picks.map(pick).join("")}</div>` : ""}
${isU ? "" : `
<h2>If you missed the Western States lottery</h2>
<p>A finish at one of the <a href="${BASE}/western-states-qualifiers/">Western States qualifying races</a>, inside its time limit, lets you enter the next lottery.</p>
<div class="cards">
<div class="card"><h3>${n0(L.entrants)} entrants</h3><p>A record field for the 2027 race, holding ${n0(L.tickets)} tickets.</p></div>
<div class="card"><h3>${L.starters} starters</h3><p>The full field, including automatic entries. Last year's draw filled ${L.drawnLastYear} places.</p></div>
<div class="card"><h3>About ${L.odds}</h3><p>The chance for a first-timer with one ticket, by ${srcA}'s estimate.</p></div>
</div>
<p class="note">Source: ${srcA}. Ticket counts and entry rules are on the <a href="${L.official}" rel="noopener" target="_blank">official race site</a>. We're independent and not affiliated with any race.</p>
`}
${isU ? "" : gelAsk("open-100-races", { version: today })}
<h2>Questions</h2>
${faq.map((q) => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join("\n")}

<div class="card capture noprint" style="margin-top:20px"><p><b>Picked your race?</b> Every guide has the course, cutoffs, aid station gaps and a free pace calculator. Leave your email for registration alerts and new guides.</p>${signupBox("", "Send me registration alerts", `hub:open100-${variant}:end`)}</div>
<p class="noprint" style="margin-top:14px">${isU ? `<a href="${BASE}${OPEN100_PATH}">Missed Western States too? 100s still open</a> · ` : `<a href="${BASE}${UTMB100_PATH}">In the UTMB lottery? Your US back-up 100s</a> · `}<a href="${BASE}/registration-2027/">All 2027 registration and lottery dates</a> · <a href="${BASE}/hardrock-100-qualifiers/">Hardrock 100 qualifiers still open</a> · <a href="${BASE}/first-100-mile-races/">Best first 100-mile races</a> · <a href="${BASE}/distance/100-mile/">All 100-mile guides</a></p>
<p class="note">Registration details come from each race's official site or registration page and can change; the official site always wins.</p>
<style>.regtable td{vertical-align:top;padding:10px 8px;border-top:1px solid var(--line)}.regtable th{text-align:left;padding:8px;color:var(--muted);font-weight:600}.regtable td:first-child{min-width:150px}.regtable td:nth-child(2),.regtable td:nth-child(3){white-space:nowrap}@media (max-width:560px){.regtable thead{display:none}.regtable tr{display:block;border-top:1px solid var(--line);padding:8px 0}.regtable td{display:block;border:0;padding:3px 0;white-space:normal!important}}.f100 ul{padding-left:18px;margin:10px 0 12px;font-size:14px}.f100 li{margin:3px 0}.f100 .ok-li::marker{color:var(--accent)}.f100 .warn-li{color:#f5d08a}.f100 .warn-li::marker{color:#f5b041}</style>
<script src="${BASE}/assets/race.js?v=${today}" defer></script>`;

  const picker = step ? racePicker([...openFree, ...openQual, ...lotteries, ...just, ...soon], step) : "";
  return page({
    title: isU ? "Missed the UTMB Lottery? US 100-Milers Open for 2027" : "100-Mile Races Still Open for 2027 Registration",
    description: isU ? `UTMB 2027 lottery results land ${fmtDate(U.results)}. ${open.length} US 100-milers open now for 2027, lotteries still taking entries, and the best open first-100 picks, from official sites.` : `${open.length} US 100-milers you can still enter for 2027, with closing dates, time limits and climb, plus ${lotteries.length} open lotteries. Built from the official race pages.`,
    path: `${BASE}${PATH}`, body: body + picker, plan: !picker, jsonld: [faqLd, listLd, crumbs],
  });
}
