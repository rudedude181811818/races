// "Which races fit this result" under the finish time calculator (Dec 25 2026). Job 1270.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const F = createRequire(import.meta.url)("../assets/tool-finish.js");
const page = readFileSync(new URL("../tools/static/finish-time-calculator.html", import.meta.url), "utf8");
const NOW = Date.parse("2026-12-25T18:00:00Z");
const race = (name, miles, ft, hours, date, more = {}) => ({ slug: name.toLowerCase(), name, state: "CO", miles, ft, limit: hours * 60, date, ...more });
const list = [race("Late", 100, 10000, 36, "2027-09-01"), race("Soon", 100, 10000, 36, "2027-03-01"), race("Hard", 100, 33000, 24, "2027-07-01"), race("NextWeek", 100, 5000, 36, "2027-01-02"),
  race("NoClimb", 100, null, 30, "2027-05-01"), { ...race("NoLimit", 100, 5000, 1, "2027-05-01"), limit: null }, race("NoDate", 100, 5000, 40, ""), race("Fifty", 50, 5000, 14, "2027-04-01"), race("Badwater", 135, 14600, 45, "2027-07-05")];
const known = { miles: 31.1, ft: 1866, min: 6 * 60 };

test("only races still to come with climb and limit, soonest first, no date last", () => {
  assert.deepEqual(F.judged(known, list, NOW).map((x) => x.r.name), ["Soon", "Fifty", "Hard", "Late", "NoDate"]);
});
test("fits means the plan time is inside the limit, and agrees with the sentence above the list", () => {
  for (const x of F.judged(known, list, NOW)) { assert.equal(x.fits, x.p.plan <= x.r.limit, x.r.name); assert.equal(x.v, F.verdict(x.p, x.r.limit)); }
  assert.equal(F.judged(known, list, NOW).find((x) => x.r.name === "Hard").fits, false);
});
test("a faster result never loses a race", () => {
  let was = -1;
  for (const pct of [0, 5, 10, 15, 20]) { const n = F.judged({ ...known, min: 540 * (1 - pct / 100) }, list, NOW).filter((x) => x.fits).length; assert.ok(n >= was); was = n; }
});
test("the line under a missed limit counts the same races as the list, and is silent when none fits (job 1510)", () => {
  const all = F.judged(known, list, NOW), here = all.filter((x) => x.kind === 3), n = here.filter((x) => x.fits).length;
  assert.equal(F.goodNews(all, 3), `This result does fit ${n} of the ${here.length} 100-mile races on our list.`);
  assert.equal(F.goodNews(F.judged({ ...known, min: 24 * 60 }, list, NOW), 3), ""); assert.equal(F.goodNews([], 3), "");
});
test("races that take entries are counted on the reader's own day, and an opening nobody has looked at since is not counted", () => {
  const e = (entry, how, opens, closes) => ({ entry, how, opens, closes }), many = [race("Open", 100, 5000, 36, "2027-06-01", e("open", "first-come")), race("Full", 100, 5000, 36, "2027-03-01", e("full", "first-come")),
    race("Jan1", 100, 5000, 36, "2027-07-01", e("not_open", "first-come", "2027-01-01")), race("Draw", 100, 5000, 36, "2027-08-01", e("not_open", "lottery", "2027-01-01", "2027-01-08")), race("Old", 100, 5000, 36, "2027-09-01")];
  const on = (d) => F.judged(known, many, new Date(`${d}T09:00:00`).getTime()), say = (d) => Object.fromEntries(on(d).map((x) => [x.r.name, x.e.say]));
  assert.deepEqual(say("2026-12-31"), { Full: "Full when we last looked", Open: "Entry open", Jan1: "Entry opens Jan 1", Draw: "Lottery opens Jan 1", Old: "" });
  assert.deepEqual([say("2027-01-01").Jan1, say("2027-01-02").Jan1, say("2027-01-02").Draw, say("2027-01-09").Draw], ["Entry opens today", "Entry opened Jan 1", "Lottery opened Jan 1, until Jan 8", "The lottery is over"]);
  const n = (d) => Number(/, and (\d+) of them still take entries\.$/.exec(F.goodNews(on(d), 3))?.[1] || 0);
  assert.deepEqual([n("2026-12-31"), n("2027-01-01"), n("2027-01-02"), n("2027-01-09")], [0, 3, 2, 0]); // one race alone gets no count
});
test("every distance the calculator takes has one group, 200-milers have none", () => {
  assert.deepEqual([31, 40, 50, 61.7, 100, 135, 200].map(F.kind), [0, 0, 1, 2, 3, 3, -1]);
});
test("every id the script asks for is on the page or drawn by the script, and no time stands in a button", () => {
  const js = readFileSync(new URL("../assets/tool-finish.js", import.meta.url), "utf8");
  for (const [, id] of js.matchAll(/(?:\$|show)\("(ft-[a-z]+)"/g)) assert.ok(page.includes(`id="${id}"`) || js.includes(`id="${id}"`), id);
  assert.ok(!/<button[^>]*>[^<]*\d:\d\d/.test(page));
});
test("Android is not sent to the iPhone store", () => {
  const box = page.slice(page.indexOf('id="ft-android"'), page.indexOf('id="ft-fits"'));
  assert.ok(!box.includes("apps.apple.com") && box.includes("/races/ultramarathon-training-apps/"));
});
// The film "What's your MARATHON time?" (Jan 7 2027) says these four times out loud. Miles, climb and limit as in the open data file of Dec 26 2026. Job 1288.
test("the marathon and the 50K that four real 100-milers ask for", () => {
  const real = [race("Tunnel Hill", 100, 1800, 30), race("Superior", 101, 17350, 38), race("Leadville", 99.7, 15492, 30), race("Hardrock", 101.8, 33441, 48), race("Fifty", 50, 5000, 14), race("Badwater", 135, 14600, 45), race("NoClimb", 100, null, 30)];
  const say = (marathon) => F.asks(marathon, real).map((x) => `${x.r.name} ${F.hm(x.t)}`);
  assert.deepEqual(say(true), ["Leadville 3:55", "Hardrock 4:35", "Superior 4:45", "Tunnel Hill 5:10"]);
  assert.deepEqual(say(false), ["Leadville 5:30", "Hardrock 6:30", "Superior 6:45", "Tunnel Hill 7:20"]);
});
