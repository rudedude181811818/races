// The plan offer next to the pace calculator (planoffer.mjs): shown only when the shop says it can deliver exactly that plan. Made-up races, no requests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, read, words } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";
import "../assets/planmaker.js";
const shop = (maker) => { const f = crowd(); f.races.find((r) => r.slug === "full-50").edition_date = "2026-12-12"; return { ...f, offers: { plan: { link: "https://buy.example/plan", price: "$39", ...(maker == null ? {} : { maker }) }, kit: { link: "https://buy.example/kit", price: "$19" } } }; };
test("until the shop has the plan maker, guides keep the old offer and nothing promises the sample", async () => {
  for (const [maker, env] of [[null, {}], [0, {}], [2, {}], [3, {}], [4, { PLAN_OFFER: "off" }]]) {
    const s = await build(shop(maker), { env }); assert.equal(s.code, 0, s.log); const g = read(s.out, "bear-100/index.html");
    assert.doesNotMatch(g, /yp-data|planoffer\.js/); assert.match(g, /Get the race plan/); assert.match(g, /id="plan"/); assert.doesNotMatch(read(s.out, "first-week/index.html"), /"sample":1/);
  }
});
test("with it: one plan offer, after the calculator, with a stated example, the same price and the numbers in the page", async () => {
  const s = await build(shop(4)); assert.equal(s.code, 0, s.log); const g = read(s.out, "bear-100/index.html"), t = words(g);
  assert.equal(g.split('id="plan"').length, 2); assert.ok(g.indexOf('id="calc-out"') < g.indexOf('id="plan"') && g.indexOf('id="plan"') < g.indexOf("Race-day tips")); assert.doesNotMatch(g, /Free preview: the first two weeks|id="week-link"/);
  assert.match(t, /An example for someone who runs 35 miles a week now/); assert.match(g, /Sat: 1\d(\.5)? miles, easy/); assert.match(t, /One real week from later: week \d\d of \d\d/); assert.match(t, /Copied from the same example plan/);
  assert.equal(g.split('id="yp-card"').length, 2); assert.ok(g.indexOf('id="yp-card"') < g.indexOf("The course</h2>")); assert.match(t, /Can you be ready for Bear 100\?/); assert.match(t, /The full plan is \$39/);
  const d = JSON.parse(g.match(/id="yp-data">([\s\S]*?)<\/script>/)[1]); assert.equal(d.price, "$39"); assert.equal(d.kit, "$19"); assert.equal(d.race.distance, 100); assert.equal(d.race.limit, 36); assert.ok(d.link.startsWith("https://buy.example/plan"));
  for (const f of ["firstweek", "planmaker", "planview", "planoffer"]) { assert.match(g, new RegExp(`assets/${f}\\.js`)); assert.ok(read(s.out, `assets/${f}.js`).length > 500); }
  assert.doesNotMatch(read(s.out, "full-50/index.html"), /yp-data/); assert.match(read(s.out, "first-week/index.html"), /"sample":1/); assert.match(read(s.out, "plan/index.html"), /planmaker\.js/);
  assert.doesNotMatch(read(s.out, "bare-marathon/index.html"), /yp-data/);
});
test("a start in the afternoon or at night is read from the race's own words", async () => {
  const { nightStart, planRace } = await import("../planoffer.mjs"); for (const t of ["7:00 PM Friday", "16:00", "11:59 p.m.", "12:00 AM Saturday", "Friday, 6:00pm"]) assert.equal(nightStart(t), true, t);
  for (const t of ["6:00 AM (100K); 50 Miler 7:00 AM", "05:00", "12:00 PM Friday", "2027-08-13 12:00 p.m.", "", null]) assert.equal(nightStart(t), false, String(t));
  const loss = (course_type, more) => planRace({ name: "X", facts: { distance_mi: 100, elevation_gain_ft: 15000, course_type, ...more } }).loss; // a course back to its start comes down as much as it goes up
  assert.equal(loss("out-and-back"), 15000); assert.equal(loss("loop"), 15000); assert.equal(loss("point-to-point"), null); assert.equal(loss("multi-loop, point-to-point"), null); assert.equal(loss(undefined), null); assert.equal(loss("loop", { elevation_loss_ft: 14000 }), 14000);
  const r = planRace({ name: "X", edition_date: "2027-08-21", facts: { distance_mi: 100, start_time: "8:00 PM", high_point_ft: 12526 } }); assert.equal(r.night, 1); assert.equal(r.high, 12526); assert.equal(planRace({ facts: { high_point_ft: 5000 } }).high, undefined);
});
