// "Your first two weeks" on a race guide (planoffer.mjs). Everything is worked out here by assets/planmaker.js; no request leaves the page.
(function () {
  var box = document.getElementById("yp-data"); if (!box) return;
  var D = JSON.parse(box.textContent), F = window.FirstWeek, M = window.PlanMaker, P = window.RacePace, el = function (id) { return document.getElementById("yp-" + id); }, goalBox = document.getElementById("goal"), start = el("out").innerHTML, told = {};
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function today() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())).toISOString().slice(0, 10); }
  function number(id) { var s = el(id).value.trim().replace(",", "."); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null; }
  function tell(what, more) { if (told[what]) return; told[what] = 1; if (window.axEv) window.axEv(what, D.slug + ":" + more); } // counted once per visit
  function shortDate(iso) { return F.nice(iso).replace(/, \d+$/, "").replace(/^(\w{3})\w*/, "$1"); }
  function week(w) {
    return '<div class="week"><h3>Week ' + w.n + ", from " + F.nice(w.start) + ' <span class="pill">' + esc(w.phase) + '</span></h3><p class="note">' + esc(w.focus) + " · " + w.miles + " miles" + (w.vert_ft ? " · " + M.comma(w.vert_ft) + " ft climbing" : "") + " · about " + w.hours + " hours</p><ol>" +
      w.days.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + "</ol></div>";
  }
  function table(p) {
    return '<details><summary>Every later week in numbers</summary><table><thead><tr><th>Week</th><th>Part</th><th class="n">Miles</th><th class="n">Long run</th><th class="n">Climb, ft</th></tr></thead><tbody>' + p.weeks.slice(2).map(function (w) {
      return '<tr><th scope="row">' + w.n + "<small>" + shortDate(w.start) + "</small></th><td>" + esc(w.phase) + '</td><td class="n">' + w.miles + '</td><td class="n">' + (w.long || "-") + '</td><td class="n">' + (w.vert_ft ? M.comma(w.vert_ft) : "-") + "</td></tr>"; }).join("") + "</tbody></table></details>";
  }
  function no(p, miles) { // the reasons we don't sell this plan, in words
    var name = esc(D.race.name), other = D.later ? '<p><a href="' + esc(D.later) + "&miles=" + miles + '">Races you have time for, and a free week at your level</a></p>' : "";
    return '<div class="yp-say no">' + ({
      soon: "<p><b>That is too soon for this race.</b></p><p>From " + miles + " miles a week, plan on about " + p.need + " weeks for " + name + ". A plan that got you there faster would be more likely to hurt you, so we don't sell you one.</p>" + other,
      late: "<p><b>It is too late to train for this one.</b></p><p>With less than 4 weeks left, more miles make you tired, not fitter.</p>" + other,
      hurt: "<p><b>Get that looked at first.</b></p><p>Don't start a training plan on an injury. See a doctor or physical therapist, and come back when you can run easy without pain.</p>",
      few: "<p><b>Build a base first.</b></p><p>Run or walk three or four times a week until you run about " + F.size(D.race.distance).ready + " miles a week.</p>" + other,
      base: "<p><b>Build a base first.</b></p><p>Our plan covers the last " + p.weeks.length + " weeks and starts from what you run now. From " + miles + " miles a week it would only reach about " + p.peak.miles + " miles a week, with a longest run of " + p.peak.long + ". That is not enough to run " + name + " safely, so we don't sell it to you. " + (miles < p.peak.ready ? "Come back when you run about " + p.peak.ready + " miles a week, or pick a shorter race." : "Pick a shorter race, or a later one and build up your long run first.") + "</p>" + other,
      young: "<p><b>We don't make plans for runners under 18.</b></p><p>Growing bodies need a coach who can watch them. Ask your school or club coach, a parent and your doctor, and check the race's age limit.</p>",
      goal: "<p><b>Your goal is over the race's " + D.race.limit + "-hour limit.</b></p><p>Set a goal under it in the calculator above to see your weeks.</p>"
    }[p.why] || "<p>We can't make a plan for this race right now.</p>") + "</div>";
  }
  function buy(p) {
    var n = p.weeks.length, url = D.link + (D.link.indexOf("?") < 0 ? "?" : "&") + "client_reference_id=" + encodeURIComponent(M.toRef(D.slug, p.runner, n));
    return '<div class="card best" id="yp-buy"><h3>The other ' + (n - 2) + " weeks, day by day</h3><div class=\"price\">" + esc(D.price) + "</div><ul><li>These same two weeks, then weeks 3 to " + n + " written out like them, up to " + p.peak.miles + " miles a week and a longest run of " + p.peak.long + " miles</li>" +
      "<li>Missed a week or feeling strong? Put in new numbers and it is made again from that day, as often as you want</li><li>A calendar file for your phone, and a print version</li>" +
      "<li>The Race Day Kit: pacing by aid station, food and drink, drop bags, gear, crew and night notes" + (D.kit ? " (" + esc(D.kit) + " on its own)" : "") + "</li>" + (D.bonus ? "<li>" + esc(D.bonus) + "</li>" : "") + "</ul>" +
      '<a class="btn" data-ax-buy="plan" rel="nofollow" href="' + esc(url) + '">Get all ' + n + ' weeks</a><p class="note">You pay once. If you don\'t like it, email us within 30 days for a full refund. The two weeks above are free to keep.</p></div>';
  }
  function draw() {
    var miles = number("miles"), goal = P.goal(goalBox && goalBox.value), hint = "";
    if (miles == null) hint = el("miles").value.trim() ? "Type your weekly miles as a number, like 25." : ""; else if (miles > 150) hint = "That is over 150 miles a week. Check the number.";
    if (goal && goal / D.race.distance < 4.5) goal = null;
    if (el("hint").textContent !== hint) el("hint").textContent = hint;
    if (miles == null || miles > 150) { if (el("out").innerHTML !== start) el("out").innerHTML = start; return; }
    var p = M.make(D.race, { miles: miles, longest: number("long"), days: el("days").value || null, age: number("age"), hills: el("hills").value, hurt: el("hurt").checked ? 1 : 0, goal: goal }, { today: today() });
    tell("plan_sample", p.why || p.status);
    if (!p.ok || p.weeks.length < 4) { el("out").innerHTML = no(p, miles); return; }
    var away = Math.round((Date.parse(p.start) - Date.parse(today())) / 6048e5);
    el("out").innerHTML = '<div class="yp-say"><p><b>' + (p.status === "tight" ? "Short, but it can work." : "You have time.") + "</b> " + p.weeks.length + " weeks to " + esc(D.race.name) + (D.race.est ? " (expected date)" : "") + (goal ? ", for a finish in " + P.dur(goal) : "") + "." + (away > 3 ? " The plan starts on " + F.nice(p.start) + ". Until then, keep running what you run now." : "") + '</p><p class="note">Weeks 1 and 2 are free below. <a href="#yp-buy">All ' + p.weeks.length + " weeks are " + esc(D.price) + "</a>.</p></div>" +
      p.weeks.slice(0, 2).map(week).join("") + table(p) + "<details><summary>What this plan watches out for</summary><ul>" + p.notes.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></details>" + buy(p) + '<p class="note">General guidance, not medical advice. New to running or have a health condition? Ask a doctor first.</p>';
    if (window.IntersectionObserver && !told.plan_offer_seen) { var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { tell("plan_offer_seen", p.status); o.disconnect(); } }); o.observe(el("buy")); }
  }
  var q = new URLSearchParams(location.search), wait; // answers carried over from the free first week page
  [["miles", "miles"], ["long", "long"], ["days", "days"]].forEach(function (x) { if (/^\d{1,3}(\.\d)?$/.test(q.get(x[0]) || "")) el(x[1]).value = q.get(x[0]); });
  if (goalBox && /^\d{1,3}:\d{2}$/.test(q.get("goal") || "")) { goalBox.value = q.get("goal"); var c = document.getElementById("calc"); if (c) c.click(); }
  el("form").addEventListener("submit", function (e) { e.preventDefault(); draw(); });
  el("form").addEventListener("input", function () { clearTimeout(wait); wait = setTimeout(draw, 350); });
  if (goalBox) goalBox.addEventListener("change", draw);
  draw();
})();
