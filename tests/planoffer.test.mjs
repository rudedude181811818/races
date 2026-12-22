// The plan offer next to the pace calculator (planoffer.mjs): shown only when the shop says it can deliver exactly that plan. Made-up races, no requests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, read, words } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";
import "../assets/planmaker.js";
const shop = (maker) => { const f = crowd(); f.races.find((r) => r.slug === "full-50").edition_date = "2026-12-12"; return { ...f, offers: { plan: { link: "https://buy.example/plan", price: "$39", ...(maker == null ? {} : { maker }) }, kit: { link: "https://buy.example/kit", price: "$19" } } }; };
test("until the shop has the plan maker, guides keep the old offer and nothing promises the sample", async () => {
  for (const [maker, env] of [[null, {}], [0, {}], [1, { PLAN_OFFER: "off" }]]) {
    const s = await build(shop(maker), { env }); assert.equal(s.code, 0, s.log); const g = read(s.out, "bear-100/index.html");
    assert.doesNotMatch(g, /yp-data|planoffer\.js/); assert.match(g, /Get the race plan/); assert.match(g, /id="plan"/); assert.doesNotMatch(read(s.out, "first-week/index.html"), /"sample":1/);
  }
});
test("with it: one plan offer, after the calculator, with a stated example, the same price and the numbers in the page", async () => {
  const s = await build(shop(1)); assert.equal(s.code, 0, s.log); const g = read(s.out, "bear-100/index.html"), t = words(g);
  assert.equal(g.split('id="plan"').length, 2); assert.ok(g.indexOf('id="calc-out"') < g.indexOf('id="plan"') && g.indexOf('id="plan"') < g.indexOf("Race-day tips")); assert.doesNotMatch(g, /Free preview: the first two weeks|id="week-link"/);
  assert.match(t, /An example for someone who runs 35 miles a week now/); assert.match(g, /Sat: 1\d(\.5)? miles, easy/);
  const d = JSON.parse(g.match(/id="yp-data">([\s\S]*?)<\/script>/)[1]); assert.equal(d.price, "$39"); assert.equal(d.kit, "$19"); assert.equal(d.race.distance, 100); assert.equal(d.race.limit, 36); assert.ok(d.link.startsWith("https://buy.example/plan"));
  for (const f of ["firstweek", "planmaker", "planoffer"]) { assert.match(g, new RegExp(`assets/${f}\\.js`)); assert.ok(read(s.out, `assets/${f}.js`).length > 500); }
  assert.doesNotMatch(read(s.out, "full-50/index.html"), /yp-data/); assert.match(read(s.out, "first-week/index.html"), /"sample":1/); assert.match(read(s.out, "plan/index.html"), /planmaker\.js/);
  assert.doesNotMatch(read(s.out, "bare-marathon/index.html"), /yp-data/);
});
