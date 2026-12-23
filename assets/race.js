// Race guide page: pace calculator + email signup
(function () {
  var API = "__API__";

  // ---- signup ----
  document.querySelectorAll("form[data-signup]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = form.nextElementSibling;
      var email = form.email.value.trim();
      fetch(API + "?route=subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email, slug: form.dataset.slug || "" }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          // the engine says in words why nothing was sent (already on the list, unsubscribed, an error on our side)
          msg.textContent = j.say || (j.ok ? (form.dataset.slug ? "Sent! Check your inbox in a few minutes (and your promotions folder)." : "You're on the list.") : j.error === "bad email" ? "That email didn't work. Try again?" : "Something went wrong. Try again in a minute.");
          if (!j.ok || j.already) return; // no second sign-up is counted for somebody who is on the list
          form.reset(); if (window.axEv) window.axEv("signup", (/test/i.test(email) ? "test:" : "") + (form.dataset.slug ? "race:" + form.dataset.slug : (form.dataset.src || "race:index"))); if (window.msPlanOffer) window.msPlanOffer(email, msg, form.dataset.slug || form.dataset.src || "race:index");
        })
        .catch(function () { msg.textContent = "Something went wrong. Try again in a minute."; });
    });
  });

  // ---- race-dates calendar subscribe links (test 240): one token per browser so returning calendars can be counted ----
  (function () {
    var sub = document.getElementById("calsub"), gc = document.getElementById("calg");
    if (!sub && !gc) return;
    var t = "";
    try { t = localStorage.getItem("ms_cal_s") || ""; if (!/^[a-z0-9]{14}$/.test(t)) { t = ""; for (var i = 0; i < 14; i++) t += "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]; localStorage.setItem("ms_cal_s", t); } } catch (e) { t = ""; }
    [sub, gc].forEach(function (a) {
      if (!a) return;
      var base = a.getAttribute("data-cal");
      var url = "webcal://" + base + (t ? "&s=" + t : "");
      a.href = a === gc ? "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent(url) : url;
      a.addEventListener("click", function () { if (window.axEv) window.axEv("cal_sub", (a === gc ? "google:" : "ical:") + (base.split("src=")[1] || "")); });
    });
  })();

  // ---- pace calculator ----
  var dataEl = document.getElementById("calc-data");
  if (!dataEl) return;
  var D = JSON.parse(dataEl.textContent), P = window.RacePace;
  var out = document.getElementById("calc-out"), goal = document.getElementById("goal"), fade = document.getElementById("fade"), sheet = document.getElementById("crew-print"), week = document.getElementById("week-link");
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function run() { // the maths and the warnings are in pace.js, shared with the planner page
    var total = P.goal(goal.value);
    if (!total || !D.distance) { out.innerHTML = '<p class="note">Type a time like 28:30 (hours:minutes).</p>'; return; }
    var p = P.plan(D, { goal: total, fade: Number(fade.value) }), clocks = p.start != null;
    var html = "<p><b>" + esc(P.verdict(p)) + "</b></p>" + '<div class="scroll" role="group" aria-label="Your times at each aid station, scrolls sideways" tabindex="0"><table><thead><tr><th>' + (p.rows[0].mark ? "Mile mark" : "Aid station") + '</th><th class="n">Mile</th><th class="n">Elapsed</th>' + (clocks ? "<th>Clock</th>" : "") + "<th>Cutoff buffer</th></tr></thead><tbody>";
    p.rows.forEach(function (r) {
      var a = P.ahead(r);
      html += "<tr><td>" + esc(r.name) + '</td><td class="n">' + r.mile + '</td><td class="n">' + P.dur(r.elapsed) + "</td>" + (clocks ? "<td>" + r.clock + "</td>" : "") + "<td>" + (a ? '<span class="' + a.cls + '">' + a.text + "</span>" : r.cutoff ? '<span class="note">' + esc(r.cutoff) + "</span>" : "—") + "</td></tr>";
    });
    html += "</tbody></table></div>";
    var sec = Math.round(p.pace * 60);
    html += '<p class="note">Average pace ' + Math.floor(sec / 60) + ":" + (sec % 60 < 10 ? "0" : "") + sec % 60 + " per mile, including aid station time.</p>" + P.notes(D, p).map(function (n) { return '<p class="note">' + esc(n) + "</p>"; }).join("");
    out.innerHTML = html;
    if (week) week.href = week.href.split("&goal=")[0] + "&goal=" + P.dur(total);
    if (sheet) sheet.href = sheet.href.split("&goal=")[0] + "&goal=" + P.dur(total) + "&fade=" + fade.value;
  }
  document.getElementById("calc").addEventListener("click", run);
  fade.addEventListener("change", run);
  goal.addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
  if (D.limit) { goal.value = P.dur(P.startGoal(D)); run(); }
})();
