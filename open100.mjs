// "Didn't get into Western States? 100-mile races still open for 2027": post-lottery hub (test 151, job 196, Dec 17 2026).
// Built only from races.facts.registration (same data as registration-2027) plus the first-100 scoring, so it updates itself:
// open races drop off when they close or fill, lotteries drop off when their window ends. The only hand-written facts are the
// 2027 lottery numbers below, each with its source.
import { regType, entrySummary } from "./registration.mjs";
import { rankFirst100 } from "./first100.mjs";

export const OPEN100_PATH = "/100-mile-races-still-open-2027/";

const LOTTERY = {
  entrants: 11747, tickets: 119853, starters: 369, drawnLastYear: 254, odds: "1 in 420", drawDate: "2026-12-05",
  source: "https://marathonhandbook.com/western-states-lottery-2027-record-entrants/", sourceName: "Marathon Handbook",
  official: "https://www.wser.org/",
};

const r1 = (n) => Math.round(n * 10) / 10;
const n0 = (n) => Number(n).toLocaleString("en-US");

export function open100Page(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page, aidRows } = h;
  const today = buildTime.slice(0, 10);
  const { scored } = rankFirst100(races, aidRows);
  const bySlug = new Map(scored.map((s) => [s.r.slug, s]));
  const reg = (r) => (r.facts?.registration && typeof r.facts.registration === "object" ? r.facts.registration : {});
  const pool = scored.map((s) => s.r);
  const notClosed = (r) => !reg(r).closes || reg(r).closes >= today;
  const byDate = (a, b) => String(a.edition_date || "9999").localeCompare(String(b.edition_date || "9999"));

  const open = pool.filter((r) => regType(r) === "open" && notClosed(r) && !bySlug.get(r.slug).blocked).sort(byDate);
  const openFree = open.filter((r) => !bySlug.get(r.slug).qualifier);
  const openQual = open.filter((r) => bySlug.get(r.slug).qualifier);
  const lotteries = pool.filter((r) => regType(r) === "lottery" && reg(r).closes && reg(r).closes >= today && !bySlug.get(r.slug).blocked)
    .sort((a, b) => String(reg(a).closes).localeCompare(String(reg(b).closes)));
  const soon = pool.filter((r) => regType(r) === "notyet" && reg(r).opens && reg(r).opens >= today)
    .sort((a, b) => String(reg(a).opens).localeCompare(String(reg(b).opens)));
  const picks = scored.filter((s) => !s.blocked && !s.qualifier && open.includes(s.r)).sort((a, b) => b.score - a.score).slice(0, 3);
  if (!open.length) return null;

  const date = (r) => r.edition_date ? (r.date_estimated ? `~${fmtDate(r.edition_date)}` : fmtDate(r.edition_date)) : "Date TBA";
  const where = (r) => [r.city, r.state].filter(Boolean).join(", ");
  const regLink = (r) => { const u = reg(r).source_url || r.facts?.official_website || r.website; return u ? ` <a href="${esc(u)}" rel="nofollow noopener" target="_blank">Official site</a>` : ""; };
  const stats = (r) => { const s = bySlug.get(r.slug); return [s.tl ? `${r1(s.tl)} h limit` : null, s.gpm != null ? `${s.gpm} ft climb/mi` : null].filter(Boolean).join(" · "); };
  const names = (list) => list.map((r) => shortName(r)).join(", ").replace(/, ([^,]*)$/, " and $1");

  const table = (list, third, cell) => `<div style="overflow-x:auto"><table class="regtable"><thead><tr><th>Race</th><th>2027 race date</th><th>${third}</th><th>How to get in</th></tr></thead><tbody>
${list.map((r) => `<tr><td><a href="${BASE}/${esc(r.slug)}/"><b>${esc(shortName(r))}</b></a><br><small>${esc(where(r))}${stats(r) ? ` · ${esc(stats(r))}` : ""}</small></td>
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
  const faq = [
    { q: "What were the odds in the 2027 Western States lottery?", a: `${n0(L.entrants)} runners entered the 2027 lottery with ${n0(L.tickets)} tickets between them, a record. The race starts ${L.starters} runners in all, and last year's draw filled ${L.drawnLastYear} places, so a first-time entrant with one ticket had about a ${L.odds} chance (${L.sourceName}'s estimate). The draw was ${fmtDate(L.drawDate)}.` },
    { q: "Which 100-mile races can I still sign up for in 2027 without a lottery?", a: `Open now, first come, with no lottery and no qualifying race needed, from the races we cover: ${names(openFree)}. Each row above links to the official registration page.` },
    ...(lotteries.length ? [{ q: "Which 100-mile lotteries are still open for 2027?", a: `Still taking entries: ${lotteries.map((r) => `${shortName(r)} (${reg(r).opens > today ? `opens ${fmtDate(reg(r).opens)}, ` : ""}closes ${fmtDate(reg(r).closes)})`).join(", ")}. Several also ask for a qualifying finish; check each row.` }] : []),
    ...(picks.length ? [{ q: "What is a good first 100-miler that is still open?", a: `By our first-100 scoring (time limit, climbing per mile, course format, aid spacing, altitude), the best open choices are ${names(picks.map((s) => s.r))}. ${shortName(picks[0].r)} scores best: ${picks[0].pros.slice(0, 2).join("; ").toLowerCase()}.` }] : []),
    ...(openQual.length ? [{ q: "Which open 100s need a qualifying race?", a: `${names(openQual)} are open now but ask for a qualifying finish, anywhere from a 50K to a 100-miler. Each guide has the exact rule.` }] : []),
    ...(soon.length ? [{ q: "Which 100-mile races open registration soon?", a: soon.map((r) => `${shortName(r)} opens ${fmtDate(reg(r).opens)}`).join(", ") + ". Popular races can fill fast, so set a reminder." }] : []),
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) };
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: "100-mile races still open for 2027", itemListElement: open.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${r.slug}/`, name: shortName(r) })) };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` },
    { "@type": "ListItem", position: 2, name: "100-mile races still open for 2027", item: `${ORIGIN}${BASE}${OPEN100_PATH}` }] };

  const body = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · 100 milers</div>
