// "Your free first week" at /races/first-week/ (test "first-week"): pick a race and a goal, say what you run now, and get seven dated days of training,
// what comes after, and whether there is time to train for that race at all. Everything is worked out in the page (assets/firstweek.js, assets/firstweek-page.js):
// no email, no request, works with the database down. From there: the free 50K plan, the paid plan, the app, or a later race, whichever fits.
// SWITCH THE TEST OFF: set on to false below (or build with FIRST_WEEK=off). The page and every link to it disappear and its address sends visitors to the planner.
import { DAY, entryStatus } from "./entrystatus.mjs";
import "./assets/firstweek.js";
export const FIRST_WEEK = { on: process.env.FIRST_WEEK !== "off", check: "2027-01-26" };
export const FIRST_WEEK_PATH = "/first-week/";
const F = globalThis.FirstWeek;

export function weekData(r, shortName) {
  const f = r.facts, full = ["full", "closed", "done"].includes(entryStatus(r).key), nn = (v) => Number(v) || null;
  return { name: shortName(r), date: r.edition_date || null, distance: Number(f.distance_mi || r.distance_mi || 0), gain: nn(f.elevation_gain_ft), loss: nn(f.elevation_loss_ft), limit: nn(f.time_limit_hours),
    ...(r.date_estimated ? { est: 1 } : {}), ...(full ? { full: 1 } : {}) };
}
/** Link used on race guides and the planner. Scripts there add &goal= once the visitor has typed one. */
export const weekLink = (BASE, slug, from) => `${BASE}${FIRST_WEEK_PATH}?race=${encodeURIComponent(slug)}&from=${from}`;

/** What the $39 plan would be if bought today, for the offer on a race guide. null = no confirmed or expected date. */
export const paidPlan = (r) => (r.edition_date && r.edition_date >= DAY ? { ...F.paidPlan(DAY, r.edition_date), short: F.needs(Number(r.facts?.distance_mi || r.distance_mi || 0), 1000) } : null);

