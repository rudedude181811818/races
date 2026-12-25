// "What finish time can you expect?" (/races/finish-time-calculator/), Dec 25 2026. Everything is worked out in the browser; no time typed here is sent.
// Button words stay free of times, because our visit counter keeps the words of a tapped button.
// Climb: 528 ft counts as one more flat mile (10 m of flat for each metre up: Naismith's rule as used by ITRA and by Brian Tomas in UltraRunning).
// Distance: time grows with (effort miles) to the power b. b was read from pairs of results by the same runner: fast runners 1.07 to 1.25, midpack runners 1.24 to 1.36.
// Race distance, climb and time limit come from our open data file, so there is no second list to keep up to date.
(function (root) {
  "use strict";
  var FT = 528, B = { good: 1.12, plan: 1.24, hard: 1.36 }, DAY = 0.04; // DAY: even over the same distance and climb no two days are the same
  var RISE = { road: 0, rolling: 60, hilly: 120, mountain: 220 }; // ft of climbing per mile when the runner doesn't know the number
  function effort(miles, ft) { return miles + (ft || 0) / FT; }
  // known = { miles, ft, min }, race = { miles, ft } -> { good, plan, hard } in minutes
  function predict(known, race) {
    var r = effort(race.miles, race.ft) / effort(known.miles, known.ft), v = [B.good, B.plan, B.hard].map(function (b) { return known.min * Math.pow(r, b); }).sort(function (a, b) { return a - b; });
    return { good: Math.min(v[0], v[1] * (1 - DAY)), plan: v[1], hard: Math.max(v[2], v[1] * (1 + DAY)), ratio: r };
  }
  // The time in the known race that would put the plan time at `want` minutes in the target race
  function needed(known, race, want) { return want / Math.pow(effort(race.miles, race.ft) / effort(known.miles, known.ft), B.plan); }
  // "4:05", "4:05:30", "11h20", "4.5" -> minutes, or null
  function minutes(s) {
    s = String(s || "").trim().toLowerCase().replace(/\s+/g, "");
    var m = /^(\d{1,3})(?::|h|\.(?=\d{2}:))(\d{1,2})?(?::(\d{1,2}))?m?$/.exec(s);
    if (m) { if (Number(m[2] || 0) > 59 || Number(m[3] || 0) > 59) return null; return Number(m[1]) * 60 + Number(m[2] || 0) + Number(m[3] || 0) / 60 || null; }
    m = /^(\d{1,3})([.,]\d+)?(?:h|hrs?|hours?)?$/.exec(s); return m ? Number((m[1] + (m[2] || "")).replace(",", ".")) * 60 || null : null;
  }
  function csv(t) { // our own file: quotes only around fields with a comma
    var rows = [], row = [], f = "", q = false;
    for (var i = 0; i < t.length; i++) { var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; } else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; } else if (c !== "\r") f += c; }
    if (f || row.length) { row.push(f); rows.push(row); }
    var h = rows.shift(); return rows.filter(function (r) { return r.length === h.length; }).map(function (r) { var o = {}; h.forEach(function (k, j) { o[k] = r[j]; }); return o; });
  }
  function races(t) {
    return csv(t).map(function (o) { return { slug: (/\/races\/([a-z0-9-]+)\//.exec(o.guide) || [])[1], name: o.race, state: o.state, miles: Number(o.distance_mi), ft: o.climb_ft ? Number(o.climb_ft) : null, limit: o.time_limit_hours ? Number(o.time_limit_hours) * 60 : null, date: o.race_date, rate: o.finish_rate_pct ? Math.round(Number(o.finish_rate_pct)) : null, year: o.finish_rate_year }; })
      .filter(function (r) { return r.slug && r.miles > 20 && r.miles <= 135; }).sort(function (a, b) { return a.name < b.name ? -1 : 1; });
  }
  function hm(min) { min = Math.round(min); return Math.floor(min / 60) + ":" + ("0" + min % 60).slice(-2); }
  function five(min) { return Math.round(min / 5) * 5; } // no estimate is good to the minute
  function words(min) { min = Math.round(min); var h = Math.floor(min / 60), m = min % 60; return (h ? h + " h" : "") + (h && m ? " " : "") + (m || !h ? m + " min" : ""); }
  // Against the race's time limit, in one sentence. The caller turns it into words on the page.
  function verdict(p, limit) { return !limit ? "" : p.hard <= limit ? "safe" : p.plan <= limit ? "likely" : p.good <= limit ? "only-good" : "out"; }
  var API = { predict: predict, needed: needed, minutes: minutes, races: races, verdict: verdict, hm: hm, five: five, words: words, RISE: RISE, B: B, effort: effort };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }
  root.FinishTime = API;

  // ---- the page ----
  var $ = function (id) { return document.getElementById(id); }, LIST = [], q = new URLSearchParams(location.search), HERE = null, counted = {};
  if (!$("ft-go")) return;
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ev(n, l) { if (counted[n]) return; counted[n] = 1; try { if (root.axEv) root.axEv(n, l); } catch (e) { /* not loaded */ } }
  function num(id) { var s = $(id).value.trim().replace(/,(?=\d{3}\b)/g, "").replace(",", "."); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null; }
  function show(id, on) { $(id).hidden = !on; }
  function sync() {
    show("ft-kmbox", $("ft-dist").value === "own"); show("ft-ftbox", $("ft-hill").value === "own");
    HERE = LIST.filter(function (r) { return r.slug === $("ft-race").value; })[0] || null;
    show("ft-own", $("ft-race").value === "own" || (HERE && HERE.ft == null)); show("ft-ownd", !HERE);
    $("ft-ownnote").textContent = HERE && HERE.ft == null ? "The race gives no climbing figure that we could check. Type one if you know it, or pick the closest." : "";
    show("ft-tftbox", $("ft-thill").value === "own");
  }
  function fail(id, t) { $("ft-msg").textContent = t; $("ft-msg").hidden = false; show("ft-out", false); if (id) $(id).focus(); }
  function read() {
    var miles = $("ft-dist").value === "own" ? num("ft-miles") : Number($("ft-dist").value), min = minutes($("ft-time").value), hill = $("ft-hill").value;
    if (!miles || miles < 13 || miles > 135) return fail("ft-miles", "Type the distance of the race you ran, from 13 to 135 miles.");
    if (!min) return fail("ft-time", "Type your finish time as hours:minutes, for example 11:20.");
    if (min / miles < 4.5 || min / miles > 45) return fail("ft-time", "That time doesn't fit " + miles + " miles. Type it as hours:minutes, for example 11:20.");
    var ft = hill === "own" ? num("ft-ft") : RISE[hill] * miles; if (ft == null || ft > miles * 700) return fail("ft-ft", "Type the climbing in feet, for example 5400.");
    var race = HERE ? { miles: HERE.miles, ft: HERE.ft, limit: HERE.limit, name: HERE.name, slug: HERE.slug, date: HERE.date, rate: HERE.rate, year: HERE.year } : { miles: num("ft-tmiles"), ft: null, limit: num("ft-tlimit") ? num("ft-tlimit") * 60 : null, name: "your race", slug: "" };
    if (!race.miles || race.miles < 13 || race.miles > 135) return fail("ft-tmiles", "Type the distance of the race you're planning, from 13 to 135 miles.");
    if (race.ft == null) { race.ft = $("ft-thill").value === "own" ? num("ft-tft") : RISE[$("ft-thill").value] * race.miles; if (race.ft == null || race.ft > race.miles * 700) return fail("ft-tft", "Type the climbing in feet, for example 15500."); race.guess = true; }
    return { known: { miles: miles, ft: ft, min: min }, race: race };
  }
  function bar(p, limit) {
    var lo = p.good * 0.94, hi = Math.max(p.hard, limit || 0) * 1.04, at = function (v) { return Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)).toFixed(1); };
    return '<div class="ft-bar" aria-hidden="true"><i style="left:' + at(p.good) + "%;width:" + (at(p.hard) - at(p.good)).toFixed(1) + '%"></i><b style="left:' + at(p.plan) + '%"></b>' + (limit ? '<u style="left:' + at(limit) + '%"><span' + (at(limit) > 60 ? ' class="l"' : "") + ">Limit " + hm(limit) + "</span></u>" : "") + "</div>";
  }
  function label(k) { return k.miles === 26.2 ? "marathon" : k.miles === 13.1 ? "half marathon" : k.miles === 31.1 ? "50K" : k.miles === 62.2 ? "100K" : k.miles + "-mile race"; }
  function run(quiet) {
    var d = read(); if (!d) return; var k = d.known, r = d.race, raw = predict(k, r), p = { good: five(raw.good), plan: five(raw.plan), hard: five(raw.hard) }, v = verdict(p, r.limit), name = r.slug ? esc(r.name) : "your race", say = "", more = "";
    $("ft-msg").hidden = true;
    if (v === "safe") say = r.limit - p.hard < 15 ? "<b>A hard day only just fits.</b> It comes out right at the " + hm(r.limit) + " limit." : "<b>Even a hard day fits.</b> At " + hm(p.hard) + " you would still be " + words(r.limit - p.hard) + " inside the " + hm(r.limit) + " limit.";
    if (v === "likely") say = "<b>You make the limit on a normal day.</b> The plan time leaves " + words(r.limit - p.plan) + " before the " + hm(r.limit) + " limit. A hard day would miss it by " + words(p.hard - r.limit) + ".";
    if (v === "only-good") say = "<b>Only a good day makes it.</b> The plan time is " + words(p.plan - r.limit) + " over the " + hm(r.limit) + " limit.";
    if (v === "out") say = "<b>From this result the " + hm(r.limit) + " limit is out of reach for now.</b> Even a good day comes out " + words(p.good - r.limit) + " over it.";
    if (v && v !== "safe") { var want = r.limit * 0.95, need = Math.floor(needed(k, r, want)); if (need < k.min - 1) more = "To plan on a finish " + words(r.limit - want) + " inside the limit, you'd want a " + label(k) + " like that one in about <b>" + hm(need) + "</b>. You ran " + hm(k.min) + "."; else more = "Your " + label(k) + " time is good enough. What decides it now is staying out of trouble: stomach, feet and long stops."; }
    var notes = [];
    if (r.rate && r.rate < 90) notes.push("Being fast enough isn't all of it: " + r.rate + " percent of starters finished " + r.name + " in " + r.year + ".");
    if (raw.ratio > 2.6) notes.push("That's a long way from a " + label(k) + ", so the range is wide. A longer result would narrow it.");
    if (raw.ratio < 0.8) notes.push("Your race was harder than this one, so expect to be limited by leg speed, not by staying power.");
    if (r.guess) notes.push("We used " + Math.round(r.ft).toLocaleString("en-US") + " ft of climbing for this race.");
    var over = r.limit && p.plan > r.limit, goal = over ? five(r.limit * 0.97) : p.plan, link = r.slug ? "/races/planner/?race=" + r.slug + "&goal=" + hm(goal) + "&fade=20" : "/races/100-mile-pace-calculator/", weeks = r.date ? Math.floor((new Date(r.date + "T12:00:00") - new Date()) / 6048e5) : null;
    $("ft-res").innerHTML = "<h2>" + (r.slug ? "Your likely finish at " + name : "Your likely finish") + '</h2><p class="note">' + r.miles + " miles, " + Math.round(r.ft).toLocaleString("en-US") + " ft of climbing" + (r.limit ? ", " + hm(r.limit) + " limit" : "") + ". From your " + hm(k.min) + " " + label(k) + '.</p><div class="ft-t"><div><b>' + hm(p.good) + '</b>Good day</div><div class="on"><b>' + hm(p.plan) + "</b>Plan for this</div><div><b>" + hm(p.hard) + "</b>Hard day</div></div>" + bar(p, r.limit) + (say ? "<p>" + say + "</p>" : "") + (more ? "<p>" + more + "</p>" : "") + notes.map(function (n) { return '<p class="note">' + esc(n) + "</p>"; }).join("") +
      '<div class="btnrow"><a class="btn" id="ft-next" href="' + link + '">' + (r.slug ? (over ? "See what a finish inside the limit takes" : "See the plan time at every aid station") : "Open the pace calculator") + "</a>" + (r.slug ? '<a class="btn alt" href="/races/' + r.slug + '/">Read the race guide</a>' : "") + "</div>";
    $("ft-train").textContent = v === "safe" || !v ? "The estimate counts on you being trained for the distance." : "Training is what moves that number.";
    $("ft-weeks").textContent = weeks != null && weeks > 3 && weeks < 80 ? "Race day is " + weeks + " weeks away. " : "";
    show("ft-out", true); $("ft-go").textContent = "Work it out again";
    if (!quiet) { ev("plan_finish_done", (r.slug || "own") + ":" + (v || "nolimit")); $("ft-out").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); $("ft-res").focus({ preventScroll: true }); }
  }
  function fill() {
    var s = $("ft-race"), want = q.get("race") || "", h = '<option value="own">Another race</option>';
    [["50K to 40 miles", 0, 45], ["50 miles", 45, 58], ["100K", 58, 75], ["100 miles", 75, 136]].forEach(function (g) { h += '<optgroup label="' + g[0] + '">' + LIST.filter(function (r) { return r.miles > g[1] && r.miles <= g[2]; }).map(function (r) { return '<option value="' + r.slug + '">' + esc(r.name) + "</option>"; }).join("") + "</optgroup>"; });
    s.innerHTML = h; s.value = LIST.some(function (r) { return r.slug === want; }) ? want : LIST.some(function (r) { return r.slug === "leadville-100"; }) && !want ? "leadville-100" : "own";
    if (want && s.value === "own") $("ft-ownnote").textContent = ""; sync();
  }
  ["ft-dist", "ft-hill", "ft-race", "ft-thill"].forEach(function (id) { $(id).addEventListener("change", function () { sync(); if (!$("ft-out").hidden) run(true); }); });
  $("ft-form").addEventListener("submit", function (e) { e.preventDefault(); run(); });
  fetch("/races/data/ultra-race-data-2027.csv").then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { LIST = races(t); if (LIST.length < 20) throw 0; fill(); }).catch(function () { LIST = []; fill(); });
})(this);
