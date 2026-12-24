// "Your free first week" (firstweek.mjs, assets/firstweek.js) and when the $39 plan is offered. Made-up races, no requests.
import { test } from "node:test";
import assert from "node:assert/strict";
import "../assets/firstweek.js";
import { build, has, read, words } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";
const F = globalThis.FirstWeek, TODAY = "2026-12-22"; // a Tuesday
const race = (days, distance = 100, more = {}) => ({ name: "Test Race", date: F.add(TODAY, days), distance, gain: distance * 200, limit: 36, ...more });
const make = (r, o) => F.make(r, { goal: 1800, miles: 35, today: TODAY, ...o });

test("every combination: seven days in a row from a Monday, no more miles than now, a long run within 10%, never on or after the race", () => {
  for (const d of [13, 26.2, 31, 50, 62, 100, 240]) for (const miles of [0, 5, 6, 10, 15, 22, 35, 60, 100, 150]) for (const days of [null, 3, 4, 5, 6]) for (const longest of [null, 4, 14, 30]) for (const off of [3, 6, 12, 19, 26, 40, 150, 320]) {
    const r = race(off, d), w = make(r, { miles, days, longest }), id = JSON.stringify({ d, miles, days, longest, off });
    if (w.weeks === 0) { assert.deepEqual(w.days, [], id); continue; }
    assert.equal(w.days.length, 7, id); assert.equal(new Date(`${w.start}T12:00:00Z`).getUTCDay(), 1, id);
    w.days.forEach((x, i) => { assert.equal(x.date, F.add(w.start, i), id); assert.ok(x.mi == null || x.mi > 0, id); assert.doesNotMatch(x.text, /NaN|undefined|null|Infinity/, id); });
    if (w.total != null) assert.ok(w.total <= miles + Math.max(1.5, miles * 0.06), `${id}: ${w.total} miles`);
    const long = w.days.find((x) => x.kind === "long"), others = w.days.filter((x) => x.mi && x.kind !== "long");
    if (long && longest && longest >= miles / 3) assert.ok(long.mi <= longest * 1.1 + 0.5, `${id}: long run ${long.mi}`);
    if (long) assert.ok(others.length >= 2, id);
    for (const x of w.days) if (x.date >= r.date) assert.ok(x.mi == null, `${id}: running on race day or after`);
    for (const [when] of w.ahead) { const at = Date.parse(when.replace(/^\D*?(?=(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec))/, "")); if (at) assert.ok(at > Date.parse(TODAY), `${id}: ${when} is over`); }
  }
});
test("too soon is said, and depends on what you run now", () => {
  assert.equal(make(race(-1)).status, "past"); assert.equal(make(race(12)).status, "rest"); assert.equal(make(race(4)).weeks, 0);
  assert.equal(make(race(60), { miles: 35 }).status, "soon"); assert.equal(make(race(60), { miles: 60 }).status, "good", "someone at full mileage can sharpen in 8 weeks");
  assert.equal(make(race(150), { miles: 10 }).status, "soon"); assert.equal(make(race(150), { miles: 35 }).status, "good"); assert.equal(make(race(100), { miles: 35 }).status, "tight"); assert.equal(make(race(300), { miles: 35 }).status, "early");
  assert.equal(make({ ...race(1), date: null }).status, "nodate"); assert.equal(make({ ...race(1), date: null }).days.length, 7);
});
test("other races: enough time, confirmed date, not full, never the same one", () => {
  const all = { me: race(40), ok: race(200), est: race(200, 100, { est: 1 }), full: race(210, 100, { full: 1 }), soon: race(50), fifty: race(190, 50), huge: race(220, 240) };
  assert.deepEqual(F.instead(all, "me", 35, TODAY), ["ok", "fifty"]);
});
test("the paid plan's dates match the shop: 4 to 20 weeks, and sold only while its first Monday is still ahead", () => {
  for (let d = 0; d < 340; d++) { const r = F.add(TODAY, d), p = F.paidPlan(TODAY, r); assert.equal(p.weeks, Math.max(4, Math.min(20, Math.floor(d / 7)))); if (p.fits) assert.ok(p.start >= TODAY, `${d} days`); }
  assert.equal(F.paidPlan(TODAY, F.add(TODAY, 25)).fits, false);
});

