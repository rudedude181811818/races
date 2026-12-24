// Page part of /races/first-week/ (firstweek.mjs). Reads the races written into the page; no requests. The maths is assets/firstweek.js.
(function () {
  var F = window.FirstWeek, P = window.RacePace, el = function (id) { return document.getElementById("fw-" + id); };
  var DATA = JSON.parse(el("data").textContent), RACES = DATA.races, q = new URLSearchParams(location.search), BASE = location.pathname.replace(/first-week\/.*$/, ""), last = null, from = /^[a-z_]{1,20}$/.test(q.get("from") || "") ? q.get("from") : "";
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function known(slug) { return Object.prototype.hasOwnProperty.call(RACES, slug || ""); }
  function today() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())).toISOString().slice(0, 10); } // the visitor's own calendar day
  function number(id) { var s = el(id).value.trim().replace(",", "."); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null; }
  function setGoal(min) { el("h").value = min == null ? "" : Math.floor(min / 60); el("m").value = min == null ? "" : ("0" + min % 60).slice(-2); }
  function goal() { return P.goal(el("h").value.trim() + ":" + (el("m").value.trim() || "0")); }
  function pick() { var D = known(el("race").value) ? RACES[el("race").value] : null; if (D) setGoal(P.startGoal(D)); }
  function weeks(n) { return n + (n === 1 ? " week" : " weeks"); }
  function few(n) { return n % 1 ? n.toFixed(1) : String(n); }

  function verdict(D, w, miles) {
    var day = F.nice(D.date || today()), exp = D.est ? "The date is expected, not confirmed. " : "", has = "<b>" + esc(D.name) + " is " + weeks(w.weeks) + " away</b>";
    var need = "From " + few(miles) + " miles a week, plan on about " + weeks(w.need) + " for this distance.", least = /tight|soon/.test(w.status) && w.least < w.need ? " The shortest we would start is " + weeks(w.least) + "." : "", near = w.status === "soon" ? F.justShort(D, today(), miles) : null;
    var how = { good: ["", has + ", enough to train for it.", need], early: ["", has + ", so there is no rush.", need + " Use the extra weeks to run easy and often."],
      tight: ["warn", has + ". That is short.", need + least + " It can work if you are healthy and miss little. Treat finishing as the goal, and don't make up lost weeks with bigger ones."],
      soon: ["bad", has + ". That is too soon to train for it.", need + least + " We would not start a training plan for this race now, and we won't sell you one here." + (near ? " With " + weeks(w.weeks) + " left it takes " + near + " miles a week. If you really averaged that over the last four weeks, type it in. If not, don't add miles in a hurry." : "") + " Pick a later race below. The week under it is still right for you, because it starts from what you run today."],
      rest: ["bad", has + ". That is too late to train for it.", "Miles you add now make you tired, not fitter. If you are entered and ready, this is an easy week. If you are not ready, pick a later race below."] }[w.status];
    if (w.status === "past") how = ["bad", "<b>" + esc(D.name) + " was on " + day + ".</b>", "We don't have the next date yet. Pick a race you have time for below."];
    if (w.weeks === 0) how = ["bad", "<b>" + esc(D.name) + " is this week.</b>", "There is nothing left to train. Rest, eat, sleep and pack. The planner gives you your times and cutoffs."];
    if (w.status === "nodate") how = ["warn", "<b>" + esc(D.name) + " has no date yet.</b>", need + " Start with this week, and count back once the date is out."];
    return '<div class="fw-say ' + how[0] + '"><p>' + how[1] + "</p><p>" + exp + how[2] + "</p>" + (D.limit && goal() > D.limit * 60 ? "<p>Your goal of " + P.dur(goal()) + " is over the race's " + D.limit + "-hour limit.</p>" : "") + "</div>";
  }
  function later(slug, miles) {
    var l = F.instead(RACES, slug, miles, today());
    if (!l.length) return '<p>We have no race of this size or the next size down that leaves you enough time. See <a href="' + BASE + '">all race guides</a>.</p>';
    return '<h2>Races you have time for</h2><ul id="fw-later">' + l.map(function (s) { var r = RACES[s]; return '<li><a href="?race=' + esc(s) + "&miles=" + few(miles) + '&from=later">' + esc(r.name) + "</a>, " + esc(few(Math.round(r.distance * 10) / 10)) + " miles, " + F.nice(r.date) + "</li>"; }).join("") + '</ul><p class="note">Check with the race that entry is open.</p>';
  }
  function week(D, w, g, miles) {
    return '<div class="fw-only"><h2>' + esc(D.name) + ": first week</h2><p>" + [D.date ? (D.est ? "Expected " : "") + F.nice(D.date) : "", few(D.distance) + " miles", g ? "Goal " + P.dur(g) : ""].filter(Boolean).map(esc).join(" · ") + "</p></div>" +
      '<h2 class="noprint">Your week, starting ' + F.nice(w.start) + "</h2>" + "<p>" + (w.total != null ? "<b>About " + few(w.total) + " miles</b>" + (w.status === "rest" ? ", less than your usual " + few(miles) + ", so you rest." : ", what you run now.") : "<b>Three sessions by time, not miles</b>, because you are starting from almost nothing.") + (w.climb ? " Aim for about " + w.climb.toLocaleString("en-US") + " ft of climbing over the week, at most half of this course's rate per mile." : "") + "</p>" +
      '<table id="fw-table"><thead><tr><th scope="col">Day</th><th scope="col">What to do</th></tr></thead><tbody>' + w.days.map(function (d) {
        return '<tr class="' + d.kind + '"><th scope="row">' + d.day + "<small>" + F.nice(d.date).replace(/, \d+$/, "").replace(/^(\w{3})\w*/, "$1") + "</small></th><td>" + (d.mi ? "<b>" + few(d.mi) + (d.mi === 1 ? " mile" : " miles") + ".</b> " : "") + esc(d.text) + "</td></tr>"; }).join("") + "</tbody></table>" +
      (w.ahead.length ? '<h2>What comes after</h2><dl id="fw-ahead">' + w.ahead.map(function (a) { return "<dt>" + esc(a[0]) + "</dt><dd>" + esc(a[1]) + "</dd>"; }).join("") + "</dl>" : "") +
      '<p class="note">A missed day is just missed: don\'t squeeze it in later. Stop for pain that changes how you run. General guidance, not medical advice.</p><p class="note fw-only">Made free at 100milesupply.com/races/first-week/</p>';
  }

  // One next step first, chosen by what fits, never a plan for a race that is too soon.
  function next(D, slug, w) {
    var out = [], buy = function (o) { return esc(o.url.replace("RACE", encodeURIComponent(slug))); }, card = function (best, h, p, a) { out.push('<div class="card' + (best ? " best" : "") + '"><h3>' + h + "</h3><p>" + p + "</p>" + a + "</div>"); };
    var close = w.paid && w.paid.fits && Date.parse(w.paid.start) - Date.parse(today()) <= 21 * 864e5, can = /good|tight|early/.test(w.status), free = false;
    if (can && w.size === "50k" && !D.est && D.date && F.count(today(), D.date).weeks >= 12) {
      free = true;
      card(true, "Free: all 12 weeks for " + esc(D.name), "Our 12-week first 50K plan, dated back from " + F.nice(D.date) + ". It starts at about 20 miles a week and asks for your email to send it. It is one plan for everyone, not built around your hours or this course.",
        '<a class="btn" data-ax="first-week-free50k" href="' + esc(DATA.free50k.replace("DATE", D.date).replace("NAME", encodeURIComponent(D.name))) + '">See the free 12-week plan</a>');
    }
    if (can && DATA.plan) {
      var span = weeks(w.paid.weeks) + " to race day, starting Monday, " + F.nice(w.paid.start);
      if (close) card(!free, esc(D.name) + " Race Plan, " + esc(DATA.plan.price), "Every day written out for " + span + ". Built from what you run now and this course, with the race day kit, a calendar file and a print version. " + (w.paid.start === w.start && !DATA.plan.sample ? "Its first week is this same week, so follow one or the other. " : "") + "You pay once. 30-day refund, no questions.",
        DATA.plan.sample ? '<a class="btn' + (free ? " ghost" : "") + '" href="' + BASE + esc(slug) + "/?" + esc(new URLSearchParams([["miles", few(number("miles"))], ["long", number("long") ? few(number("long")) : ""], ["days", el("days").value], ["goal", goal() ? P.dur(goal()) : ""]].filter(function (x) { return x[1]; }))) + '#plan">See its first two weeks, free</a>'
          : '<a class="btn' + (free ? " ghost" : "") + '" data-ax-buy="plan" rel="nofollow" href="' + buy(DATA.plan) + '">Get the race plan</a>');
      else card(false, "Not yet: the " + esc(DATA.plan.price) + " race plan", "It covers the last " + weeks(w.paid.weeks) + " before the race, so its first day is Monday, " + F.nice(w.paid.start) + ". You don't need it until then. Print this week and save this page's address.",
        '<a class="btn ghost" href="' + BASE + esc(slug) + '/#plan">See what is in it</a>');
    }
    if (!/Android/i.test(navigator.userAgent) && w.status !== "rest" && w.status !== "past" && w.weeks !== 0) card(can && !free && !(close && DATA.plan), "Keep going in the 100 Mile Coach app", "An iPhone app that builds the weeks after this one and eases them off after two hard runs. The download is free. Following the full plan takes a paid subscription; the App Store shows the price before you pay.",
      '<a class="btn ghost" data-ax-app="first-week" rel="noopener" href="' + esc(DATA.app) + '">See the app</a>');
    if ((w.status === "rest" || w.weeks === 0) && w.status !== "past" && DATA.kit) card(false, "Already entered? Race Day Kit, " + esc(DATA.kit.price), "Not training: pacing by aid station, food and drink for the usual weather, drop bags, gear and night notes for " + esc(D.name) + ". You pay once. 30-day refund.",
      '<a class="btn ghost" data-ax-buy="kit" rel="nofollow" href="' + buy(DATA.kit) + '">Get the race day kit</a>');
    if (w.status !== "past") out.push('<p class="note taps"><a href="' + BASE + "planner/?race=" + esc(slug) + (goal() ? "&goal=" + P.dur(goal()) : "") + '">Your times and cutoffs for this race</a> · <a href="' + BASE + esc(slug) + '/">Race guide</a></p>');
    return "<h2>" + (can ? "Want the weeks after this one?" : "What helps now") + "</h2><p>Everything above is free. Below, we say what costs money.</p>" + out.join("");
  }

  function draw() {
    var slug = el("race").value, D = known(slug) ? RACES[slug] : null, miles = number("miles"), hint = "", g = goal();
    last = null;
    if (!D) hint = ""; else if (miles == null) hint = el("miles").value.trim() ? "Type your weekly miles as a number, like 25." : "Type the miles you run in a normal week to see your week. 0 is fine."; else if (miles > 150) hint = "That is over 150 miles a week. Check the number.";
    if (D && g && g / D.distance < 4.5) { g = null; hint = hint || "That goal is faster than anyone runs this distance, so we left it out. Check the hours."; }
    var ok = D && miles != null && miles <= 150;
    if (el("hint").textContent !== hint) el("hint").textContent = hint;
    el("out").hidden = el("next").hidden = !ok; el("tools").hidden = true;
    if (ok) {
      var w = F.make(D, { goal: g, miles: miles, longest: number("long"), days: Number(el("days").value) || null, today: today() }), pickLater = /soon|rest|past/.test(w.status) || w.weeks === 0;
      el("out").innerHTML = verdict(D, w, miles) + (pickLater ? '<div class="noprint">' + later(slug, miles) + "</div>" : "") + (w.days.length ? week(D, w, g, miles) : "");
      el("next").innerHTML = next(D, slug, w); el("tools").hidden = !w.days.length; last = { D: D, w: w, slug: slug };
    }
    var u = new URLSearchParams();
    if (D) { u.set("race", slug); if (g) u.set("goal", P.dur(g)); if (miles != null) u.set("miles", few(miles)); if (number("long")) u.set("long", few(number("long"))); if (el("days").value) u.set("days", el("days").value); if (from) u.set("from", from); }
    try { history.replaceState(null, "", location.pathname + (D ? "?" + u : "") + location.hash); } catch (e) { /* a saved copy of the page has no address to change */ }
  }
  function ics() {
    if (!last) return;
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//100 Mile Supply//First Week//EN", "CALSCALE:GREGORIAN"], stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", D = last.D;
    var clean = function (s) { return String(s).replace(/\\/g, "\\\\").replace(/[,;]/g, function (c) { return "\\" + c; }).replace(/\n/g, " "); };
    var put = function (date, sum, text) { ["BEGIN:VEVENT", "UID:" + last.slug + "-" + date + "-first-week@100milesupply.com", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + date.replace(/-/g, ""), "DTEND;VALUE=DATE:" + F.add(date, 1).replace(/-/g, ""), "SUMMARY:" + clean(sum), "DESCRIPTION:" + clean(text), "END:VEVENT"].forEach(function (s) { while (s.length > 70) { L.push(s.slice(0, 70)); s = " " + s.slice(70); } L.push(s); }); };
    last.w.days.forEach(function (d) { if (d.kind !== "rest" && d.kind !== "race") put(d.date, (d.mi ? few(d.mi) + " mi " : "") + { easy: "easy", long: "long run", hills: "hills", pace: "goal pace", steady: "steady" }[d.kind], d.text); });
    if (D.date) put(D.date, (D.est ? "Expected: " : "RACE DAY: ") + D.name, "Race day");
    L.push("END:VCALENDAR");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([L.join("\r\n") + "\r\n"], { type: "text/calendar" })); a.download = "first-week.ics"; document.body.appendChild(a); a.click(); a.remove();
  }

  if (known(q.get("race"))) {
    el("race").value = q.get("race"); pick();
    if (P.goal(q.get("goal"))) setGoal(P.goal(q.get("goal")));
    [["miles", /^\d{1,3}(\.\d)?$/], ["long", /^\d{1,3}(\.\d)?$/], ["days", /^[3-6]$/]].forEach(function (x) { if (x[1].test(q.get(x[0]) || "")) el(x[0]).value = q.get(x[0]); });
  } else el("race").value = "";
  el("race").addEventListener("change", function () { pick(); draw(); });
  ["h", "m", "miles", "long"].forEach(function (id) { el(id).addEventListener("input", draw); });
  el("days").addEventListener("change", draw);
  el("form").addEventListener("submit", function (e) { e.preventDefault(); draw(); });
  el("print").addEventListener("click", function () { window.print(); });
  el("ics").addEventListener("click", ics);
  draw();
})();
