// Finish and cutoff planner page (planner.mjs). Reads the races written into the page; no requests.
(function () {
  var P = window.RacePace, el = function (id) { return document.getElementById("pl-" + id); };
  var RACES = JSON.parse(el("data").textContent), crew = {}, q = new URLSearchParams(location.search), BASE = location.pathname.replace(/planner\/.*$/, "");
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function setTime(min) { el("h").value = min == null ? "" : Math.floor(min / 60); el("m").value = min == null ? "" : ("0" + min % 60).slice(-2); }
  function race() { return Object.prototype.hasOwnProperty.call(RACES, el("race").value) ? RACES[el("race").value] : null; }
  function goal() { return P.goal(el("h").value.trim() + ":" + (el("m").value.trim() || "0")); }
  function clock(v) { var m = /^(\d\d):(\d\d)/.exec(v || ""); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null; }

  // A new race brings its own start time, a goal inside its limit and the crew stops its station names mention.
  function pick() {
    var D = race(); crew = {}; if (!D) return;
    var s = P.start(D).at; el("start").value = s == null ? "" : P.hhmm(s);
    setTime(P.startGoal(D)); el("fade").value = D.distance >= 40 ? "20" : "10";
    D.aids.forEach(function (a, i) { if (/\bcrew\b/i.test(a.name) && !/\bno crew\b/i.test(a.name)) crew[i] = true; });
  }
  function draw() {
    var D = race(), g = goal(), out = el("out"); out.hidden = !D; if (!D) return keep();
    el("title").textContent = D.name;
    el("sub").innerHTML = esc([D.day, D.distance + " miles", D.limit ? D.limit + "-hour limit" : ""].filter(Boolean).join(" · ")) + ' · <a href="' + BASE + esc(el("race").value) + '/">Race guide</a>';
    if (el("week")) el("week").href = BASE + "first-week/?race=" + encodeURIComponent(el("race").value) + "&from=planner" + (g ? "&goal=" + P.dur(g) : "");
    el("print").disabled = g == null;
    var fade = Number(el("fade").value), p = P.plan(D, { goal: g || 600, fade: fade, start: clock(el("start").value) }), notes = P.notes(D, p, true), clocks = p.start != null, any = Object.keys(crew).length > 0;
    el("notes").hidden = !notes.length; el("notes").innerHTML = "<ul>" + notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>"; // the warnings don't wait for a goal
    if (g == null) { el("say").textContent = "Type a goal finish time to see your plan."; el("table").innerHTML = ""; el("head").innerHTML = ""; return keep(); }
    el("say").textContent = P.verdict(p);
    el("table").innerHTML = "<caption class=\"note\" style=\"text-align:left;padding:0 0 8px\">" + (clocks ? "Arrival is the time of day, with your race time under it." : "Arrival is your race time.") + '' + (p.rows[0].mark ? "" : '<span class="noprint"> Tick the stops where your crew will be.</span>') + "</caption>" +
      '<thead><tr class="head"><th scope="col">Stop</th><th scope="col">Arrive</th><th scope="col">Ahead of cutoff</th>' + (p.rows[0].mark ? "" : '<th scope="col" class="c noprint">Crew</th>') + '<th scope="col" class="paper">Bring and notes</th></tr></thead><tbody>' +
      p.rows.map(function (r) {
        var a = P.ahead(r), on = !!crew[r.i];
        return "<tr" + (on || p.rows[0].mark ? ' class="' + (on ? "crew" : "mark") + '"' : "") + '><th scope="row">' + esc(r.name) + (r.mark ? "" : "<small>mile " + r.mile + "</small>") + "</th><td><b>" + (clocks ? r.clock + "</b><small>" + P.dur(r.elapsed) + " in</small>" : P.dur(r.elapsed) + "</b>") + "</td><td>" +
          (a ? '<b class="' + a.cls + '">' + a.text + "</b>" : r.cutoff ? "" : '<span aria-label="no cutoff on file">—</span>') + (r.cutoff ? "<small>" + (a ? "cutoff " : "") + esc(r.cutoff) + "</small>" : "") + "</td>" + (p.rows[0].mark ? "" : '<td class="c noprint"><label><input type="checkbox" data-i="' + r.i + '"' + (on ? " checked" : "") + ' aria-label="Crew at ' + esc(r.name) + ", mile " + r.mile + '"></label></td>') + '<td class="paper write">' + (on ? "<b>CREW</b>" : "") + "</td></tr>";
      }).join("") + "</tbody>";
    var who = el("name").value.trim();
    el("head").innerHTML = "<h2>" + esc(D.name) + " crew sheet</h2><p>" + [who ? "<b>Runner: " + esc(who) + "</b>" : "", esc(D.day), clocks ? "Start " + P.clock(p.start, p.dow) : "Start time not known", "Goal " + P.dur(g), fade ? "second half " + fade + "% longer" : "even pace"].filter(Boolean).join(" · ") + "</p>";
    el("only").disabled = !any; el("table").className = any && el("only").checked ? "crewonly" : "";
    keep();
  }
  // Everything but the name goes in the address, so the plan can be saved or sent.
  function keep() {
    var u = new URLSearchParams(), g = goal(), ticks = Object.keys(crew);
    if (race()) { u.set("race", el("race").value); if (g) u.set("goal", P.dur(g)); u.set("fade", el("fade").value); if (el("start").value) u.set("start", el("start").value); u.set("crew", ticks.join(".")); }
    try { history.replaceState(null, "", location.pathname + (race() ? "?" + u : "") + location.hash); } catch (e) { /* a saved copy of the page has no address to change */ }
  }

  if (Object.prototype.hasOwnProperty.call(RACES, q.get("race") || "")) {
    el("race").value = q.get("race"); pick();
    if (P.goal(q.get("goal"))) setTime(P.goal(q.get("goal")));
    if (P.fades.some(function (f) { return String(f[0]) === q.get("fade"); })) el("fade").value = q.get("fade");
    if (clock(q.get("start")) != null) el("start").value = q.get("start");
    if (q.has("crew")) { crew = {}; q.get("crew").split(".").forEach(function (i) { if (/^\d{1,3}$/.test(i)) crew[i] = true; }); }
  } else { el("race").value = ""; }
  el("race").addEventListener("change", function () { pick(); draw(); });
  ["h", "m", "start", "name"].forEach(function (id) { el(id).addEventListener("input", draw); });
  ["fade", "only"].forEach(function (id) { el(id).addEventListener("change", draw); });
  el("form").addEventListener("submit", function (e) { e.preventDefault(); draw(); });
  el("table").addEventListener("change", function (e) {
    var i = e.target.getAttribute("data-i"); if (i == null) return;
    if (e.target.checked) crew[i] = true; else delete crew[i];
    draw(); el("table").querySelector('[data-i="' + i + '"]').focus(); // the table was drawn again: stay on the same box
  });
  el("print").addEventListener("click", function () { window.print(); });
  draw();
})();
