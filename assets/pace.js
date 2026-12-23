// Pace and cutoff maths, shared by the calculator on every race guide (race.js), the planner page (planner.js) and the tests.
// No page access and no network: RacePace.plan(race, {goal, fade, start}) gives the rows to show. Times are in minutes.
// race = { distance, start, date, limit, aids: [{name, mile, cutoff}], partial, est, past, year, raceYear, shift } (planner.mjs planData()).
(function (root) {
  "use strict";
  var DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], DAY = 1440;
  var two = function (n) { return (n < 10 ? "0" : "") + n; };

  // Every clock time in a text, as minutes after midnight: "5:00 AM", "1:15pm", "12:00 p.m.", "18:00", "05:00", "noon".
  function clocks(s) {
    var out = [], m, re = /(\d{1,2}):(\d{2})(?!\d|:\d)\s*(?:([ap])\.?\s*m\b)?|\b(\d{1,2})\s*([ap])\.?\s*m\b|\b(noon|midnight)\b/gi;
    while ((m = re.exec(s || ""))) {
      if (/^(?:\s*\(?h(?:ours?|rs?)?\b|\s*elapsed)/i.test(s.slice(re.lastIndex))) continue; // "3:20 elapsed" is not a time of day
      if (m[6]) { out.push({ at: /noon/i.test(m[6]) ? 720 : 0, i: m.index }); continue; }
      var h = Number(m[1] || m[4]), min = Number(m[2] || 0), ap = (m[3] || m[5] || "").toLowerCase();
      if (min > 59 || h > 23 || (ap && (h < 1 || h > 12))) continue;
      if (!ap && !(h > 12 || m[1].length === 2)) continue; // "5:00" alone could be morning or evening
      out.push({ at: (ap ? h % 12 + (ap === "p" ? 12 : 0) : h) * 60 + min, i: m.index });
    }
    return out;
  }
  function weekday(s) { var m = /\b(sun|mon|tue|wed|thu|fri|sat)(?:s|nes|rs|ur)?(?:day)?\b/i.exec(s || ""); return m ? DAYS.indexOf(m[1].toLowerCase()) : null; }
  function elapsed(s) { // "36 h limit", "38.67 h", "1:40:00 elapsed"
    var m = /^\s*(\d+(?:\.\d+)?)\s*h(?:ours?|rs?)?\b/i.exec(s || "");
    if (m) return Number(m[1]) * 60;
    m = /^\s*(\d{1,3}):(\d{2})(?::\d{2})?\s*elapsed/i.exec(s || "");
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  // The last row is the finish when it is named so or sits at the full distance. A listed finish wins over the nominal distance
  // (102.5 miles in a "100-miler" of 101.8), so the goal time is the time at the finish line.
  // A water stop just before the line (Speedgoat: mile 30.9 of 31.1) is not the finish.
  function atLine(a, distance) { return a.mile >= distance - 0.3 && !(a.mile < distance && /\bwater\b/i.test(a.name || "")); }
  function isFinish(D) { var a = D.aids[D.aids.length - 1]; return !!a && (/\bfinish\b/i.test(a.name) || atLine(a, D.distance)); }
  function length(D) { return isFinish(D) ? D.aids[D.aids.length - 1].mile : D.distance; }

  // Published start: { at: minutes after midnight or null, dow: 0-6 or null }. When several starts are listed (early start, waves,
  // other distances), the one that fits the finish cutoff and the time limit is used, otherwise the first.
  function start(D) {
    var s = D.start || "", list = clocks(s), wave = s.search(/\bwave/i), at = null;
    if (list.length && !(wave >= 0 && wave < list[0].i)) {
      at = list[0].at;
      var fin = isFinish(D) && clocks(D.aids[D.aids.length - 1].cutoff)[0];
      if (fin && D.limit) for (var i = 0; i < list.length; i++) if (((fin.at - list[i].at - D.limit * 60) % DAY + DAY) % DAY < 2) { at = list[i].at; break; }
    }
    var named = weekday(s);
    return { at: at, dow: named != null ? named : D.date ? new Date(D.date + "T12:00:00Z").getUTCDay() : null };
  }

  // Published cutoffs as minutes after 0:00 on race day ({ at }) or after the runner's own start ({ after }). null = none, or not readable as a time.
  // A cutoff without a day name takes the day that is closest to an even share of the time limit (no limit: the first one after the cutoff before it).
  function cutoffs(D, begin) {
    var st = start(D), from = st.at != null ? st.at : begin, len = length(D), prev = from, rows = D.aids;
    return rows.map(function (a, i) {
      var c = a.cutoff, last = i === rows.length - 1 && isFinish(D);
      if (!c) return last && D.limit ? { after: D.limit * 60 } : null;
      var e = elapsed(c); if (e != null) return { after: e };
      var t = clocks(c)[0]; if (!t || from == null) return null;
      var d = weekday(c), at;
      if (d != null && st.dow != null) { at = ((d - st.dow + 7) % 7) * DAY + t.at; if (at < from) return null; }
      else {
        at = t.at; while (at < (D.limit ? from : prev)) at += DAY;
        var want = D.limit ? from + D.limit * 60 * (last ? 1 : a.mile / len) : at;
        while (Math.abs(at + DAY - want) < Math.abs(at - want)) at += DAY;
      }
      prev = at;
      return { at: at };
    });
  }

  // Daylight saving: D.shift = { at: minutes after 0:00 on race day when the clocks change, by: 60 (forward) or -60 (back) }, only on races that run through it.
  // wall() turns race minutes into what a clock on the course shows. A start after the change (a later wave) is already on the new time.
  function wall(D, begin, el) { var t = begin + el, c = D.shift; return c && begin < c.at && t >= c.at ? t + c.by : t; }
  // Race minutes until a cutoff given as a time of day. Forward: the lost hour is gone. Back: races differ on whether the extra hour counts
  // for runners, so it is not given away; the buffer on screen is never longer than the real one.
  function until(D, begin, at) { var c = D.shift; return at - begin - (c && c.by > 0 && begin < c.at && at >= c.at ? c.by : 0); }

  // Share of the finish time used up at a share x of the distance. fade = how much longer the second half takes, in percent.
  // The pace drifts slower in a straight line from start to finish: pace(x) = a(1 + kx), with k set so that half 2 / half 1 = 1 + fade/100.
  function share(x, fade) { var s = 1 + (fade || 0) / 100, k = 4 * (s - 1) / (3 - s); return (x + k * x * x / 2) / (1 + k / 2); }

  // Rows when there is no station list: plain mile marks, and the finish.
  function marks(D) {
    var step = D.distance > 150 ? 20 : D.distance > 32 ? 10 : 5, out = [];
    for (var m = step; m < D.distance - step * 0.25; m += step) out.push({ name: "Mile " + m, mile: m, mark: true });
    return out.concat({ name: "Finish", mile: D.distance, cutoff: D.limit ? D.limit + " h limit" : null });
  }

  /** opt: { goal: minutes, fade: percent, start: minutes after midnight (default: the published start) } */
  function plan(D0, opt) {
    var D = D0.aids.length ? D0 : { distance: D0.distance, start: D0.start, date: D0.date, limit: D0.limit, shift: D0.shift, aids: marks(D0) };
    var st = start(D), begin = opt.start != null ? opt.start : st.at, len = length(D), cuts = cutoffs(D, begin), latest = null;
    var rows = D.aids.map(function (a, i) {
      var part = share(a.mile / len, opt.fade), el = opt.goal * part, c = cuts[i], by = !c ? null : c.after != null ? c.after : begin != null ? until(D, begin, c.at) : null;
      if (by != null && part > 0) latest = latest == null ? by / part : Math.min(latest, by / part);
      return { i: i, name: a.name, mile: a.mile, mark: !!a.mark, cutoff: a.cutoff || null, elapsed: el, clock: begin == null ? "" : clock(wall(D, begin, el), st.dow), by: by, ahead: by == null ? null : by - el };
    }).filter(function (r) { return r.mile > 0; });
    var timed = rows.filter(function (r) { return r.ahead != null; });
    return { rows: rows, start: begin, dow: st.dow, length: len, pace: opt.goal / len, timed: timed.length, missed: timed.filter(late),
      tightest: timed.reduce(function (a, b) { return !a || b.ahead < a.ahead ? b : a; }, null), latest: latest, unread: rows.filter(function (r) { return r.cutoff && r.ahead == null; }).length };
  }
  function late(r) { return Math.round(r.ahead) < 0; } // same rounding as the time on screen

  /** What a runner must know about the data before trusting the times. Shown on screen and on the printed sheet. */
  function notes(D, p, canType) {
    var out = [], n = D.aids.filter(function (a) { return a.mile > 0; }).length, year = D.raceYear, cut = D.aids.filter(function (a) { return a.cutoff && !/h limit$/i.test(a.cutoff); }).length;
    var guide = year ? "the official " + year + " runner guide" : "the official runner guide";
    if (!n) out.push("No station list: we do not have the aid station miles for this race, so you see plain mile marks. Get the stations and their cutoffs from " + guide + ".");
    else {
      if (D.partial) out.push("Not the full station list: only the stops we could confirm are here. There may be more aid between them, and more cutoffs.");
      if (D.past) out.push("This list is for the " + year + " race, which has already been held. The next one may have other stations and cutoffs.");
      else if (D.year && year && D.year < year) out.push((D.year === year - 1 ? "Last year's list: these" : "Old list: these") + " stations and cutoffs are from the " + D.year + " race. The " + year + " ones can be different.");
      else if (!D.year && (n > 1 || cut)) out.push("Our source does not say which year this list is for. Check it against " + guide + ".");
      if (!cut) out.push("No station cutoffs: we only have the " + (D.limit ? D.limit + "-hour limit for the finish" : "miles") + ". The race may still have cutoffs on the way.");
      else if (p.rows.some(function (r) { return !r.cutoff; })) out.push("A dash means we have no cutoff for that stop. It may still have one.");
    }
    var order = p.rows.filter(function (r) { return r.by != null; });
    if (order.some(function (r, i) { return i && r.by < order[i - 1].by - 1; })) out.push("One of these cutoffs is earlier than the one before it, so the list we have may hold a mistake. Check it before you rely on it.");
    if (p.unread && p.start != null) out.push("A cutoff without a time next to it could not be worked out. Read it as the race wrote it.");
    if (p.start == null) out.push("We do not have a start time for this race. " + (canType ? "Type yours" : "Set yours in the planner") + " to see times of day" + (cut ? " and how far ahead of the cutoffs you are" : "") + ".");
    else { var y = /\b(20\d\d) (?:edition|schedule|waves|athlete guide)/.exec(D.start || ""); if (y && year && Number(y[1]) < year) out.push("The start time we have is from " + y[1] + ". Change it if yours is different."); }
    var turn = p.start != null && D.shift && p.start < D.shift.at ? D.shift : null;
    if (turn) out.push("The clocks go " + (turn.by < 0 ? "back" : "forward") + " an hour at 2:00 AM on Sunday" + (D.est ? " if the race is on the expected date" : ", during this race") + ". Times of day after that are already on the new time. " +
      (cut ? "Ask the race if its cutoffs after the change " + (turn.by < 0 ? "include the extra hour. We do not count on it." : "move too. We count one hour less.") : "The time limit counts race hours, not the clock on the wall."));
    if (/\bwave/i.test(D.start || "")) out.push("This race starts in waves. Set your own start time, and check which cutoffs go with your wave.");
    return out;
  }

  /** One line on how the plan does against the cutoffs. */
  function verdict(p) {
    if (!p.timed) return "Goal " + dur(p.rows[p.rows.length - 1].elapsed) + ". We have no cutoff to compare it with.";
    var name = function (r) { return /^finish/i.test(r.name) ? "the finish" : r.name; };
    if (p.missed.length) return "This plan misses " + (p.missed.length === 1 ? "the cutoff at " + name(p.missed[0]) : p.missed.length + " of " + p.timed + " cutoffs, the first at " + name(p.missed[0])) + "." + (p.latest > 0 ? " With this slowdown you need to finish in " + dur(Math.floor(p.latest)) + " or faster to make every cutoff we have." : "");
    if (p.timed === 1 && p.tightest === p.rows[p.rows.length - 1]) return "You finish " + dur(p.tightest.ahead) + " inside the time limit, the only cutoff we have.";
    return "You make " + (p.timed === 1 ? "the one cutoff we have" : "all " + p.timed + " cutoffs we have") + ". Tightest: " + name(p.tightest) + ", " + dur(p.tightest.ahead) + " ahead. The slowest finish that still makes " + (p.timed === 1 ? "it" : "them all") + " with this slowdown is " + dur(Math.floor(p.latest)) + ".";
  }
  function ahead(r) { return r.ahead == null ? null : { text: late(r) ? "misses by " + dur(-r.ahead) : dur(r.ahead) + " ahead", cls: late(r) ? "bad" : r.ahead < 60 ? "warn" : "ok" }; }

  function dur(min) { var t = Math.round(min); return Math.floor(t / 60) + ":" + two(t % 60); }
  function clock(min, dow) {
    var t = Math.round(min), d = Math.floor(t / DAY), m = ((t % DAY) + DAY) % DAY, h = Math.floor(m / 60);
    return (dow != null ? DAY_NAMES[(((dow + d) % 7) + 7) % 7] + " " : d ? "day " + (d + 1) + ", " : "") + (h % 12 || 12) + ":" + two(m % 60) + (h >= 12 ? " PM" : " AM");
  }
  function goal(s) { var m = /^\s*(\d{1,3})(?:\s*[:h]\s*(\d{1,2})?)?\s*$/i.exec(s || ""); if (!m || Number(m[2] || 0) > 59) return null; return Number(m[1]) * 60 + Number(m[2] || 0) || null; }
  function hhmm(min) { return two(Math.floor(min / 60)) + ":" + two(min % 60); }

  root.RacePace = { plan: plan, notes: notes, verdict: verdict, ahead: ahead, start: start, cutoffs: cutoffs, share: share, dur: dur, clock: clock, wall: wall, atLine: atLine, goal: goal, hhmm: hhmm,
    fades: [[0, "No slowdown"], [10, "A little: second half 10% longer"], [20, "Some: second half 20% longer"], [30, "A lot: second half 30% longer"], [50, "Hard night: second half 50% longer"]],
    startGoal: function (D) { return D.limit ? Math.floor(D.limit * 0.93) * 60 : null; } };
})(typeof globalThis !== "undefined" ? globalThis : this);
