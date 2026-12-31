// The next step on the 100-mile lists (liststep.mjs, job 1516): the link in each row, the race picker and the box with the next price rises.
import { test, before } from "node:test"; import assert from "node:assert/strict";
import "../assets/planmaker.js";
import { build, read, has } from "./helpers.mjs"; import { fixture } from "./fixtures/export.mjs"; import { risingPrices, priceBox } from "../liststep.mjs"; import { STEPS } from "../pricesteps.mjs";
const OPEN = "100-mile-races-still-open-2027/index.html", FIRST = "first-100-mile-races/index.html", DIST = "distance/100-mile/index.html", UTMB = "missed-utmb-lottery-2027/index.html";
const offers = { plan: { price: "$39", link: "https://shop.example/checkout?tier=plan&race=RACE", maker: globalThis.PlanMaker.version }, kit: { price: "$19", link: "https://shop.example/checkout?tier=kit&race=RACE" } };
let on, off; before(async () => { [on, off] = await Promise.all([build({ ...fixture(), offers }), build(fixture())]); });
const picks = (h) => [...(/<select id="rp-race"[\s\S]*?<\/select>/.exec(h)?.[0] || "").matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);

test("a row and a choice lead only to guides that have the two weeks", () => {
  assert.equal(on.code, 0, on.log); const open = read(on.out, OPEN), links = [...open.matchAll(/href="\/races\/([\w-]+)\/#plan"[^>]*>Your first 2 weeks, free</g)].map((m) => m[1]);
  assert.ok(links.length > 0); for (const f of [OPEN, FIRST, DIST]) assert.ok(picks(read(on.out, f)).length > 0, f);
  for (const s of new Set([...links, ...[OPEN, FIRST, DIST].flatMap((f) => picks(read(on.out, f)))])) assert.match(read(on.out, `${s}/index.html`), /<section id="plan" class="yp">/, s);
});
test("the picker takes the place of the first 50K box on these three pages, with the 50K plan as its last line, and nowhere else", () => {
  for (const f of [OPEN, FIRST, DIST]) { const h = read(on.out, f); assert.equal(h.split('id="race-picker"').length, 2, f); assert.ok(!h.includes('id="free-plan"'), f); assert.match(h, /<a href="\/races\/50k-training-plan\/">Start with the free 12-week plan/); }
  for (const f of [UTMB, "distance/50k/index.html", "index.html"]) if (has(on.out, f)) { const h = read(on.out, f); assert.ok(!h.includes('id="race-picker"') && !h.includes("Your first 2 weeks, free"), f); }
});
test("while the shop can't deliver the plan, the pages keep their old box and promise nothing", () => {
  assert.equal(off.code, 0, off.log); for (const f of [OPEN, FIRST, DIST]) { const h = read(off.out, f); assert.ok(!h.includes("race-picker") && !h.includes("Your first 2 weeks, free"), f); assert.ok(h.includes('id="free-plan"'), f); }
});

const race = (slug, note, entry = "") => ({ slug, name: slug, facts: { entry, registration: { note } } });
const RACES = [race("outlaw-100", "Open now. $320 plus fees through December 31, 2026, then $330. Closes February 9, 2027."), race("pistol-ultra-100", "Open now. $309.40 with fees through December 31, 2026, then $325.30."),
  race("tunnel-hill-100", "Opened Dec 16, 2026 on UltraSignup. 100 Miler $325, $335 after Dec 31."), race("indiana-trail-100", "Other words.", "The 50 starts at $130 and the 150 at $350. The 100 costs $225 until December 31, 2026, $250 from January 1, $275 from August 1."),
  race("hennepin-hundred", "Open on UltraSignup. 100M $325 plus fees before Jan 4, 2027, then $355."), race("pinhoti-100", "$350 through Jan 2, 2027, then $380. Closes Oct 17, 2027."), race("keys-100", "$355 plus an $18.75 fee through January 9, 2027, then $395."),
  race("loopy-looper-100-mile", "at $225 through January 17, 2027, $250 through March 31,"), race("mohican-100", "The race page has the 100-mile at $260 before January 1, 2027, then $280, and $310 after May 10."), race("salt-flats-100", "The price was changed by the race.")];
const seen = (day) => risingPrices(RACES, day).map((x) => `${x.r.slug} ${x.last} ${x.now} ${x.next}`);
test("price rises come from the same steps the guides follow, only while the old price stands there", () => {
  assert.deepEqual(seen("2026-12-30"), ["outlaw-100 2026-12-31 $320 $330", "pistol-ultra-100 2026-12-31 $309.40 $325.30", "tunnel-hill-100 2026-12-31 $325 $335", "indiana-trail-100 2026-12-31 $225 $250", "pinhoti-100 2027-01-02 $350 $380", "hennepin-hundred 2027-01-03 $325 $355", "keys-100 2027-01-09 $355 $395"]);
  assert.deepEqual(seen("2027-01-03"), ["hennepin-hundred 2027-01-03 $325 $355", "keys-100 2027-01-09 $355 $395"]); // loopy-looper (Jan 17) names two days in its sources, so it never shows
  assert.deepEqual(seen("2027-06-01"), []);
});
test("the box: one line a day, no lines no box", () => {
  const h = { BASE: "/races", esc: String, fmtDate: (d) => d, shortName: (r) => r.name }; assert.equal(priceBox(RACES, h, "2027-06-01"), ""); assert.equal(priceBox([], h, "2026-12-30"), "");
  assert.equal(priceBox(RACES, h, "2026-12-30").split("<p data-last=").length, 5);
});
test("every step of a 100-miler that names a rise is read as a rise, never as a fall", () => {
  for (const { from, races } of STEPS) for (const [slug, lines] of Object.entries(races)) { const r = { slug, name: slug, facts: { entry: lines.filter((l) => l[0] === "facts.entry").map((l) => l[1]).join(" "), registration: { note: lines.filter((l) => l[0] === "facts.registration.note").map((l) => l[1]).join(" ") } } };
    for (const x of risingPrices([r], from.slice(0, 8) + "01" < from ? from.slice(0, 8) + "01" : "2026-12-25", 40)) assert.ok(Number(x.next.replace(/[$,]/g, "")) > Number(x.now.replace(/[$,]/g, "")) && Number(x.next.replace(/[$,]/g, "")) < 2 * Number(x.now.replace(/[$,]/g, "")), slug); }
});
