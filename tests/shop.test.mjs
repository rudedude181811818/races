// The shop helper (assets/shop.js) and the shop line on race guides (shopline.mjs). Fixtures: the shop's own pages as saved on Dec 22 2026.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { shopLine, lastOrderDay } from "../shopline.mjs";
import { build, read, has, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";
const { arrive, dateLine, days, pick } = globalThis.MSShop;
const shop = (f) => readFileSync(new URL(`./fixtures/shop/${f}`, import.meta.url), "utf8"), ship = JSON.parse(shop("catalog.json")).shipping;
const at = (s) => new Date(`${s}T12:00:00Z`), iso = (d) => d.toISOString().slice(0, 10), both = (s, a = 5, b = 12) => { const x = arrive(at(s), a, b); return [iso(x.first), iso(x.last)]; };
const TEXT = "prints in 2–5 business days, then ships in 3–7 business days", opt = { esc: String, fmtDate: String, today: "2026-12-23" };

test("arrival counts no weekend, holiday or closed print shop (counted by hand on a calendar)", () => {
  assert.deepEqual(both("2026-12-23"), ["2027-01-05", "2027-01-14"]); // Dec 24, 25, 31, Jan 1 out
  assert.deepEqual(both("2026-12-26"), ["2027-01-05", "2027-01-14"]);
  assert.deepEqual(both("2027-01-08"), ["2027-01-15", "2027-01-27"]); // Martin Luther King Day, Jan 18
  assert.deepEqual(both("2027-05-28"), ["2027-06-07", "2027-06-16"]); // Memorial Day, May 31
  assert.deepEqual(both("2027-07-02"), ["2027-07-12", "2027-07-21"]); // July 4 is a Sunday: Monday off
  assert.deepEqual(both("2027-11-24", 1, 1), ["2027-11-26", "2027-11-26"]); // Thanksgiving
});
test("Christmas is never promised when the last day misses it", () => {
  for (let n = 1; n <= 24; n++) {
    const d = `2026-12-${String(n).padStart(2, "0")}`, t = dateLine(at(d), TEXT), [first, last] = both(d);
    assert.equal(/not be there for Christmas/.test(t), first >= "2026-12-25", `${d} ${t}`);
    assert.equal(/count on it for Christmas/.test(t), first < "2026-12-25" && last >= "2026-12-25", `${d} ${t}`);
  }
  assert.doesNotMatch(dateLine(at("2026-12-26"), TEXT), /Christmas/); assert.doesNotMatch(dateLine(at("2026-10-05"), TEXT), /Christmas/);
  assert.equal(dateLine(at("2026-12-23"), TEXT), "Order today and it should arrive between Jan 5 and Jan 14, 2027. It will not be there for Christmas.");
});
test("the days come from the page: product, cart and what Stripe shows agree", () => {
  assert.deepEqual(days(TEXT), [ship.min_business_days, ship.max_business_days]);
  for (const f of ["tech-tee", "neck-gaiter", "dad-cap"]) assert.ok(shop(`${f}.html`).includes(TEXT), f);
  assert.deepEqual(days("usually arrives in 5–12 business days."), [5, 12]);
  for (const x of ["", "soon", "12–5 business days", `${TEXT}, or 1–2 business days`]) assert.equal(days(x), null, x);
  assert.match(readFileSync(new URL("../shopline.mjs", import.meta.url), "utf8"), new RegExp(`MAX_DAYS = ${ship.max_business_days};`));
});
test("size: the closest width, the bigger one on a tie, and an honest no", () => {
  const rows = [["S", 20], ["M", 21.5], ["L", 23]];
  assert.equal(pick(rows, 21.4).row[0], "M"); assert.equal(pick(rows, 20.75).row[0], "M"); assert.equal(pick(rows, 19.2).row[0], "S");
  assert.equal(pick(rows, 18.5).none, "small"); assert.equal(pick(rows, 24.5).none, "big"); assert.equal(pick(rows, NaN), null); assert.equal(pick([], 20), null);
});
test("a race gets a shirt only for its weather, a sure date and enough time", () => {
  const r = (w, o = {}) => ({ slug: "x-100", name: "X 100", edition_date: "2027-04-10", weather: w, ...o }), mild = { avg_low_f: 50, avg_high_f: 70 };
  assert.match(shopLine(r({ avg_low_f: 31, avg_high_f: 80 }), opt), /average low is 31°F.*tech-long-sleeve/); assert.match(shopLine(r({ avg_low_f: 60, avg_high_f: 88 }), opt), /88°F.*tech-tee/);
  for (const x of [r(mild), r(null), r({ avg_low_f: 30 }, { date_estimated: true }), r({ avg_low_f: 30 }, { edition_date: null }), r({ avg_low_f: 30 }, { edition_date: "2027-01-16" })]) assert.equal(shopLine(x, opt), "");
  assert.doesNotMatch(shopLine(r({ avg_low_f: 31 }), opt), /X 100|\$/);
});
test("ordering on the last day really leaves a week, a day later does not", () => {
  for (const race of ["2027-02-06", "2027-04-10", "2027-07-17", "2027-12-04"]) {
    const by = lastOrderDay(race), week = iso(new Date(at(race) - 7 * 864e5));
    assert.ok(both(by)[1] <= week, race); assert.ok(both(iso(new Date(+at(by) + 864e5)))[1] > week, race);
  }
});
test("built site: the file, the line and one set of return rules", async () => {
  const x = fixture(); x.races[0].weather = { ...x.races[0].weather, avg_low_f: 40 };
  const { out, code, log } = await build(x); assert.equal(code, 0, log);
  assert.ok(has(out, "assets/shop.js")); assert.match(read(out, "assets/planbox.js"), /\/races\/assets\/shop\.js/);
  assert.match(read(out, `${x.races[0].slug}/index.html`), /id="shop-line"/); assert.doesNotMatch(read(out, "estimated-100k/index.html"), /id="shop-line"/);
  const h = words(read(out, "help/index.html"));
  assert.match(h, /Race plans and kits: .*Within 30 days you get all of it back\. Shirts, hoodies, caps and gaiters: .*don't take them back for size .*within 30 days of delivery .*free replacement or your money back.*within 12 hours/);
  assert.match(words(read(out, "legal/index.html")), /their own return rules/);
  const p = words(shop("tech-tee.html")); assert.match(p, /within 30 days of delivery/); assert.match(p, /don’t take returns for size or change of mind/);
});
