// The lottery answers on two guides (lotteryodds.mjs), the deadlines at the top of the entry dates page, and the blister guide's short answers.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { build, read, words } from "./helpers.mjs";
import { fixture, crowd, BUILD_TIME } from "./fixtures/export.mjs";
process.env.BUILD_TIME = BUILD_TIME;
const { WS27, WS25, chances, pctText, hlTickets, oddsBlock, searchDesc } = await import("../lotteryodds.mjs");
const { guideDesc, fitDesc } = await import("../search.mjs");

test("the Western States list adds up to the totals the race prints", () => {
  assert.equal(WS27.list.reduce((s, [, n]) => s + n, 0), WS27.entrants);
  assert.equal(WS27.list.reduce((s, [t, n]) => s + t * n, 0), WS27.tickets);
});
test("the chances give out exactly the drawn places, and a pretend draw agrees", () => {
  const c = chances(WS27);
  assert.ok(Math.abs(c.reduce((s, x) => s + (x.pct / 100) * x.runners, 0) - WS27.drawn) < 0.01);
  let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const pool = WS27.list.flatMap(([t, n]) => Array(n).fill(t)), hit = new Map(), runs = 300;
  for (let i = 0; i < runs; i++) for (const [, t] of pool.map((t) => [-Math.log(rnd()) / t, t]).sort((a, b) => a[0] - b[0]).slice(0, WS27.drawn)) hit.set(t, (hit.get(t) || 0) + 1);
  for (const x of c) assert.ok(Math.abs((100 * (hit.get(x.tickets) || 0)) / runs / x.runners - x.pct) < 3, `${x.tickets} tickets`);
  assert.deepEqual([0.245, 0.98, 3.85, 46.6].map(pctText), ["0.2%", "1.0%", "4%", "47%"]);
});
test("the same sum gives the chances the race itself printed for the 2025 draw", () => {
  chances(WS25).forEach((c, i) => assert.ok(Math.abs(c.pct - WS25.published[i]) < 0.4, `${c.tickets} tickets: ${c.pct}`));
});
test("the page says the chances are ours and links to the race's own table", () => {
  const s = oddsBlock({ slug: "western-states-100" });
  assert.match(s, /our own estimate/); assert.match(s, /not the race's figures/); assert.ok(s.includes(WS27.stats));
});
test("tickets: Western States by years entered, High Lonesome by the race's formula", () => {
  assert.deepEqual(chances(WS27).map((c) => c.years), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual([0, 1, 2, 3].map(hlTickets), [2, 4, 8, 16]);
});
test("only the two races we read get the block, and a description never invents a missing number", () => {
  for (const slug of ["western-states-100", "high-lonesome-100"]) {
    assert.match(oddsBlock({ slug }), /id="odds"/);
    const d = searchDesc({ slug, facts: { elevation_gain_ft: 23500, time_limit_hours: 37 } });
    assert.match(d, /23,500 ft/); assert.match(d, /37-hour/); assert.ok(d.length <= 160, `${d.length}`); assert.equal(fitDesc(d), d);
    assert.equal(searchDesc({ slug, facts: {} }), "");
    assert.equal(guideDesc({ slug, facts: {}, content: { meta_description: "Stored words." } }), "Stored words.");
  }
  assert.equal(oddsBlock({ slug: "bear-100" }), ""); assert.equal(searchDesc({ slug: "bear-100" }), "");
});
test("Leadville: what happens on results day and the ways in that are left; a guide is linked only when it exists", () => {
  const s = oddsBlock({ slug: "leadville-100" }), l = oddsBlock({ slug: "leadville-100" }, (slug, name) => `<a href="/races/${slug}/">${name}</a>`);
  assert.match(s, /one week to pay/); assert.match(s, /sold out for 2027, with a waitlist/); assert.doesNotMatch(s, /\/races\//); assert.doesNotMatch(s, /undefined/);
  assert.match(l, /href="\/races\/silver-rush-50\/">Silver Rush 50 Run/);
  const d = searchDesc({ slug: "leadville-100", facts: { elevation_gain_ft: 15492, time_limit_hours: 30 } });
  assert.ok(d.length <= 160, `${d.length}`); assert.equal(fitDesc(d), d); assert.equal(searchDesc({ slug: "leadville-100", facts: {} }), "");
});

let site;
before(async () => { site = await build(crowd()); assert.equal(site.code, 0, site.log); });
test("the Western States page shows the table once, inside the entry section", () => {
  const s = read(site.out, "western-states-100/index.html");
  assert.equal(s.split('id="odds"').length, 2);
  assert.ok(s.indexOf('id="entry"') < s.indexOf('id="odds"') && s.indexOf('id="odds"') < s.indexOf("<h2>The course</h2>"));
  assert.doesNotMatch(read(site.out, "bear-100/index.html"), /id="odds"/);
  const v = read(site.out, "leadville-100/index.html");
  assert.ok(v.indexOf('id="entry"') < v.indexOf("Leadville 100 lottery results") && v.indexOf("Leadville 100 lottery results") > 0);
});
test("entry dates page: the lotteries that close next, soonest first, none that has closed; no line without a lottery", async () => {
  const f = fixture(), v = (slug) => f.races.find((r) => r.slug === slug);
  Object.assign(v("bear-100").facts.registration, { type: "lottery", status: "open", opens: "2026-12-01", closes: "2027-01-08" });
  Object.assign(v("lap-test-100").facts.registration, { type: "lottery", status: "open", opens: "2026-12-10", closes: "2026-12-30" });
  const a = await build(f); assert.equal(a.code, 0, a.log);
  const html = read(a.out, "registration-2027/index.html"), day = (d) => words((html.match(new RegExp(`<li data-d="${d}"[\\s\\S]*?</li>`)) || [""])[0]); // nextdates.mjs turns the line into a box, day by day
  assert.match(day("2026-12-30"), /Closes Lap Test 100 lottery/); assert.match(day("2027-01-08"), /Closes Bear 100 lottery/);
  assert.ok(html.indexOf('data-d="2026-12-30"') < html.indexOf('data-d="2027-01-08"')); assert.doesNotMatch(html.match(/id="next-dates"[\s\S]*?<\/ol>/)[0], /Vermont/); assert.doesNotMatch(html, /next-deadlines/);
  const b = await build(fixture()); assert.doesNotMatch(read(b.out, "registration-2027/index.html"), /next-deadlines/);
});
test("the blister guide answers first and its three neighbours link to it", () => {
  const s = read(site.out, "guides/blisters-in-a-100-miler/index.html");
  assert.ok(s.indexOf("Quick answers") < s.indexOf("Why blisters happen")); assert.match(s, /<title>Marathon Blisters: How to Treat and Prevent Them/);
  for (const g of ["running-ultras-in-rain-and-mud", "how-to-choose-trail-shoes-for-ultras", "recovering-after-a-100-mile-race"]) assert.match(read(site.out, `guides/${g}/index.html`), /href="\/races\/guides\/blisters-in-a-100-miler\/"/, g);
});
test("Wasatch, Gorge and Zion descriptions use the race's own numbers and stay silent without them", () => {
  for (const slug of ["wasatch-100", "gorge-waterfalls-100k", "zion-100"]) {
    const d = searchDesc({ slug, facts: { entry: "Open.", elevation_gain_ft: 24000, time_limit_hours: 36, aid_stations: [{ mile: 5, name: "A" }] } });
    assert.match(d, /24,000 ft/); assert.match(d, /36-hour/); assert.ok(d.length <= 160, `${d.length}`); assert.equal(fitDesc(d), d);
    assert.equal(searchDesc({ slug, facts: { elevation_gain_ft: 24000, time_limit_hours: 36 } }), "");
  }
});
test("every 100-miler links the training plan, taper and sodium guides, and those guides answer first", () => {
  const s = read(site.out, "bear-100/index.html");
  for (const g of ["first-100-mile-training-plan", "how-to-taper-for-a-100-mile-race", "hydration-and-sodium-for-a-100"]) assert.ok(s.includes(`href="/races/guides/${g}/"`), g);
  assert.match(read(site.out, "index.html"), /href="\/races\/guides\/first-100-mile-training-plan\/"/);
  const plan = read(site.out, "guides/first-100-mile-training-plan/index.html");
  assert.match(plan, /<title>100-Mile Training Plan for Your First 100-Miler/); assert.ok(plan.indexOf("16 to 24 weeks. You start") < plan.indexOf("Before you start"));
  assert.doesNotMatch(read(site.out, "guides/hydration-and-sodium-for-a-100/index.html"), /\{\{sodium/);
});
