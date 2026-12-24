// The race plan (assets/planmaker.js): the limits that keep a runner from getting hurt, read back from the text the buyer sees. Made-up races, no requests.
import { test } from "node:test";
import assert from "node:assert/strict";
import "../assets/firstweek.js";
import "../assets/planmaker.js";
import { RUNNERS, person } from "./fixtures/runners.mjs";
const F = globalThis.FirstWeek, M = globalThis.PlanMaker, TODAY = "2026-12-22";
const CAP = { week: 1.1, weekOlder: 1.07, weekSenior: 1.05, long: 1.1, climb: 1.15, downhill: 14 }; // written out here on purpose: loosening the file must fail a test
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const race = (days, distance = 100, more = {}) => ({ name: "Test Race", date: F.add(TODAY, days), distance, gain: distance * 200, loss: distance * 200, limit: distance * 0.36, ...more });
const make = (r, o) => M.make(r, { miles: 35, ...o }, { today: TODAY });
const miles = (d) => Number(/^\w{3}: ([\d.]+) miles?\b/.exec(d)?.[1] || 0);
/** Every day of a plan, from its text: { date, mi, text, week }. */
const days = (p) => p.weeks.flatMap((w) => w.days.map((text, i) => ({ date: F.add(w.start, i), mi: miles(text), text, week: w })));