<h1>Didn't get into Western States? 100-mile races still open for 2027</h1>
<p class="sub">${n0(L.entrants)} runners entered the 2027 lottery for a race that starts ${L.starters}, so almost everyone heard no on ${esc(fmtDate(L.drawDate))}. Here are the ${open.length} US 100-milers you can still sign up for today, ${lotteries.length ? `the ${lotteries.length} lotteries still taking entries, ` : ""}and the best open picks for a first 100. Built from each race's official registration page. Updated ${esc(fmtDate(today))}.</p>
<p class="meta"><a class="chip" href="#open">Open now (${openFree.length})</a>${openQual.length ? `<a class="chip" href="#qualifier">Open with a qualifier (${openQual.length})</a>` : ""}${lotteries.length ? `<a class="chip" href="#lotteries">Lotteries still open (${lotteries.length})</a>` : ""}${soon.length ? `<a class="chip" href="#soon">Opening soon (${soon.length})</a>` : ""}<a class="chip" href="#picks">First-100 picks</a></p>
<div class="capture noprint"><p><b>Still choosing your 2027 100?</b> Get an email when registration opens, prices rise or lotteries close for the races we cover. Free.</p>${signupBox("", "Send me registration alerts")}</div></section>

<h2>The lottery in numbers</h2>
<div class="cards">
<div class="card"><h3>${n0(L.entrants)} entrants</h3><p>A record field for the 2027 race, holding ${n0(L.tickets)} tickets.</p></div>
<div class="card"><h3>${L.starters} starters</h3><p>The full field, including automatic entries. Last year's draw filled ${L.drawnLastYear} places.</p></div>
<div class="card"><h3>About ${L.odds}</h3><p>The chance for a first-timer with one ticket, by ${srcA}'s estimate.</p></div>
</div>
<p class="note">Source: ${srcA}. Ticket counts and entry rules are on the <a href="${L.official}" rel="noopener" target="_blank">official race site</a>. We're independent and not affiliated with any race.</p>