const shop = (f) => ({ ...f, offers: { plan: { link: "https://buy.example/plan", price: "$39" }, kit: { link: "https://buy.example/kit", price: "$19" } } });
function races() { const f = shop(crowd()), by = (s) => f.races.find((r) => r.slug === s); by("bear-100").edition_date = "2027-01-16"; by("full-50").edition_date = "2026-12-12"; return f; }
test("built site: the page, its links, and no plan sold for a race under 4 weeks away or already run", async () => {
  const s = await build(races()); assert.equal(s.code, 0, s.log);
  const page = read(s.out, "first-week/index.html"); assert.match(page, /utm_medium=first_week/); assert.match(read(s.out, "sitemap.xml"), /first-week/);
  const data = JSON.parse(page.match(/id="fw-data">([\s\S]*?)<\/script>/)[1]); assert.equal(data.races["bear-100"].date, "2027-01-16"); assert.equal(data.races["full-50"].full, 1); assert.match(data.plan.url, /client_reference_id=RACE&/);
  const late = read(s.out, "bear-100/index.html"), past = read(s.out, "full-50/index.html"), fine = read(s.out, "soon-50k/index.html");
  assert.doesNotMatch(late, /buy\.example\/plan/); assert.match(late, /buy\.example\/kit/); assert.match(words(late), /Too late for a training plan/);
  assert.doesNotMatch(past, /buy\.example/); assert.match(words(past), /already been run/);
  assert.match(words(fine), /free to download\. The full plan needs a paid subscription/); assert.doesNotMatch(words(fine), /free app/i); // the app itself is not free to follow
  assert.match(fine, /buy\.example\/plan/); assert.match(words(fine), /20 weeks, ending on race day\. Week 1 starts Monday, April 12, 2027/);
  for (const [p, from] of [["soon-50k/index.html", "guide_goal"], ["planner/index.html", null]]) assert.match(read(s.out, p), from ? new RegExp(`first-week/\\?race=soon-50k&amp;from=${from}`) : /id="pl-week"/);
});
test("switched off: no page, no links, its address goes to the planner, the plan rule stays", async () => {
  const s = await build(races(), { env: { FIRST_WEEK: "off" } }); assert.equal(s.code, 0, s.log);
  assert.match(read(s.out, "first-week/index.html"), /url=\/races\/planner\//); assert.doesNotMatch(read(s.out, "sitemap.xml"), /first-week/); assert.ok(has(s.out, "planner/index.html"));
  for (const p of ["index.html", "soon-50k/index.html", "bear-100/index.html", "full-50/index.html", "planner/index.html"]) assert.doesNotMatch(read(s.out, p), /first-week\//, p);
  assert.doesNotMatch(read(s.out, "bear-100/index.html"), /buy\.example\/plan/);
});
// ---- the line between "too soon" and a plan (db-4100-h, Dec 24 2026) ----
test("the fewest weeks fall mile by mile: no cliff, never more weeks for more miles, and the same line as before at both ends", () => {
  const { shortest, needs, size } = F; for (const d of [13.1, 26.2, 31, 50, 62.2, 100, 240]) { const s = size(d); assert.equal(shortest(d, s.ready), Math.ceil(s.weeks * 0.8 - 1e-9)); assert.equal(shortest(d, s.peak[0]), Math.ceil(Math.ceil(s.weeks / 2) * 0.8 - 1e-9));
    for (let m = s.ready; m < 80; m++) { const a = shortest(d, m), b = shortest(d, m + 1); assert.ok(a >= b && a - b <= (d < 27 ? 2 : 1), `${d} miles: ${m} a week needs ${a} weeks, ${m + 1} needs ${b}`); } for (let m = 5; m < 80; m++) assert.ok(shortest(d, m) <= Math.ceil(needs(d, m) * 0.8), "nobody needs more weeks than before"); }
});
test("a little short: the number of miles that is enough, only within 10%, in miles and in kilometres", () => {
  const r = { name: "R", date: "2027-02-13", distance: 62.2 }, on = "2026-12-24", per = 1.609344; assert.equal(F.status(r, on, 44), "tight"); assert.equal(F.status(r, on, 43), "soon"); assert.equal(F.justShort(r, on, 43), 44); assert.equal(F.justShort(r, on, 40), 44); assert.equal(F.justShort(r, on, 39), null); assert.equal(F.justShort(r, on, 44), null);
  const k = F.justShort(r, on, 68 / per, per); assert.notEqual(F.status(r, on, k / per), "soon"); assert.equal(F.status(r, on, (k - 1) / per), "soon");
});