function* everyone() {
  for (const d of [13.1, 26.2, 31, 50, 62, 100, 240]) for (const off of [5, 13, 20, 28, 33, 45, 71, 74, 100, 145, 146, 147, 148, 165, 330])
    for (const m of [6, 12, 22, 35, 55, 90]) for (const longest of [null, 5, 14, 30]) for (const age of [null, 58, 70]) for (const n of [null, 3, 4, 6]) for (const flat of [0, 1])
      yield [race(off, d, flat ? { gain: d * 10, loss: 0 } : { hot: 1 }), { miles: m, longest, age, days: n, hills: flat ? 1 : 0, goal: d > 30 && m > 30 ? d * 15 : null }];
}
test("nobody is given a jump that hurts: every size of race, start date and runner", () => {
  let count = 0;
  for (const [r, o] of everyone()) {
    let p = make(r, o); const id = JSON.stringify({ d: r.distance, date: r.date, ...o }); count++;
    if (p.base && p.faults.length) { assert.equal(p.ok, false, id); p = M.make(r, { miles: 35, ...o }, { today: TODAY, weeks: 20 }); } // never sold; the buyer's page (plan.js, run) leaves the base weeks out like this
    const list = days(p);
    if (!p.weeks.length) { assert.equal(p.why, "raceweek", id); continue; }
    const older = o.age >= 50, weekCap = o.age >= 65 ? CAP.weekSenior : older ? CAP.weekOlder : CAP.week, known = o.longest || o.miles * 0.33;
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
      off = /Base|Build|Peak/.test(w.phase) ? off + 1 : 0; assert.ok(off <= 3, `${id}: ${off} weeks without an easier one`);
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
  assert.ok(count > 14000);
});
test("who is not sold a plan: too soon, too late, hurt, hardly running, a goal over the limit", () => {
  assert.equal(make(race(53, 62), { miles: 15 }).why, "soon"); assert.equal(make(race(25)).why, "late"); assert.equal(make(race(145), { hurt: 1 }).why, "hurt");
  assert.equal(make(race(330, 31), { miles: 3 }).why, "few"); assert.equal(make(race(145), { goal: 37 * 60 }).why, "goal"); assert.equal(make(race(-1)).why, "past"); assert.equal(make({ ...race(100), date: null }).why, "nodate");
  // a year away, but nobody under 15 miles a week is sold a 100-mile plan: from 6 the race training alone would get to a longest run of 8.5 miles
  for (const [d, o] of [[100, { miles: 6, longest: 3 }], [100, { miles: 12 }], [100, { miles: 14.5 }], [240, { miles: 14 }]]) { const p = make(race(360, d), o); assert.equal(p.why, "base", d); assert.equal(p.ok, false); assert.match(p.notes[0], /does not get you ready/); }
  assert.equal(make(race(200, 62), { age: 16 }).why, "young"); assert.equal(M.fromRef(M.toRef("x", { miles: 40, age: 16 }, 20)).runner.age, 16); assert.ok(make(race(200, 62), { age: 18 }).ok);
  assert.ok(make(race(145)).ok); assert.ok(make(race(74, 31), { miles: 22, longest: 9 }).ok);
});
test("a race far away: easy base weeks from next Monday, then the same 20 weeks of race training", () => {
  for (const [d, o] of [[50, { miles: 12, longest: 5 }], [31, { miles: 8, longest: 3 }], [240, { miles: 24 }], [100, { miles: 15 }]]) {
    const p = make(race(360, d), o); assert.ok(p.ok, `${d}: ${p.why}`); assert.deepEqual(p.faults, []); assert.equal(p.start, "2026-12-28"); assert.equal(p.weeks.length, p.base.weeks + 20);
    assert.equal(p.weeks[p.base.weeks].start, p.base.until); assert.equal(p.weeks[p.base.weeks - 1].phase, "Easier week"); assert.ok(p.weeks[0].miles <= o.miles * 1.1 + 1); assert.match(p.notes[0], /^Base weeks: the first \d+ weeks are easy miles/); }
  // turned down, and its base weeks have a run of 10.5 miles after a longest of 9: check() has to say so, because the buyer's page then leaves them out
  const no = make({ ...race(165, 100), hot: 1 }, { miles: 22, longest: 14, age: 58, hills: 0 }); assert.equal(no.why, "base"); assert.ok(no.base && no.faults.length);
});
test("every plan that is sold gets the runner near the distance", () => {
  const usual = { 13.1: [20, 10], 26.2: [35, 18], 31: [35, 20], 50: [45, 26], 62: [45, 26], 100: [50, 30], 240: [50, 30] }; let sold = 0;
  for (const [r, o] of everyone()) { const p = make(r, o); if (!p.ok) continue; sold++; const [m, l] = usual[r.distance], share = r.distance > 150 ? 0.8 : 0.65, w = p.weeks.filter((x) => !/Taper|Race/.test(x.phase));
    assert.ok(Math.max(...w.map((x) => x.miles)) >= m * share && Math.max(...w.map((x) => x.long)) >= l * share, JSON.stringify({ d: r.distance, date: r.date, ...o })); }
  assert.ok(sold > 2000);
});
test("from 65: smaller steps, a shorter second long day, and the heat note says ask a doctor", () => {
  const p = make(race(175, 100, { hot: 1 }), { miles: 40, longest: 18, age: 70 }), q = make(race(175, 100, { hot: 1 }), { miles: 40, longest: 18, age: 58 });
  assert.ok(p.ok); assert.ok(p.peak.miles <= 56 && q.peak.miles > 60); assert.match(p.notes.join(" "), /From 65/); assert.match(p.notes.join(" "), /doctor first if you are 65 or older/); assert.match(make(race(175, 250), { miles: 55, longest: 24 }).notes.join(" "), /not finished a 100-mile race yet/);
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
  assert.deepEqual(M.clean({ miles: 9999, days: 99, age: "x", longest: -3, hurt: 7, before: 20, km: "yes" }), { miles: null, longest: null, days: null, age: null, hills: 1, hurt: 0, goal: null, before: null, other: null, km: 0 });
  assert.equal(M.fromRef("a'); drop_m20").slug, "adrop"); assert.equal(M.guess("6-8 hours").miles, 16); assert.ok(M.guess("").miles >= 5);
});

// ---- the 60 made-up runners, read back like a coach would (nd-1810-m) ----
const team = RUNNERS.map((r) => { const x = person(r); return { ...x, p: M.make(x.race, x.runner, { today: x.today }) }; }), who = (re) => team.filter((x) => re.test(x.who));
test("60 made-up runners: who gets a plan, who doesn't, and not one plan with a fault", () => {
  assert.equal(team.length, 60); const no = Object.fromEntries(team.filter((x) => !x.p.ok).map((x) => [x.who, x.p.why]));
  assert.deepEqual(no, { "beginner, 3 miles a week": "few", "beginner, 100 miles in a year": "base", "20 a week, 10 weeks, 50 miles": "soon", "20 a week, 10 weeks, 100 miles": "soon", "20 a week, 10 weeks, marathon": "soon",
    "hurt now": "hurt", "just back, was 50 now 15, 50 miles": "soon", "100K two weeks before a 100": "other", "race next week": "late", "race in 3 days": "raceweek", "race in 28 days": "soon" });
  for (const x of team.filter((x) => x.p.ok)) { assert.deepEqual(x.p.faults, [], x.who); assert.ok(x.p.weeks.some((w) => w.days.some((d) => d.includes("RACE DAY") && w.days.indexOf(d) === gap(w.start, x.race.date))), x.who); }
});
test("weekday runs stop at 14 miles, also for 80 miles in 3 days, and the plan says why", () => {
  for (const x of team.filter((x) => x.p.ok)) for (const w of x.p.weeks) for (const d of w.days.slice(0, 5)) assert.ok(miles(d) <= 14 || /your other race/.test(d), `${x.who}: ${d}`);
  const [x] = who(/^80 a week, 3 days/); assert.match(x.p.notes.join("\n"), /3 days can't hold 80 miles/); assert.equal(x.p.weeks[0].focus, "A little under what you run now");
});
test("two long days in a row are the biggest weekend of the block, not a smaller one", () => {
  const [x] = who(/^80 a week, 100 miles/), end = (w) => miles(w.days[5]) + miles(w.days[6]), i = x.p.weeks.findLastIndex((w) => /Two long days/.test(w.focus)); assert.ok(end(x.p.weeks[i]) > end(x.p.weeks[i - 1]) + 4);
});
test("back from an injury: smaller steps, an easier week every third, no hard session for three weeks", () => {
  for (const x of who(/^just back from/)) { assert.ok(x.p.ok, x.who); let big = x.runner.miles; for (const w of x.p.weeks) { assert.ok(w.miles <= Math.max(big * 1.05, big + 1.5) + 0.5, `${x.who} week ${w.n}`); big = Math.max(big, w.miles); }
    assert.doesNotMatch(x.p.weeks.slice(0, 3).flatMap((w) => w.days).join(), /hard|strong|climbs,|steady/); assert.ok(x.p.weeks.slice(0, 7).filter((w) => /Easier/.test(w.phase)).length >= 2); assert.match(x.p.notes.join(), /old pain/); }
});
test("another race before this one: rest around it, no hard session after it, no leap back, and too close is refused", () => {
  for (const x of who(/ before a |^50K next week/).filter((x) => x.p.ok)) { const list = days(x.p), day = F.add(x.race.date, -x.runner.before), i = list.findIndex((d) => d.date === day); assert.match(list[i].text, /your other race/, x.who); assert.equal(list[i].mi, x.runner.other);
    for (const j of [i - 2, i - 1, i + 1, i + 2]) if (list[j]) assert.equal(list[j].mi, 0, x.who); assert.doesNotMatch(list.slice(i + 1, i + 11).map((d) => d.text).join(), /hard|strong|long climbs|steady/);
    x.p.weeks.forEach((w, k, a) => { if (k && !/Recover|Other|Race/.test(w.phase + a[k - 1].phase)) assert.ok(w.miles <= a[k - 1].miles * 1.7 + 3, `${x.who} week ${w.n}`); }); }
  const [m] = who(/^marathon on a Sunday/), k = m.p.weeks.findIndex((w) => w.phase === "Other race"); assert.equal(m.p.weeks[k - 1].focus, "Rest up for your other race", "a Monday race: the week before it is not a big one"); assert.doesNotMatch(m.p.notes.join(), /1 easier weeks/);
  assert.equal(make(race(145), { miles: 45, longest: 9, before: 60, other: 50 }).why, "other", "a first race far beyond the runner"); assert.equal(make(race(145), { before: 60 }).runner.before, null, "a date without a distance is dropped");
});
test("flat course: no steep climbs. Flat home: less climbing in the taper than before it", () => {
  for (const x of who(/flat (100|24)|flat$|flat 50/).filter((x) => x.p.ok)) assert.doesNotMatch(JSON.stringify(x.p.weeks), /steep climb|uphill/, x.who);
  const [x] = who(/very hilly, flat home/), t = x.p.weeks.filter((w) => w.phase === "Taper"), top = Math.max(...x.p.weeks.map((w) => w.vert_ft || 0)); assert.ok(t[0].vert_ft <= top * 0.65);
});
test("a first marathon gets a long run of 16 miles or more from 20 miles a week, and rounding no longer eats the growth", () => { assert.ok(make({ ...race(150, 26.2), gain: 500, loss: 500, limit: 6.5 }, { miles: 20, longest: 9 }).peak.long >= 16); });
test("the notes: food, painkillers, illness and pain for everyone; altitude, night, two races where they belong", () => {
  const n = (re) => who(re).filter((x) => x.p.ok).map((x) => x.p.notes.join("\n")); for (const x of team.filter((x) => x.p.ok)) { const t = x.p.notes.join("\n"); assert.match(t, /Sick: with a fever/); assert.match(t, /Pain: if it changes/); assert.match(t, /chest pain/i); if (x.race.distance > 27) assert.match(t, /ibuprofen/); assert.equal(/Altitude:/.test(t), !!x.race.high, x.who); }
  for (const t of n(/^night start/)) assert.match(t, /starts late in the day/); for (const t of n(/^altitude/)) assert.match(t, /1 or 2 days before the race or 2 to 3 weeks/); for (const t of n(/ before a /)) assert.match(t, /Two races/);
  for (const x of who(/^night start/)) assert.match(JSON.stringify(x.p.weeks), /in the dark/, x.who);
});
test("kilometres: the days add up to the week, no miles or feet are left, and the link remembers", () => {
  for (const x of team.filter((x) => x.p.ok)) { const w = M.inKm(x.p.weeks); w.forEach((k, i) => { const s = k.days.reduce((a, d) => a + Number(/^\w{3}: ([\d.]+) km\b/.exec(d)?.[1] || 0), 0); assert.equal(s, k.miles, x.who); assert.ok(Math.abs(s - x.p.weeks[i].miles * 1.609) < 2.6, `${x.who}: ${s} km for ${x.p.weeks[i].miles} miles`); assert.doesNotMatch(k.days.join(), /\bmiles?\b|\bft\b/); });
    for (const t of x.p.notes) assert.doesNotMatch(M.textKm(t), /\d miles?\b| ft\b/); }
  assert.equal(M.textKm("with 4 times 5 min at your goal pace of 8:35 a mile, 3 min easy between"), "with 4 times 5 min at your goal pace of 5:20 a km, 3 min easy between");
  const r = M.clean({ miles: 37.3, longest: 15.5, km: 1, hurt: 2, before: 35, other: 26.2 }), ref = M.toRef("bear-100", r, 20); assert.match(ref, /^[a-z0-9_-]{1,200}$/); const { weeks, ...back } = M.fromRef(ref).runner; assert.deepEqual(M.clean(back), r); assert.equal(weeks, 20);
});
// ---- the check every plan passes before a buyer can see it ----
test("the check finds every kind of broken plan, and make() then refuses it", () => {
  const r = race(145), o = { miles: 40, longest: 16 }, good = make(r, o), broken = (f) => { const p = JSON.parse(JSON.stringify(good)); f(p); return M.check(r, o, p).join(" | "); }; assert.deepEqual(M.check(r, o, good), []);
  const cases = [["a missing week", (p) => p.weeks.splice(5, 1), /wrong dates/], ["a missing day", (p) => p.weeks[2].days.pop(), /not 7 days/], ["days in the wrong order", (p) => p.weeks[2].days.reverse(), /wrong name/], ["the race a day early", (p) => { const d = p.weeks.at(-1).days, i = d.findIndex((x) => /RACE/.test(x)); d[i] = d[i].slice(0, 5) + "Rest"; d[i - 1] = d[i - 1].slice(0, 5) + "RACE DAY. Test"; }, /wrong date|missing/],
    ["a jump in miles", (p) => { p.weeks[4].days[1] = "Tue: 13 miles, easy"; p.weeks[4].days[2] = "Wed: 13 miles, easy"; p.weeks[4].miles = p.weeks[4].days.reduce((a, d) => a + miles(d), 0); }, /miles after at most/], ["one run far too long", (p) => { p.weeks[3].days[5] = "Sat: 30 miles, easy"; }, /after a longest run/],
    ["a sum that is wrong", (p) => { p.weeks[3].miles += 2; }, /add up/], ["a long weekday run", (p) => { p.weeks[9].days[2] = "Wed: 17 miles, easy"; }, /weekday run/], ["no easier week", (p) => p.weeks.forEach((w) => { if (/Easier/.test(w.phase)) w.phase = "Build"; }), /without an easier/],
    ["a run the day before", (p) => { p.weeks.at(-1).days[4] = "Fri: 2 miles, easy"; }, /before the race/], ["code in the text", (p) => { p.weeks[1].days[1] = "Tue: NaN miles, undefined"; }, /broken text/], ["code in a note", (p) => p.notes.push("Heat: undefined"), /broken note/], ["a jump in climbing", (p) => { p.weeks[4].vert_ft *= 2; }, /jump in climbing/],
    ["a taper that grows", (p) => { const t = p.weeks.filter((w) => w.phase === "Taper"); t[1].days[1] = "Tue: 14 miles, easy"; t[1].days[2] = "Wed: 14 miles, easy"; t[1].miles = t[1].days.reduce((a, d) => a + miles(d), 0); }, /taper/], ["nothing about food", (p) => p.weeks.forEach((w) => { w.days = w.days.map((d) => d.replace(/calories an hour|dress rehearsal/g, "")); }), /eating practice/], ["a heading that is not true", (p) => { p.weeks[1].focus = "Two long days in a row"; p.weeks[1].days[6] = "Sun: Rest"; }, /promises two long days/], ["no race day", (p) => p.weeks.pop(), /race day is there 0/]];
  for (const [name, f, says] of cases) assert.match(broken(f), says, name); assert.deepEqual(M.check(r, o, { ...good, weeks: [] }), ["no weeks"]);
  const p = M.make({ ...r, name: "undefined 100" }, o, { today: TODAY }); assert.equal(p.ok, false); assert.equal(p.why, "check"); assert.match(p.faults[0], /broken text/);
});
test("the sample week is a real week of the plan", () => { assert.equal(M.sample(make(race(35, 31), { miles: 45, longest: 20 })), null, "too short a plan to hold one back"); for (const x of team.filter((x) => x.p.ok && x.p.weeks.length > 5)) { const w = M.sample(x.p); assert.ok(x.p.weeks.includes(w) && w.n > 2 && /Build|Peak/.test(w.phase), x.who); } });
// ---- read by a coach, five runners (db-3600-d, Dec 24 2026) ----
const HARDROCK = { name: "Mountain 100", date: "2027-07-09", distance: 101.8, gain: 33441, loss: 33441, limit: 48, high: 14048, gap: 10.6 }, DEC24 = { today: "2026-12-24" }, coach = (r, o) => { const p = M.make(r, o, DEC24); assert.ok(p.ok, p.why); return p; };
test("base weeks don't inflate the race training: the biggest week is planned from what the runner runs today", () => {
  const p = coach(HARDROCK, { miles: 25, longest: 10 }), q = coach({ ...HARDROCK, date: "2027-09-24", distance: 100, gain: 20363, loss: 20363, limit: 36 }, { miles: 28, longest: 12, age: 60, days: 3 });
  assert.ok(p.base && p.peak.miles <= 51, `25 miles a week grew to ${p.peak.miles}`); assert.ok(q.base && q.peak.miles <= 51, `28 a week at 60, in 3 days, grew to ${q.peak.miles}`);
  assert.match(q.notes.join("\n"), /Three days a week: it can work/); assert.doesNotMatch(p.notes.join("\n"), /Three days a week/); assert.match(p.notes[1], /^First time this far/, "the most important warning stands near the top");
});
test("fourteen base weeks are not the same week fourteen times, and climb a little more each month", () => {
  const p = coach({ ...HARDROCK, date: "2027-08-21", distance: 99.7, gain: 15492, loss: 15492, limit: 30 }, { miles: 45, longest: 18 }), b = p.weeks.slice(0, p.base.weeks), full = b.filter((w) => w.phase === "Base");
  assert.equal(p.base.weeks, 14); assert.ok(new Set(full.map((w) => w.long)).size > 1); full.slice(1).forEach((w, i) => assert.ok(w.long !== full[i].long, `week ${w.n} has the long run of the one before`));
  b.forEach((w, i) => { if (i > 1 && b[i - 1].phase === "Base") assert.ok(!(b[i].phase !== "Base" && b[i - 2].phase !== "Base"), `one full week between two easier ones, week ${w.n}`); });
  assert.ok(full.at(-1).vert_ft > full[0].vert_ft * 1.3); assert.ok(p.weeks[p.base.weeks].vert_ft >= full.at(-1).vert_ft * 0.9, "race training goes on from the climbing already built");
});
test("the long run says how much of the week's climbing it holds, only on hills, and the parts fit the whole", () => {
  const p = coach(HARDROCK, { miles: 40, longest: 16 }), flat = coach(HARDROCK, { miles: 40, longest: 16, hills: 0 }); let n = 0;
  for (const w of p.weeks) { const m = /about ([\d,]+) ft of climbing/.exec(w.days[5]); if (!m) continue; n++; const ft = Number(m[1].replace(",", "")); assert.ok(ft >= 1000 && ft <= w.vert_ft, `week ${w.n}`); assert.ok(!/Easier|Taper|Race/.test(w.phase)); }
  assert.ok(n > 8); assert.doesNotMatch(flat.weeks.flatMap((w) => w.days).join(), /Pick a route/); assert.match(M.inKm(p.weeks).flatMap((w) => w.days).join(), /about [\d,]+ m of climbing/);
  const s = p.weeks.reduce((a, w) => (w.vert_ft > a.vert_ft ? w : a)); assert.ok(s.hours > (s.miles - s.long) * 11 / 60 + s.long * 15 / 60 + 0.5, "hours count the climbing of the easy runs too");
});
test("seven weeks to a downhill 100K: climbing starts nearer the course, and the plan speaks of the downhill", () => {
  const p = coach({ name: "Canyon 100K", date: "2027-02-13", distance: 62.2, gain: 5219, loss: 7337, limit: 20, gap: 9.2 }, { miles: 45, longest: 20 }), top = Math.max(...p.weeks.map((w) => w.vert_ft || 0)); assert.equal(p.weeks.length, 7);
  assert.ok(top >= 1900, `most climbing in a week: ${top}`); assert.match(p.notes.join("\n"), /Downhill: this course drops 7,300 ft/);
  assert.doesNotMatch(M.make(race(145), { miles: 40, longest: 16, hurt: 2 }, { today: TODAY }).notes.join(), /Downhill:/, "not for a runner just back from an injury"); assert.doesNotMatch(M.make(race(145, 100, { gain: 6000, loss: 6000 }), { miles: 40 }, { today: TODAY }).notes.join(), /Downhill:/);
});
test("the Monday after the biggest weekends is plain rest, and the plan says how to do the strength work", () => {
  const p = coach(HARDROCK, { miles: 45, longest: 18 }); p.weeks.forEach((w, i) => { if (i && /Two long days|Your longest run/.test(p.weeks[i - 1].focus)) assert.equal(w.days[0], "Mon: Rest"); }); assert.match(p.weeks[1].days[0], /strength/); assert.match(p.notes.join("\n"), /Strength: 2 or 3 rounds/);
});
// ---- a fair line and a rest week for everyone (db-4100-h, Dec 24 2026) ----
const CANYON = { name: "Canyon 100K", date: "2027-02-13", distance: 62.2, gain: 5219, loss: 7337, limit: 20, gap: 9.2 };
test("Black Canyon bought seven weeks out: the third week is easier, and the biggest week is not bigger than before", () => {
  const p = coach(CANYON, { miles: 45, longest: 20 }); assert.deepEqual(p.weeks.map((w) => w.phase), ["Base", "Base", "Easier week", "Peak", "Taper", "Taper", "Race"]); assert.ok(p.peak.miles <= 55 && p.peak.long <= 26.5);
  assert.ok(p.weeks[2].miles < p.weeks[1].miles * 0.8 && p.weeks[3].miles <= p.weeks[1].miles * 1.1 + 0.5);
});
test("one mile a week less no longer turns a plan into a refusal: 44 and 45 both get one, and it says it is short", () => {
  for (const miles of [44, 45]) { const p = coach(CANYON, { miles, longest: 20 }); assert.equal(p.status, "tight"); assert.match(p.notes.join(), /Short on time/); } assert.equal(M.make(CANYON, { miles: 42, longest: 20 }, DEC24).why, "soon");
});
test("never more than three full weeks in a row: every length of plan, with base weeks, an injury or another race in it", () => {
  let sold = 0; for (const d of [31, 62, 100]) for (let off = 28; off < 300; off += 5) for (const o of [{ miles: 30 }, { miles: 55, longest: 20 }, { miles: 45, age: 56 }, { miles: 55, hurt: 2 }, { miles: 55, before: 70, other: 50 }, { miles: 40, longest: 20, before: 40, other: 31 }]) {
    const p = make(race(off, d), o); if (!p.ok) continue; sold++; let row = 0; for (const w of p.weeks) { row = /Base|Build|Peak/.test(w.phase) ? row + 1 : 0; assert.ok(row <= 3, `${d} miles, ${off} days, ${JSON.stringify(o)}: week ${w.n}`); if (/Easier/.test(w.phase)) assert.doesNotMatch(w.days.join(), /hard uphill|strong uphill|long climbs|steady|tired legs/); }
  } assert.ok(sold > 500, `${sold}`);
});
test("a race 25 weeks away: four base weeks, not five in a row up to the first easier one, and the order gets the same", () => {
  const r = race(178), p = make(r, { miles: 40 }); assert.equal(p.base.weeks, 4); assert.equal(p.weeks.length, 24); assert.deepEqual(p.weeks.slice(0, 4).map((w) => w.phase), ["Base", "Base", "Base", "Easier week"]);
  const ref = M.fromRef(M.toRef("x", p.runner, 24)).runner; assert.deepEqual(M.make(r, ref, { today: F.add(TODAY, 1), weeks: ref.weeks }).weeks, p.weeks);
});
