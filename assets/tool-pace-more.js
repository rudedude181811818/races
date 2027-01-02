// Pace calculator, all our other races (builder, Dec 26 2026). The page starts with the 22 hand-checked races of tool-race-data.js and works without this file.
// This adds every race of the planner page (script id "pl-data", 30 to 250 miles, with a start time we know) to the same list, with its stations, cutoffs and limit.
// Times are read by the planner's own maths (pace.js), so both tools say the same. No answer from the server = the list stays as it was.
// PACE_MORE.convert is used by the tests.
var PACE_MORE = (function () {
  "use strict";
  var OLD = { ws: "western-states-100", hr: "hardrock-100", bear: "bear-100", was: "wasatch-100", sup: "superior-100", big: "bighorn-100", lead: "leadville-100", jav: "javelina-jundred", ver: "vermont-100", eas: "eastern-states-100", ac: "angeles-crest-100-mile-endurance-run-ac100", hl: "high-lonesome-100", lh: "lean-horse-100", rr: "rocky-raccoon-100", sf: "salt-flats-100", hen: "hennepin-hundred", mmt: "massanutten-mountain-trails-100-mile-run-mmt-100", moh: "mohican-100", rdl: "rio-del-lago-100", trt: "tahoe-rim-trail-100", ums: "umstead-100", zum: "zumbro-100", scout: "scout-mountain-ultras-100-mile" };
  var two = function (n) { return (n < 10 ? "0" : "") + n; };
  var stamp = function (min) { return Math.floor(min / 1440) + " " + two(Math.floor(min % 1440 / 60)) + ":" + two(Math.round(min % 60)); };
  // One planner race as the calculator wants it: {n, d, s, l, a: [[name, mile, "day hh:mm" or 0]]}. null = leave it to the planner page.
  function convert(D) {
    var P = window.RacePace;
    if (!P || !D || !D.name || !(D.distance >= 30 && D.distance <= 250) || !/^\d{4}-\d\d-\d\d$/.test(D.date || "") || !Array.isArray(D.aids)) return null;
    var st = P.start(D); if (st.at == null) return null; // no start time, or only a list of waves
    if (D.shift && D.shift.by > 0) return null;                                          // clocks go forward during the race: the planner explains it
    var p = P.plan(D, { goal: (D.limit || 30) * 60, fade: 20 }), rows = p.rows.slice(), last = rows[rows.length - 1], d = p.length;
    var end = last && last.mile >= d - 0.01 ? rows.pop() : null, seen = 0;
    var a = rows.filter(function (r) { return r.mile > seen && r.mile < d && (seen = r.mile); }).map(function (r) { return [r.name, r.mile, r.by == null || r.by < 0 ? 0 : stamp(st.at + r.by)]; });
    var limit = end && end.by != null ? end.by / 60 : D.limit || 0;
    return { n: D.name, d: d, s: D.date + "T" + P.hhmm(st.at), l: Math.round(limit * 100) / 100, a: a, z: D.shift && D.shift.at > st.at ? D.shift.at : 0, notes: P.notes(D, p, false).filter(function (t) { return !/^The clocks go/.test(t); }) // said under the race box already
      .map(function (t) { return /^This race starts in waves/.test(t) ? "This race starts in waves. These times are for the " + P.clock(st.at) + " start. To type your own start time, use the race planner." : /^A dash means/.test(t) ? "“None listed” means we have no cutoff for that stop. It may still have one." : t; }) };
  }
  return { OLD: OLD, convert: convert };
})();
(function () {
  "use strict";
  var asked = new URLSearchParams(location.search).get("race") || ""; // read before the calculator writes its own address
  function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.text(); }); }
  var page = get("/races/planner/").then(function (h) { var a = h.indexOf('id="pl-data"'); if (a < 0) throw 0; a = h.indexOf(">", a) + 1; return JSON.parse(h.slice(a, h.indexOf("<\/script>", a))); });
  var maths = window.RacePace ? 1 : new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "/races/assets/pace.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  var ready = document.readyState === "loading" ? new Promise(function (ok) { document.addEventListener("DOMContentLoaded", ok); }) : 1;
  Promise.all([page, maths, ready]).then(function (x) {
    var sel = document.getElementById("race"), have = {}, groups = [["More 100-milers", 90, 130, []], ["50K to 100K", 30, 90, []], ["Longer than 130 miles", 130, 251, []]], key = {};
    Object.keys(PACE_MORE.OLD).forEach(function (k) { if (RACES[k]) { have[PACE_MORE.OLD[k]] = k; } });
    Object.keys(x[0]).forEach(function (slug) {
      if (have[slug] || RACES[slug]) return;
      var R; try { R = PACE_MORE.convert(x[0][slug]); } catch (e) { R = null; }
      if (!R) return;
      RACES[slug] = R; groups.forEach(function (g) { if (R.d >= g[1] && R.d < g[2]) g[3].push(slug); });
    });
    groups.forEach(function (g) {
      if (!g[3].length) return;
      var o = document.createElement("optgroup"); o.label = g[0];
      g[3].sort(function (a, b) { return RACES[a].n.localeCompare(RACES[b].n); }).forEach(function (s) { var e = document.createElement("option"); e.value = s; e.textContent = RACES[s].n; o.appendChild(e); });
      sel.appendChild(o);
    });
    var note = document.createElement("div"); note.id = "rmore"; note.className = "note"; note.style.margin = "6px 0 0"; note.hidden = true; note.setAttribute("role", "status");
    document.getElementById("sum").insertAdjacentElement("afterend", note);
    // The first races are all about 100 miles, so one goal fits them. From a 100-miler to a 50K it does not: then start from 93% of the limit, like the planner.
    function fit(linked) {
      var R = RACES[sel.value], g = document.getElementById("goal"), v = parseFloat(g.value), l = R && R.l, best = l ? Math.floor(l * 0.93) : R ? Math.round(R.d * 0.3) : 30;
      if (R ? v > (l || R.d * 0.6) || v < (l || best) * 0.5 || (R.notes && l && v >= l && !linked) : v < 10 || v > 60) g.value = best;
      document.getElementById("fade").dispatchEvent(new Event("change")); // draws the table again
    }
    var linked = false; // true while a shared link opens: keep its goal
    function tell() {
      fit(linked);
      var R = RACES[sel.value]; note.hidden = !(R && R.notes); note.textContent = "";
      if (note.hidden) return;
      R.notes.forEach(function (t) { var p = document.createElement("p"); p.style.margin = "6px 0 0"; p.textContent = t; note.appendChild(p); });
      var l = document.createElement("a"); l.href = "/races/" + sel.value + "/"; l.textContent = "Open the " + R.n + " guide"; var q = document.createElement("p"); q.className = "noprint"; q.style.margin = "6px 0 0"; q.appendChild(l); q.appendChild(document.createTextNode(" · ")); var w = document.createElement("a"); w.href = "/races/planner/"; w.textContent = "Race planner"; q.appendChild(w); note.appendChild(q);
    }
    sel.addEventListener("change", tell);
    // A link to one of these races, or the guide's name for one of the first 22
    var want = have[asked] || (RACES[asked] ? asked : "");
    if (want && sel.value === "any") { sel.value = want; linked = true; sel.dispatchEvent(new Event("change")); linked = false; }
  }).catch(function () { /* the list stays as it was */ });
})();
// On a phone the cutoff column, the one that decides the race, sat outside the screen. Races with cutoffs show it third there; paper and wide screens stay as they were.
(function () {
  "use strict";
  var css = document.createElement("style");
  css.textContent = "@media screen and (max-width:560px){#tbl.cutfirst tr{display:grid;grid-template-columns:104px 88px 124px 92px 132px;width:540px}#tbl.cutfirst th:nth-child(3),#tbl.cutfirst td:nth-child(3){order:4}#tbl.cutfirst th:nth-child(4),#tbl.cutfirst td:nth-child(4){order:5}#tbl.cutfirst th:nth-child(5),#tbl.cutfirst td:nth-child(5){order:3}#tbl.cutfirst th,#tbl.cutfirst td{overflow-wrap:anywhere;padding-left:10px;padding-right:6px}}";
  document.head.appendChild(css);
  function look() { var t = document.getElementById("tbl"); if (t) t.classList.toggle("cutfirst", /Cutoff/.test(t.tBodies[0].textContent)); return t; }
  function start() { var t = look(); if (t && window.MutationObserver) new MutationObserver(look).observe(t.tBodies[0], { childList: true }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
