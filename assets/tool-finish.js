// "What finish time can you expect?" (/races/finish-time-calculator/), Dec 25 2026. Everything is worked out in the browser; no time typed here is sent.
// Button words stay free of times, because our visit counter keeps the words of a tapped button.
// Climb: 528 ft counts as one more flat mile (10 m of flat for each metre up: Naismith's rule as used by ITRA and by Brian Tomas in UltraRunning).
// Distance: time grows with (effort miles) to the power b. b was read from pairs of results by the same runner: fast runners 1.07 to 1.25, midpack runners 1.24 to 1.36.
// Under the answer (added the same day, after the first two people from Instagram): what a faster result would change, and every race that this result fits.
// Race distance, climb and time limit come from our open data file, so there is no second list to keep up to date.
(function (root) {
  "use strict";
  var FT = 528, B = { good: 1.12, plan: 1.24, hard: 1.36 }, DAY = 0.04; // DAY: even over the same distance and climb no two days are the same
  var RISE = { road: 0, rolling: 60, hilly: 120, mountain: 220 }; // ft of climbing per mile when the runner doesn't know the number
  function effort(miles, ft) { return miles + (ft || 0) / FT; }
  // A race under 13 miles (5K, 10K) is turned into a half marathon on a flat road first, with the usual road formula (T2 = T1 x (D2 / D1)^1.07). In 2,303 recreational runners that formula held
  // up to a half marathon and was too fast from the marathon on (Vickers and Vertosick 2016, pmc.ncbi.nlm.nih.gov/articles/PMC5000509). From the half on our own numbers above take over.
  var ROAD = 1.07;
  function short(k) { return k.miles < 13; }
  function toHalf(k) { return Math.pow(13.1 / effort(k.miles, k.ft), ROAD); }
  function base(k) { return short(k) ? { miles: 13.1, ft: 0, min: k.min * toHalf(k) } : k; }
  // known = { miles, ft, min }, race = { miles, ft } -> { good, plan, hard } in minutes
  function predict(known, race) {
    known = base(known); var r = effort(race.miles, race.ft) / effort(known.miles, known.ft), v = [B.good, B.plan, B.hard].map(function (b) { return known.min * Math.pow(r, b); }).sort(function (a, b) { return a - b; });
    return { good: Math.min(v[0], v[1] * (1 - DAY)), plan: v[1], hard: Math.max(v[2], v[1] * (1 + DAY)), ratio: r };
  }
  // The time in the known race that would put the plan time at `want` minutes in the target race
  function needed(known, race, want) { if (short(known)) return needed(base(known), race, want) / toHalf(known); return want / Math.pow(effort(race.miles, race.ft) / effort(known.miles, known.ft), B.plan); }
  // What people type on a phone for four and a half hours: "4:30", "430", "4.30", "4 30", "4;30", "4h 30m", "4 hours 30 minutes", "4:30:00", "4.5" -> minutes, or null.
  // Until Dec 29 2026 "430" was refused and "4.30" was read as 4:18. Two digits up to 59 after a dot or comma are minutes, one digit is a part of an hour (4.5).
  function minutes(s) {
    s = String(s || "").trim().toLowerCase().replace(/\uff1a/g, ":").replace(/(\d)\s*(?:hours?|hrs?|h)\.?/g, "$1:").replace(/(\d)\s*(?:minutes?|mins?|m|seconds?|secs?|s)\.?/g, "$1:").replace(/\s*[:;'\u2019\u2032"\u201d\u2033_\/-]+\s*/g, ":").replace(/:+$/, "").replace(/:+/g, ":").trim();
    var m = /^(\d{1,3})[.,](\d)$/.exec(s) || /^(\d{1,3})[.,]([6-9]\d|\d{3,})$/.exec(s); if (m) return Number(m[1] + "." + m[2]) * 60 || null;
    if (/^\d{3,6}$/.test(s)) s = s.length < 5 ? s.replace(/(\d\d)$/, ":$1") : s.replace(/(\d\d)(\d\d)$/, ":$1:$2"); // the number pad has no colon
    m = /^(\d{1,3})(?:[:., ]+(\d{1,2}))?(?:[:., ]+(\d{1,2}))?$/.exec(s);
    return !m || Number(m[2] || 0) > 59 || Number(m[3] || 0) > 59 ? null : Number(m[1]) * 60 + Number(m[2] || 0) + Number(m[3] || 0) / 60 || null;
  }
  // After a 5K or 10K "29:30", "2930" and "30" are minutes and seconds, "1:02:30" and "1:05" have an hour in front. The pace decides which one it is (3.5 to 25 minutes a mile).
  // "105 min" and "105 minutes" are 105 minutes at every distance (until Dec 30 2026 they were read as 1:05), and a bare "90" after a half marathon or "270" after a marathon,
  // which make no sense as hours, are minutes too. "210" stays 2:10, as the line over the box says.
  function timeFor(s, miles) {
    var t = String(s || "").trim().toLowerCase(), u = /^(\d{2,3})\s*(?:minutes?|mins?|m)\.?$/.exec(t); if (u) return Number(u[1]) || null;
    var v = minutes(s), n = /^\d{2,3}$/.test(t) ? Number(t) : 0; if (n && miles >= 13 && (!v || v / miles > 45) && n / miles >= 4.5 && n / miles <= 25) return n;
    if (!v || miles >= 13) return v; var ok = function (x) { return x / miles >= 3.5 && x / miles <= 25; };
    return ok(v / 60) ? v / 60 : ok(v) ? v : v / 60;
  }
  function ms(min) { var t = Math.round(min * 60), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), x = ("0" + t % 60).slice(-2); return h ? h + ":" + ("0" + m).slice(-2) + ":" + x : m + ":" + x; }
  function clock(miles, min) { return miles < 13 ? ms(min) : hm(min); } // a 5K in minutes and seconds, everything longer in hours and minutes
  function csv(t) { // our own file: quotes only around fields with a comma
    var rows = [], row = [], f = "", q = false;
    for (var i = 0; i < t.length; i++) { var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; } else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; } else if (c !== "\r") f += c; }
    if (f || row.length) { row.push(f); rows.push(row); }
    var h = rows.shift(); return rows.filter(function (r) { return r.length === h.length; }).map(function (r) { var o = {}; h.forEach(function (k, j) { o[k] = r[j]; }); return o; });
  }
  function races(t) {
    return csv(t).map(function (o) { return { slug: (/\/races\/([a-z0-9-]+)\//.exec(o.guide) || [])[1], name: o.race, state: o.state, miles: Number(o.distance_mi), ft: o.climb_ft ? Number(o.climb_ft) : null, limit: o.time_limit_hours ? Number(o.time_limit_hours) * 60 : null, date: o.race_date, soon: o.race_date_status === "expected", entry: o.entry_status || "", how: o.entry_type || "", opens: o.entry_opens || "", closes: o.entry_closes || "", rate: o.finish_rate_pct ? Math.round(Number(o.finish_rate_pct)) : null, year: o.finish_rate_year }; })
      .filter(function (r) { return r.slug && r.miles > 20 && r.miles <= 135; }).sort(function (a, b) { return a.name < b.name ? -1 : 1; });
  }
  function hm(min) { min = Math.round(min); return Math.floor(min / 60) + ":" + ("0" + min % 60).slice(-2); }
  function five(min) { return Math.round(min / 5) * 5; } // no estimate is good to the minute
  function words(min) { min = Math.round(min); var h = Math.floor(min / 60), m = min % 60; return (h ? h + " h" : "") + (h && m ? " " : "") + (m || !h ? m + " min" : ""); }
  // Against the race's time limit, in one sentence. The caller turns it into words on the page.
  function verdict(p, limit) { return !limit ? "" : p.hard <= limit ? "safe" : p.plan <= limit ? "likely" : p.good <= limit ? "only-good" : "out"; }
  var KIND = [["50K to 40 miles", 0, 45, "races from 50K to 40 miles"], ["50 miles", 45, 58, "50-mile races"], ["100K", 58, 75, "100K races"], ["100 miles", 75, 136, "100-mile races"]];
  function kind(miles) { for (var i = 0; i < KIND.length; i++) if (miles > KIND[i][1] && miles <= KIND[i][2]) return i; return -1; }
  // Every race still to come where we know climb and limit, judged by this result. fits = the plan time is inside the limit. Soonest first, no date last. Badwater (135 miles) can be picked above, but it is no "100-mile race".
  function judged(known, list, now) {
    var from = new Date(now + 12096e5).toISOString().slice(0, 10); // two weeks from now: nobody picks a race for next Saturday
    return list.filter(function (r) { return r.miles <= 110 && r.ft != null && r.limit && (!r.date || r.date >= from); }).map(function (r) {
      var p = predict(known, r), q = { good: five(p.good), plan: five(p.plan), hard: five(p.hard) }, v = verdict(q, r.limit);
      return { r: r, p: q, v: v, fits: v === "safe" || v === "likely", kind: kind(r.miles), e: entry(r, now) };
    }).sort(function (a, b) { return (a.r.date || "9") < (b.r.date || "9") ? -1 : (a.r.date || "9") > (b.r.date || "9") ? 1 : a.r.name < b.r.name ? -1 : 1; });
  }
  // Can you still get in? From the entry columns of our data file (Dec 31 2026: 2 of the first 3 races shown to a 4:30 marathoner were full). Dates are compared with the reader's own day,
  // so a race that opens January 1 changes by itself. sure: false = its opening day has passed but nobody has looked since (first come, first served can fill in hours), so it is not counted as "still takes entries". g: 0 = you can enter or apply, 1 = opens later, 2 = we don't know, 3 = full or over. No columns in the file = the list as before.
  function entry(r, now) {
    if (!r.entry) return { g: 2, say: "" };
    var n = new Date(now), pad = function (x) { return ("0" + x).slice(-2); }, today = n.getFullYear() + "-" + pad(n.getMonth() + 1) + "-" + pad(n.getDate());
    var d = function (x) { return new Date(x + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }); }, lot = r.how === "lottery", q = r.how === "qualifier" ? ", with a qualifying race" : "";
    if (r.entry === "full") return { g: 3, say: "Full when we last looked" };
    if (r.entry === "closed" || (r.closes && r.closes < today)) return { g: 3, say: lot ? "The lottery is over" : "Entry is closed" };
    if (r.entry === "open") return { g: 0, sure: true, say: lot ? "Lottery open" + (r.closes ? " until " + d(r.closes) : "") : "Entry open" + q };
    if (r.entry === "not_open" && r.opens) {
      if (r.opens > today) return { g: 1, say: (lot ? "Lottery opens " : "Entry opens ") + d(r.opens) + q };
      if (new Date(today) - new Date(r.opens) < 2592e6) return { g: 0, sure: lot || r.opens === today, say: (lot ? "Lottery" : "Entry") + (r.opens === today ? " opens today" : " opened " + d(r.opens)) + (lot && r.closes ? ", until " + d(r.closes) : "") + q };
    }
    return { g: 2, say: r.entry === "not_announced" ? "Entry date not out yet" : "" };
  }
  // When the chosen race is over its limit: how many races of the same length this result does fit. The same count as the list further down; nothing to say = "".
  // Dec 30 2026: "Only a good day makes it" (Leadville) was all that people from Instagram read. The 35 races that fit stood two phone screens lower.
  function goodNews(all, k) {
    var here = all.filter(function (x) { return x.kind === k; }), n = here.filter(function (x) { return x.fits; }).length; if (!n) return "";
    var get = here.filter(function (x) { return x.fits && x.e.sure; }).length;
    return "This result does fit " + n + " of the " + here.length + " " + KIND[k][3] + " on our list" + (get > 1 ? ", and " + get + " of them still take entries." : ".");
  }
  // The slowest marathon (flat road) or 50K (rolling trail) that puts the plan time 5 percent inside each 100-miler's limit, hardest limit first
  function asks(marathon, list) {
    var k = marathon ? { miles: 26.2, ft: 0 } : { miles: 31.1, ft: RISE.rolling * 31.1 };
    return list.filter(function (r) { return kind(r.miles) === 3 && r.miles <= 110 && r.ft != null && r.limit; }).map(function (r) { return { r: r, t: Math.floor(needed(k, r, r.limit * 0.95) / 5) * 5 }; }).sort(function (a, b) { return a.t - b.t || (a.r.name < b.r.name ? -1 : 1); });
  }
  // The ground we assume for a distance when the runner has said nothing: road up to the marathon, rolling trail beyond it
  function groundFor(miles) { return Number(miles) <= 26.3 ? "road" : "rolling"; }
  var API = { groundFor: groundFor, asks: asks, judged: judged, goodNews: goodNews, kind: kind, KIND: KIND, predict: predict, needed: needed, minutes: minutes, timeFor: timeFor, clock: clock, base: base, races: races, verdict: verdict, hm: hm, five: five, words: words, RISE: RISE, B: B, effort: effort };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }
  root.FinishTime = API;

  // ---- the page ----
  var $ = function (id) { return document.getElementById(id); }, LIST = [], LAST = null, OPEN = false, q = new URLSearchParams(location.search), HERE = null, counted = {};
  if (!$("ft-go")) return;
  document.head.appendChild(document.createElement("style")).textContent = "@media screen{.ft-nm{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}";
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ev(n, l) { if (counted[n]) return; counted[n] = 1; try { if (root.axEv) root.axEv(n, l); } catch (e) { /* not loaded */ } }
  function num(id) { var s = $(id).value.trim().replace(/,(?=\d{3}\b)/g, "").replace(",", "."); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null; }
  function show(id, on) { $(id).hidden = !on; }
  function sync() {
    show("ft-kmbox", $("ft-dist").value === "own"); show("ft-ftbox", $("ft-hill").value === "own");
    HERE = LIST.filter(function (r) { return r.slug === $("ft-race").value; })[0] || null;
    show("ft-own", $("ft-race").value === "own" || (HERE && HERE.ft == null)); show("ft-ownd", !HERE);
    $("ft-ownnote").textContent = HERE && HERE.ft == null ? "The race gives no climbing figure that we could check. Type one if you know it, or pick the closest." : "";
    show("ft-tftbox", $("ft-thill").value === "own"); hint();
  }
  // The line over the time box says how to type it for the distance that is picked
  function hint() {
    var d = $("ft-dist").value, m = d === "own" ? num("ft-miles") : Number(d), b = document.querySelector('label[for="ft-time"] small'), l = !m ? "" : m < 5 ? ["Minutes and seconds, like 29:30", "29:30"] : m < 13 ? ["Minutes and seconds, like 58:30", "58:30"] : m < 20 ? ["Hours and minutes, like 2:10", "2:10"] : m < 27 ? ["Hours and minutes, like 4:30", "4:30"] : ["Hours and minutes, like 6:45", "6:45"];
    if (l && b) { b.textContent = l[0]; $("ft-time").placeholder = l[1]; }
  }
  // How something was typed, never what was typed: the page promises that times are not stored.
  function how(v) { v = String(v || "").trim(); return !v ? "empty" : /^\d+$/.test(v) ? "digits" : /^\d+(:\d+)+$/.test(v) ? "colon" : /^\d+[.,]\d+$/.test(v) ? "point" : /[a-z]/i.test(v) ? "words" : "other"; }
  // Counts a press that got no answer: which box, which distance, how it was typed. Without it such a press looks the same as a dead button (Dec 30 2026).
  function no(id) {
    var l = "no:" + (id || "").replace("ft-", "") + ":" + (Number($("ft-dist").value) || "own") + ":" + how(id && $(id).value); if (counted[l]) return; counted[l] = 1;
    try { if (root.axEv) root.axEv("plan_finish_other", l); } catch (e) { /* not loaded */ }
  }
  // The reason stands right above the box it is about. At the end of the form it was below the edge of a phone screen: a tap seemed to do nothing (Dec 29 2026, one visitor pressed five times).
  function fail(id, t) {
    no(id); var m = $("ft-msg"), f = id && $(id); m.textContent = t; m.hidden = false; show("ft-out", false); if (!f) return;
    f.parentNode.insertBefore(m, f); m.style.margin = "6px 0 10px"; f.focus({ preventScroll: true }); m.scrollIntoView({ block: "center" });
  }
  // "30:00" with Marathon picked is a 5K time: the link in our Instagram profile opens this page with Marathon picked, and the film of January 2, 2027 asks for a 5K time.
  // So say which race the time does fit and let one tap set it. Paces from 5 to 20 minutes a mile, the two closest to 10.
  function other(miles) {
    var v = $("ft-time").value, fits = [3.1, 6.2, 13.1, 26.2, 31.1].filter(function (m) { return m !== miles; }).map(function (m) { return { m: m, pace: (timeFor(v, m) || 0) / m }; })
      .filter(function (x) { return x.pace >= 5 && x.pace <= 20; }).sort(function (a, b) { return Math.abs(a.pace - 10) - Math.abs(b.pace - 10); }).slice(0, 2);
    if (!fits.length) return false;
    fail("ft-time", "That time doesn't fit " + miles + " miles. Which race was it?"); var m = $("ft-msg"), row = document.createElement("span"); row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;margin:10px 0 4px";
    fits.forEach(function (x) {
      var b = document.createElement("button"), t = label({ miles: x.m }); b.type = "button"; b.className = "btn"; b.textContent = "It was a " + t;
      b.onclick = function () { ev("plan_finish_other", t); var s = $("ft-dist"); s.value = String(x.m); s.dispatchEvent(new Event("change", { bubbles: true })); $("ft-time").blur(); $("ft-go").click(); };
      row.appendChild(b);
    });
    m.appendChild(row); m.appendChild(document.createTextNode("Or type it like " + like() + ".")); m.scrollIntoView({ block: "center" }); return true;
  }
  function like() { var d = Number($("ft-dist").value) || num("ft-miles") || 50; return d < 5 ? "29:30 or just 2930" : d < 13 ? "58:30 or just 5830" : d <= 26.3 ? "4:30 or just 430" : "11:20 or just 1120"; }
  function read() {
    var miles = $("ft-dist").value === "own" ? num("ft-miles") : Number($("ft-dist").value), min = timeFor($("ft-time").value, miles || 50), hill = $("ft-hill").value;
    if (!miles || miles < 3 || miles > 135) return fail("ft-miles", "Type the distance of the race you ran, from 3 to 135 miles.");
    if (!min) return fail("ft-time", "Type your time in " + (miles < 13 ? "minutes and seconds" : "hours and minutes") + ", like " + like() + ".");
    if (min / miles < (miles < 13 ? 3.5 : 4.5) || min / miles > (miles < 13 ? 25 : 45)) return void (other(miles) || fail("ft-time", "We read that as " + clock(miles, min) + (miles < 13 ? "" : " (hours:minutes)") + ", which doesn't fit " + miles + " miles. Type it like " + like() + "."));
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
  function label(k) { return k.miles === 3.1 ? "5K" : k.miles === 6.2 ? "10K" : k.miles === 26.2 ? "marathon" : k.miles === 13.1 ? "half marathon" : k.miles === 31.1 ? "50K" : k.miles === 62.2 ? "100K" : k.miles + "-mile race"; }
  // The race can be changed inside the answer. On December 29, 2026 one visitor pressed "Work it out again" six times and another eight times: the race box stood
  // above the edge of the phone screen, and a press with nothing changed looked dead.
  var KEY = "", WAS = null;
  function picker(slug) {
    if (LIST.length < 20) return ""; var own = $("ft-race").querySelector('option[value="own"]'), h = $("ft-race").innerHTML; if (own && slug) h = h.replace(own.outerHTML, "");
    return '<select id="ft-pick" class="noprint" aria-label="Race. Pick another one to compare" style="margin:0 0 12px">' + h + "</select>";
  }
  function flash() {
    var t = $("ft-res").querySelector(".ft-t"); if (!t || !t.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    t.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 450, easing: "ease-out" });
  }
  function told(kind, r, v, k) { if (counted[kind]) return; counted[kind] = 1; try { if (root.axEv) root.axEv("plan_finish_done", (r.slug || "own") + ":" + (v || "nolimit") + ":" + kind + (short(k) ? ":" + label(k) : "")); } catch (e) { /* not loaded */ } }
  function run(quiet, picked) {
    var d = read(); if (!d) return; var k = d.known, r = d.race, raw = predict(k, r), p = { good: five(raw.good), plan: five(raw.plan), hard: five(raw.hard) }, v = verdict(p, r.limit), name = r.slug ? esc(r.name) : "your race", say = "", more = "";
    $("ft-msg").hidden = true;
    if (v === "safe") say = r.limit - p.hard < 15 ? "<b>A hard day only just fits.</b> It comes out right at the " + hm(r.limit) + " limit." : "<b>Even a hard day fits.</b> At " + hm(p.hard) + " you would still be " + words(r.limit - p.hard) + " inside the " + hm(r.limit) + " limit.";
    if (v === "likely") say = "<b>You make the limit on a normal day.</b> The plan time leaves " + words(r.limit - p.plan) + " before the " + hm(r.limit) + " limit. A hard day would miss it by " + words(p.hard - r.limit) + ".";
    if (v === "only-good") say = "<b>Only a good day makes it.</b> The plan time is " + words(p.plan - r.limit) + " over the " + hm(r.limit) + " limit.";
    if (v === "out") say = "<b>From this result the " + hm(r.limit) + " limit is out of reach for now.</b> Even a good day comes out " + words(p.good - r.limit) + " over it.";
    if (v && v !== "safe") { var want = r.limit * 0.95, need = Math.floor(needed(k, r, want)); if (short(k)) need = Math.floor(needed(k, r, want) * 12) / 12; if (need < k.min - (short(k) ? 0.1 : 1)) more = "To plan on a finish " + words(r.limit - want) + " inside the limit, you'd want a " + label(k) + " like that one in about <b>" + clock(k.miles, need) + "</b>. You ran " + clock(k.miles, k.min) + "."; else more = "Your " + label(k) + " time is good enough. What decides it now is staying out of trouble: stomach, feet and long stops."; }
    var notes = [];
    if (r.rate && r.rate < 90) notes.push("Being fast enough isn't all of it: " + r.rate + " percent of starters finished " + r.name + " in " + r.year + ".");
    if (short(k)) notes.push("A " + label(k) + " shows your speed. It says nothing about how long your legs, feet and stomach last, so read this as what your speed allows once you've trained for the distance. A half marathon or longer tells you more.");
    else if (raw.ratio > 2.6) notes.push("That's a long way from a " + label(k) + ", so the range is wide. A longer result would narrow it.");
    if (raw.ratio < 0.8) notes.push("Your race was harder than this one, so expect to be limited by leg speed, not by staying power.");
    if (r.guess) notes.push("We used " + Math.round(r.ft).toLocaleString("en-US") + " ft of climbing for this race.");
    var over = r.limit && p.plan > r.limit, goal = over ? five(r.limit * 0.97) : p.plan, link = r.slug ? "/races/planner/?race=" + r.slug + "&goal=" + hm(goal) + "&fade=20" : "/races/100-mile-pace-calculator/", weeks = r.date ? Math.floor((new Date(r.date + "T12:00:00") - new Date()) / 6048e5) : null;
    var key = [k.miles, k.ft, k.min, r.slug, r.miles, r.ft, r.limit].join("|"), same = key === KEY && !quiet && !$("ft-out").hidden, me = [k.miles, k.ft, k.min].join("|"), pick = picker(r.slug), note = "";
    if (key !== KEY) WAS = LAST && KEY ? { me: LAST.me, name: esc(LAST.r.name), slug: LAST.r.slug, plan: LAST.plan } : null; KEY = key;
    if (same) note = pick ? "<b>Same race and same time, so the answer stays the same.</b> Pick another race right above to compare, or change your time in the form." : "<b>Nothing changed, so the answer stays the same.</b> Change your time or the race in the form above.";
    else if (WAS && WAS.me === me && WAS.name !== name && WAS.slug && r.slug) note = "For comparison: " + WAS.name + ", plan for " + hm(WAS.plan) + ".";
    LAST = { k: k, r: r, v: v, me: me, plan: p.plan }; var all = judged(k, LIST, Date.now()), some = all.some(function (x) { return x.fits; }), good = over ? goodNews(all, kind(r.miles)) : "";
    $("ft-res").innerHTML = "<h2" + (pick && r.slug ? ' style="margin-bottom:10px"' : "") + ">" + (r.slug ? "Your likely finish at " + (pick ? '<span class="ft-nm">' + name + "</span>" : name) : "Your likely finish") + "</h2>" + pick + '<p class="note">' + r.miles + " miles, " + Math.round(r.ft).toLocaleString("en-US") + " ft of climbing" + (r.limit ? ", " + hm(r.limit) + " limit" : "") + ". From your " + clock(k.miles, k.min) + " " + label(k) + '.</p><div class="ft-t"><div><b>' + hm(p.good) + '</b>Good day</div><div class="on"><b>' + hm(p.plan) + "</b>Plan for this</div><div><b>" + hm(p.hard) + "</b>Hard day</div></div>" + (note ? '<p id="ft-same" class="note noprint" style="margin:-6px 0 14px">' + note + "</p>" : "") + bar(p, r.limit) + (say ? "<p>" + say + "</p>" : "") + (good ? '<p><a id="ft-good" href="#ft-fits"><b>' + good + "</b> See them.</a></p>" : "") + (more ? "<p>" + more + "</p>" : "") + appline(r, weeks) + notes.map(function (n) { return '<p class="note">' + esc(n) + "</p>"; }).join("") +
      '<div class="btnrow">' + (over && some ? '<a class="btn" href="#ft-fits">See the races that do fit</a>' : "") + '<a class="btn' + (over && some ? " alt" : "") + '" id="ft-next" href="' + link + '">' + (r.slug ? (over ? "See what a finish inside the limit takes" : "See the plan time at every aid station") : "Open the pace calculator") + "</a>" + (r.slug ? '<a class="btn alt" href="/races/' + r.slug + '/">Read the race guide</a>' : "") + "</div>";
    var phone = !/Android/i.test(navigator.userAgent);
    $("ft-train").textContent = v === "safe" || !v ? "The estimate counts on you being trained for the distance." : "Training is what moves that number.";
    $("ft-weeks").textContent = weeks != null && weeks > 3 && weeks < 80 ? r.name + " is " + weeks + " weeks away. " : "";
    show("ft-ios", phone); show("ft-android", !phone);
    var s = $("ft-pick"); if (s) { s.value = r.slug || "own"; s.addEventListener("change", function () { $("ft-race").value = this.value; sync(); run(true, true); }); }
    var g = $("ft-good"); if (g) g.addEventListener("click", function () { $("ft-kind").value = String(kind(r.miles)); $("ft-state").value = ""; states(); fits(); });
    faster(0); $("ft-kind").value = String(Math.max(0, kind(r.miles))); states(); OPEN = false; fits();
    show("ft-out", true); $("ft-go").textContent = "Work it out again";
    if (!$("ft-out").hidden && (picked || !quiet)) flash();
    if (picked) { told("pick", r, v, k); if ($("ft-pick")) $("ft-pick").focus({ preventScroll: true }); }
    if (same) told("same", r, v, k);
    if (!quiet) { ev("plan_finish_done", (r.slug || "own") + ":" + (v || "nolimit") + (short(k) ? ":" + label(k) : "")); $("ft-out").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); $("ft-res").focus({ preventScroll: true }); }
  }
  // The app inside the answer, on iPhone and iPad only: the card further down stands two phone screens below it and nobody got there (Dec 29 2026: 0 of 9 people).
  function appline(r, weeks) {
    if (!/iPhone|iPad/i.test(navigator.userAgent)) return "";
    return '<div class="noprint" style="margin:16px 0;padding:14px 0;border:1px solid #3f4830;border-width:1px 0"><p style="margin:0 0 10px">' + (r.slug && weeks != null && weeks > 3 && weeks < 80 ? "<b>" + esc(r.name) + " is " + weeks + " weeks away.</b> " : "<b>Want to train for it?</b> ") + 'Our iPhone app gives you a Readiness Score for your race and shows your first week of training. Both are free.</p><a class="btn alt" style="min-height:44px" href="https://apps.apple.com/us/app/100-mile-coach/id6773119878?pt=128939698&amp;ct=finish-top&amp;mt=8">See my score in the app</a></div>';
  }
  // "What if I ran that faster?" One sentence per button, the answer above stays as it is.
  var SAY = { safe: "Even a hard day fits.", likely: "You make the limit on a normal day.", "only-good": "Only a good day makes the limit.", out: "Still outside the limit." };
  function faster(pct) {
    var on = LAST && LAST.r.limit && LAST.v !== "safe"; show("ft-try", !!on); if (!on) return;
    $("ft-try").querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.dataset.pct) === pct && pct > 0)); });
    $("ft-tryk").textContent = "that " + label(LAST.k);
    if (!pct) { $("ft-trysay").textContent = "Pick one. It shows what that would mean for " + LAST.r.name + "."; return; }
    var k = { miles: LAST.k.miles, ft: LAST.k.ft, min: LAST.k.min * (1 - pct / 100) }, p = predict(k, LAST.r), q5 = { good: five(p.good), plan: five(p.plan), hard: five(p.hard) }, v = verdict(q5, LAST.r.limit);
    var n = judged(k, LIST, Date.now()).filter(function (x) { return x.kind === kind(LAST.r.miles); }), f = n.filter(function (x) { return x.fits; }).length;
    $("ft-trysay").innerHTML = "In <b>" + clock(k.miles, k.min) + "</b> you'd plan on <b>" + hm(q5.plan) + "</b> at " + esc(LAST.r.name) + ". " + SAY[v] + (n.length ? " " + f + " of " + n.length + " " + KIND[kind(LAST.r.miles)][3] + " would fit." : "");
  }
  function day(r) { return r.date ? (r.soon ? "expected " : "") + new Date(r.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "date not out yet"; }
  function states() {
    var k = Number($("ft-kind").value), was = $("ft-state").value, l = {}; LIST.forEach(function (r) { if (kind(r.miles) === k && r.state && r.ft != null && r.limit) l[r.state] = 1; });
    $("ft-state").innerHTML = '<option value="">Every state</option>' + Object.keys(l).sort().map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + "</option>"; }).join(""); $("ft-state").value = l[was] ? was : "";
  }
  function fits() {
    if (!LAST) return; var k = Number($("ft-kind").value), st = $("ft-state").value, all = judged(LAST.k, LIST, Date.now()); show("ft-fits", all.length > 0); if (!all.length) return;
    var here = all.filter(function (x) { return x.kind === k && (!st || x.r.state === st); }), yes = here.filter(function (x) { return x.fits; }).map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return a.x.e.g - b.x.e.g || a.i - b.i; }).map(function (o) { return o.x; }), get = yes.filter(function (x) { return x.e.g === 0; }).length, N = 6, what = KIND[k][3] + (st ? " in " + st : "");
    $("ft-fith").textContent = !here.length ? "No " + what + " in our list right now" : yes.length ? yes.length + " of " + here.length + " " + what + (yes.length === 1 ? " fits" : " fit") + " this result" : "None of the " + here.length + " " + what + " fits this result yet";
    var low = -1; if (!yes.length) for (var i = k - 1; i >= 0; i--) if (all.some(function (x) { return x.kind === i && x.fits; })) { low = i; break; }
    $("ft-fitp").textContent = yes.length ? "Your plan time is inside the limit. " + (get ? "The ones that still take entries come first, soonest race on top. A spot can go any day: each guide says how to get in." : "Soonest first. A spot can be gone or need a lottery: each guide says how to get in.") : low >= 0 ? "Pick " + KIND[low][0] + " above to see races that do." : "A longer or faster result opens more of them.";
    $("ft-list").innerHTML = yes.map(function (x, i) {
      return '<li' + (i >= N && !OPEN ? " hidden" : "") + '><a href="/races/' + x.r.slug + '/"><span class="n">' + esc(x.r.name) + "</span><span>" + esc([x.r.state, day(x.r), x.r.ft.toLocaleString("en-US") + " ft of climbing"].filter(Boolean).join(", ")) + "</span>" + (x.e.say ? '<span style="color:' + (x.e.g === 0 ? "#b5dd4a" : x.e.g === 3 ? "#f0b45a" : "inherit") + '">' + esc(x.e.say) + "</span>" : "") + '<span class="p">Plan for ' + hm(x.p.plan) + ", limit " + hm(x.r.limit) + (x.v === "safe" ? ". Even a hard day fits." : ". A hard day would miss it.") + "</span></a></li>";
    }).join("");
    show("ft-more", !OPEN && yes.length > N);
  }
  $("ft-kind").addEventListener("change", function () { OPEN = false; states(); fits(); }); $("ft-state").addEventListener("change", function () { OPEN = false; fits(); });
  $("ft-more").addEventListener("click", function () { OPEN = true; fits(); var a = $("ft-list").querySelectorAll("a")[6]; if (a) a.focus(); });
  $("ft-try").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) faster(Number(b.dataset.pct)); });
  // The other way round: what each 100-miler asks for (asks() above).
  // ?from=marathon (the film "What's your MARATHON time?", Jan 7 2027) opens with a marathon picked in the form and in this table.
  function table() {
    var mar = $("ft-askk").value === "26.2", rows = asks(mar, LIST);
    if (rows.length < 20) return; show("ft-ask", true);
    $("ft-askh").textContent = "What " + (mar ? "marathon" : "50K") + " time does a 100-miler ask for?"; $("ft-askn").textContent = (mar ? "The slowest marathon on a flat road" : "The slowest 50K on rolling trail") + " that still puts your plan time inside each race's limit, with 5 percent to spare. The hardest limits come first. It's our estimate, not a rule of the races." + (mar ? " A marathon says little about your stomach, your feet and a night without sleep, so a 50K or 50-mile result tells you more." : ""); $("ft-askc").textContent = mar ? "Marathon" : "50K";
    $("ft-askrows").innerHTML = rows.map(function (x) { return '<tr><td><a href="/races/' + x.r.slug + '/">' + esc(x.r.name) + '</a></td><td class="num">' + hm(x.t) + '</td><td class="num">' + hm(x.r.limit) + '</td><td class="num">' + x.r.ft.toLocaleString("en-US") + "</td></tr>"; }).join("");
  }
  function fill() {
    var s = $("ft-race"), want = q.get("race") || "", h = '<option value="own">Another race</option>';
    [["50K to 40 miles", 0, 45], ["50 miles", 45, 58], ["100K", 58, 75], ["100 miles", 75, 136]].forEach(function (g) { h += '<optgroup label="' + g[0] + '">' + LIST.filter(function (r) { return r.miles > g[1] && r.miles <= g[2]; }).map(function (r) { return '<option value="' + r.slug + '">' + esc(r.name) + "</option>"; }).join("") + "</optgroup>"; });
    s.innerHTML = h; s.value = LIST.some(function (r) { return r.slug === want; }) ? want : q.get("from") === "5k" && !want && LIST.some(function (r) { return r.slug === "tunnel-hill-100"; }) ? "tunnel-hill-100" : LIST.some(function (r) { return r.slug === "leadville-100"; }) && !want ? "leadville-100" : "own";
    if (want && s.value === "own") $("ft-ownnote").textContent = ""; sync();
  }
  if (q.get("from") === "5k") { $("ft-dist").value = "3.1"; $("ft-hill").value = "road"; } // the film about 5K times, January 2027: opens on the race it starts with, unless the link names another one
  if (q.get("from") === "half") { $("ft-dist").value = "13.1"; $("ft-hill").value = "road"; $("ft-time").placeholder = "2:10"; } // the film about half marathon times, January 2027
  if (q.get("from") === "marathon") { $("ft-dist").value = "26.2"; $("ft-hill").value = "road"; $("ft-time").placeholder = "4:10"; $("ft-askk").value = "26.2"; }
  $("ft-askk").addEventListener("change", table);
  // Most marathons and half marathons are run on roads. With "Rolling trail" left in place a 4:30 road marathon gave Leadville 28:25 instead of 32:30, and "you make the limit" (Dec 26 2026).
  // So the distance picks the ground, until the runner picks one. This listener has to stand before the next one, which works out the answer again.
  var HILLSET = false;
  $("ft-hill").addEventListener("change", function () { HILLSET = true; }); $("ft-miles").addEventListener("input", hint);
  $("ft-dist").addEventListener("change", function () { var d = this.value; if (!HILLSET && d !== "own") $("ft-hill").value = groundFor(d); });
  ["ft-dist", "ft-hill", "ft-race", "ft-thill"].forEach(function (id) { $(id).addEventListener("change", function () { sync(); if (!$("ft-out").hidden) run(true); }); });
  $("ft-form").addEventListener("submit", function (e) { e.preventDefault(); run(); });
  fetch("/races/data/ultra-race-data-2027.csv").then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { LIST = races(t); if (LIST.length < 20) throw 0; fill(); table(); }).catch(function () { LIST = []; fill(); });
})(this);
