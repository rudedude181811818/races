import test from "node:test";
import assert from "node:assert/strict";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";
import { WSQ, WSQ_WINDOW, isWsQualifier, limitHours, longerRaceLimit, qualifierLine } from "../wsq.mjs";

const race = (slug, edition_date, time_limit_hours) => ({ slug, edition_date, facts: { time_limit_hours } });

test("every row has a time limit we can read", () => {
  for (const [slug, q] of Object.entries(WSQ)) assert.ok(limitHours(q.limit) > 10, slug);
  assert.equal(limitHours("38:40"), 38 + 40 / 60);
  assert.equal(limitHours("15:30:59"), 15.5);
  assert.equal(limitHours(null), null);
});
test("a race that gives more time than Western States says so, others don't", () => {
  assert.equal(qualifierLine(race("moab-240", "2027-10-08", 112)), "Western States qualifier: finish within 108 hours and it counts for the 2028 lottery. The race itself gives you 112 hours, so a slower finish does not count.");
  assert.equal(longerRaceLimit(race("bigfoot-200", "2027-08-13", 107)), 107);
  assert.equal(longerRaceLimit(race("brink-100", "2027-07-09", 38.67)), null); // 38:40 is the same limit
  assert.equal(longerRaceLimit(race("miwok-100k-trail-race", "2027-05-01", 15.5)), null);
  assert.equal(longerRaceLimit(race("hellbender-100", "2027-05-07", 39)), null); // the race is the tighter one
  assert.equal(longerRaceLimit(race("hurt-100", "2027-01-16", null)), null);
  assert.doesNotMatch(qualifierLine(race("hurt-100", "2027-01-16", 36)), /race itself/);
});
test("a race after the window is not promised for this lottery", () => {
  assert.match(qualifierLine(race("brazos-bend-100", "2027-12-04", 32)), /can only count for the 2029 lottery, and that list is not out yet/);
  assert.match(qualifierLine(race("pinhoti-100", WSQ_WINDOW.to, 32)), /counts for the 2028 lottery/); // the last day still counts
});
test("races that are not on the official 2028 list are not in the table", () => {
  for (const s of ["lake-sonoma-50", "georgia-death-race", "bryce-canyon-100", "black-hills-100", "bishop-high-sierra-100k"]) { assert.equal(isWsQualifier(s), false, s); assert.equal(qualifierLine(race(s, "2027-05-01", 19)), "", s); }
  assert.ok(isWsQualifier("hurt-100"));
});
test("the built guide and the list page show the same limit", async () => {
  const x = fixture(), bear = x.races.find((r) => r.slug === "bear-100");
  bear.facts.time_limit_hours = 40;
  for (const slug of ["hurt-100", "superior-100", "moab-240", "imtuf-100"].filter((s) => !x.races.some((r) => r.slug === s))) x.races.push({ ...structuredClone(bear), slug, name: slug }); // the list page needs five races
  const { code, log, out } = await build(x);
  assert.equal(code, 0, log);
  const guide = words(read(out, "bear-100/index.html"));
  assert.ok(guide.includes(qualifierLine(bear)), "guide");
  assert.match(guide, /finish within 36 hours[\s\S]*gives you 40 hours/);
  assert.match(words(read(out, "western-states-qualifiers/index.html")), /36 hours[^.]*The race gives you 40 hours/);
  for (const r of x.races) assert.equal(read(out, `${r.slug}/index.html`).includes('id="ws-qualifier"'), isWsQualifier(r.slug), r.slug);
});