<h2 id="open">Open now: no lottery, no qualifier (${openFree.length})</h2>
<p>Sign up today, first come. Many raise prices on set dates, listed in each row.</p>
${table(openFree, "Registration", closesCell)}

${openQual.length ? `<h2 id="qualifier">Open now, but you need a qualifying race (${openQual.length})</h2>
<p>First come, no lottery, but you need a past finish (from a 50K up to a 100-miler, depending on the race) to enter. The rule is in each row.</p>
${table(openQual, "Registration", closesCell)}` : ""}

${lotteries.length ? `<h2 id="lotteries">Lotteries still taking entries (${lotteries.length})</h2>
<p>Another lottery, another chance. Enter before the window closes.</p>
${table(lotteries, "Lottery window", (r) => [reg(r).opens ? `${reg(r).opens > today ? "Opens" : "Opened"} ${esc(fmtDate(reg(r).opens))}` : null, `Closes ${esc(fmtDate(reg(r).closes))}`].filter(Boolean).join("<br>"))}` : ""}

${soon.length ? `<h2 id="soon">Registration opens soon (${soon.length})</h2>
<p>These open on a set day. Popular ones can fill in hours.</p>
${table(soon, "Opens", (r) => esc(fmtDate(reg(r).opens)))}` : ""}

${picks.length ? `<h2 id="picks">Best open picks for a first 100</h2>
<p>From our <a href="${BASE}/first-100-mile-races/">first-100 ranking</a>, limited to races open now with no lottery or qualifier.</p>
<div class="cards">${picks.map(pick).join("")}</div>` : ""}

<h2>Questions</h2>
${faq.map((q) => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join("\n")}

<div class="card capture noprint" style="margin-top:20px"><p><b>Picked your race?</b> Every guide has the course, cutoffs, aid station gaps and a free pace calculator. Leave your email for registration alerts and new guides.</p>${signupBox("", "Send me registration alerts")}</div>
<p class="noprint" style="margin-top:14px"><a href="${BASE}/registration-2027/">All 2027 registration and lottery dates</a> · <a href="${BASE}/first-100-mile-races/">Best first 100-mile races</a> · <a href="${BASE}/distance/100-mile/">All 100-mile guides</a></p>
<p class="note">Registration details come from each race's official site or registration page and can change; the official site always wins.</p>
<style>.regtable td{vertical-align:top;padding:10px 8px;border-top:1px solid var(--line)}.regtable th{text-align:left;padding:8px;color:var(--muted);font-weight:600}.regtable td:first-child{min-width:150px}.regtable td:nth-child(2),.regtable td:nth-child(3){white-space:nowrap}@media (max-width:560px){.regtable thead{display:none}.regtable tr{display:block;border-top:1px solid var(--line);padding:8px 0}.regtable td{display:block;border:0;padding:3px 0;white-space:normal!important}}.f100 ul{padding-left:18px;margin:10px 0 12px;font-size:14px}.f100 li{margin:3px 0}.f100 .ok-li::marker{color:var(--accent)}.f100 .warn-li{color:#f5d08a}.f100 .warn-li::marker{color:#f5b041}</style>
<script src="${BASE}/assets/race.js?v=${today}" defer></script>`;

  return page({
    title: "Didn't Get Into Western States? 100-Mile Races Still Open for 2027",
    description: `${n0(L.entrants)} runners entered for ${L.starters} spots. ${open.length} US 100-milers you can still enter for 2027, lotteries still open, and the best open first-100 picks, from official sites.`,
    path: `${BASE}${OPEN100_PATH}`, body, jsonld: [faqLd, listLd, crumbs],
  });
}
