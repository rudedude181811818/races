// "Your first two weeks" on a race guide (planoffer.mjs). Everything is worked out here by assets/planmaker.js; no request leaves the page.
(function () {
  var box = document.getElementById("yp-data"); if (!box) return;
  var D = JSON.parse(box.textContent), F = window.FirstWeek, M = window.PlanMaker, V = window.PlanView, P = window.RacePace, el = function (id) { return document.getElementById("yp-" + id); }, goalBox = document.getElementById("goal"), start = el("out").innerHTML, told = {};
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function today() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())).toISOString().slice(0, 10); }
  function number(id) { var s = el(id).value.trim().replace(",", "."); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null; }
  function tell(what, more) { if (told[what]) return; told[what] = 1; if (window.axEv) window.axEv(what, D.slug + ":" + more); } // counted once per visit
  function km() { return el("unit").value === "km"; }
  function inMiles(n) { return n == null || !km() ? n : Math.round(n / 1.609344 * 10) / 10; } // everything is worked out in miles
  function shown(weeks) { return km() ? M.inKm(weeks) : weeks; }
  function words(t) { return km() ? M.textKm(t) : t; }
  function table(p) { return "<details><summary>Every later week in numbers</summary>" + V.glance(shown(p.weeks.slice(2))) + "</details>"; }
  function later(p) { // one whole week from the part you pay for, as it is in the plan
    var w = M.sample(p); return w ? '<h3 id="yp-later">One real week from later: week ' + w.n + " of " + p.weeks.length + '</h3><p class="note">Copied from your plan as it is. This is how every week looks when you buy it.</p>' + V.week(shown([w])[0]) : "";
  }
  function no(p, miles) { // the reasons we don't sell this plan, in words
    var name = esc(D.race.name), other = D.later ? '<p><a href="' + esc(D.later) + "&miles=" + miles + '">Races you have time for, and a free week at your level</a></p>' : "";
    return '<div class="yp-say no">' + words({
      soon: "<p><b>That is too soon for this race.</b></p><p>From " + miles + " miles a week, plan on about " + p.need + " weeks for " + name + ". A plan that got you there faster would be more likely to hurt you, so we don't sell you one.</p>" + other,
      late: "<p><b>It is too late to train for this one.</b></p><p>With less than 4 weeks left, more miles make you tired, not fitter.</p>" + other,
      hurt: "<p><b>Get that looked at first.</b></p><p>Don't start a training plan on an injury. See a doctor or physical therapist, and come back when you can run easy without pain.</p>",
      few: "<p><b>Build a base first.</b></p><p>Run or walk three or four times a week until you run about " + F.size(D.race.distance).ready + " miles a week.</p>" + other,
      base: "<p><b>Build a base first.</b></p><p>Our plan covers the last " + p.weeks.length + " weeks and starts from what you run now. From " + miles + " miles a week it would only reach about " + p.peak.miles + " miles a week, with a longest run of " + p.peak.long + ". That is not enough to run " + name + " safely, so we don't sell it to you. " + (miles < p.peak.ready ? "Come back when you run about " + p.peak.ready + " miles a week, or pick a shorter race." : "Pick a shorter race, or a later one and build up your long run first.") + "</p>" + other,
      young: "<p><b>We don't make plans for runners under 18.</b></p><p>Growing bodies need a coach who can watch them. Ask your school or club coach, a parent and your doctor, and check the race's age limit.</p>",
      other: "<p><b>Those two races don't fit together.</b></p><p>The first one is too close to " + name + ", or much longer than anything you have run lately. You would start tired or get hurt, so we don't sell a plan for both. Pick one of them, or a shorter first race at least 3 weeks earlier.</p>" + other,
      check: "<p><b>We stopped this plan.</b></p><p>Every plan is checked before anyone can buy it, and with these numbers yours did not pass. Look at your answers once more. If they are right, write to support@100milesupply.com and we will look at it by hand.</p>",
      goal: "<p><b>Your goal is over the race's " + D.race.limit + "-hour limit.</b></p><p>Set a goal under it in the calculator above to see your weeks.</p>"
    }[p.why] || "<p>We can't make a plan for this race right now.</p>") + "</div>";
  }
  function buy(p) {
    var n = p.weeks.length, url = D.link + (D.link.indexOf("?") < 0 ? "?" : "&") + "client_reference_id=" + encodeURIComponent(M.toRef(D.slug, p.runner, n));
    return '<div class="card best" id="yp-buy"><h3>The other ' + (n - 2) + " weeks, day by day</h3><div class=\"price\">" + esc(D.price) + "</div><ul><li>These same two weeks, then weeks 3 to " + n + " written out like them, " + words("up to " + p.peak.miles + " miles a week and a longest run of " + p.peak.long + " miles") + "</li>" +
      "<li>Missed a week or feeling strong? Put in new numbers and it is made again from that day, as often as you want</li><li>A calendar file for your phone, and a print version</li>" +
      "<li>The Race Day Kit: pacing by aid station, food and drink, drop bags, gear, crew and night notes" + (D.kit ? " (" + esc(D.kit) + " on its own)" : "") + "</li>" + (D.bonus ? "<li>" + esc(D.bonus) + "</li>" : "") + "</ul>" +
      '<a class="btn" data-ax-buy="plan" rel="nofollow" href="' + esc(url) + '">Get all ' + n + ' weeks</a><p class="note">You pay once. If you don\'t like it, email us within 30 days for a full refund. The two weeks above are free to keep.</p></div>';
  }
  function draw() {
    var miles = inMiles(number("miles")), goal = P.goal(goalBox && goalBox.value), hint = "", od = el("odate").value, other = Number(el("odist").value) || null, before = od && other ? Math.round((Date.parse(D.race.date) - Date.parse(od)) / 864e5) : null;
    document.querySelectorAll(".yp-u").forEach(function (x, i) { var w = km() ? "kilometres" : "miles"; x.textContent = i ? w : w.charAt(0).toUpperCase() + w.slice(1); });
    if (miles == null) hint = el("miles").value.trim() ? "Type your weekly miles as a number, like 25." : ""; else if (miles > 150) hint = "That is over " + words("150 miles") + " a week. Check the number.";
    if (!hint && miles != null && !od !== !other) hint = "For the other race, give both its date and its length."; else if (!hint && before != null && !(before > 0 && before <= 400)) { hint = "The other race has to be before " + D.race.name + "."; before = null; }
    if (goal && goal / D.race.distance < 4.5) goal = null;
    if (el("hint").textContent !== hint) el("hint").textContent = hint;
    if (miles == null || miles > 150) { if (el("out").innerHTML !== start) el("out").innerHTML = start; return; }
    var p = M.make(D.race, { miles: miles, longest: inMiles(number("long")), days: el("days").value || null, age: number("age"), hills: el("hills").value, hurt: el("hurt").value, goal: goal, before: before, other: before ? other : null, km: km() ? 1 : 0 }, { today: today() });
    tell("plan_sample", p.why || p.status);
    if (!p.ok || p.weeks.length < 4) { el("out").innerHTML = no(p, miles); return; }
    var away = Math.round((Date.parse(p.start) - Date.parse(today())) / 6048e5);
    el("out").innerHTML = '<div class="yp-say"><p><b>' + (p.status === "tight" ? "Short, but it can work." : "You have time.") + "</b> " + p.weeks.length + " weeks to " + esc(D.race.name) + (D.race.est ? " (expected date)" : "") + (goal ? ", for a finish in " + P.dur(goal) : "") + "." + (away > 3 ? " The plan starts on " + F.nice(p.start) + ". Until then, keep running what you run now. If your miles change by then, make it again." : "") + '</p><p class="note">Weeks 1 and 2 are free below. <a href="#yp-buy">All ' + p.weeks.length + " weeks are " + esc(D.price) + "</a>.</p></div>" +
      shown(p.weeks.slice(0, 2)).map(function (w) { return V.week(w); }).join("") + later(p) + table(p) + "<details><summary>What this plan watches out for</summary>" + V.notes(p.notes.map(words)) + "</details>" + buy(p) + '<p class="note">General guidance, not medical advice. New to running or have a health condition? Ask a doctor first.</p>';
    if (window.IntersectionObserver && !told.plan_offer_seen) { var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { tell("plan_offer_seen", p.status); o.disconnect(); } }); o.observe(el("buy")); }
  }
  var q = new URLSearchParams(location.search), wait; // answers carried over from the free first week page
  [["miles", "miles"], ["long", "long"], ["days", "days"]].forEach(function (x) { if (/^\d{1,3}(\.\d)?$/.test(q.get(x[0]) || "")) el(x[1]).value = q.get(x[0]); });
  if (goalBox && /^\d{1,3}:\d{2}$/.test(q.get("goal") || "")) { goalBox.value = q.get("goal"); var c = document.getElementById("calc"); if (c) c.click(); }
  el("form").addEventListener("submit", function (e) { e.preventDefault(); draw(); });
  el("form").addEventListener("input", function () { clearTimeout(wait); wait = setTimeout(draw, 350); });
  if (goalBox) goalBox.addEventListener("change", draw);
  // The short card near the top (planCard in planoffer.mjs): its miles go into the form here, and the page moves down to the weeks.
  var card = el("card"), quick = el("quick");
  if (card) card.addEventListener("submit", function (e) {
    e.preventDefault(); if (quick.value.trim()) { el("unit").value = "mi"; el("miles").value = quick.value.trim(); } tell("plan_card", quick.value.trim() ? "miles" : "empty"); draw();
    var ask = !quick.value.trim() || el("hint").textContent; (ask ? document.getElementById("plan") : el("out")).scrollIntoView(); if (ask) el("miles").focus({ preventScroll: true }); // to the weeks themselves, or to the question that is still open
  });
  function seen(x, what) { if (!x || !window.IntersectionObserver) return; var o = new IntersectionObserver(function (e) { if (e.some(function (y) { return y.isIntersecting; })) { tell(what, "seen"); o.disconnect(); } }, { threshold: 0.3 }); o.observe(x); }
  seen(card, "plan_card_seen"); seen(el("form"), "plan_seen");
  draw();
})();
