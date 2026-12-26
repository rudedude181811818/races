// 2027 registration and lottery calendar: one hub page built from every published guide's facts.
// Status and grouping come from entrystatus.mjs (stored word + the race's own dates). No dates are invented.
import { regType, entrySummary, entryStatus, DAY } from "./entrystatus.mjs";
import { moreOpenings } from "./corrections.mjs";
import { drawsHubLine } from "./toolpages.mjs";

const TYPES = {
  lottery: { label: "Lottery or application", order: 0, intro: "Enter a lottery or apply in a set window. Most windows for 2027 races run December to January, so check these first." },
  opened: { label: "Opened, check the race page", order: 1, intro: "The opening day the race gave has passed and we have not confirmed what is left. Popular races can fill in hours, so check the race page." },
  notyet: { label: "Registration not open yet", order: 2, intro: "The race has not opened 2027 registration yet, or opens on a set day. Get the guide's email so you don't miss it." },
  open: { label: "Open now, first come", order: 3, intro: "Sign up today on the race's registration page. Prices usually rise on set dates." },
  full: { label: "Sold out or full (waitlist)", order: 4, intro: "The 2027 field is full. Most of these keep a waitlist that moves as runners drop." },
  closed: { label: "2027 entry closed", order: 5, intro: "The lottery or entry window for 2027 is over. Each row has the dates it ran, which is a good guide to when the next one opens." },
};

