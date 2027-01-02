// Buyer plan page: /races/plan/?sid=cs_...
(function () {
  var API = window.RACES_API, V = window.PlanView;
  var sid = new URLSearchParams(location.search).get("sid") || "";
  var root = document.getElementById("plan-root");
  var title = document.getElementById("plan-title"), sub = document.getElementById("plan-sub");
  var tries = 0, state = null, KEEP = "ms_race_date:" + sid;
  sub.setAttribute("role", "status");
  // A race date the buyer changed is kept in this browser, so it is still there when they come back to the page.
  function saved() { try { var d = localStorage.getItem(KEEP); return /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d : ""; } catch (e) { return ""; } }
  function save(d) { try { localStorage.setItem(KEEP, d); } catch (e) { /* private window: the date just isn't kept */ } }
  function say(text) { if (sub.textContent !== text) sub.textContent = text; }
  function lost() {
    title.textContent = "We couldn't find your plan";
    sub.innerHTML = 'This link is not complete. Use the button in your order email, or ' + help("email", "write to us here") + ' with the email address you paid with, and we\'ll send it.';
  }

  // Help goes to our own form (races-engine route=contact), which reaches a to-do list and a phone. Nothing of ours reads the mailbox, so a buyer is never sent to it alone.
  function help(topic, words) { return '<a href="' + (window.RACES_BASE || "/races") + "/help/?topic=" + topic + '">' + words + "</a>"; }

  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function list(arr) { return arr && arr.length ? "<ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : ""; }
  function addDays(iso, n) { var d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function nice(iso) { var d = new Date(iso + "T12:00:00Z"); return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }); }

  if (!/^cs_/.test(sid)) {
    title.textContent = "We couldn't find your plan";
    sub.innerHTML = 'This link is missing its order code. Use the link from your checkout, or ' + help("email", "write to us here") + ' with the email address you paid with, and we\'ll send it.';
    return;
  }

  function poll() {
    fetch(API + "?route=plan&sid=" + encodeURIComponent(sid)).then(function (r) { return r.json(); }).then(function (j) {
      state = j;
      if (j.error === "bad id") return lost(); // a cut-off link: asking again won't help
      if (j.status === "ready" && j.plan) return render();
      tries++;
      if (j.status === "failed" && tries > 30) {
        title.textContent = "Your plan is taking longer than usual";
        sub.innerHTML = 'Your payment went through. Leave this page open or come back to this link in a few minutes; we retry automatically. If it still isn\'t here, ' + help("email", "write to us here") + '.';
      } else if (j.status === "pending" && tries > 24) {
        sub.innerHTML = 'We\'re waiting for the payment confirmation from Stripe. This page keeps checking. Bookmark it to come back later.';
      }
      else if (j.progress && j.status !== "failed") { // the server writes the kit first, then the plan a few weeks at a time
        if (j.tier === "kit") title.textContent = "Building your race day kit…";
        var done = j.progress.done, all = j.progress.total;
        say((j.tier === "kit" ? "We're writing your kit." : all ? "Written so far: " + done + " of " + all + " weeks." : "We're reading the course and setting up your weeks.") + " This takes a few minutes. It updates on its own, and you'll get an email with the link, so you can also close this page.");
        if (j.mail && !document.getElementById("sent-to")) { var s = document.createElement("p"); s.id = "sent-to"; s.innerHTML = mail(); sub.insertAdjacentElement("afterend", s); }
      } else if (!j.status && tries > 12) sub.innerHTML = 'Your plan is taking longer to load than it should. This page keeps trying. If you paid, there is no need to pay again. Still nothing in 15 minutes? ' + help("email", "Write to us here") + '.';
      setTimeout(poll, tries < 40 ? 5000 : 15000);
    }).catch(function () { if (++tries > 6 && !root.innerHTML) say("We can't reach the server right now. This page keeps trying. If you paid, there is no need to pay again."); setTimeout(poll, 8000); });
  }

  function render() {
    var early = document.getElementById("sent-to"); if (early) early.remove();
    var p = state.plan, r = state.race || {};
    title.textContent = (r.name || "Your race") + (state.tier === "kit" ? " Race Day Kit" : " Race Plan");
    sub.innerHTML = esc(V.kit({ s: [p.summary || ""] }).s[0] || "") + '<br><span class="note">Bookmark this page: it\'s your ' + (state.tier === "kit" ? "kit" : "plan") + '. You can print it or save it as a PDF.</span>' + (mail() ? "<br>" + mail() : "");
    var html = "";
    var weeks = p.weeks || [];
    if (weeks.length) {
      var raceDate = saved() || r.edition_date || addDays(new Date().toISOString().slice(0, 10), weeks.length * 7);
      html += "<style>" + V.CSS + '</style><h2>Your weeks at a glance</h2><div id="glance"></div><h2>How to read it</h2>' + V.key() + (p.notes ? '<h2>What this plan watches out for</h2><div id="plan-notes"></div>' : "") + '<h2>Week by week</h2><div class="calc noprint"><label>Race date <input type="date" id="race-date" value="' + esc(raceDate) + '"></label>' +
        '<label>Show in <select id="unit"><option value="mi">miles</option><option value="km">kilometres</option></select></label><button class="btn" id="ics" type="button">Add to my calendar (.ics)</button>' +
        '<button class="btn ghost" type="button" onclick="window.print()">Print / save PDF</button></div>' +
        (r.date_estimated ? '<p class="note">The race hasn\'t confirmed its date yet, so we used the expected date. Change it above and every week moves with it.</p>' : "") +
        '<div id="weeks"></div>';
      if (canRemake()) html = remakeForm() + html;
    }
    var k = V.kit(p.kit);
    html += '<h2>Race Day Kit</h2><div id="pt" style="margin-bottom:10px"></div>';
    V.KIT_PARTS.map(function (x) { return [x[0], k[x[1]]]; }).forEach(function (s) {
      if (s[1] && s[1].length) html += '<div class="card" style="margin-bottom:10px"><h3>' + s[0] + "</h3>" + list(s[1]) + "</div>";
    });
    if (r.aid_stations && r.aid_stations.length) {
      html += '<div id="aid-plain"><h2>Aid stations</h2><div class="scroll" role="group" aria-label="Aid stations, scrolls sideways" tabindex="0"><table><thead><tr><th>Aid station</th><th class="n">Mile</th><th>Cutoff</th></tr></thead><tbody>' +
        r.aid_stations.map(function (a) { return "<tr><td>" + esc(a.name) + '</td><td class="n">' + esc(a.mile) + "</td><td>" + esc(a.cutoff || "—") + "</td></tr>"; }).join("") +
        '</tbody></table></div><p class="note">As published by the race; always check the official participant guide before race day.</p></div>';
    }
    if (state.app && state.app.code) {
      html = '<div class="card best noprint" style="margin-bottom:24px"><h2 style="margin:0 0 6px;font-size:18px">Your bonus: 3 months of 100 Mile Coach premium, free</h2>' +
        '<p>100 Mile Coach is our iPhone app: it builds your next plan week by week, eases it off after two hard runs, and has a coach for your training questions (up to 15 messages a day and 60 in 7 days). Tap below on your iPhone to claim it (one use).</p>' +
        '<p style="margin:12px 0"><a class="btn" href="' + esc(state.app.url) + '">Redeem 3 months free</a></p>' +
        '<p class="note">Or open the App Store, tap your photo, then "Redeem Gift Card or Code" and enter <b>' + esc(state.app.code) + '</b>. After 3 months it renews at the normal yearly price unless you cancel in Settings.</p></div>' + html;
    }
    html += '<h2 class="noprint">Your next race</h2><p class="noprint">Another race after this one? <a href="' + (window.RACES_BASE || "/races") + '/">Find its guide</a>: each race needs its own plan. If you run all year and have an iPhone, <a href="https://apps.apple.com/app/id6773119878?pt=128939698&amp;ct=kit&amp;mt=8">get 100 Mile Coach</a>.</p>' +
      '<p class="note">Training guidance, not medical advice. Questions or a refund: <a href="' + (window.RACES_BASE || "/races") + '/help/?topic=refund">write to us here</a>.</p>';
    if (!weeks.length) html = '<p class="noprint"><button class="btn ghost" type="button" onclick="window.print()">Print / save PDF</button></p>' + html;
    root.innerHTML = html; times();
    if (weeks.length) {
      var input = document.getElementById("race-date");
      var unit = document.getElementById("unit"), UNIT = "ms_unit:" + sid, made = !!(p.notes || (weeks[0] && weeks[0].miles != null)); // older plans are free text, which has no kilometres
      unit.value = state.make && state.make.runner && state.make.runner.km ? "km" : "mi"; try { unit.value = localStorage.getItem(UNIT) || unit.value; } catch (e) { /* private window */ }
      if (!made) unit.parentNode.hidden = true;
      var shown = function () { return made && unit.value === "km" ? window.PlanMaker.inKm(weeks) : weeks; };
      var draw = function () { var w = shown(), at = function (n) { return weekStart(w, input.value, n); }; document.getElementById("weeks").innerHTML = weekHtml(w, input.value); document.getElementById("glance").innerHTML = made ? V.glance(w, at) : ""; };
      unit.addEventListener("change", function () { try { localStorage.setItem(UNIT, unit.value); } catch (e) { /* private window */ } draw(); show(); });
      var good = raceDate; // an emptied or half-typed date keeps the last good one
      input.addEventListener("change", function () { if (!input.value) { input.value = good; return; } good = input.value; save(good); draw(); }); draw();
      var show = function () { var n = document.getElementById("plan-notes"); if (n) n.innerHTML = V.notes((p.notes || []).map(function (t) { return unit.value === "km" ? window.PlanMaker.textKm(t) : t; })); };
      show();
      if (canRemake()) wireRemake(function (made) { weeks = made.weeks; p.notes = made.notes; draw(); show(); }, function () { return input.value || good; });
      document.getElementById("ics").addEventListener("click", function () { ics(shown(), good, r.name || "Race"); });
    }
  }

  // state.plan.answered: the time of his last answer to the Sunday email that changed the plan. The weeks from the shop are newer than the ones this browser kept before that.
  // Plans made by assets/planmaker.js come with what they were made from (state.make), so the buyer can put in new numbers after a missed week
  // and get the weeks from today to the race again. It happens in the page and is kept in this browser; the plan we stored stays as it was.
  var AGAIN = "ms_remake:" + sid;
  function canRemake() { return !!(state.make && state.make.race && window.PlanMaker && window.FirstWeek); }
  function localToday() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())).toISOString().slice(0, 10); }
  function remakeForm() {
    var r = state.make.runner || {}, v = function (x) { return x == null ? "" : esc(x); }, K = r.km ? 1.609344 : 1, u = r.km ? "km" : "miles", d = function (x) { return x == null ? null : Math.round(x * K * (r.km ? 1 : 10)) / (r.km ? 1 : 10); };
    return '<style>#rm-undo[hidden]{display:none}</style><details class="noprint" id="remake" style="margin-bottom:20px"' + (state.make.assumed ? " open" : "") + "><summary>" + (state.make.assumed ? "Start here: what do you run now?" : "Missed a week, or your numbers changed? Make your weeks again") + "</summary><p>" +
      (state.make.assumed ? "Your order didn't say how much you run, so we made this plan for a careful " + v(d(r.miles)) + " " + u + " a week. Put in your own numbers before you start." : "This plan is made for " + v(d(r.miles)) + " " + u + " a week" + (r.longest ? " and a longest run of " + v(d(r.longest)) : "") + ". After a missed week, an illness or a great month, put in what you run now.") + "</p>" +
      '<div class="calc"><label>' + (r.km ? "Km" : "Miles") + ' a week now <input id="rm-miles" inputmode="numeric" size="4" value="' + (state.make.assumed ? "" : v(d(r.miles))) + '"></label><label>Longest run, last month <input id="rm-long" inputmode="decimal" size="4" value="' + v(d(r.longest)) + '"></label><label>Days a week <input id="rm-days" inputmode="numeric" size="2" value="' + v(r.days) + '"></label><label>Age (optional) <input id="rm-age" inputmode="numeric" size="3" value="' + v(r.age) + '"></label><label>Hills near you <select id="rm-hills"><option value="1">Yes</option><option value="0"' + (r.hills === 0 ? " selected" : "") + ">No</option></select></label>" + '<label>Hurt? <select id="rm-hurt"><option value="0">No</option><option value="1">Yes, right now</option><option value="2"' + (r.hurt === 2 ? " selected" : "") + '>Just back, no pain now</option></select></label>' +
      '<button class="btn" type="button" id="rm-go">Make my weeks again</button><button class="btn ghost" type="button" id="rm-undo" hidden>Back to the first version</button></div><p class="note" id="rm-say" role="status"></p></details>';
  }
  function wireRemake(use, raceDate) {
    var el = function (id) { return document.getElementById("rm-" + id); }, first = { weeks: state.plan.weeks, notes: state.plan.notes }, metric = !!(state.make.runner || {}).km;
    function run(o, date, quiet) {
      var race = Object.assign({}, state.make.race, { date: raceDate() }), runner = Object.assign({}, state.make.runner, o), made = window.PlanMaker.make(race, runner, { today: date }), why;
      if (made.base && made.faults.length) made = window.PlanMaker.make(race, runner, { today: date, weeks: 20 }); // we wouldn't sell this one, but it is shown here: then without base weeks that miss a limit
      why = made.why;
      if (o.miles == null || !made.weeks.length) { if (!quiet) el("say").textContent = o.miles == null ? "Type how much you run in a week as a number, like 25." : "There are no weeks left to plan before this race date."; return false; }
      if (why === "hurt") { el("say").textContent = "Don't train on an injury. Stop the plan, see a doctor or physical therapist, and make your weeks again when you can run easy without pain. If you want your money back, use the link at the end of this page."; return false; }
      if (why === "check") { el("say").textContent = "These numbers make a plan that did not pass our own check, so we kept the one you had. Look at the numbers once more, or use the refund and help link at the end of this page."; return false; }
      if (why === "goal") { el("say").textContent = "Your goal time below is over the race's limit of " + race.limit + " hours. Change it first, then make your weeks again."; return false; }
      use(made); el("undo").hidden = false;
      el("say").textContent = "Made again for " + (metric ? window.PlanMaker.textKm(o.miles + " miles") : o.miles + " miles") + " a week, from " + window.FirstWeek.nice(made.start) + ". " + ({ soon: "From these miles there is not enough time to be ready for this race. These weeks are safe to follow, but we'd move to a later race. If you want your money back, use the link at the end of this page.", late: "Less than 4 weeks are left, so this is an easy build-down, not training.", few: "Build up to regular running first. If you want your money back, use the link at the end of this page.", base: "From these miles the plan does not get you ready for this race. Use it to build a base and pick a shorter race first. If you want your money back, use the link at the end of this page.", other: "Your other race is too close to this one, or much longer than your recent runs. These weeks are only safe if you skip one of them.", young: "We don't make plans for runners under 18. Please ask a coach and a doctor. If you want your money back, use the link at the end of this page." }[why] || "");
      return true;
    }
    function typed(id) { var s = el(id).value.trim().replace(",", "."), n = /^\d+(\.\d+)?$/.test(s) ? Number(s) : null; return n != null && metric && /miles|long/.test(id) ? Math.round(n / 1.609344 * 10) / 10 : n; }
    el("go").addEventListener("click", function () {
      var o = { miles: typed("miles"), longest: typed("long"), days: typed("days"), age: typed("age"), hills: Number(el("hills").value), hurt: Number(el("hurt").value) }, d = localToday();
      try { var g = window.RacePace.goal((JSON.parse(localStorage.getItem("ms_goal:" + sid) || "null") || {}).goal); if (g) o.goal = g; } catch (e) { /* no goal changed below */ }
      if (run(o, d)) try { localStorage.setItem(AGAIN, JSON.stringify({ o: o, d: d, at: new Date().toISOString() })); } catch (e) { /* private window */ }
    });
    el("undo").addEventListener("click", function () { use(first); el("undo").hidden = true; el("say").textContent = state.plan.answered ? "These are the weeks from your last answer to our Sunday email." : "This is the plan as we first made it."; try { localStorage.removeItem(AGAIN); } catch (e) { /* private window */ } });
    try { var k = JSON.parse(localStorage.getItem(AGAIN) || "null"); if (k && k.o && /^\d{4}-\d{2}-\d{2}$/.test(k.d) && !(state.plan.answered && (k.at ? state.plan.answered > k.at : state.plan.answered.slice(0, 10) >= k.d))) run(k.o, k.d, true); } catch (e) { /* nothing kept */ }
  }

  function weekStart(weeks, raceDate, n) {
    // race week starts on the Monday on/before race day
    var d = new Date(raceDate + "T12:00:00Z"), dow = (d.getUTCDay() + 6) % 7;
    var raceMonday = addDays(raceDate, -dow);
    return addDays(raceMonday, -(weeks.length - n) * 7);
  }
  function weekHtml(weeks, raceDate) {
    var now = new Date(), today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10), begin = weekStart(weeks, raceDate, weeks[0].n || 1);
    return (addDays(begin, 6) < today && raceDate >= today ? '<p class="note noprint">The first weeks of this plan are behind you. Start with this week. Don\'t squeeze in the ones you missed.</p>' : "") + weeks.map(function (w, i) {
      return V.week(Object.assign({ n: i + 1 }, w), weekStart(weeks, raceDate, w.n || i + 1));
    }).join("");
  }
  // The calendar's day title: the miles and the first part, cut between words. The whole text stands in the event itself (it used to end in the middle of a word there too).
  function brief(t) { var s = t.split(". ")[0].replace(/\.$/, ""); return s.length <= 70 ? s : s.slice(0, 68).replace(/[,;:]?\s+\S*$/, "") + "\u2026"; }
  // Calendar files break lines after 75 bytes, so long texts go on in a next line that starts with a space.
  function fold(l) { var out = [], cur = "", size = 0; Array.from(l).forEach(function (ch) { var b = unescape(encodeURIComponent(ch)).length; if (size + b > 73) { out.push(cur); cur = " "; size = 1; } cur += ch; size += b; }); out.push(cur); return out.join("\r\n"); }
  function ics(weeks, raceDate, name) {
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//100 Mile Supply//Race Plan//EN", "CALSCALE:GREGORIAN"];
    // Calendars get shared, and the order code opens the private page, so events carry a short number made from it instead.
    var uid = 0; for (var c = 0; c < sid.length; c++) uid = (uid * 31 + sid.charCodeAt(c)) >>> 0;
    var stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    var clean = function (s) { return String(s).replace(/\\/g, "\\\\").replace(/[,;]/g, function (c) { return "\\" + c; }).replace(/\n/g, "\\n"); };
    weeks.forEach(function (w, i) {
      var n = w.n || i + 1, start = weekStart(weeks, raceDate, n);
      (w.days || []).forEach(function (d, j) {
        var date = addDays(start, j).replace(/-/g, ""), next = addDays(start, j + 1).replace(/-/g, "");
        var text = String(d).replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*:\s*/i, "");
        if (/^rest\b/i.test(text)) return;
        lines.push("BEGIN:VEVENT", "UID:" + uid + "-" + n + "-" + j + "@100milesupply.com", "DTSTAMP:" + stamp,
          "DTSTART;VALUE=DATE:" + date, "DTEND;VALUE=DATE:" + next,
          "SUMMARY:" + clean(brief(text)), "DESCRIPTION:" + clean(text + (/[.!?]$/.test(text) ? "" : ".") + "\n\n" + name + " plan, week " + n + ": " + (w.focus || "")), "END:VEVENT");
      });
    });
    lines.push("BEGIN:VEVENT", "UID:" + uid + "-race@100milesupply.com", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + raceDate.replace(/-/g, ""),
      "DTEND;VALUE=DATE:" + addDays(raceDate, 1).replace(/-/g, ""), "SUMMARY:" + clean("RACE DAY: " + name), "END:VEVENT", "END:VCALENDAR");
    var blob = new Blob([lines.map(fold).join("\r\n")], { type: "text/calendar" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "race-plan.ics"; a.click();
  }

  // Every aid station with the runner's own arrival time and the time to spare, for a goal they can change here. This is the "pacing by aid station" the kit is sold with.
  // The stations come from the race guide itself (its calc-data), so this table and the guide's calculator can't disagree. Without the guide the plain list stays.
  function times() {
    var box = document.getElementById("pt"), P = window.RacePace, slug = (state.race || {}).slug; if (!box || !P || !slug) return;
    fetch((window.RACES_BASE || "/races") + "/" + encodeURIComponent(slug) + "/").then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      var el = new DOMParser().parseFromString(t, "text/html").getElementById("calc-data"), D = JSON.parse(el.textContent), KEY = "ms_goal:" + sid, mine = null, run = state.make && state.make.runner && state.make.runner.goal;
      if (!(D.distance > 0)) return;
      try { mine = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { /* private window */ }
      var first = (mine && P.goal(mine.goal)) || run || P.startGoal(D) || Math.round(D.distance * 18);
      box.className = "card"; box.innerHTML = '<style>#pt td,#pt th{padding:8px 6px}#pt .n,#pt .pt-at{white-space:nowrap;overflow-wrap:normal}</style><h3>Your time at each aid station</h3><div class="calc noprint"><label>Goal finish time <input id="pt-goal" inputmode="numeric" size="6" maxlength="6" value="' + P.dur(first) + '"></label><label>Slowdown <select id="pt-fade">' + P.fades.map(function (f) { return '<option value="' + f[0] + '">' + esc(f[1]) + "</option>"; }).join("") + '</select></label><button class="btn" type="button" id="pt-go">Change my goal</button></div><div id="pt-out" role="status"></div>';
      var goal = document.getElementById("pt-goal"), fade = document.getElementById("pt-fade"), out = document.getElementById("pt-out"); if (mine && P.fades.some(function (f) { return f[0] === mine.fade; })) fade.value = mine.fade; else fade.value = 20;
      var draw = function (typed) {
        var g = P.goal(goal.value); if (!g || g / D.distance < 4.5) { out.innerHTML = '<p class="note">Type a finish time like 28:30 (hours:minutes).</p>'; return; }
        var p = P.plan(D, { goal: g, fade: Number(fade.value) }), day = p.start != null;
        out.innerHTML = "<p><b>Goal " + P.dur(g) + ".</b> " + esc(P.verdict(p)) + "</p>" + (!mine && !run && !typed ? '<p class="note">Your order has no goal time in it, so this is only a start. Type your own.</p>' : "") +
          '<div class="scroll" role="group" aria-label="Your times at each aid station, scrolls sideways" tabindex="0"><table><thead><tr><th>' + (p.rows[0] && p.rows[0].mark ? "Mile mark" : "Aid station") + '</th><th class="n">Mile</th><th>You arrive</th><th>Cutoff</th></tr></thead><tbody>' + p.rows.map(function (r) {
            var a = P.ahead(r); return "<tr><td>" + esc(r.name) + '</td><td class="n">' + r.mile + '</td><td class="pt-at">' + (day ? r.clock + "<br>" : "") + '<span class="note">after ' + P.dur(r.elapsed) + "</span></td><td>" + esc(r.cutoff || "\u2014") + (a ? '<br><span class="' + a.cls + '">' + a.text + "</span>" : "") + "</td></tr>"; }).join("") +
          "</tbody></table></div>" + P.notes(D, p).map(function (n) { return '<p class="note">' + esc(n) + "</p>"; }).join("") + '<p class="note">Worked out by distance, so expect to be slower on climbs. If a time here and the race\'s own guide differ, the race is right. Other start time or wave? <a href="' + (window.RACES_BASE || "/races") + "/planner/?race=" + encodeURIComponent(slug) + "&goal=" + P.dur(g) + '">Set it in the planner</a>.</p>';
        if (typed) try { mine = { goal: P.dur(g), fade: Number(fade.value) }; localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) { /* private window */ }
      };
      document.getElementById("pt-go").addEventListener("click", function () { draw(true); }); fade.addEventListener("change", function () { draw(true); });
      goal.addEventListener("keydown", function (e) { if (e.key === "Enter") draw(true); });
      var plain = document.getElementById("aid-plain"); if (plain && D.aids.length) plain.hidden = true;
      draw();
    }).catch(function () { /* the plain list stays */ });
  }
  // Where the email with the link goes. The shop sends the address with most letters hidden, enough to see a typing mistake.
  function mail() {
    var m = state && state.mail; if (!m) return "";
    var odd = /@(?:gmial|gmal|gmai|gmali|gamil|gnail|gmaill|gimail|gmil|hotmial|hotmal|hotmai|homail|yaho|yhoo|yahooo|outlok|outloo|iclod|icoud)\.|\.(?:con|cmo|ocm|vom|comm)$/i.test(m);
    return '<span class="note">' + (odd ? "<b>Is this address right?</b> We send" : "We send") + " the link to this page to <b>" + esc(m) + "</b>. " + (odd ? "It looks like a typing mistake. " : "Wrong address? ") + "What you bought is safe on this page: bookmark it, and " + help("email", "tell us the right one here") + ".</span>";
  }

  // The help page adds this order to a message, so we find it even when the email address was mistyped. It stays in this tab.
  try { if (sid) sessionStorage.setItem("ms_help_order", sid); } catch (e) { /* private window */ }
  poll();
})();
