// The race plan (assets/planmaker.js): the limits that keep a runner from getting hurt, read back from the text the buyer sees. Made-up races, no requests.
import { test } from "node:test";
import assert from "node:assert/strict";
import "../assets/firstweek.js";
import "../assets/planmaker.js";
const F = globalThis.FirstWeek, M = globalThis.PlanMaker, TODAY = "2026-12-22";
const CAP = { week: 1.1, weekOlder: 1.07, long: 1.1, climb: 1.15, downhill: 14 }; // written out here on purpose: loosening the file must fail a test
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const race = (days, distance = 100, more = {}) => ({ name: "Test Race", date: F.add(TODAY, days), distance, gain: distance * 200, loss: distance * 200, limit: distance * 0.36, ...more });
const make = (r, o) => M.make(r, { miles: 35, ...o }, { today: TODAY });
const miles = (d) => Number(/^\w{3}: ([\d.]+) miles?\b/.exec(d)?.[1] || 0);
/** Every day of a plan, from its text: { date, mi, text, week }. */
const days = (p) => p.weeks.flatMap((w) => w.days.map((text, i) => ({ date: F.add(w.start, i), mi: miles(text), text, week: w })));

function* everyone() {
  for (const d of [13.1, 26.2, 31, 50, 62, 100, 240]) for (const off of [5, 13, 20, 28, 33, 45, 71, 74, 100, 145, 146, 147, 148, 165, 330])
    for (const m of [6, 12, 22, 35, 55, 90]) for (const longest of [null, 5, 14, 30]) for (const age of [null, 58]) for (const n of [null, 3, 4, 6]) for (const flat of [0, 1])
      yield [race(off, d, flat ? { gain: d * 10, loss: 0 } : { hot: 1 }), { miles: m, longest, age, days: n, hills: flat ? 1 : 0, goal: d > 30 && m > 30 ? d * 15 : null }];
}
test("nobody is given a jump that hurts: every size of race, start date and runner", () => {
  let count = 0;
  for (const [r, o] of everyone()) {
    const p = make(r, o), id = JSON.stringify({ d: r.distance, date: r.date, ...o }), list = days(p); count++;
    if (!p.weeks.length) { assert.equal(p.why, "raceweek", id); continue; }
    const older = o.age >= 50, weekCap = older ? CAP.weekOlder : CAP.week, known = o.longest || o.miles * 0.33;
    // dates: whole weeks from a Monday, ending with race week
    assert.equal(new Date(`${p.start}T12:00:00Z`).getUTCDay(), 1, id); assert.ok(list.some((x) => x.date === r.date && /RACE DAY/.test(x.text)), id);
    for (const x of list) {
      assert.doesNotMatch(x.text, /NaN|undefined|null|Infinity/, id); assert.ok(x.text.length < 230, id + x.text);
      const to = gap(x.date, r.date);
      if (to <= 2) assert.equal(x.mi, 0, `${id}: runs ${to} days before the race`); else if (to <= 6) assert.ok(x.mi <= 4, `${id}: ${x.mi} miles ${to} days before the race`);
      if (to < CAP.downhill) assert.doesNotMatch(x.text, /downhill|Run down|Jog down/, id);
      if (o.age >= 50 && /hard|strong|steady|climbs/.test(x.text) && !/^Sat/.test(x.text)) assert.ok(/^(Mon|Tue|Wed)/.test(x.text), `${id}: hard session too close to the long run`);
    }
    // a week against the biggest before it, and one run against the longest of the 30 days before it
    let big = o.miles, off = 0;
    for (const w of p.weeks) {
      const total = w.days.reduce((s, x) => s + miles(x), 0); assert.ok(Math.abs(total - w.miles) < 0.01, id);
      assert.ok(total <= Math.max(big * weekCap, big + 1.5) + 0.5, `${id}: week ${w.n} is ${total} after ${big}`); big = Math.max(big, total);
      off = /Base|Build|Peak/.test(w.phase) ? off + 1 : 0; assert.ok(off <= (older ? 3 : 4), `${id}: ${off} weeks without an easier one`);
      if (w.long) assert.ok(w.long <= total * 0.56 + 1, `${id}: long run ${w.long} of ${total}`);
    }
    const hist = [{ date: F.add(p.start, -7), mi: known }];
    for (const x of list.filter((x) => x.mi)) {
      const before = hist.filter((h) => gap(h.date, x.date) <= 30 && h.date < x.date).map((h) => h.mi);
      assert.ok(x.mi <= Math.max(...before, o.miles / 3) * CAP.long + 0.51, `${id}: ${x.date} ${x.mi} miles after ${Math.max(...before)}`); hist.push(x);
    }
    // the taper: less every week, and the longest run is at least two weeks before the race
    const tail = p.weeks.filter((w) => /Taper|Race/.test(w.phase)); if (p.weeks.length > 4) assert.ok(tail.length >= 2, id);
    for (let i = 1; i < tail.length; i++) assert.ok(tail[i].miles <= tail[i - 1].miles + 0.5, id);
    if (p.weeks.length > 3) { const top = Math.max(...p.weeks.map((w) => w.long)), at = p.weeks.filter((w) => w.long === top).pop(); assert.ok(gap(F.add(at.start, 5), r.date) >= 12, `${id}: longest run ${gap(F.add(at.start, 5), r.date)} days before the race`); }
    let climb = 0; for (const w of p.weeks) if (w.vert_ft) { if (climb) assert.ok(w.vert_ft <= climb * CAP.climb + 60, `${id}: climbing week ${w.n}`); climb = Math.max(climb, w.vert_ft); if (!o.hills) assert.ok(w.vert_ft <= 3000, id); }
  }
  assert.ok(count > 9000);
});
test("who is not sold a plan: too soon, too late, hurt, hardly running, a goal over the limit", () => {
  assert.equal(make(race(53, 62), { miles: 15 }).why, "soon"); assert.equal(make(race(25)).why, "late"); assert.equal(make(race(145), { hurt: 1 }).why, "hurt");
  assert.equal(make(race(330, 31), { miles: 3 }).why, "few"); assert.equal(make(race(145), { goal: 37 * 60 }).why, "goal"); assert.equal(make(race(-1)).why, "past"); assert.equal(make({ ...race(100), date: null }).why, "nodate");
  assert.ok(make(race(145)).ok); assert.ok(make(race(74, 31), { miles: 22, longest: 9 }).ok);
});
test("what the runner says changes the plan", () => {
  const a = make(race(145), { miles: 35 }), b = make(race(145), { miles: 60 }), c = make(race(145), { age: 58 }), d = make(race(145), { hills: 0 }), at = (p) => JSON.stringify(p.weeks);
  assert.ok(b.weeks[0].miles > a.weeks[0].miles + 15); assert.ok(c.weeks.filter((w) => w.phase === "Easier week").length > a.weeks.filter((w) => w.phase === "Easier week").length);
  assert.match(at(d), /treadmill/); assert.doesNotMatch(at(a), /treadmill/); assert.match(d.notes.join(), /528 ft/); assert.match(at(make(race(145, 100, { hot: 1 }))), /Heat practice/); assert.doesNotMatch(at(a), /Heat practice/);
  assert.match(at(a), /in the dark/); assert.match(at(a), /on tired legs/); assert.match(at(make(race(145, 100, { gap: 9.9 }))), /Carry food and water for 9\.9 miles/);
});
test("the sample a visitor saw is the plan they get, also when they pay after midnight", () => {
  for (const off of [31, 74, 145, 146, 147, 200]) for (const later of [0, 1, 2]) {
    const r = race(off), seen = make(r, { miles: 40, longest: 15.5, days: 5, age: 58, goal: 1980 }), ref = M.fromRef(M.toRef("bear-100", seen.runner, seen.weeks.length));
    assert.equal(ref.slug, "bear-100"); const got = M.make(r, ref.runner, { today: F.add(TODAY, later), weeks: ref.runner.weeks });
    if (off - later >= 28) assert.deepEqual(got.weeks, seen.weeks, `${off} days, paid ${later} days later`);
  }
});
test("the code in a payment link: only letters, numbers, dashes and underscores, and nothing odd gets through", () => {
  const ref = M.toRef("bear-100", { miles: 35.5, longest: 14, days: 5, age: 58, hills: 0, goal: 1980 }, 20); assert.equal(ref, "bear-100_m35-5_l14_d5_a58_h0_g1980_w20"); assert.match(ref, /^[A-Za-z0-9_-]{1,200}$/);
  assert.deepEqual(M.fromRef("bear-100"), { slug: "bear-100", runner: null }); assert.deepEqual(M.fromRef("x_m9999_zz_d99_m"), { slug: "x", runner: { miles: 9999, days: 99 } });
  assert.deepEqual(M.clean({ miles: 9999, days: 99, age: "x", longest: -3 }), { miles: null, longest: null, days: null, age: null, hills: 1, hurt: 0, goal: null });
  assert.equal(M.fromRef("a'); drop_m20").slug, "adrop"); assert.equal(M.guess("6-8 hours").miles, 16); assert.ok(M.guess("").miles >= 5);
});
