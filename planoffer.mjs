// "Your plan" on a race guide: right after the pace calculator, where a runner has just seen the cutoffs. Shows the first two weeks of the paid plan,
// made by the same code the shop runs after payment (assets/planmaker.js), and what the rest holds. Page part: assets/planoffer.js.
// ON ONLY WHEN THE SHOP CAN DELIVER IT: the export says offers.plan.maker >= the version in planmaker.js once races-engine carries the plan maker. Before that the guide keeps
// its old offer, because the sample would not be what the buyer gets. Switch off by hand: on: false (or build with PLAN_OFFER=off).
import { DAY } from "./entrystatus.mjs";
import "./assets/firstweek.js";
import "./assets/planmaker.js";
import "./assets/planview.js";
const M = globalThis.PlanMaker, F = globalThis.FirstWeek, V = globalThis.PlanView;
export const PLAN_OFFER = { on: process.env.PLAN_OFFER !== "off" };
export const offerOn = (offers) => PLAN_OFFER.on && Number(offers?.plan?.maker) >= M.version && !!offers.plan.link;

/** What the plan maker needs to know about a race. races-engine builds the same object from the same row (planRaceOf there). */
export function planRace(r, name = r.name) {
  const f = r.facts || {}, w = r.weather || {}, n = (v) => Number(v) || null, gap = n(r.content?.stats?.longest_gap?.miles), hard = (r.content?.key_challenges || []).map((k) => k.title).join(" ");
  return { name, date: r.edition_date || null, distance: Number(f.distance_mi || r.distance_mi || 0), gain: n(f.elevation_gain_ft), loss: n(f.elevation_loss_ft), limit: n(f.time_limit_hours),
    ...(r.date_estimated ? { est: 1 } : {}), ...(gap >= 7 && gap < 25 && !f.aid_list_note ? { gap } : {}), ...(w.avg_high_f >= 80 || w.hottest_f >= 95 || /\bheat\b|\bhot\b/i.test(hard) ? { hot: 1 } : {}), ...(nightStart(f.start_time) ? { night: 1 } : {}), ...(n(f.high_point_ft) >= 8000 ? { high: n(f.high_point_ft) } : {}) };
}

/** Does the race start in the afternoon, evening or deep night? Reads the first clock time in "7:00 PM Friday" or "16:00". */
export function nightStart(text) {
  const m = /(\d{1,2}):(\d{2})\s*([ap])?/i.exec(String(text || "")); if (!m) return false;
  const h = m[3] ? Number(m[1]) % 12 + (/p/i.test(m[3]) ? 12 : 0) : Number(m[1]); return h >= 15 || h < 3;
}

/** The section on a guide. h = { BASE, esc, fmtDate, shortName, offers, buyLink, weekLink, buildTime, kit } */
export function planSection(r, h) {
  const { BASE, esc, shortName, offers, later } = h, name = shortName(r), race = planRace(r, name);
  if (!race.date || race.date < DAY || !race.distance) return "";
  // Without JavaScript the page shows the same two weeks for a stated runner: the weekly miles our guides say to have before starting.
  const s = F.size(race.distance), show = { miles: Math.max(s.ready, 10) }, p = M.make(race, show, { today: DAY }), one = p.why !== "late" && M.sample(p);
  const data = { slug: r.slug, race, price: offers.plan.price, link: offers.plan.link, bonus: offers.plan.app_bonus || "", kit: offers.kit?.link ? offers.kit.price : "", later: later || "", base: BASE };
  return `<section id="plan" class="yp"><style>.yp{scroll-margin-top:70px}.yp form{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;align-items:end;margin:10px 0}.yp label{display:flex;flex-direction:column;gap:5px;font-size:14px;color:var(--muted)}.yp input:not([type=checkbox]),.yp select{width:100%;min-height:44px;font-size:16px}.yp .ck{flex-direction:row;align-items:center;min-height:44px;gap:10px}.yp .ck input{width:22px;height:22px;accent-color:var(--accent)}
.yp :is(input,select,button,a):focus-visible{outline:3px solid var(--accent);outline-offset:2px}.yp .price{font-size:26px;font-weight:800;margin:2px 0 8px}.yp .card ul{margin:0 0 14px;padding-left:20px}#yp-buy{scroll-margin-top:76px}#yp-buy .note{margin-top:10px}.yp-say{border-left:4px solid var(--accent);padding:4px 14px;margin:12px 0}.yp-say.no{border-color:#f5b041}.yp-say p{margin:4px 0}.yp details form{margin:10px 0 0}${V.CSS}@media screen{.yp form{color-scheme:dark}}</style>
<h2>Can you train for that time? Your first two weeks, free</h2>
<p>Say what you run now. You see the first two weeks of your own ${esc(name)} plan with real dates, one full week from later on, and the numbers of all the others. No email.</p>
<form id="yp-form" class="noprint" autocomplete="off"><label for="yp-unit">Miles or kilometres?<select id="yp-unit"><option value="mi">Miles</option><option value="km">Kilometres</option></select></label>
<label for="yp-miles"><span><span class="yp-u">Miles</span> in a normal week now</span><input id="yp-miles" type="text" inputmode="numeric" maxlength="3"></label>
<label for="yp-long"><span>Longest run, last month (<span class="yp-u">miles</span>)</span><input id="yp-long" type="text" inputmode="decimal" maxlength="4"></label>
<label for="yp-days">Days a week you can run<select id="yp-days"><option value="">Pick for me</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>
<label for="yp-age">Your age (optional)<input id="yp-age" type="text" inputmode="numeric" maxlength="2"></label>
<label for="yp-hills">Hills near you?<select id="yp-hills"><option value="1">Yes</option><option value="0">No, it is flat</option></select></label>
<label for="yp-hurt">Hurt?<select id="yp-hurt"><option value="0">No</option><option value="1">Yes, right now</option><option value="2">Just back from an injury, no pain now</option></select></label>
<label for="yp-odate">Another race before this one? Its date (optional)<input id="yp-odate" type="date"></label>
<label for="yp-odist">How long is that race?<select id="yp-odist"><option value="">No other race</option><option value="13.1">Half marathon</option><option value="26.2">Marathon</option><option value="31">50K</option><option value="50">50 miles</option><option value="62">100K</option><option value="100">100 miles</option></select></label></form>
<p class="note noprint" id="yp-hint" role="status"></p>
<div id="yp-out">${p.weeks.length > 1 && p.why !== "late" ? `<p class="note" id="yp-example">An example for someone who runs ${show.miles} miles a week now. Put in your own numbers above.</p>${p.weeks.slice(0, 2).map((w) => V.week(w)).join("")}${one ? `<h3 id="yp-later">One real week from later: week ${one.n} of ${p.weeks.length}</h3><p class="note">Copied from the same example plan. This is how every week looks in the plan you buy.</p>${V.week(one)}` : ""}` : `<p>There are less than 4 weeks to race day, too few for a training plan.</p>`}</div>
<script type="application/json" id="yp-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script></section>`;
}