const CHIPS = { lottery: "Lotteries", opened: "Opened, check", notyet: "Not open yet", open: "Open now", full: "Full", closed: "Closed" }; // only for tables that are on the page
export function registrationPage(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, distGroup, shortName, signupBox, buildTime, page, calLinks, entrySoon, tablePath = "" } = h;
  const rows = races.filter((r) => r.facts?.entry || r.facts?.registration);
  const byType = new Map(Object.keys(TYPES).map((k) => [k, []]));
  for (const r of rows) byType.get(regType(r)).push(r);
  const opens = (r) => r.facts?.registration?.opens || "";
  const closes = (r) => r.facts?.registration?.closes || "9999";
  const byDate = (a, b) => String(a.edition_date || "9999").localeCompare(String(b.edition_date || "9999"));
  for (const [k, list] of byType) list.sort(k === "opened" ? (a, b) => opens(b).localeCompare(opens(a)) || byDate(a, b) : k === "lottery" ? (a, b) => closes(a).localeCompare(closes(b)) || byDate(a, b) : k === "notyet" ? (a, b) => String(opens(a) || "9999").localeCompare(String(opens(b) || "9999")) || byDate(a, b) : byDate);
  const dists = [...new Map(rows.map((r) => { const g = distGroup(r); return [g.slug, g]; })).values()];
  const counts = Object.fromEntries([...byType.entries()].map(([k, v]) => [k, v.length]));
  const updated = fmtDate(DAY);

  const row = (r) => {
    const g = distGroup(r);
    const date = r.edition_date ? (r.date_estimated ? `~${fmtDate(r.edition_date)} (expected)` : fmtDate(r.edition_date)) : "Date TBA";
    const reg = r.facts?.registration && typeof r.facts.registration === "object" ? r.facts.registration : null;
    const site = reg?.source_url || r.facts?.official_website || r.website;
    const st = entryStatus(r);
    const win = [st.opens ? `${st.opens < DAY ? "Opened" : "Opens"} ${fmtDate(st.opens)}` : null, st.closes ? `${st.closes < DAY ? "Closed" : "Closes"} ${fmtDate(st.closes)}` : null].filter(Boolean).join("<br>") || (st.key === "not_announced" ? "Not announced" : "See note");
    return `<tr data-dist="${esc(g.slug)}"><td><a href="${BASE}/${esc(r.slug)}/"><b>${esc(shortName(r))}</b></a><br><small>${esc(r.facts?.distance_label || r.distance_label || "")} · ${esc([r.city, r.state].filter(Boolean).join(", "))}</small></td>
<td>${esc(date)}</td><td>${win.split("<br>").map(esc).join("<br>")}${entrySoon(r, DAY) ? `<br><a class="addcal noprint" href="${BASE}/${esc(r.slug)}/entry-opens.ics">Add to calendar</a>` : ""}</td><td>${esc(entrySummary(r))}${site ? ` <a href="${esc(site)}" rel="nofollow noopener" target="_blank">Official site</a>` : ""}</td></tr>`;
  };

  const sections = [...byType.entries()].filter(([, v]) => v.length).map(([k, list]) => `<h2 id="${k}">${esc(TYPES[k].label)} (${list.length})</h2>
<p>${esc(TYPES[k].intro)}</p>
<div style="overflow-x:auto"><table class="regtable"><thead><tr><th>Race</th><th>2027 race date</th><th>Registration window</th><th>How to get in</th></tr></thead><tbody>
${list.map(row).join("\n")}
</tbody></table></div>`).join("\n");

  // Races we have no guide for, so nobody misses their opening day (corrections.mjs).
  const more = moreOpenings(DAY, races.map(shortName));
  const moreTable = more.length ? `<h2 id="more">More ultras opening soon (${more.length})</h2>
<p>We have no guide for these yet, but their entry opens in the next weeks. Each one links to its sign-up page.</p>
<div style="overflow-x:auto"><table class="regtable"><thead><tr><th>Race</th><th>2027 race date</th><th>Registration window</th><th>How to get in</th></tr></thead><tbody>
${more.map((m) => `<tr data-dist="more"><td><a href="${esc(m.url)}" rel="nofollow noopener" target="_blank"><b>${esc(m.name)}</b></a><br><small>${esc(m.distance)} · ${esc(m.place)}</small></td>
<td>${esc(fmtDate(m.date))}</td><td>${m.opens < DAY ? "Opened" : "Opens"} ${esc(fmtDate(m.opens))}${m.closes ? `<br>Closes ${esc(fmtDate(m.closes))}` : ""}</td><td>${esc(m.note)} <small>Checked ${esc(fmtDate(m.checked))}.</small></td></tr>`).join("\n")}
</tbody></table></div>` : "";

  // The dates people come for, in the first lines: the lotteries that end soonest (worked out again at each build).
  const next = byType.get("lottery").filter((r) => entryStatus(r).closes >= DAY).slice(0, 3);
  const nextLine = next.length ? `<p class="sub" id="next-deadlines"><b>Closing next:</b> ${next.map((r) => `<a href="${BASE}/${esc(r.slug)}/#entry">${esc(shortName(r))}</a> on ${esc(fmtDate(entryStatus(r).closes))}`).join(", ")}.</p>` : "";

  const faq = [
    { q: "When do ultramarathon lotteries open for 2027?", a: `Most big 2027 lotteries and application windows run from November 2026 to January 2027. This page lists ${counts.lottery} lottery or application ${counts.lottery === 1 ? "race" : "races"} still running or ahead, with the window each race has published; open each guide for the full details.` },
    { q: "Which ultras can I still sign up for without a lottery?", a: `${counts.open} races on this page have open, first-come registration right now. Prices usually rise on set dates, which are listed in each row when the race has published them.` },
    { q: "Where does this information come from?", a: "Each row comes from the race's official website or registration page, checked when the guide was written or last updated. Races change details, so the official site always wins." },
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: "2027 ultramarathon registration and lottery dates", itemListElement: rows.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${r.slug}/`, name: r.name })) };

  const body = `<section class="hero"><div class="kicker">100 Mile Supply race guides</div>
<h1>2027 ultra registration and lottery dates</h1>
<p class="sub">How to get into ${rows.length} trail races and ultras in 2027: which ones are lotteries, which are open now, which are full, and when registration opens. Updated ${esc(updated)}.</p>
${nextLine}
<div class="capture noprint"><p><b>Don't miss a lottery window.</b> Get an email when we add races and when registration news changes for the races we cover.</p>${signupBox("", "Remind me", "hub:registration:top")}</div>
${calLinks("reg", "<b>Follow these dates in your calendar.</b> It updates itself when we re-check a race:")}</section>
${drawsHubLine(buildTime.slice(0, 10))}<p class="noprint"><b>Missed a lottery?</b> <a href="${BASE}/100-mile-races-still-open-2027/">See the 100-mile races still open for 2027</a>.</p>
<p class="meta">${Object.entries(CHIPS).filter(([k]) => counts[k]).map(([k, t]) => `<a class="chip" href="#${k}">${t} (${counts[k]})</a>`).join("")}${more.length ? `<a class="chip" href="#more">More opening soon (${more.length})</a>` : ""}</p>
<p class="noprint"><label for="regdist">Distance: </label><select id="regdist"><option value="">All distances</option>${dists.map((g) => `<option value="${esc(g.slug)}">${esc(g.label)}</option>`).join("")}</select></p>
${sections}
${moreTable}
<h2>Questions</h2>
${faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n")}
${tablePath ? `<p class="noprint"><b>Run a club, blog or newsletter?</b> <a href="${BASE}${tablePath}">Put these entry dates on your own site</a>: embed the table, copy it or download it, free.</p>\n` : ""}<div class="card capture noprint" style="margin-top:20px"><p><b>Training for one of these?</b> Each guide has the course, cutoffs, aid station gaps and a pace chart. Leave your email and we'll send registration reminders and new guides.</p>${signupBox("", "Remind me", "hub:registration:end")}</div>
<p class="note">We're independent and not affiliated with any race. Details can change; the official race website always takes priority.</p>
<style>.addcal{display:inline-flex;align-items:center;min-height:40px;font-weight:700}.regtable td{vertical-align:top;padding:10px 8px;border-top:1px solid var(--line)}.regtable th{text-align:left;padding:8px;color:var(--muted);font-weight:600}.regtable td:first-child{min-width:150px}.regtable td:nth-child(2),.regtable td:nth-child(3){white-space:nowrap}@media (max-width:560px){.regtable thead{display:none}.regtable tr{display:block;border-top:1px solid var(--line);padding:8px 0}.regtable td{display:block;border:0;padding:3px 0;white-space:normal!important}}</style>
<script>(function(){var s=document.getElementById("regdist");if(!s)return;s.addEventListener("change",function(){var v=s.value;document.querySelectorAll(".regtable tbody tr").forEach(function(tr){tr.style.display=!v||tr.dataset.dist===v||tr.dataset.dist==="more"?"":"none"});if(window.axEv)window.axEv("filter","reg:"+(v||"all"))})})();</script>
<script src="${BASE}/assets/race.js?v=${buildTime.slice(0, 10)}" defer></script>`;

  return page({
    title: "Ultramarathon Lottery Dates 2027: Open, Closing and Full",
    description: `Entry dates for ${rows.length} ultras and trail races in 2027: which lotteries close next, when registration opens, what is open now and what is full.`,
    path: `${BASE}/registration-2027/`, body, jsonld: [faqLd, listLd],
  });
}
