// The race plan itself: every week and day, worked out from what the runner does now and the course. No page access, no network, no AI.
// The guide page shows weeks 1 and 2 of it before anyone pays, and the shop (races-engine) runs this same file after payment, so the sample is the plan.
// PlanMaker.make(race, runner, { today, weeks }) -> { ok, why, weeks: [{ n, start, phase, focus, miles, long, hours, vert_ft, days: ["Mon: ..."] }], peak, notes, ... }
// race = planRace() in planoffer.mjs. runner = { miles, longest, days, age, hills: 0|1, hurt: 0|1 (now)|2 (just back), goal (minutes), before + other (a race of `other` miles
// that many days before this one), km: 1 to read it in kilometres }. Everything is worked out in miles; PlanMaker.inKm(weeks) turns the finished text. Needs firstweek.js loaded first.
// The hard limits are in LIMITS, and tests/planmaker.test.mjs checks every one of them over thousands of runners.
// check() reads every finished plan back from its text, the way the runner will. make() runs it last: a plan with a fault is never ok (why "check"), so no page shows a price for it.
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
    full: 3,         // never more full weeks in a row than this, for anybody, also in the first weeks
    weekday: 14,     // the longest run on a weekday. Three days a week can't hold every mile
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
      hills: String(r.hills) === "0" ? 0 : 1, hurt: /^[12]$/.test(String(r.hurt)) ? Number(r.hurt) : 0, goal: r.goal ? num(r.goal, 60, 9000) : null,
      before: r.other && num(r.before, 1, 400) ? Math.round(r.before) : null, other: r.before ? num(r.other, 10, 110) : null, km: String(r.km) === "1" ? 1 : 0 };
  }
  // The runner's answers inside the one free-text code a Stripe payment link accepts: "bear-100_m35_l14_d5_a58_h0_g1980_w20".
  var KEYS = { m: "miles", l: "longest", d: "days", a: "age", h: "hills", x: "hurt", g: "goal", b: "before", c: "other", u: "km", w: "weeks" };
  function toRef(slug, runner, weeks) {
    var r = clean(runner), s = slug, v = { m: r.miles, l: r.longest, d: r.days, a: r.age, h: r.hills ? null : 0, x: r.hurt === 2 ? 2 : null, g: r.goal && Math.round(r.goal), b: r.other && r.before, c: r.before && r.other, u: r.km ? 1 : null, w: weeks };
    for (var k in v) if (v[k] != null) s += "_" + k + String(v[k]).replace(".", "-");
    return s;
  }
  function fromRef(ref) {
    var p = String(ref || "").slice(0, 200).split("_"), out = {};
    p.slice(1).forEach(function (x) { var m = /^([a-z])(\d{1,4}(?:-\d)?)$/.exec(x); if (m && KEYS[m[1]]) out[KEYS[m[1]]] = Number(m[2].replace("-", ".")); });
    return { slug: p[0].replace(/[^a-z0-9-]/g, "").slice(0, 80), runner: out.miles != null ? out : null };
  }

  // How fast a week may grow, and how often it gets easier, for this runner.
  function growth(R) { return R.age >= LIMITS.senior || R.hurt === 2 ? LIMITS.weekSenior : R.age >= LIMITS.older ? LIMITS.weekOlder : LIMITS.week; }
  function every(R) { return R.age >= LIMITS.older || R.hurt === 2 ? LIMITS.downOlder : LIMITS.down; }
  // After another race: days with no running, days until training is normal again, and the days it has to be before the main race.
  function after(d) { return d < 27 ? { rest: 2, back: 10, apart: 21 } : d < 40 ? { rest: 3, back: 14, apart: 21 } : d < 75 ? { rest: 5, back: 21, apart: 35 } : { rest: 10, back: 35, apart: 56 }; }

  // Base weeks. A race more than 20 weeks away used to get a plan that began months later ("until then, keep running what you run now"), and a runner on few miles was
  // turned down although there was time to build up. Now easy weeks fill the time from next Monday, and the 20 weeks of race training start from the miles built in them.
  // They grow no faster than the plan itself may (LIMITS), stop at a modest level, and end on an easier week. check() reads the whole thing back as one plan.
  var BASE = { least: 3, most: 32, far: 15, climb: 0.12 }; // fewest and most base weeks; no 100-mile plan for a runner under 15 miles a week, however far off the race is; climb: base weeks go from 25% to 37% of the race's feet per mile
  function make(race, runner, o) {
    var asked = num(o.weeks, 1, 60), p = core(race, runner, { today: o.today, weeks: asked && asked <= 20 ? asked : null }), R = p.runner, d = race.distance;
    if (!race.date || !p.weeks.length || (asked && asked <= 20) || p.weeks.length !== 20 || !/^(|soon|base)$/.test(p.why) || (d >= 95 && R.miles < BASE.far)) return p;
    var first = F.count(o.today, race.date).first, K = gap(first, p.start) / 7;
    if (asked && F.add(p.start, -7 * (asked - 20)) >= F.add(o.today, -6)) K = asked - 20; // the length the buyer was shown
    K = Math.min(K, BASE.most); if (K === 5 && every(R) === 4) K = 4; // five base weeks would be four full ones in a row, so they start a week later
    if (K < BASE.least) return p;
    if (R.before && F.add(race.date, -R.before) < F.add(p.start, 14)) return p; // the other race would fall in the base weeks
    var b = baseWeeks(race, R, F.add(p.start, -7 * K), K), R2 = {}; for (var k in R) R2[k] = R[k];
    R2.miles = b.miles; R2.longest = b.longest;
    // from: the biggest week is planned from what the runner runs today, not from the miles built since. Otherwise 25 miles a week grew to 61 (Dec 24 2026).
    var q = core(race, R2, { today: o.today, weeks: 20, from: R.miles, climb: b.climb }), out = {}; for (var x in q) out[x] = q[x];
    out.runner = R; out.need = p.need; out.start = b.weeks[0].start; out.base = { weeks: K, until: q.start, miles: b.miles };
    out.weeks = b.weeks.concat(q.weeks.map(function (w) { var c = {}; for (var y in w) c[y] = w[y]; c.n = w.n + K; if (w.n === 1) c.focus = "Race training starts, from the miles you have built"; return c; }));
    out.notes = ["Base weeks: the first " + K + " weeks are easy miles, so you start race training on " + F.nice(q.start) + " from about " + b.miles + " miles a week. If you run less than that by then, put in what you run and make the plan again."]
      .concat(R.longest ? [] : ["Our guess: you didn't give your longest recent run, so we assumed " + mi(down5(Math.min(R.miles * 0.33, 45))) + ". If it was shorter, make the first long runs shorter too."], q.notes);
    out.faults = check(race, R, out); if (out.faults.length && !out.why) out.why = "check"; out.ok = !out.why;
    // Never worse than the plan without them: not refused, not weaker, and not a first week far under it (somebody on 75 miles in 4 days).
    if (!out.ok && (p.ok || out.why === "check")) return p;
    return p.ok && (out.peak.miles < p.peak.miles * 0.95 || out.peak.long < p.peak.long - 1 || out.weeks[0].miles < p.weeks[0].miles * 0.85) ? p : out;
  }
  function baseWeeks(race, R, start, K) {
    var d = race.distance, ultra = d >= 27, s = F.size(d), older = R.age >= LIMITS.older, senior = R.age >= LIMITS.senior, back = R.hurt === 2, grow = growth(R), ev = every(R), rate = race.gain ? race.gain / d : 0, hilly = rate >= 70;
    var pace = clamp((R.goal || (race.limit ? race.limit * 60 * 0.85 : d * (12 + rate / 40))) * 0.8 / d, 8.5, 18), quick = Math.min(EASY, pace), known = Math.min(R.longest || R.miles * 0.33, 45);
    var target = Math.max(R.miles, R.miles >= s.ready ? Math.min(R.miles * 1.25, s.peak[0] * 0.8) : s.ready * 1.1, Math.min(R.miles * 1.1, s.peak[0])), top = Math.min(Math.max(s.long[0] * 0.6, Math.min(known, s.long[0] * 0.8)), HOURS[s.key] * 0.6 * 60 / pace);
    var easy = {}, e = K - 1; for (; e > 1; e -= ev) easy[e] = 1; if (e === 1) easy[2] = 1; if (ev === 4 && K > 5 && K % 4 === 1) { delete easy[4]; easy[2] = easy[5] = 1; } // not four full weeks at the start
    // counted back from race training, so that starts rested. The odd weeks at the start are shared out: never one full week between two easier ones and three before them
    var ups = 0, u; for (u = 1; u < K; u++) if (!easy[u]) ups++;
    var step = target > R.miles ? Math.min(grow, Math.max(1.02, Math.pow(target / R.miles, 1 / Math.max(1, ups * 0.75)))) : 1, high = R.miles, seen = R.miles, longs = [known], climb = 0, weeks = [], hard = 0, flat = 0;
    for (var i = 0; i < K; i++) {
      if (i && !easy[i]) high = Math.min(target, high * step);
      var base = Math.min(easy[i] ? high * 0.75 : high, Math.max(seen * grow, seen + 1)), n = R.days || (base < 12 ? 3 : base < 20 ? 4 : base >= 60 && !older ? 6 : 5), when = WHEN[n], q = older ? (n < 5 ? 1 : 2) : 3;
      var recent = Math.max.apply(null, longs.slice(-(i < 3 ? i + 1 : 4))), L = Math.min(Math.max(recent * LIMITS.long + 0.25, recent + 0.5), top, base * (easy[i] ? 0.35 : n === 3 ? 0.45 : 0.4), easy[i] ? recent * 0.7 : Infinity);
      L = Math.max(down5(L), 1);
      // Once the long run stops growing, every other one is shorter: not the same Saturday for three months.
      if (!easy[i] && n > 3) { if (L <= flat && L >= 10) { L = down5(L * 0.8); flat = 0; } else flat = L; }
      var sun = n > 3 ? down5(Math.min(L * 0.5, (base - L) / (n - 1) * 1.1, 10)) : 0, mids = when.filter(function (x) { return x < 5; }), most = Math.min(Math.max(L * 0.75, R.miles / n), LIMITS.weekday), each = Math.max(1, down5(Math.min((base - L - sun) / mids.length, most))), run = {};
      if (each >= LIMITS.weekday) L = Math.min(L, down5((each * mids.length + sun) * 1.2));
      var spare = each + 0.5 > most ? 0 : base - L - sun - each * mids.length, h = easy[i] || i < 2 || (back && i < 4) || each < 2 ? 0 : ++hard, hours = Math.round(L * pace / 30) / 2;
      mids.forEach(function (x) { var more = x !== q && spare >= 0.5 ? 0.5 : 0; spare -= more; run[x] = { mi: each + more, text: i ? "easy" : "easy. You can talk in full sentences" }; });
      // One small extra a week, never a hard workout: quick steps one week, a little climbing or steady running the next.
      if (h) run[q].text = h % 2 ? "with 6 times 20 seconds quick and relaxed, 2 min easy between" : hilly ? "with 4 times 2 min hard uphill hiking" + (R.hills ? "" : " on a treadmill at 10 to 15%, a bridge or stairs") + ". Walk down" : "with the last 15 min steady, an effort you could hold for hours";
      run[5] = { mi: L, text: "easy" + (hours >= 2 ? ", about " + hours + " hours" : "") + (easy[i] ? "" : ultra && L >= 8 && i % 4 === 1 ? ". Eat 200 to 300 calories an hour from the first hour, and note what your stomach liked" : ultra && i % 4 === 3 ? ". On trail if you can" + (rate >= 40 ? ", and walk every steep climb" : "") : "") };
      if (sun >= 1) run[6] = { mi: sun, text: "easy, walk when you want" };
      var wk = { n: i + 1, start: F.add(start, 7 * i), phase: easy[i] ? "Easier week" : "Base" }, total = 0;
      wk.days = DAYS.map(function (D, k) { var r = run[k]; if (r) { total += r.mi; return D + ": " + mi(r.mi) + ", " + r.text; } return D + ": Rest" + (k === 0 || (k === 2 && n < 5) ? ", or 15 to 20 min of strength: step-ups, squats, calf raises, planks" : ""); });
      wk.miles = Math.round(total * 2) / 2; wk.long = L; seen = Math.max(seen, wk.miles); longs.push(L);
      if (rate >= 30) { var v = Math.min(rate * wk.miles * (0.25 + BASE.climb * i / (K - 1)), R.hills ? 14000 : 1000, climb ? climb * (easy[i] ? 0.75 : LIMITS.climb) : Infinity); climb = Math.max(climb, v); wk.vert_ft = Math.floor(v / 50) * 50 || null; } else wk.vert_ft = null;
      wk.hours = Math.round(((wk.miles - L) * quick + L * pace + uphill(wk, L)) / 30) / 2;
      if (hilly && !easy[i]) wk.days[5] += longClimb(R, wk, L);
      var was = weeks[i - 1], up = weeks.reduce(function (a, w) { return Math.max(a, w.miles); }, 0);
      wk.focus = easy[i] ? i === K - 1 ? "Fewer miles, so you start race training rested" : "Fewer miles, so your legs catch up" : !was ? wk.miles < R.miles * 0.93 ? "A little under what you run now" : "The miles you run now" : wk.miles > up ? "A few more easy miles" : "Easy miles you can repeat every week";
      weeks.push(wk);
    }
    return { weeks: weeks, miles: Math.max.apply(null, weeks.slice(-ev - 1).map(function (w) { return w.miles; })), longest: Math.max.apply(null, longs.slice(-4)), climb: climb && K >= 8 ? 0.25 + BASE.climb : 0 };
  }

  function core(race, runner, o) {
    var R = clean(runner), today = o.today, d = race.distance, ultra = d >= 27, s = F.size(d), out = { ok: false, weeks: [], notes: [], runner: R };
    if (!(d > 0)) return out.why = "nodistance", out;
    if (!race.date) return out.why = "nodate", out;
    if (race.date < today) return out.why = "past", out;
    if (R.miles == null) return out.why = "nomiles", out;
    var older = R.age >= LIMITS.older, senior = R.age >= LIMITS.senior, back = R.hurt === 2, grow = growth(R), paid = F.paidPlan(today, race.date), left = F.count(today, race.date).weeks, status = F.status(race, today, R.miles);
    var N = paid.fits ? paid.weeks : left, asked = num(o.weeks, 1, 20), raceMon = F.add(race.date, -dow(race.date));
    if (asked && F.add(raceMon, -7 * (asked - 1)) >= F.add(today, -6)) N = Math.round(asked); // the length the buyer was shown, unless it has begun long ago
    if (N < 1) return out.why = "raceweek", out;
    var start = F.add(raceMon, -7 * (N - 1));
    out.status = status; out.need = F.needs(d, R.miles); out.start = start;
    var rb = R.before ? F.add(race.date, -R.before) : null, od = R.other, rest2 = after(od);
    out.why = R.hurt === 1 ? "hurt" : R.age && R.age < LIMITS.adult ? "young" : !paid.fits ? "late" : status === "soon" ? "soon" : R.miles < 6 ? "few" : race.limit && R.goal > race.limit * 60 ? "goal" : rb >= today && rb && R.before < rest2.apart ? "other" : "";
    out.ok = !out.why;

    var taper = N <= 3 ? N : N < 7 || (s.key === "50k" && status === "tight") ? 2 : s.taper;
    if (taper === 2 && N > 3 && dow(race.date) < 3) taper = 3; // a race on a Monday to Wednesday comes right after a weekend
    var B = N - taper, step = grow, every_ = every(R);
    var rate = race.gain ? race.gain / d : 0, hilly = rate >= 70, n = R.days || (R.miles < 12 ? 3 : R.miles < 20 ? 4 : R.miles >= 60 && !older ? 6 : 5), when = WHEN[n];
    var pace = clamp((R.goal || (race.limit ? race.limit * 60 * 0.85 : d * (12 + rate / 40))) * 0.8 / d, 8.5, 18); // minutes a mile on the long run: quicker than race day, which has stops and a night
    var from = o.from || R.miles, target = R.miles >= s.peak[1] ? R.miles * 1.05 : Math.min(s.peak[1], Math.max(s.peak[0], from * (senior ? 1.4 : 1.6))), top = Math.min(s.long[1], HOURS[s.key] * 60 / pace);
    var known = Math.min(R.longest || R.miles * 0.33, 45), quick = Math.min(EASY, pace), longs = [known], high = R.miles, bigLong = 0, bigClimb = 0, base = 0, seen = R.miles, tired = false; // seen = the biggest week really written down
    var longDay = race.night || (R.goal || (race.limit || 0) * 60 * 0.85) >= 14 * 60, q = older ? (n === 4 || n === 3 ? 1 : 2) : 3;

    // Easier weeks are counted back from the biggest one, so the last hard week is never an easier one, with an extra one early when the first would come late.
    // When that would leave four full weeks at the start (a build of 4, 8, 12 or 16 weeks), the first easier one comes in week 3 and the next in week 6.
    function isEasy(i) { if (every_ === 4 && B % 4 === 0 && i < 6 && i < B) return i === 2 || (i === 5 && B > 4); return i < B && ((i >= 2 && (B - 1 - i) % every_ === every_ - 1) || (i === 2 && B > 3 && (B - 2) % every_ === every_ - 1)); }
    var ups = 0; for (var u = 1; u < B; u++) if (!isEasy(u)) ups++;
    step = Math.min(step, Math.max(1.02, Math.pow(target / Math.max(1, R.miles), 1 / Math.max(1, ups * 0.75)))); // spread the climb over the build, not all of it in the first weeks
    for (var i = 0; i < N; i++) {
      var toRace = N - 1 - i, build = i < B, g2 = rb ? gap(F.add(start, 7 * i), rb) : -999, inOther = g2 >= 0 && g2 < 7, recover = g2 < 0 && g2 >= -rest2.back, easy = isEasy(i) && !inOther && !(g2 < 0 && g2 >= -rest2.back - 7), slot = (B - 1 - i) % every_, wk = { n: i + 1, start: F.add(start, 7 * i) };
      if (build) { if (i && !easy) high = Math.min(Math.max(target, high), high * step); base = Math.min(easy ? high * 0.75 : high, Math.max(seen * grow, seen + 1)); }
      else base = high * (taper === 3 ? [0.65, 0.45, 0.2] : taper === 2 ? [0.6, 0.25] : [0.3])[i - B];
      var again = build && !!rb && g2 < 0 && !recover && g2 >= -rest2.back - 7; // the first normal week after it: at most 70% of the miles, so it is an easier week and says so
      // inOther: this week holds the other race. recover: the days after it. Then two weeks to get back to full miles.
      if (build && rb && g2 < 0 && !recover && g2 >= -rest2.back - 14) base = Math.min(base, seen * (g2 >= -rest2.back - 7 ? 0.7 : 0.85));
      if (inOther && rb >= today && od > Math.max.apply(null, longs) * 1.9 && !out.why) out.why = "other";
      var last = build && i === B - 1 && !recover && !inOther, soon2 = g2 >= 7 && g2 <= 10, b2b = build && !easy && !again && !last && !recover && !inOther && !(g2 >= 7 && g2 <= 12) && !(back && i < 8) && ultra && d >= 45 && n > 3 && i >= 4 && slot === 1, first = i < Math.max(2, Math.round(B * 0.3));
      var recent = Math.max.apply(null, longs.slice(-(i < 3 ? i + 1 : Math.min(4, i)))), L;
      if (rb && !recover && !inOther && g2 < 0 && g2 >= -rest2.back - 7) { var had = Math.max(bigLong, known); recent = Math.max(recent, 5 - g2 <= 30 ? Math.min(had * 0.65, Math.max(od / 2, Math.min(od, had))) : R.miles / 3); } // back to long runs after the recovery weeks, not from zero
      if (build) L = Math.min(Math.max(recent * LIMITS.long + 0.25, recent + 0.5), top, top * (b2b ? 0.8 : slot === 0 || ultra === false ? 1 : 0.8), base * (easy ? 0.35 : b2b ? 0.38 : !first ? LIMITS.share : n >= 6 ? 0.33 : 0.45), easy ? recent * 0.7 : Infinity);
      else L = toRace ? Math.min((bigLong || known) * (toRace === 2 ? 0.5 : 0.35), base * 0.4) : 0;
      L = Math.max(down5(L), toRace ? 1 : 0);
      var sun = n > 3 && toRace ? down5(b2b ? Math.min(L * (senior ? 0.5 : 0.65), base * 0.28) : Math.min(L * 0.5, (base - L) / (n - 1) * 1.1, 10)) : 0, mids = when.filter(function (x) { return x < 5; });
      var most = Math.min(Math.max(L * 0.75, R.miles / n), build ? LIMITS.weekday : toRace === 2 ? 11 : 8, rb && g2 < 0 ? Math.max(L, 2) : 99), each = down5(Math.min((base - L - sun) / mids.length, most)), run = {};
      if (each < 1) each = 1;
      if (build && each >= LIMITS.weekday) L = Math.min(L, down5((each * mids.length + sun) * 1.2)); // the long run is not most of the week
      var spare = base - L - sun - each * mids.length; if (each + 0.5 > most) spare = 0;
      mids.forEach(function (x) { var more = x !== q && spare >= 0.5 ? 0.5 : 0; spare -= more; run[x] = { mi: each + more, text: i ? "easy" : "easy. You can talk in full sentences" }; });
      if (L) run[5] = { mi: L, text: "easy", long: true };
      if (sun >= 1) run[6] = { mi: sun, text: b2b ? "easy, on tired legs. This is how the second half of your race will feel" : "easy, walk when you want" };
      wk.phase = !toRace ? "Race" : !build ? "Taper" : easy ? "Easier week" : first ? "Base" : i >= B - Math.max(2, Math.round(B * 0.3)) ? "Peak" : "Build";

      // One harder session a week, matched to the course. None in an easier week, in race week, or for a runner who is hurt.
      if (!easy && !again && toRace && !recover && !soon2 && !(back && i < 3) && R.hurt !== 1 && run[q] && each >= 2) run[q].text = session(wk.phase, toRace, i);
      if (L && toRace) run[5].text = longText(wk.phase, i, L, toRace, last, b2b, easy || again);

      // Race week, and any day close to a race that is not on a weekend.
      var total = 0, list = [], race0 = false, sat = 0;
      for (var k = 0; k < 7; k++) {
        var day = F.add(wk.start, k), gone = gap(day, race.date), r = run[k];
        if (gone === 0) { list.push(DAYS[k] + ": RACE DAY. " + race.name); race0 = true; continue; }
        if (gone < 0) { list.push(DAYS[k] + ": Rest. Walk a little if it feels good"); continue; }
        var to2 = rb ? gap(day, rb) : -999;
        if (to2 === 0) { total += od; list.push(DAYS[k] + ": " + mi(od) + ", your other race. Take it as training: start slow, walk early, and test the shoes, food and drink you will use at " + race.name); continue; }
        if (to2 < 0 && to2 >= -rest2.rest) { list.push(DAYS[k] + ": Rest, or an easy walk. You raced this week"); continue; }
        if (to2 === 1 || to2 === 2) { list.push(DAYS[k] + ": Rest before your other race"); continue; }
        if (r && to2 > 2 && to2 <= 6) r = { mi: Math.min(r.mi, 4), text: "very easy" };
        else if (r && to2 < 0 && (recover || inOther) && gone > 6) r = { mi: Math.max(1, down5(Math.min(r.mi * (0.5 + 0.3 * -to2 / rest2.back), 8))), text: "easy and short. If your legs still hurt, walk or rest" };
        if (r && gone <= 2) r = null;
        else if (r && gone <= 6) r = { mi: Math.min(r.mi, clamp(down5(R.miles * 0.1), 2, 4)), text: gone <= 4 ? "very easy, with 4 times 20 seconds a little quicker" : "very easy" };
        else if (!r && !toRace && (k === 1 || k === 3) && gone > 2) r = { mi: clamp(down5(R.miles * 0.1), 2, 4), text: "very easy" };
        if (r && k === 5 && gone > 6) sat = r.mi;
        if (r) { total += r.mi; list.push(DAYS[k] + ": " + mi(r.mi) + (r.text[0] === "." ? "" : ", ") + r.text + (heat(gone) && k < 5 ? ". Heat practice after it (see the notes)" : "")); }
        else list.push(DAYS[k] + ": Rest" + ((k === 0 || (k === 2 && n < 5)) && toRace > 1 && !recover && !inOther && !(k === 0 && tired) ? ", or 15 to 20 min of strength: step-ups, squats, calf raises, planks" : ""));
      }
      wk.miles = Math.round(total * (inOther ? 10 : 2)) / (inOther ? 10 : 2); if (!inOther) seen = Math.max(seen, wk.miles); wk.long = sat; wk.days = list; longs.push(sat);
      if (inOther) wk.phase = "Other race"; else if (recover && toRace) wk.phase = "Recover"; else if ((soon2 && build) || again) wk.phase = "Easier week"; // again: the first normal week after the other race; the other race is early next week
      if (build) bigLong = Math.max(bigLong, sat);
      // Climbing: from a quarter of the race's feet per mile up to 85% of it, never a big jump. Without hills it is on a treadmill or stairs, so less of it.
      var low = o.climb || (B < 8 ? clamp(45 / rate, 0.25, 0.4) : 0.25), // a short plan has no time to work up to the course, so it starts at up to 45 ft a mile
        full = rate * wk.miles * (build ? low + (0.85 - low) * (B > 1 ? i / (B - 1) : 1) : 0.4), cap = R.hills ? 14000 : 1000 + 2000 * (B > 1 ? Math.min(1, i / (B - 1)) : 1);
      if (rate >= 30 && toRace) { full = Math.min(full, cap, !build && bigClimb ? bigClimb * (toRace > 1 ? 0.6 : 0.4) : Infinity, bigClimb ? bigClimb * (easy ? 0.75 : LIMITS.climb) : full); bigClimb = Math.max(bigClimb, full); wk.vert_ft = Math.floor(full / 50) * 50 || null; } else wk.vert_ft = null;
      wk.hours = Math.round(((wk.miles - wk.long - (inOther ? od : 0)) * quick + (wk.long + (inOther ? od * 1.15 : 0)) * pace + uphill(wk, wk.long)) / 30) / 2;
      if (hilly && build && !easy && !again && !recover && !inOther && !soon2 && sat) wk.days[5] += longClimb(R, wk, sat);
      tired = b2b || last;
      wk.focus = soon2 && build ? "Rest up for your other race" : again ? "Normal runs again, but fewer miles" : focus(wk, i, toRace, b2b, last, easy);
      out.weeks.push(wk);
    }
    var bw = out.weeks.filter(function (w) { return /Base|Build|Peak|Easier/.test(w.phase); }), src = bw.length ? bw : out.weeks;
    out.peak = { miles: Math.max.apply(null, src.map(function (w) { return w.miles; })), long: Math.max.apply(null, src.map(function (w) { return w.long; })), hours: Math.max.apply(null, src.map(function (w) { return w.hours; })), usualLong: s.long[0], usualMiles: s.peak[0], ready: s.ready };
    // A few miles a week can't grow into a long race in 20 weeks, however far off it is. The plan starts from what they run now, so it would send them to the start line unprepared.
    var enough = d >= 150 ? LIMITS.enough200 : LIMITS.enough;
    if (!out.why && (out.peak.long < s.long[0] * enough || out.peak.miles < s.peak[0] * enough)) { out.why = "base"; out.ok = false; }
    notes();
    out.faults = check(race, R, out); // the last look: read back what the runner will read
    if (out.faults.length && !out.why) out.why = "check";
    out.ok = !out.why;
    return out;

    function heat(gone) { return !!race.hot && R.hurt !== 1 && gone >= 3 && gone <= 17; }
    function session(phase, toRace, i) {
      var tap = phase === "Taper", x = tap ? (toRace === 2 ? 3 : 2) : phase === "Base" ? 4 : phase === "Build" ? 5 : 6;
      if (hilly) {
        var where = R.hills ? "" : " on a treadmill at 10 to 15%, a bridge or stairs";
        if (tap) return "with " + x + " times 2 min hard uphill hiking" + where + ". Easy back down";
        if (phase === "Base") return "with " + x + " times 2 min hard uphill hiking" + where + ". Walk down";
        if (phase === "Build") return "with " + x + " times " + (rate >= 150 ? 4 : 3) + " min strong uphill hiking" + where + ". " + (R.hills ? "Jog down with short, quick steps" : "Easy between");
        return R.hills ? "with one or two long climbs, 15 to 25 min each, as hard as you will climb in the race. Run down slowly, with short steps" : "with 2 times 15 to 20 min of steady climbing" + where;
      }
      if (!ultra && R.goal) return "with " + (tap ? 2 : phase === "Base" ? 3 : 4) + " times " + (phase === "Peak" ? 8 : 5) + " min at your goal pace of " + F.hm(R.goal / d * 60) + " a mile, 3 min easy between";
      return "with the last " + (tap ? 10 : phase === "Base" ? 15 : phase === "Build" ? 25 : 40) + " min steady, an effort you could hold for hours";
    }
    function longText(phase, i, L, toRace, last, b2b, easy) {
      var t = [], when2 = Math.round(L * pace / 30) / 2, walk = R.goal ? R.goal / d : race.limit ? race.limit * 60 * 0.85 / d : 0;
      if (i >= B) return "easy. The training is done, so stop while you feel good";
      t.push("easy" + (when2 >= 2 ? ", about " + when2 + " hours" : ""));
      if (last && ultra) t.push("Your longest run and dress rehearsal: race shoes, pack, food and lights");
      else if (longDay && !easy && ultra && (B - 1 - i === 2 || B - 1 - i === 4)) t.push("Start late, so the last " + (when2 >= 3 ? "2 hours are" : "hour is") + " in the dark, with your race headlamp. Tell someone your route");
      else if (!R.hills && hilly && b2b && toRace >= 4 && toRace <= 6) t.push("If you can travel once, do this weekend on real hills. Take the downhills easy");
      else if (ultra && walk >= 11.5 && i % 3 === 0) t.push((walk >= 14 ? "Walk 5 min of every 20" : "Walk 2 min of every 15") + (rate >= 40 ? ", and every steep climb" : ", as you will on race day"));
      else if (L >= 8 && i % 3 === 1) t.push("Eat 200 to 300 calories an hour from the first hour, and note what your stomach liked");
      else if (race.gap >= 7 && !easy && phase !== "Base" && i % 6 === 2) t.push("Carry food and water for " + race.gap + " miles, the longest stretch without aid on your course");
      else if (race.loss / d >= 100 && !easy && i >= 4 && R.hills) t.push("Finish with 10 to 15 min of easy downhill, with short steps");
      else if (race.limit && ultra && phase === "Peak") t.push("Time one hour with a stop in it. The race limit is " + F.hm(race.limit * 3600 / d) + " a mile, stops included");
      return t.join(". ");
    }
    function focus(w, i, toRace, b2b, last, easy) {
      if (w.phase === "Other race") return "Your other race, run as training"; if (w.phase === "Recover") return "Let your legs come back from the race";
      if (!toRace) return "Rest, eat, sleep, pack"; if (w.phase === "Taper") return i && out.weeks[i - 1].phase === "Recover" ? "Normal days again, still fewer miles than your biggest weeks" : "Fewer miles, same days"; if (easy) return "Fewer miles, so your legs catch up";
      if (last) return "Your longest run"; if (b2b) return "Two long days in a row"; if (i === 0) return w.miles < R.miles * 0.93 ? "A little under what you run now" : "The miles you run now";
      return w.phase === "Base" ? hilly ? "Easy miles and a little climbing" : "Easy miles and a little steady running" : hilly ? "Climbing and the long run" : "Steady running and the long run";
    }
    function notes() {
      var P = out.peak, add = function (t) { out.notes.push(t); };
      if (out.why === "base") add("Not enough yet: from " + R.miles + " miles a week this plan does not get you ready for this race. Use it to build a base, and race something shorter first.");
      if (d >= 150) add("First time this far: if you have not finished a 100-mile race yet, do that before one this long. Plan where and when you will sleep on the course.");
      else if (d >= 95 && R.miles < s.peak[0]) add("First time this far: if you have not finished a 50K and then a 50-miler or 100K yet, do those before a race this long.");
      if (status === "tight") add("Short on time: you have fewer weeks than usual for this distance. Treat finishing as the goal, and don't make up missed days.");
      if (back) add("Back from injury: your miles grow in smaller steps, every third week is easier, and the first three weeks have no hard session. If the old pain is there during a run or the next morning, stop and see a physical therapist or doctor.");
      if (N > 3 && ultra && P.long < s.long[0] * 0.85) add("Your longest run: it is " + mi(P.long) + ". First-timers' plans for this distance often reach " + mi(s.long[0]) + ". We stop lower because of " + (HOURS[s.key] * 60 / pace <= P.long + 1 ? "the hours it would take you" : "what you run now and the weeks left") + ", so walk early and often on race day.");
      if (!R.longest) add("Our guess: you didn't give your longest recent run, so we assumed " + mi(down5(known)) + ". If it was shorter, make the first long runs shorter too.");
      if (R.miles / n > LIMITS.weekday) add("Days: " + n + " days can't hold " + R.miles + " miles a week without very long weekday runs, so we stop those at " + LIMITS.weekday + " miles. With one more day you could keep more of your miles.");
      if (rb && gap(rb, race.date) > 0 && rb >= F.add(start, -rest2.back)) add("Two races: use the first one as a long training run, not a race for time. After it, don't run for " + rest2.rest + " days, and keep every run short and easy until day " + rest2.back + ". If you are still sore or sleep badly then, take another easy week.");
      if (d >= 95 && n === 3) add("Three days a week: it can work, but it is few for this distance, so your weekday runs get long. If you can, add a fourth day of 30 to 60 minutes of walking uphill or cycling, and two or three times in the last three months move the Thursday run to Sunday, the day after the long run.");
      if (older) add("Age: from 50 we add miles more slowly, plan an easier week every third week, and keep two days between the hard session and the long run." + (senior ? " From 65 the steps are smaller again. If you still feel a hard day two days later, take another easy one, and tell your doctor what you are training for." : ""));
      if (!R.hills && hilly) add("No hills near you: do the climbing on a treadmill (1 mile at 10% is 528 ft), a bridge or stairs. The part you can't copy there is the downhill. A few short sessions on any hill, or a treadmill that tilts down, 4 to 6 weeks before the race do the most.");
      if (R.hills && !back && race.loss && (race.loss >= d * 100 || race.loss - (race.gain || 0) >= 1500)) add("Downhill: this course drops " + comma(Math.round(race.loss / 100) * 100) + " ft, and downhill running is what makes thighs give up late in a race. They get used to it only by doing it. Finish one easy run a week with a gentle downhill, short quick steps, a little longer each time, and stop two weeks before the race.");
      if (N > 5) add("Strength: 2 or 3 rounds are enough: 8 to 12 step-ups, squats and calf raises, slow on the way down, then a plank for 30 to 60 seconds. When that is easy, hold a weight. Skip it when your legs are sore.");
      if (longDay && ultra) add("Night: " + (race.night ? "this race starts late in the day, so you run tired from the first hours. Start two of your easy runs at the race's start time, and rest in the afternoon on race day. " : "you will probably run in the dark. ") + "Your long runs in the dark are for testing your headlamp, spare battery, warm layer and food.");
      if (race.high >= 8000) add("Altitude: the course goes up to " + comma(race.high) + " ft. If you live low, travel there either 1 or 2 days before the race or 2 to 3 weeks before. Days 4 to 7 are often the worst. Go by effort, not pace. With a bad headache, vomiting, confusion or trouble breathing at rest, go down and get help.");
      if (race.hot) add("Heat: this race is often hot. From about two and a half weeks out, add heat after your easy runs: 15 minutes in a sauna or hot bath, building to 25 or 30, or an easy run in the warm part of the day. Drink when you are thirsty, never do it alone, stop if you feel dizzy or sick, and stop 3 days before the race. Ask a doctor first if you are 65 or older or pregnant, take medicine, or have heart, kidney or blood pressure trouble.");
      if (rate >= 100) add("Steep trail: go by time. If a run takes much longer than the hours shown, stop there.");
      if (ultra) add("Food and drink: practice on your long runs, 200 to 300 calories an hour. Drink when you are thirsty, not more. Don't take ibuprofen or similar painkillers on long runs or in the race: they can upset your stomach and hurt your kidneys.");
      add("Sick: with a fever, a cough deep in your chest or aching muscles, don't run. When they are gone, start with a few short easy runs. If you have been ill for more than a week, see a doctor before you train again.");
      add("Pain: if it changes how you run, stop. Don't push. With chest pain, fainting or a racing heart, stop and get medical help the same day.");
      add("Missed days: a missed day is gone. After a missed week, put in what you run now and make the plan again.");
    }
  }
  // Easy running up hills takes longer than the same miles on the flat: about 10 minutes for every 1,000 ft. The long run's pace already has the race's climbing in it.
  function uphill(w, long) { return w.vert_ft && w.miles ? w.vert_ft * (w.miles - long) / w.miles / 100 : 0; }
  // The long run's share of the week's climbing, so "11,000 ft" is something a runner can plan a route for.
  function longClimb(R, w, L) { var ft = w.vert_ft && Math.round(w.vert_ft * L / w.miles / 100) * 100; return R.hills && L >= 8 && ft >= 1000 ? ". Pick a route with about " + comma(ft) + " ft of climbing" : ""; }
  function dow(iso) { return (new Date(iso + "T12:00:00Z").getUTCDay() + 6) % 7; }
  function gap(a, b) { return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5); }

  var HARD = /hard uphill|strong uphill|long climbs|steady climbing|steady, an effort|goal pace/;
  /** Reads a finished plan the way the runner will, and lists what is wrong with it. An empty list means it may be shown and sold. */
  function check(race, runner, p) {
    var R = clean(runner), bad = [], W = p.weeks, cap = growth(R), max = Math.min(every(R), LIMITS.full), rb = R.before ? F.add(race.date, -R.before) : null, rest = after(R.other);
    var big = R.miles, off = 0, climb = 0, raced = 0, prev = R.miles, tail = null, hist = [{ d: -7, mi: R.longest || R.miles * 0.33 }], top = 0, topDay = 0, most = R.longest || R.miles * 0.33, toStart = gap(p.start, race.date), at2 = rb ? gap(p.start, rb) : null, rate = race.gain ? race.gain / race.distance : 0, eat = 0;
    function no(w, t) { if (bad.length < 20) bad.push("week " + w.n + ": " + t); }
    if (!W.length) return ["no weeks"];
    W.forEach(function (w, i) {
      var sum = 0, sat = 0, other = false;
      if (w.n !== i + 1 || w.start !== F.add(p.start, 7 * i) || dow(w.start) !== 0) no(w, "wrong dates"); if (w.days.length !== 7) no(w, "not 7 days");
      w.days.forEach(function (t, k) {
        var day = 7 * i + k, to = toStart - day, m = /^\w{3}: ([\d.]+) miles?\b/.exec(t), n = m ? Number(m[1]) : 0, is2 = at2 === day && /your other race/.test(t);
        if (t.slice(0, 5) !== DAYS[k] + ": ") no(w, "day " + (k + 1) + " has the wrong name");
        if (/NaN|undefined|null|Infinity|\[object|\.\.|, ,| {2}/.test(t) || t.length > 260 || (m && !(n > 0))) no(w, "broken text: " + t.slice(0, 60));
        if (/RACE DAY/.test(t)) { raced++; if (to) no(w, "race day on the wrong date"); } else if (!to) no(w, "race day is missing");
        if (at2 === day && !is2) no(w, "the other race is missing"); if (is2) { other = true; hist.push({ d: day, mi: Math.max(n / 2, Math.min(n, most)) }); } // a longer race, walked in parts, counts for half
        sum += n; if (k === 5 && !is2) sat = n; if (/calories an hour|dress rehearsal|food and drink/.test(t)) eat++;
        if (n && to > 0 && to <= 2) no(w, "a run " + to + " days before the race"); if (n > 4 && to > 0 && to <= 6) no(w, "too long, too close to the race");
        if (to < LIMITS.downhill && /downhill|Run down|Jog down/.test(t)) no(w, "downhill running too close to the race");
        if (k < 5 && n > LIMITS.weekday && !is2) no(w, "a weekday run of " + n + " miles");
        if (HARD.test(t) && (R.hurt === 1 || (R.hurt === 2 && i < 3) || (rb && day > at2 && day - at2 <= rest.back) || /Easier|Recover/.test(w.phase))) no(w, "a hard session in an easy week");
        if (rate < 40 && /steep climb/.test(t)) no(w, "steep climbs on a flat course"); if (R.hills && /treadmill/.test(t)) no(w, "a treadmill for someone with hills");
        if (n && rb && day > at2 && day - at2 <= rest.rest) no(w, "a run right after the other race");
        if (n && !is2) {
          var seen = R.miles / 3; hist = hist.filter(function (h) { return day - h.d <= 30; }); hist.forEach(function (h) { seen = Math.max(seen, h.mi); });
          if (n > seen * LIMITS.long + 0.51) no(w, n + " miles after a longest run of " + seen); hist.push({ d: day, mi: n }); most = Math.max(most, n); if (n >= top) { top = n; topDay = day; }
        }
      });
      if (Math.abs(sum - w.miles) > 0.01) no(w, "the days add up to " + sum + ", not " + w.miles); if (w.long && w.long !== sat) no(w, "the long run is not on Saturday"); if (!(w.hours >= 0)) no(w, "no hours");
      if (!other) { if (sum > Math.max(big * cap, big + 1.5) + 0.5) no(w, sum + " miles after at most " + big); if (sat > sum * 0.56 + 1 && w.phase !== "Recover") no(w, "the long run is most of the week"); big = Math.max(big, sum); }
      if (!other && sum > prev * 1.7 + 3 && !/Recover|^Race$/.test(w.phase)) no(w, "from " + prev + " to " + sum + " miles in one week"); if (!other) prev = sum;
      off = /Base|Build|Peak/.test(w.phase) ? off + 1 : 0; if (off > max) no(w, off + " weeks without an easier one");
      if (/Taper|^Race$/.test(w.phase)) { if (tail != null && sum > tail + 0.5) no(w, "more miles in the taper"); tail = sum; if (w.vert_ft > climb * 0.65 + 50 && climb) no(w, "too much climbing in the taper"); }
      if (w.vert_ft) { if (climb && w.vert_ft > climb * LIMITS.climb + 60) no(w, "a jump in climbing"); climb = Math.max(climb, w.vert_ft); }
      if (!w.focus || !w.phase) no(w, "no heading"); if (/^Two long days/.test(w.focus) && !(sum - sat > 0 && Number((/^Sun: ([\d.]+)/.exec(w.days[6]) || [])[1]) >= sat * 0.4 && sat > 0)) no(w, "the heading promises two long days"); if (/longest run/.test(w.focus) && !sat) no(w, "the heading promises a long run");
    });
    if (raced !== 1) bad.push("race day is there " + raced + " times");
    if (W.length > 3 && toStart - topDay < 12) bad.push("the longest run is " + (toStart - topDay) + " days before the race");
    if (W.length >= 8 && race.distance >= 27 && eat < 2) bad.push("no eating practice");
    p.notes.forEach(function (t) { if (/NaN|undefined|null|Infinity|\[object|\.\./.test(t)) bad.push("broken note: " + t.slice(0, 60)); });
    return bad;
  }

  // The same words in kilometres and metres. Runs are rounded, and a week is the sum of its rounded days, so the numbers on the page add up.
  function km(n) { n = Number(n) * 1.609344; return n < 10 ? Math.round(n * 2) / 2 : Math.round(n); }
  function metres(ft) { return Math.round(Number(String(ft).replace(/,/g, "")) * 0.03048) * 10; }
  function textKm(t) {
    return String(t).replace(/(\d+):(\d\d) a mile\b/g, function (x, m, s) { return F.hm((m * 60 + Number(s)) / 1.609344) + " a km"; }).replace(/\b1 mile at/g, "1 km at").replace(/528 ft/g, "100 m")
      .replace(/(\d+(?:\.\d+)?) miles?\b/g, function (x, n) { return km(n) + " km"; }).replace(/(\d[\d,]*) ft\b/g, function (x, n) { return comma(metres(n)) + " m"; });
  }
  function inKm(weeks) {
    return weeks.map(function (w) {
      var c = {}, days = w.days.map(textKm), sum = 0; for (var k in w) c[k] = w[k];
      days.forEach(function (t) { var m = /^\w{3}: ([\d.]+) km\b/.exec(t); if (m) sum += Number(m[1]); });
      c.days = days; c.miles = sum; c.long = w.long ? km(w.long) : 0; c.vert_ft = w.vert_ft ? metres(w.vert_ft) : null; c.unit = "km"; return c;
    });
  }
  /** One real week from later in the plan, to show before anyone pays: the biggest weekend, or else the longest run. */
  function sample(p) {
    var b = p.weeks.filter(function (w) { return w.n > 2 && /Build|Peak/.test(w.phase); }), two = b.filter(function (w) { return w.focus === "Two long days in a row"; });
    return two.pop() || b.sort(function (x, y) { return y.long - x.long || y.n - x.n; })[0] || null;
  }

  // A cautious stand-in for buyers whose order has no miles in it (an old payment link): the low end of their hours, at an easy pace, cut in half: hours free are not hours run.
  function guess(hours) { var m = /\d+/.exec(String(hours || "")); return { miles: Math.round(clamp(m ? Number(m[0]) : 4, 2, 12) * 60 / EASY * 0.5) }; }

  root.PlanMaker = { version: 4, make: make, check: check, sample: sample, inKm: inKm, textKm: textKm, km: km, metres: metres, clean: clean, toRef: toRef, fromRef: fromRef, guess: guess, LIMITS: LIMITS, comma: comma };
})(typeof globalThis !== "undefined" ? globalThis : this);
