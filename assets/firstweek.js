// First training week for a chosen race (firstweek.mjs, test "first-week"). No page access and no network, so the tests run it in Node.
// FirstWeek.make(race, { goal, miles, longest, days, today }) -> what to show. Distances in miles, goal in minutes, dates as YYYY-MM-DD.
// race = { name, date, est, distance, gain, loss, limit, road } (firstweek.mjs weekData()).
// The numbers follow our own how-to guides (how-to-run-your-first-50k, -50-miler, -100k, first-100-mile-training-plan). They are planning numbers, not research.
(function (root) {
  "use strict";
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  function add(iso, n) { var d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dow(iso) { return (new Date(iso + "T12:00:00Z").getUTCDay() + 6) % 7; } // Monday = 0
  function gap(a, b) { return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5); }
  function monday(iso) { return add(iso, -dow(iso)); }
  function nice(iso) { return new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }); }
  function hm(min) { var t = Math.round(min); return Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2); }
  function pace(min) { return hm(min * 60); } // 16.8 -> 16:48
  function half(n) { return n >= 10 ? Math.round(n) : Math.round(n * 2) / 2; }

  // ready = weekly miles to have before a plan of `weeks` weeks; peak = biggest weeks; long = longest run; taper = easy weeks at the end, race week included.
  var SIZES = [
    { upTo: 25, key: "half", ready: 10, weeks: 10, peak: [20, 30], long: [10, 13], taper: 2 },
    { upTo: 27, key: "marathon", ready: 15, weeks: 16, peak: [35, 45], long: [18, 20], taper: 3 },
    { upTo: 40, key: "50k", ready: 20, weeks: 12, peak: [35, 50], long: [20, 26], taper: 3 },
    { upTo: 55, key: "50-mile", ready: 30, weeks: 16, peak: [45, 60], long: [26, 32], taper: 3 },
    { upTo: 95, key: "100k", ready: 30, weeks: 16, peak: [45, 55], long: [26, 31], taper: 3 },
    { upTo: 150, key: "100-mile", ready: 35, weeks: 16, peak: [50, 70], long: [30, 40], taper: 3 },
    { upTo: Infinity, key: "200-plus", ready: 40, weeks: 20, peak: [50, 70], long: [30, 40], taper: 3 }];
  function size(d) { return SIZES.filter(function (s) { return d < s.upTo; })[0]; }
  // Weeks a runner needs: the plan, plus the weeks to get up to its starting miles (10% a week with an easier fourth week is about 7% a week).
  // A runner who already runs the plan's biggest weeks can sharpen and taper in half the time.
  function needs(d, miles) {
    var s = size(d), m = Math.max(5, miles);
    if (m >= s.peak[0]) return Math.ceil(s.weeks / 2);
    return s.weeks + (m >= s.ready ? 0 : Math.ceil(Math.log(s.ready / m) / Math.log(1.07)));
  }
  // The fewest weeks a plan is started with: four fifths of the plan. Between the starting miles and the biggest weeks it gets shorter mile by mile: the half-length plan,
  // plus two weeks for every 7% still missing (one to get there, one to get used to it), or more for 200 miles, so that it meets the full plan at the starting miles. It was a cliff: 7 weeks before a 100K, 44 miles a week was refused and 45 sold (Dec 24 2026).
  function shortest(d, miles) {
    var s = size(d), n = needs(d, miles), half = Math.ceil(s.weeks / 2), steps = function (m) { return Math.log(s.peak[0] / m) / Math.log(1.07); };
    if (miles >= s.ready && miles < s.peak[0]) n = Math.min(n, half + steps(miles) * Math.max(2, (n - half) / steps(s.ready)));
    return Math.ceil(n * 0.8 - 1e-9);
  }
  // Weeks from the first Monday (today, if it is one) to race week, both counted. 0 = the race is before that Monday.
  function count(today, race) { var first = dow(today) ? add(monday(today), 7) : today; return { first: first, weeks: Math.max(0, gap(first, monday(race)) / 7 + 1) }; }
  // The $39 plan as the shop builds it (races-engine advanceOrder): whole weeks to race day, at least 4 and at most 20, ending with race week.
  function paidPlan(today, race) { var days = gap(today, race), n = Math.max(4, Math.min(20, Math.floor(days / 7))); return { weeks: n, start: add(monday(race), -7 * (n - 1)), fits: days >= 28 }; }

  function status(race, today, miles) {
    if (!race.date) return "nodate";
    if (race.date < today) return "past";
    var w = count(today, race.date).weeks, need = needs(race.distance, miles);
    return w <= 3 ? "rest" : w >= need + 8 ? "early" : w >= need ? "good" : w >= shortest(race.distance, miles) ? "tight" : "soon";
  }

  /** Too soon by a little: the fewest whole miles a week (per = 1.609344: kilometres) that are enough for the weeks left, or null when that is more than 10% away. */
  function justShort(race, today, miles, per) {
    per = per || 1;
    if (status(race, today, miles) !== "soon") return null;
    for (var n = Math.floor(miles * per) + 1; n <= miles * per * 1.1 + 1e-9; n++) if (status(race, today, n / per) !== "soon") return n;
    return null;
  }

  function make(race, o) {
    var d = race.distance, s = size(d), miles = Math.max(0, Math.min(150, o.miles)), today = o.today, st = status(race, today, miles), ultra = d >= 27;
    var c = race.date ? count(today, race.date) : { first: count(today, add(today, 200)).first, weeks: null };
    var out = { status: st, size: s.key, start: c.first, weeks: c.weeks, need: needs(d, miles), least: shortest(d, miles), ready: s.ready, days: [], ahead: [] };
    if (st === "past" || c.weeks === 0) return out;

    var raceWeek = c.weeks === 1, share = c.weeks == null || c.weeks > 3 ? 1 : c.weeks === 3 ? 0.75 : c.weeks === 2 ? 0.5 : 0.3, total = miles * share;
    var n = Math.max(3, Math.min(6, o.days || (miles < 12 ? 3 : miles < 20 ? 4 : 5))); if (raceWeek) n = 3;
    var when = { 3: [1, 3, 5], 4: [1, 3, 5, 6], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] }[n], build = c.weeks == null || c.weeks > 3;
    var rate = race.gain ? race.gain / d : null, per = o.goal ? o.goal / d : null, run = {};

    if (miles < 6) { // not running yet: time on feet, not miles
      when = [1, 3, 5]; [["Walk 5 min, then 8 rounds of 1 min easy running and 2 min walking.", 1], ["The same as Tuesday. Slower is fine.", 3], ["Walk or hike 45 min on a route you like. Jog when you feel like it.", 5]].forEach(function (x) { run[x[1]] = { text: x[0], kind: "easy" }; });
      out.total = null;
    } else {
      // Long run: never more than 10% past the longest run of the last month, and not more than 40% of the week.
      var top = total * (n === 3 ? 0.45 : 0.4), long = half(Math.min(top, (o.longest || total * 0.33) * 1.1)), left = total - long, sun = null;
      long = Math.max(long, half(total / n)); left = total - long;
      if (n > 3) sun = half(ultra && miles >= 30 ? Math.min(long * 0.5, left * 0.4) : left / (n - 1));
      var mid = when.filter(function (x) { return x < 5; }), each = half((left - (sun || 0)) / mid.length);
      mid.forEach(function (x) { run[x] = { mi: each, kind: "easy", text: "Easy. You can talk in full sentences." }; });
      run[5] = { mi: long, kind: "long", text: "Long run, easy the whole way." };
      if (sun) run[6] = { mi: sun, kind: "easy", text: ultra && miles >= 30 && build ? "Easy, on tired legs from Saturday. That is the point: it is how the second half of your race will feel." : "Easy. Walk whenever you want." };
      if (raceWeek) { delete run[5]; delete run[6]; [1, 3].forEach(function (x) { run[x] = { mi: Math.max(1, Math.min(4, half(miles * 0.1))), kind: "easy", text: "Short and easy, to stay loose." }; }); }
      if (build) {
        var q = run[3], reps = miles < 15 ? 3 : miles < 35 ? 5 : 6;
        if (rate >= 70) { q.kind = "hills"; q.text = "Hills: warm up 10 min, then hike hard uphill " + reps + " times " + (rate >= 150 ? 4 : 2) + " min. Walk down. No hill? A treadmill at 10 to 15%, or stairs."; }
        else if (!ultra && per && miles >= 15) { q.kind = "pace"; q.text = "Goal pace: after an easy mile, run " + (miles < 30 ? 3 : 4) + " times 5 min at " + pace(per) + " a mile, your goal pace, with 3 min easy between."; }
        else { q.kind = "steady"; q.text = (rate == null ? "We have no climbing figure for this course. " : "This course is mostly runnable. ") + "Run the last 15 to 20 min at a steady effort you could hold for hours."; }
      }
      out.total = 0; for (var k in run) out.total += run[k].mi || 0;
      // Climbing for the week at no more than half the race's rate per mile, so the first week asks no more than it should.
      if (build && rate >= 30) out.climb = Math.min(4000, Math.round(out.total * rate / 2 / 100) * 100) || null;
      // Long run: what the goal time says about walking.
      if (!raceWeek && ultra && per) run[5].text += per >= 14 ? " Your goal is " + pace(per) + " a mile with stops, and much of that is walking. So walk 5 min of every 20, and every steep climb." : per >= 11.5 ? " Walk 2 min of every 15, and every steep climb, the way you will on race day." : " Walk only the steep climbs. Your goal of " + pace(per) + " a mile with stops leaves little time to spare.";
      if (!raceWeek && long >= 8) run[5].text += " Eat from the first hour, 200 to 300 calories an hour, and write down what your stomach liked.";
      if (rate >= 100 && !raceWeek) run[5].text += " On steep trail, stop after " + hm(Math.round(long) * 15) + " even if the miles are not done.";
      if (build && race.loss && (race.loss >= (race.gain || 0) * 1.25 || race.loss - (race.gain || 0) > 2500)) run[5].text += " This race drops more than it climbs, so finish with 10 min of easy downhill.";
    }
    for (var i = 0; i < 7; i++) {
      var r = run[i] || { kind: "rest", text: "Rest." }, day = add(c.first, i);
      if (build && (i === 0 || i === 2)) r.text += i === 0 && r.kind === "rest" ? " 15 min of strength if you feel fresh: step-ups, squats, calf raises, planks." : r.kind === "rest" ? " Add 15 min of strength: step-ups, squats, calf raises, planks." : " Then 15 min of strength: step-ups, squats, calf raises, planks.";
      if (raceWeek && day === race.date) r = { kind: "race", text: "Race day: " + race.name + "." };
      else if (raceWeek && day > race.date) r = { kind: "rest", text: "Rest. Walk a little if it feels good." };
      out.days.push({ date: day, day: DAYS[i], mi: r.mi || null, kind: r.kind, text: r.text });
    }
    if (raceWeek && out.total != null) out.total = out.days.reduce(function (a, x) { return a + (x.mi || 0); }, 0);

    if (race.date) {
      var rm = monday(race.date), taper = add(rm, -7 * (s.taper - 1)), longBy = add(rm, -7 * s.taper + 5);
      if (st === "good" || st === "early" || st === "tight") {
        if (st === "early") out.ahead.push(["Until " + nice(add(rm, -7 * (needs(d, Math.max(miles, s.ready)) - 1))), "Base time. Keep most runs easy and add at most 10% a week, with an easier week every third or fourth. No race training needed yet."]);
        else if (miles < s.ready) out.ahead.push(["First weeks", "Get to " + s.ready + " miles a week first. Add at most 10% a week, with an easier week every third or fourth."]);
        else out.ahead.push(["Next three weeks", "Add at most 10% a week, then take an easier week. Make the long run at most 10% longer than your longest of the last month."]);
        if (d >= 95 && miles < s.peak[0]) out.ahead.push(["Before you enter", "If you have not finished a 50K and then a 50-miler or 100K yet, do those first. Many " + (d >= 150 ? "200s" : "100s") + " also ask for a qualifying finish."]);
        if (gap(c.first, longBy) > 21) out.ahead.push(["Around " + nice(longBy), "Your longest run: " + s.long[0] + " to " + s.long[1] + " miles, in the weeks when you run " + s.peak[0] + " to " + s.peak[1] + " miles. " + (st === "tight" ? "You have less time than usual, so stay at the low end or under it." : "The low end is fine for a first one.")]);
        if (o.goal >= 14 * 60) out.ahead.push(["Twice before " + nice(taper), "Run in the dark with the headlamp and shoes you will race in."]);
        out.ahead.push([nice(taper), "Start your taper: cut the miles step by step and keep the same days."]);
      }
      out.paid = paidPlan(today, race.date);
    }
    return out;
  }

  /** Up to three races there is time for: same size first, then the size below it. Confirmed dates only, and not the full ones. */
  function instead(all, slug, miles, today) {
    var me = all[slug], at = SIZES.indexOf(size(me.distance)), out = [];
    for (var k = at; k >= 0 && k >= at - 2 && out.length < 3; k--) {
      out = out.concat(Object.keys(all).filter(function (x) { var r = all[x]; return x !== slug && r.date && !r.est && !r.full && size(r.distance) === SIZES[k] && /good|early/.test(status(r, today, miles)); })
        .sort(function (a, b) { return all[a].date < all[b].date ? -1 : 1; }).slice(0, out.length ? 1 : 2));
    }
    return out.slice(0, 3);
  }

  root.FirstWeek = { make: make, status: status, needs: needs, shortest: shortest, justShort: justShort, size: size, count: count, paidPlan: paidPlan, instead: instead, nice: nice, add: add, hm: hm };
})(typeof globalThis !== "undefined" ? globalThis : this);