export function firstWeekPage(races, h) {
  const { BASE, ORIGIN, esc, page, shortName, distGroup, buildTime, buyLink, offers, appUrl, planUrl } = h, v = buildTime.slice(0, 10), path = `${BASE}${FIRST_WEEK_PATH}`;
  const all = races.map((r) => ({ slug: r.slug, group: distGroup(r), ...weekData(r, shortName) })).filter((r) => r.distance > 0).sort((a, b) => a.name.localeCompare(b.name));
  if (!all.length) return null;
  const order = ["200-plus", "100-mile", "100k", "50-mile", "50k", "marathon", "half-and-shorter"];
  const options = order.map((g) => { const l = all.filter((r) => r.group.slug === g); return l.length ? `<optgroup label="${esc(l[0].group.label)}">${l.map((r) => `<option value="${esc(r.slug)}">${esc(r.name)}</option>`).join("")}</optgroup>` : ""; }).join("");
  const tag = "&utm_source=races&utm_medium=first_week&utm_campaign=first_week_test";
  const offer = (tier) => { const url = buyLink(tier, "RACE"); return url ? { url: url + tag, price: offers[tier].price } : null; };
  const data = { races: Object.fromEntries(all.map(({ slug, group, ...r }) => [slug, r])), plan: offer("plan") && { ...offer("plan"), ...(Number(offers.plan.maker) >= 1 && process.env.PLAN_OFFER !== "off" ? { sample: 1 } : {}) }, kit: offer("kit"), app: appUrl("firstweek"), free50k: planUrl("first_week", "DATE", "NAME") };
  const title = "Free First Week of Training for Your Race", description = "Pick your race and goal time, say what you run now, and get seven dated training days at your level. Free, no email. It tells you if the race is too soon.";
  const body = `<style>
.fw{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;align-items:end;margin:4px 0 18px}.fw label,.fw fieldset{display:flex;flex-direction:column;gap:5px;font-size:14px;color:var(--muted);min-width:0}.fw fieldset{border:0;padding:0;margin:0}.fw legend{padding:0;margin-bottom:5px}
.fw .hm{display:flex;gap:8px}.fw .hm label{flex-direction:row;align-items:center}.fw .hm input{width:72px}.fw select,.fw>label>input{width:100%}.fw input,.fw select{min-height:44px;font-size:16px}
:where(.fw,#fw-out,#fw-next,.fw-tools) :is(input,select,button,a):focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.fw-say{border-left:4px solid var(--accent);padding:4px 14px;margin:0 0 16px}.fw-say.warn{border-color:#f5b041;color:inherit}.fw-say.bad{border-color:#ef5350;color:inherit}.fw-say p{margin:4px 0}.fw-say b{font-size:17px}
#fw-table th[scope=row]{color:var(--text);font-size:14px;text-transform:none;letter-spacing:0;white-space:nowrap;width:1%}#fw-table th small{display:block;color:var(--muted);font-weight:400}#fw-table td{overflow-wrap:anywhere}#fw-table td b{white-space:nowrap}
#fw-table tr.rest td{color:var(--muted)}.fw-tools{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}#fw-ahead dt{font-weight:700;margin-top:10px}#fw-ahead dd{margin:2px 0 0;color:#d4d4d4}.fw-only{display:none}
#fw-out,#fw-next{overflow-wrap:anywhere}#fw-next .card{margin-bottom:12px}#fw-next .btn{margin-top:12px}#fw-next h3{font-size:18px}#fw-later li{margin:0}#fw-later a{display:inline-block;padding:10px 0}
@media screen{#fw-form{color-scheme:dark}}@media print{.fw-only{display:block}#fw-table th[scope=row]{color:#000}#fw-table th small,#fw-table tr.rest td,#fw-ahead dd{color:#333}#fw-table{font-size:10.5pt}#fw-table td,#fw-table th{border-bottom:1px solid #999;padding:6px}#fw-ahead dt{margin-top:5px}.fw-say{border-color:#000}}
</style>
<section class="hero noprint"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · Free tool</div>
<h1>Your free first week of training</h1>
<p class="sub">Pick your race and say what you run now. You get seven training days with real dates, at your level and for that course. No email, no account. If the race is too soon to train for, we tell you.</p></section>
<noscript><p>This tool needs JavaScript. Every <a href="${BASE}/">race guide</a> shows two sample training weeks without it.</p></noscript>
<form class="fw noprint" id="fw-form" autocomplete="off">
<label for="fw-race">Race<select id="fw-race"><option value="">Choose a race</option>${options}</select></label>
<fieldset><legend>Goal finish time (a guess is fine)</legend><div class="hm"><label><input id="fw-h" type="text" inputmode="numeric" maxlength="3"> hours</label><label><input id="fw-m" type="text" inputmode="numeric" maxlength="2"> minutes</label></div></fieldset>
<label for="fw-miles">Miles you run in a normal week now<input id="fw-miles" type="text" inputmode="numeric" maxlength="3" aria-describedby="fw-hint"></label>
<label for="fw-long">Longest run in the last month, miles (optional)<input id="fw-long" type="text" inputmode="decimal" maxlength="4"></label>
<label for="fw-days">Days a week you can run<select id="fw-days"><option value="">Pick for me</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>
</form><p class="note noprint" id="fw-hint" role="status"></p>
<div id="fw-out" hidden></div>
<div class="fw-tools noprint" id="fw-tools" hidden><button class="btn ghost" id="fw-print" type="button">Print this week</button><button class="btn ghost" id="fw-ics" type="button">Add to my calendar (.ics)</button></div>
<div id="fw-next" class="noprint" hidden></div>
<div class="noprint"><h2>How we work it out</h2>
<p>Week 1 asks for the miles you run now, not more. The long run is never more than 10% longer than your longest of the last month: in a <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110" rel="noopener">study of about 5,200 runners</a>, bigger jumps in one run went with more injuries. Climbing is set at no more than half the race's feet per mile. Your goal time decides how much walking to practice.</p>
<p>Whether there is enough time comes from our own guides: a <a href="${BASE}/guides/how-to-run-your-first-50k/">first 50K</a> takes about 12 weeks from 20 miles a week, a <a href="${BASE}/guides/how-to-run-your-first-50-miler/">50-miler</a> or <a href="${BASE}/guides/how-to-run-your-first-100k/">100K</a> about 16 from 30, and a <a href="${BASE}/guides/first-100-mile-training-plan/">100-miler</a> at least 16 from 35. If you run less than that now, we add the weeks to get there. These are planning numbers, not a promise that you will finish.</p>
<p>This is general guidance, not medical advice. If you are hurt, new to running or have a health condition, talk to a doctor first.</p></div>
<script type="application/json" id="fw-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
<script src="${BASE}/assets/pace.js?v=${v}" defer></script><script src="${BASE}/assets/firstweek.js?v=${v}" defer></script><script src="${BASE}/assets/firstweek-page.js?v=${v}" defer></script>`;
  const url = `${ORIGIN}${path}`;
  return page({ title, description, path, body, plan: false, jsonld: [
    { "@context": "https://schema.org", "@type": "WebApplication", name: title, url, description, applicationCategory: "SportsApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` }, { "@type": "ListItem", position: 2, name: "Free first week", item: url }] }] });
}
