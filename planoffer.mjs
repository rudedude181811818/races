// "Your plan" on a race guide: right after the pace calculator, where a runner has just seen the cutoffs. Shows the first two weeks of the paid plan,
// made by the same code the shop runs after payment (assets/planmaker.js), and what the rest holds. Page part: assets/planoffer.js.
// ON ONLY WHEN THE SHOP CAN DELIVER IT: the export says offers.plan.maker >= 1 once races-engine carries the plan maker. Before that the guide keeps
// its old offer, because the sample would not be what the buyer gets. Switch off by hand: on: false (or build with PLAN_OFFER=off).
import { DAY } from "./entrystatus.mjs";
import "./assets/firstweek.js";
import "./assets/planmaker.js";
const M = globalThis.PlanMaker, F = globalThis.FirstWeek;
export const PLAN_OFFER = { on: process.env.PLAN_OFFER !== "off" };
export const offerOn = (offers) => PLAN_OFFER.on && Number(offers?.plan?.maker) >= M.version && !!offers.plan.link;

/** What the plan maker needs to know about a race. races-engine builds the same object from the same row (planRaceOf there). */
export function planRace(r, name = r.name) {
  const f = r.facts || {}, w = r.weather || {}, n = (v) => Number(v) || null, gap = n(r.content?.stats?.longest_gap?.miles), hard = (r.content?.key_challenges || []).map((k) => k.title).join(" ");
  return { name, date: r.edition_date || null, distance: Number(f.distance_mi || r.distance_mi || 0), gain: n(f.elevation_gain_ft), loss: n(f.elevation_loss_ft), limit: n(f.time_limit_hours),
    ...(r.date_estimated ? { est: 1 } : {}), ...(gap >= 7 && gap < 25 && !f.aid_list_note ? { gap } : {}), ...(w.avg_high_f >= 80 || w.hottest_f >= 95 || /\bheat\b|\bhot\b/i.test(hard) ? { hot: 1 } : {}) };
}

const mi = (n) => `${n} mi`;

/** The section on a guide. h = { BASE, esc, fmtDate, shortName, offers, buyLink, weekLink, buildTime, kit } */
export function planSection(r, h) {
  const { BASE, esc, shortName, offers, later } = h, name = shortName(r), race = planRace(r, name);
  if (!race.date || race.date < DAY || !race.distance) return "";
  // Without JavaScript the page shows the same two weeks for a stated runner: the weekly miles our guides say to have before starting.
  const s = F.size(race.distance), show = { miles: Math.max(s.ready, 10) }, p = M.make(race, show, { today: DAY });
  const data = { slug: r.slug, race, price: offers.plan.price, link: offers.plan.link, bonus: offers.plan.app_bonus || "", kit: offers.kit?.link ? offers.kit.price : "", later: later || "", base: BASE };
  const week = (w) => `<div class="week"><h3>Week ${w.n}, from ${esc(F.nice(w.start))} <span class="pill">${esc(w.phase)}</span></h3><p class="note">${mi(w.miles)}${w.vert_ft ? ` · ${M.comma(w.vert_ft)} ft climbing` : ""} · about ${w.hours} h</p><ol>${w.days.map((d) => `<li>${esc(d)}</li>`).join("")}</ol></div>`;
  return `<section id="plan" class="yp"><style>.yp{scroll-margin-top:70px}.yp form{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;align-items:end;margin:10px 0}.yp label{display:flex;flex-direction:column;gap:5px;font-size:14px;color:var(--muted)}.yp input:not([type=checkbox]),.yp select{width:100%;min-height:44px;font-size:16px}.yp .ck{flex-direction:row;align-items:center;min-height:44px;gap:10px}.yp .ck input{width:22px;height:22px;accent-color:var(--accent)}
.yp :is(input,select,button,a):focus-visible{outline:3px solid var(--accent);outline-offset:2px}.yp .price{font-size:26px;font-weight:800;margin:2px 0 8px}.yp .card ul{margin:0 0 14px;padding-left:20px}#yp-buy{scroll-margin-top:76px}#yp-buy .note{margin-top:10px}.yp-say{border-left:4px solid var(--accent);padding:4px 14px;margin:12px 0}.yp-say.no{border-color:#f5b041}.yp-say p{margin:4px 0}.yp th small{display:block;font-weight:400;color:var(--muted);text-transform:none;letter-spacing:0}.yp th[scope=row]{color:var(--text)}@media screen{.yp form{color-scheme:dark}}@media (max-width:560px){.yp td,.yp th{padding:9px 7px}}</style>
<h2>Can you train for that time? Your first two weeks, free</h2>
<p>Say what you run now. You see the first two weeks of your own ${esc(name)} plan, with real dates, and how many miles every later week holds. No email.</p>
<form id="yp-form" class="noprint" autocomplete="off"><label for="yp-miles">Miles in a normal week now<input id="yp-miles" type="text" inputmode="numeric" maxlength="3"></label>
<label for="yp-long">Longest run, last month (miles)<input id="yp-long" type="text" inputmode="decimal" maxlength="4"></label>
<label for="yp-days">Days a week you can run<select id="yp-days"><option value="">Pick for me</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>
<label for="yp-age">Your age (optional)<input id="yp-age" type="text" inputmode="numeric" maxlength="2"></label>
<label for="yp-hills">Hills near you?<select id="yp-hills"><option value="1">Yes</option><option value="0">No, it is flat</option></select></label>
<label class="ck" for="yp-hurt"><input id="yp-hurt" type="checkbox"> I am hurt right now</label></form>
<p class="note noprint" id="yp-hint" role="status"></p>
<div id="yp-out">${p.weeks.length > 1 && p.why !== "late" ? `<p class="note" id="yp-example">An example for someone who runs ${show.miles} miles a week now. Put in your own numbers above.</p>${p.weeks.slice(0, 2).map(week).join("")}` : `<p>There are less than 4 weeks to race day, too few for a training plan.</p>`}</div>
<script type="application/json" id="yp-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script></section>`;
}

