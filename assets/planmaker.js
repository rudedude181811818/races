// The race plan itself: every week and day, worked out from what the runner does now and the course. No page access, no network, no AI.
// The guide page shows weeks 1 and 2 of it before anyone pays, and the shop (races-engine) runs this same file after payment, so the sample is the plan.
// PlanMaker.make(race, runner, { today, weeks }) -> { ok, why, weeks: [{ n, start, phase, focus, miles, long, hours, vert_ft, days: ["Mon: ..."] }], peak, notes, ... }
// race = planRace() in planoffer.mjs. runner = { miles, longest, days, age, hills: 0|1, hurt: 0|1, goal (minutes) }. Needs firstweek.js loaded first.
// The hard limits are in LIMITS, and tests/planmaker.test.mjs checks every one of them over thousands of runners.
(function (root) {
  "use strict";
  var F = root.FirstWeek, DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], WHEN = { 3: [1, 3, 5], 4: [1, 3, 5, 6], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] };
  var LIMITS = {
    week: 1.10,      // a week's miles against the biggest week so far
    weekOlder: 1.07, // the same from age 50
    long: 1.10,      // one run against the longest of the 30 days before it. More went with more injuries: https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110
    climb: 1.15,     // a week's climbing against the biggest week so far
    share: 0.5,      // the long run against its week
    weekSenior: 1.05, // and from age 65
    enough: 0.65, enough200: 0.8, // no plan is sold that would not reach this share of the usual biggest week and longest run for the distance
    older: 50, senior: 65, adult: 18, down: 4, downOlder: 3, // an easier week every 4th week, every 3rd from age 50
    downhill: 14     // no hard downhill running in the last 14 days
  };
  var HOURS = { half: 3, marathon: 3.5, "50k": 5, "50-mile": 6, "100k": 7, "100-mile": 7.5, "200-plus": 8 }; // longest single run, by time
  var EASY = 11; // minutes a mile on easy weekday runs, for the hours estimate only

  function down5(n) { return Math.floor(n * 2 + 1e-6) / 2; }
  function mi(n) { return n + (n === 1 ? " mile" : " miles"); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(v, a, b) { v = Number(v); return v >= a && v <= b ? v : null; }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ","); }

  // Anything odd is dropped rather than guessed, because these numbers arrive through a web address.
  function clean(r) {
    r = r || {};
    return { miles: num(r.miles, 0, 150), longest: r.longest ? num(r.longest, 1, 60) : null, days: num(r.days, 3, 6) ? Math.round(r.days) : null, age: r.age ? num(r.age, 5, 110) : null,
      hills: String(r.hills) === "0" ? 0 : 1, hurt: String(r.hurt) === "1" ? 1 : 0, goal: r.goal ? num(r.goal, 60, 9000) : null };
  }
  // The runner's answers inside the one free-text code a Stripe payment link accepts: "bear-100_m35_l14_d5_a58_h0_g1980_w20".
  var KEYS = { m: "miles", l: "longest", d: "days", a: "age", h: "hills", x: "hurt", g: "goal", w: "weeks" };
  function toRef(slug, runner, weeks) {
    var r = clean(runner), s = slug, v = { m: r.miles, l: r.longest, d: r.days, a: r.age, h: r.hills ? null : 0, g: r.goal && Math.round(r.goal), w: weeks };
    for (var k in v) if (v[k] != null) s += "_" + k + String(v[k]).replace(".", "-");
    return s;
  }
  function fromRef(ref) {
    var p = String(ref || "").slice(0, 200).split("_"), out = {};
    p.slice(1).forEach(function (x) { var m = /^([a-z])(\d{1,4}(?:-\d)?)$/.exec(x); if (m && KEYS[m[1]]) out[KEYS[m[1]]] = Number(m[2].replace("-", ".")); });
    return { slug: p[0].replace(/[^a-z0-9-]/g, "").slice(0, 80), runner: out.miles != null ? out : null };
  }

  function make(race, runner, o) {
    var R = clean(runner), today = o.today, d = race.distance, ultra = d >= 27, s = F.size(d), out = { ok: false, weeks: [], notes: [], runner: R };
    if (!(d > 0)) return out.why = "nodistance", out;
    if (!race.date) return out.why = "nodate", out;
    if (race.date < today) return out.why = "past", out;
    if (R.miles == null) return out.why = "nomiles", out;
    var older = R.age >= LIMITS.older, senior = R.age >= LIMITS.senior, grow = senior ? LIMITS.weekSenior : older ? LIMITS.weekOlder : LIMITS.week, paid = F.paidPlan(today, race.date), left = F.count(today, race.date).weeks, status = F.status(race, today, R.miles);
    var N = paid.fits ? paid.weeks : left, asked = num(o.weeks, 1, 20), raceMon = F.add(race.date, -dow(race.date));
    if (asked && F.add(raceMon, -7 * (asked - 1)) >= F.add(today, -6)) N = Math.round(asked); // the length the buyer was shown, unless it has begun long ago
    if (N < 1) return out.why = "raceweek", out;
    var start = F.add(raceMon, -7 * (N - 1));
    out.status = status; out.need = F.needs(d, R.miles); out.start = start;
    out.why = R.hurt ? "hurt" : R.age && R.age < LIMITS.adult ? "young" : !paid.fits ? "late" : status === "soon" ? "soon" : R.miles < 6 ? "few" : race.limit && R.goal > race.limit * 60 ? "goal" : "";
    out.ok = !out.why;

    var taper = N <= 3 ? N : N < 7 || (s.key === "50k" && status === "tight") ? 2 : s.taper;
    if (taper === 2 && N > 3 && dow(race.date) < 3) taper = 3; // a race on a Monday to Wednesday comes right after a weekend
    var B = N - taper, step = grow, every = older ? LIMITS.downOlder : LIMITS.down;
    var rate = race.gain ? race.gain / d : 0, hilly = rate >= 70, n = R.days || (R.miles < 12 ? 3 : R.miles < 20 ? 4 : R.miles >= 60 && !older ? 6 : 5), when = WHEN[n];
    var pace = clamp((R.goal || (race.limit ? race.limit * 60 * 0.85 : d * (12 + rate / 40))) * 0.8 / d, 8.5, 18); // minutes a mile on the long run: quicker than race day, which has stops and a night
    var target = R.miles >= s.peak[1] ? R.miles * 1.05 : Math.min(s.peak[1], Math.max(s.peak[0], R.miles * (senior ? 1.4 : 1.6))), top = Math.min(s.long[1], HOURS[s.key] * 60 / pace);
    var known = Math.min(R.longest || R.miles * 0.33, 45), quick = Math.min(EASY, pace), longs = [known], high = R.miles, bigLong = 0, bigClimb = 0, base = 0, seen = R.miles; // seen = the biggest week really written down
    var longDay = race.goalNight || (R.goal || (race.limit || 0) * 60 * 0.85) >= 14 * 60, q = older ? (n === 4 || n === 3 ? 1 : 2) : 3;

    // Easier weeks are counted back from the biggest one, so the last hard week is never an easier one, with an extra one early when the first would come late.
    function isEasy(i) { return i < B && ((i >= 2 && (B - 1 - i) % every === every - 1) || (i === 2 && B > 3 && (B - 2) % every === every - 1)); }
    var ups = 0; for (var u = 1; u < B; u++) if (!isEasy(u)) ups++;
    step = Math.min(step, Math.max(1.02, Math.pow(target / Math.max(1, R.miles), 1 / Math.max(1, ups * 0.75)))); // spread the climb over the build, not all of it in the first weeks
    for (var i = 0; i < N; i++) {
      var toRace = N - 1 - i, build = i < B, easy = isEasy(i), slot = (B - 1 - i) % every, wk = { n: i + 1, start: F.add(start, 7 * i) };
      if (build) { if (i && !easy) high = Math.min(Math.max(target, high), high * step); base = Math.min(easy ? high * 0.75 : high, Math.max(seen * grow, seen + 1)); }
      else base = high * (taper === 3 ? [0.65, 0.45, 0.2] : taper === 2 ? [0.6, 0.25] : [0.3])[i - B];
      var last = build && i === B - 1, b2b = build && !easy && !last && ultra && d >= 45 && n > 3 && i >= 4 && slot === 1, first = i < Math.max(2, Math.round(B * 0.3));
      var recent = Math.max.apply(null, longs.slice(-(i < 3 ? i + 1 : Math.min(4, i)))), L;
      if (build) L = Math.min(Math.max(recent * LIMITS.long, recent + 0.5), top, top * (b2b ? 0.65 : slot === 0 || ultra === false ? 1 : 0.8), base * (easy ? 0.35 : b2b ? 0.38 : ultra && !first ? LIMITS.share : n >= 6 ? 0.33 : 0.45), easy ? recent * 0.7 : Infinity);
      else L = toRace ? Math.min((bigLong || known) * (toRace === 2 ? 0.5 : 0.35), base * 0.4) : 0;
      L = Math.max(down5(L), toRace ? 1 : 0);
      var sun = n > 3 && toRace ? down5(b2b ? Math.min(L * (senior ? 0.5 : 0.65), base * 0.28) : Math.min(L * 0.5, (base - L) / (n - 1) * 1.1)) : 0, mids = when.filter(function (x) { return x < 5; });
      var each = down5(Math.min((base - L - sun) / mids.length, Math.max(L * 0.75, R.miles / n))), run = {};
      if (each < 1) each = 1;
      var spare = base - L - sun - each * mids.length; if (each + 0.5 > Math.max(L * 0.75, R.miles / n)) spare = 0;
      mids.forEach(function (x) { var more = x !== q && spare >= 0.5 ? 0.5 : 0; spare -= more; run[x] = { mi: each + more, text: "easy. You can talk in full sentences" }; });
      if (L) run[5] = { mi: L, text: "easy", long: true };
      if (sun >= 1) run[6] = { mi: sun, text: b2b ? "easy, on tired legs. This is how the second half of your race will feel" : "easy, walk when you want" };
      wk.phase = !toRace ? "Race" : !build ? "Taper" : easy ? "Easier week" : first ? "Base" : i >= B - Math.max(2, Math.round(B * 0.3)) ? "Peak" : "Build";

      // One harder session a week, matched to the course. None in an easier week, in race week, or for a runner who is hurt.
      if (!easy && toRace && !R.hurt && run[q] && each >= 2) run[q].text = session(wk.phase, toRace, i);
      if (L && toRace) run[5].text = longText(wk.phase, i, L, toRace, last, b2b, easy);

      // Race week, and any day close to a race that is not on a weekend.
      var total = 0, list = [], race0 = false;
      for (var k = 0; k < 7; k++) {
        var day = F.add(wk.start, k), gone = gap(day, race.date), r = run[k];
        if (gone === 0) { list.push(DAYS[k] + ": RACE DAY. " + race.name); race0 = true; continue; }
        if (gone < 0) { list.push(DAYS[k] + ": Rest. Walk a little if it feels good"); continue; }
        if (r && gone <= 2) r = null;
        else if (r && gone <= 6) r = { mi: Math.min(r.mi, clamp(down5(R.miles * 0.1), 1, 4)), text: gone <= 4 ? "very easy, with 4 relaxed 20-second pick-ups" : "very easy" };
        else if (!r && !toRace && (k === 1 || k === 3) && gone > 2) r = { mi: clamp(down5(R.miles * 0.1), 1, 4), text: "very easy" };
        if (r) { total += r.mi; list.push(DAYS[k] + ": " + mi(r.mi) + (r.text[0] === "." ? "" : ", ") + r.text + (heat(gone) && k < 5 ? ". Heat practice after it (see the notes)" : "")); }
        else list.push(DAYS[k] + ": Rest" + ((k === 0 || (k === 2 && n < 5) || (k === 4 && n >= 5)) && toRace > 1 && k !== 4 ? ", or 15 to 20 min of strength: step-ups, squats, calf raises, planks" : ""));
      }
      wk.miles = Math.round(total * 2) / 2; seen = Math.max(seen, wk.miles); wk.long = L && gap(F.add(wk.start, 5), race.date) > 6 ? L : 0; wk.days = list;
      if (wk.long) longs.push(L); else longs.push(0);
      if (build) bigLong = Math.max(bigLong, L);
      // Climbing: from a quarter of the race's feet per mile up to 85% of it, never a big jump. Without hills it is on a treadmill or stairs, so less of it.
      var full = rate * wk.miles * (build ? 0.25 + 0.6 * (B > 1 ? i / (B - 1) : 1) : 0.4), cap = R.hills ? 14000 : 1000 + 2000 * (B > 1 ? Math.min(1, i / (B - 1)) : 1);
      if (rate >= 30 && toRace) { full = Math.min(full, cap, bigClimb ? bigClimb * (easy ? 0.75 : LIMITS.climb) : full); bigClimb = Math.max(bigClimb, full); wk.vert_ft = Math.floor(full / 50) * 50 || null; } else wk.vert_ft = null;
      wk.hours = Math.round(((wk.miles - wk.long) * quick + wk.long * pace) / 30) / 2;
      wk.focus = focus(wk, i, toRace, b2b, last, easy);
      out.weeks.push(wk);
    }
    var bw = out.weeks.filter(function (w) { return w.phase !== "Taper" && w.phase !== "Race"; }), src = bw.length ? bw : out.weeks;
    out.peak = { miles: Math.max.apply(null, src.map(function (w) { return w.miles; })), long: Math.max.apply(null, src.map(function (w) { return w.long; })), hours: Math.max.apply(null, src.map(function (w) { return w.hours; })), usualLong: s.long[0], usualMiles: s.peak[0], ready: s.ready };
    // A few miles a week can't grow into a long race in 20 weeks, however far off it is. The plan starts from what they run now, so it would send them to the start line unprepared.
    var enough = d >= 150 ? LIMITS.enough200 : LIMITS.enough;
    if (!out.why && (out.peak.long < s.long[0] * enough || out.peak.miles < s.peak[0] * enough)) { out.why = "base"; out.ok = false; }
    notes();
    return out;

    function heat(gone) { return !!race.hot && !R.hurt && gone >= 3 && gone <= 17; }
    function session(phase, toRace, i) {
      var tap = phase === "Taper", x = tap ? (toRace === 2 ? 3 : 2) : phase === "Base" ? 4 : phase === "Build" ? 5 : 6;
      if (hilly) {
        var where = R.hills ? "" : " on a treadmill at 10 to 15%, a bridge or stairs";
        if (tap) return "with " + x + " times 2 min hard uphill hiking" + where + ". Easy back down";
        if (phase === "Base") return "with " + x + " times 2 min hard uphill hiking" + where + ". Walk down";
        if (phase === "Build") return "with " + x + " times " + (rate >= 150 ? 4 : 3) + " min strong uphill hiking" + where + ". " + (R.hills ? "Jog down with short, quick steps" : "Easy between");
        return R.hills ? "with one or two long climbs, 15 to 25 min each, at the effort you will use in the race. Run down under control" : "with 2 times 15 to 20 min of steady climbing" + where;
      }
      if (!ultra && R.goal) return "with " + (tap ? 2 : phase === "Base" ? 3 : 4) + " times " + (phase === "Peak" ? 8 : 5) + " min at your goal pace of " + F.hm(R.goal / d * 60) + " a mile, 3 min easy between";
      return "with the last " + (tap ? 10 : phase === "Base" ? 15 : phase === "Build" ? 25 : 40) + " min steady, an effort you could hold for hours";
    }
    function longText(phase, i, L, toRace, last, b2b, easy) {
      var t = [], when2 = Math.round(L * pace / 30) / 2, walk = R.goal ? R.goal / d : race.limit ? race.limit * 60 * 0.85 / d : 0;
      if (i >= B) return "easy. Nothing left to gain, so stop while you feel good";
      t.push("easy" + (when2 >= 2 ? ", about " + when2 + " hours" : ""));
      if (last && ultra) t.push("Your longest run and dress rehearsal: race shoes, pack, food and lights");
      else if (longDay && !easy && ultra && (B - 1 - i === 2 || B - 1 - i === 4)) t.push("Do the last 2 hours in the dark, with your race headlamp");
      else if (!R.hills && hilly && b2b && toRace >= 4 && toRace <= 6) t.push("If you can travel once, do this weekend on real hills. Take the downhills easy");
      else if (ultra && walk >= 11.5 && i % 3 === 0) t.push(walk >= 14 ? "Walk 5 min of every 20, and every steep climb" : "Walk 2 min of every 15, and every steep climb");
      else if (L >= 8 && i % 3 === 1) t.push("Eat 200 to 300 calories an hour from the first hour, and note what your stomach liked");
      else if (race.gap >= 7 && !easy && phase !== "Base" && i % 6 === 2) t.push("Carry food and water for " + race.gap + " miles, the longest stretch without aid on your course");
      else if (race.loss / d >= 100 && !easy && i >= 4 && R.hills) t.push("Finish with 10 to 15 min of controlled downhill");
      else if (race.limit && ultra && phase === "Peak") t.push("Time one hour with a stop in it. The race limit is " + F.hm(race.limit * 3600 / d) + " a mile, stops included");
      return t.join(". ");
    }
    function focus(w, i, toRace, b2b, last, easy) {
      if (!toRace) return "Rest, eat, sleep, pack"; if (w.phase === "Taper") return "Fewer miles, same days"; if (easy) return "Let the last weeks sink in";
      if (last) return "Your longest run"; if (b2b) return "Two long days in a row"; if (i === 0) return "The miles you run now";
      return w.phase === "Base" ? "Easy miles, a little more climbing or steady running" : hilly ? "Climbing and the long run" : "Steady running and the long run";
    }
    function notes() {
      var P = out.peak, add = function (t) { out.notes.push(t); };
      if (out.why === "base") add("From " + R.miles + " miles a week this plan does not get you ready for this race. Use it to build a base, and race something shorter first.");
      if (status === "tight") add("You have less time than usual for this distance. Treat finishing as the goal, and don't make up missed days.");
      if (N > 3 && ultra && P.long < s.long[0] * 0.85) add("Your longest run here is " + P.long + " miles. First-timers' plans for this distance often reach " + s.long[0] + ". We stop lower because of " + (HOURS[s.key] * 60 / pace <= P.long + 1 ? "the hours it would take you" : "what you run now and the weeks left") + ", so walk early and often on race day.");
      if (!R.longest) add("You didn't give your longest recent run, so we assumed " + down5(known) + " miles. If it was shorter, make the first long runs shorter too.");
      if (older) add("From age 50 we add miles more slowly, plan an easier week every third week, and keep two days between the hard session and the long run." + (senior ? " From 65 the steps are smaller again. If you still feel a hard day two days later, take another easy one, and tell your doctor what you are training for." : ""));
      if (!R.hills && hilly) add("No hills near you: do the climbing on a treadmill (1 mile at 10% is 528 ft), a bridge or stairs. The part you can't copy there is the downhill. A few short sessions on any hill, or a treadmill that tilts down, 4 to 6 weeks before the race do the most.");
      if (race.hot) add("This race is often hot. From about two and a half weeks out, add heat after your easy runs: 15 minutes in a sauna or hot bath, building to 25 or 30, or an easy run in the warm part of the day. Drink, never do it alone, stop if you feel dizzy or sick, and stop 3 days before the race. Ask a doctor first if you are 65 or older or pregnant, take medicine, or have heart, kidney or blood pressure trouble.");
      if (rate >= 100) add("On steep trail, go by time: if a run takes much longer than the hours shown, stop there.");
      if (d >= 150) add("If you have not finished a 100-mile race yet, do that before one this long. Plan where and when you will sleep on the course.");
      else if (d >= 95 && R.miles < s.peak[0]) add("If you have not finished a 50K and then a 50-miler or 100K yet, do those before a race this long.");
      add("Pain that changes how you run means stop, not push. A missed day is gone. After a missed week, put in what you run now and make the plan again.");
    }
  }
  function dow(iso) { return (new Date(iso + "T12:00:00Z").getUTCDay() + 6) % 7; }
  function gap(a, b) { return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5); }

  // A cautious stand-in for buyers whose order has no miles in it (an old payment link): the low end of their hours, at an easy pace, cut in half: hours free are not hours run.
  function guess(hours) { var m = /\d+/.exec(String(hours || "")); return { miles: Math.round(clamp(m ? Number(m[0]) : 4, 2, 12) * 60 / EASY * 0.5) }; }

  root.PlanMaker = { version: 1, make: make, clean: clean, toRef: toRef, fromRef: fromRef, guess: guess, LIMITS: LIMITS, comma: comma };
})(typeof globalThis !== "undefined" ? globalThis : this);
