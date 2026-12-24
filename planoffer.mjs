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

// Said before paying (Dec 23 2026), because the buyer meets both later anyway: the Stripe page of races-engine names our store ("sold through our store, Pocket Props"),
// and the page with the bonus code (assets/plan.js) says the app renews. The store is named only while the button really leads to that checkout.
export const sellerNote = (link) => /\/races-engine\?route=checkout\b/.test(link || "") ? "100 Mile Supply is sold through our store, Pocket Props. That name may appear on your receipt or card statement." : "";
export const bonusLine = (label) => label ? `${label}. It is up to you: if you turn it on, the app renews at its normal yearly price after 3 months unless you cancel` : "";

/** What the plan maker needs to know about a race. races-engine builds the same object from the same row (planRaceOf there).
 * A course that ends where it starts comes down as much as it goes up, so a race that only publishes its climbing (Leadville) still gets its downhill practice. */
export function planRace(r, name = r.name) {
  const f = r.facts || {}, w = r.weather || {}, n = (v) => Number(v) || null, gap = n(r.content?.stats?.longest_gap?.miles), hard = (r.content?.key_challenges || []).map((k) => k.title).join(" ");
  return { name, date: r.edition_date || null, distance: Number(f.distance_mi || r.distance_mi || 0), gain: n(f.elevation_gain_ft), loss: n(f.elevation_loss_ft) || (/loop|out.and.back|lollipop/i.test(f.course_type || "") && !/point/i.test(f.course_type) ? n(f.elevation_gain_ft) : null), limit: n(f.time_limit_hours),
    ...(r.date_estimated ? { est: 1 } : {}), ...(gap >= 7 && gap < 25 && !f.aid_list_note ? { gap } : {}), ...(w.avg_high_f >= 80 || w.hottest_f >= 95 || f.race_weather?.hot === true || /\bheat\b|\bhot\b/i.test(hard) ? { hot: 1 } : {}), ...(nightStart(f.start_time) ? { night: 1 } : {}), ...(n(f.high_point_ft) >= 8000 ? { high: n(f.high_point_ft) } : {}) };
}

/** Does the race start in the afternoon, evening or deep night? Reads the first clock time in "7:00 PM Friday" or "16:00". */
export function nightStart(text) {
  const m = /(\d{1,2}):(\d{2})\s*([ap])?/i.exec(String(text || "")); if (!m) return false;
  const h = m[3] ? Number(m[1]) % 12 + (/p/i.test(m[3]) ? 12 : 0) : Number(m[1]); return h >= 15 || h < 3;
}

/** Does the shop sell this race's plan to anybody today? Tried with a strong runner: when 80 miles a week with 30-mile long runs is refused too, nobody can buy it. */
export const planSells = (race) => { const p = M.make(race, { miles: 80, longest: 30 }, { today: DAY }); return p.ok && p.weeks.length >= 4; };
/** A race so near that no plan is sold any more (nd-0840-d, Dec 23 2026: Rocky Raccoon, six weeks away, asked "Can you be ready?", answered everybody with "too soon",
 * and named the kit first on screen 21). Whoever runs it is entered and trained, so the kit stands here instead. Clicks are counted by the words of the link ("See what is in the kit"). */
const kitCard = ({ esc, name, race, kit, fmtDate }) => `<div class="card noprint" id="kit-card" style="margin-top:16px"><h3>Running ${esc(name)} ${race.est ? "soon" : `on ${esc(fmtDate(race.date))}`}?</h3>
<p>It is too late for a training plan, so we don't sell one for this race now. The Race Day Kit is for runners who have done the training: food, drop bags, gear, crew and night notes for this course, in one place you can print. ${esc(kit)}, ready a few minutes after you pay.</p>
<p style="margin:12px 0 0"><a class="btn" href="#kit">See what is in the kit</a></p></div>`;

/** The short way in, near the top of a guide (Dec 23 2026: readers stopped before the section below, which starts about a third of the way down). It fills in
 * the miles and jumps to the section. No card when there is nothing to plan. Take it away: CARD = false. Counted as plan_card_seen and plan_card. */
export const CARD = process.env.PLAN_CARD !== "off";
export function planCard(r, { esc, shortName, offers, fmtDate, buyLink }) {
  const name = shortName(r), race = planRace(r, name), kit = offers.kit?.link && buyLink?.("kit", r.slug) ? offers.kit.price : "";
  if (!CARD || !race.date || race.date < DAY || !race.distance) return "";
  if (!planSells(race)) return kit ? kitCard({ esc, name, race, kit, fmtDate }) : "";
  return `<form class="card noprint" id="yp-card" action="#plan" autocomplete="off" style="margin-top:16px"><h3>Can you be ready for ${esc(name)}?</h3>
<p>Type what you run now and see the first two weeks of your own plan, with real dates. Free, no email. The full plan is ${esc(offers.plan.price)}.</p>
<div class="calc" style="margin:12px 0 0"><label for="yp-quick">Miles in a normal week now <input id="yp-quick" name="miles" type="text" inputmode="numeric" maxlength="3" size="5"></label><button class="btn" type="submit">Show my two weeks</button></div>${kit ? `<p class="note" style="margin:10px 0 0">Already entered and trained? <a href="#kit" style="display:inline-flex;align-items:center;min-height:44px">See the Race Day Kit, ${esc(kit)}</a></p>` : ""}</form>`;
}

/** The section on a guide. h = { BASE, esc, fmtDate, shortName, offers, buyLink, weekLink, buildTime, kit } */
export function planSection(r, h) {
  const { BASE, esc, shortName, offers, later } = h, name = shortName(r), race = planRace(r, name);
  if (!race.date || race.date < DAY || !race.distance) return "";
  // Without JavaScript the page shows the same two weeks for a stated runner: the weekly miles our guides say to have before starting.
  const s = F.size(race.distance), show = { miles: Math.max(s.ready, 10) }, p = M.make(race, show, { today: DAY }), one = p.why !== "late" && M.sample(p);
  const data = { slug: r.slug, race, price: offers.plan.price, link: offers.plan.link, bonus: bonusLine(offers.plan.app_bonus), seller: sellerNote(offers.plan.link), kit: offers.kit?.link ? offers.kit.price : "", kitLink: h.buyLink?.("kit", r.slug) || "", times: h.times || "your times along the course", later: later || "", app: h.app || null, base: BASE };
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

