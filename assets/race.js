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
        .then(function (j) { msg.textContent = j.ok ? (form.dataset.slug ? "Sent! Check your inbox in a few minutes (and your promotions folder)." : "You're on the list.") : "That email didn't work. Try again?"; if (j.ok) { form.reset(); if (window.axEv) window.axEv("signup", (/test/i.test(email) ? "test:" : "") + (form.dataset.slug ? "race:" + form.dataset.slug : (form.dataset.src || "race:index"))); if (window.msPlanOffer) window.msPlanOffer(email, msg, form.dataset.slug || form.dataset.src || "race:index"); } })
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
  var D = JSON.parse(dataEl.textContent);
  var out = document.getElementById("calc-out");
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

  function parseClock(s) { // "5:00 AM" -> minutes after midnight
    var m = /(\d{1,2}):(\d{2})\s*([ap])\.?\s*m/i.exec(s || "");
    if (!m) return null;
    var h = Number(m[1]) % 12 + (m[3].toLowerCase() === "p" ? 12 : 0);
    return h * 60 + Number(m[2]);
  }
  var startMin = parseClock(D.start);
  var startDow = D.date ? new Date(D.date + "T12:00:00Z").getUTCDay() : null;

  // cutoff -> minutes after start, when it can be worked out
  function cutoffElapsed(c) {
    if (!c) return null;
    var hrs = /^(\d+(?:\.\d+)?)\s*h/i.exec(c);
    if (hrs) return Number(hrs[1]) * 60;
    var clock = parseClock(c);
    if (clock == null || startMin == null) return null;
    var dm = /(sun|mon|tue|wed|thu|fri|sat)/i.exec(c);
    var dayOffset = 0;
    if (dm && startDow != null) dayOffset = (DAYS.indexOf(dm[1].toLowerCase()) - startDow + 7) % 7;
    else if (clock < startMin) dayOffset = 1;
    return dayOffset * 1440 + clock - startMin;
  }
  function fmtElapsed(min) { var h = Math.floor(min / 60), m = Math.round(min % 60); if (m === 60) { h++; m = 0; } return h + ":" + (m < 10 ? "0" : "") + m; }
  function fmtClock(min) {
    if (startMin == null) return "";
    var t = Math.round(startMin + min), day = Math.floor(t / 1440), mm = ((t % 1440) + 1440) % 1440;
    var h = Math.floor(mm / 60), m = Math.round(mm % 60); if (m === 60) { h = (h + 1) % 24; m = 0; }
    var ap = h >= 12 ? "PM" : "AM", h12 = h % 12 || 12;
    var dname = startDow != null ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][(startDow + day) % 7] + " " : (day ? "+" + day + "d " : "");
    return dname + h12 + ":" + (m < 10 ? "0" : "") + m + " " + ap;
  }
  function run() {
    var g = document.getElementById("goal").value.trim();
    var m = /^(\d{1,3})(?::(\d{1,2}))?$/.exec(g);
    if (!m || !D.distance) { out.innerHTML = '<p class="note">Type a time like 28:30 (hours:minutes).</p>'; return; }
    var total = Number(m[1]) * 60 + Number(m[2] || 0);
    var pace = total / D.distance;
    var rows = D.aids.length ? D.aids : [{ name: "Finish", mile: D.distance, cutoff: D.limit ? D.limit + " h" : null }];
    var html = '<div class="scroll" role="group" aria-label="Your times at each aid station, scrolls sideways" tabindex="0"><table><thead><tr><th>Aid station</th><th class="n">Mile</th><th class="n">Elapsed</th>' + (startMin != null ? "<th>Clock</th>" : "") + "<th>Cutoff buffer</th></tr></thead><tbody>";
    rows.forEach(function (a) {
      var el = a.mile * pace, cut = cutoffElapsed(a.cutoff), buf = "";
      if (cut != null) {
        var b = cut - el, cls = b < 0 ? "bad" : b < 60 ? "warn" : "ok";
        buf = '<span class="' + cls + '">' + (b < 0 ? "misses by " + fmtElapsed(-b) : fmtElapsed(b) + " ahead") + "</span>";
      } else if (a.cutoff) buf = '<span class="note">' + esc(a.cutoff) + "</span>";
      html += "<tr><td>" + esc(a.name) + '</td><td class="n">' + a.mile + '</td><td class="n">' + fmtElapsed(el) + "</td>" + (startMin != null ? "<td>" + fmtClock(el) + "</td>" : "") + "<td>" + (buf || "—") + "</td></tr>";
    });
    html += "</tbody></table></div>";
    var p = pace, pm = Math.floor(p), ps = Math.round((p - pm) * 60);
    html += '<p class="note">Average pace ' + pm + ":" + (ps < 10 ? "0" : "") + ps + " per mile, including aid station time.</p>";
    out.innerHTML = html;
  }
  document.getElementById("calc").addEventListener("click", run);
  document.getElementById("goal").addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
  if (D.limit) { document.getElementById("goal").value = Math.floor(D.limit * 0.93) + ":00"; run(); }
})();
