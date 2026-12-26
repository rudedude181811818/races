// The page behind the Sunday email of a bought race plan: /races/plan/week/#t=<signed link>&r=<miles tapped in the email>&f=<ok|sore|hurt>, or &stop=1.
// Opening it only reads. A mail filter opens links too, so nothing is saved or stopped before somebody presses the button. races-engine (?route=week) works out the weeks.
(function () {
  "use strict";
  var API = window.RACES_API, BASE = window.RACES_BASE || "/races", root = document.getElementById("wk"), title = document.getElementById("wk-title"), sub = document.getElementById("wk-sub");
  var Q = new URLSearchParams(location.hash.slice(1)), t = Q.get("t") || "", S = null, busy = false;
  var HELP = ' <a href="' + BASE + '/help/?topic=plan">Write to us here</a> if something is wrong.';
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function day(iso) { return new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }); }
  function amount(n) { return n + " " + (S.unit === "miles" && n === 1 ? "mile" : S.unit); }
  function lost(why) { title.textContent = "We can't open this link"; sub.innerHTML = why; root.innerHTML = ""; }
  function call(body) {
    return fetch(API + "?route=week&t=" + encodeURIComponent(t), body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}).then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); });
  }
  function weekHtml(w, head) {
    if (!w) return "";
    return "<h2>" + head + '</h2><div class="card"><p><b>Week ' + esc(w.n) + " of " + esc(w.of) + ": " + esc(w.focus) + ".</b> " + esc(amount(w.miles)) + (w.vert_ft ? ", about " + Number(w.vert_ft).toLocaleString("en-US") + (S.unit === "km" ? " m" : " ft") + " of climbing" : "") + "</p><ul>" + w.days.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + "</ul></div>";
  }
  var CLOSED = { old: "This link is from an earlier week. Use the button in the newest Sunday email.", raced: "Race day is behind you, so this plan is finished.", refunded: "This order was refunded, so there are no more weeks to change.", off: "We've switched the weekly check-in off for now. Your plan is still on your plan page: use the link in your order email." };
  var FEW = "That is too little running to make race training from, so your plan is paused. When you can run easy, start with three or four short runs a week. Next Sunday we ask how it went. If this race no longer fits, a later one may be the better plan.";
  function said(a) {
    if (a.what === "kept") return "Saved. Your plan stays as it is" + (a.ran > S.planned ? ": more than planned doesn't raise it, because small steps keep you healthy." : ".");
    if (a.what === "taper") return "Saved. The race is close and your miles go down now anyway, so your plan stays as it is. Don't make up what you missed.";
    if (a.what === "paused") return a.few ? FEW : "Saved. Stop the plan for now. Don't run with a fever or with pain that changes how you run. If it isn't better after a week, see a doctor or physical therapist. With chest pain, fainting or trouble breathing, call 911. Next Sunday we ask if you can run easy again.";
    if (a.what === "made") return "Saved. We made your weeks again from about " + amount(a.from) + " a week. Don't make up what you missed." + (a.short ? " From here there may not be enough time to be ready for " + esc(S.race) + ". Your plan page says more. Think about a later or a shorter race." : "");
    return "Saved.";
  }
  function stopBox() {
    return '<p class="note" id="wk-stop">' + (S.stopped ? 'The Sunday emails are off. <button class="btn ghost" type="button" id="wk-on">Turn them on again</button>' : 'Don\'t want these on Sundays? <button class="btn ghost" type="button" id="wk-off">Stop the Sunday emails</button>') + '</p><p class="note" id="wk-stop-say" role="status"></p>';
  }
  function draw() {
    var a = S.answer, paused = S.kind === "paused", stop = Q.get("stop") === "1", tap = Q.get("r"), f = Q.get("f"), html = "";
    if (stop) {
      title.textContent = S.stopped ? "The Sunday emails are off" : "Stop the Sunday emails?"; sub.textContent = S.stopped ? "Your " + S.race + " plan stays yours. Its page still works." : "Your " + S.race + " plan stays yours. Press the button to stop only these emails.";
      root.innerHTML = stopBox(); wire(); return;
    }
    title.textContent = paused ? "Can you run easy again?" : S.ask ? "How many " + S.unit + " did you run?" : "Your days for race week";
    sub.textContent = S.race + (S.closed ? "" : paused ? ". Your plan is paused." : S.ask ? ". " + (S.week && S.week.n === 1 ? "You told us you run about " + amount(S.planned) + " a week." : "Your plan had " + amount(S.planned) + " for the week up to " + day(new Date(Date.parse(S.start + "T12:00:00Z") - 864e5).toISOString().slice(0, 10)) + ".") : "");
    if (S.closed) html += '<div class="card"><p>' + CLOSED[S.closed] + "</p></div>";
    else if (S.ask) {
      var n = a ? a.ran : /^\d+(\.\d+)?$/.test(tap || "") ? tap : "", on = a ? a.feel : f === "ok" || f === "hurt" ? f : tap != null ? "ok" : "", radio = function (v, words) { return '<label class="wk-r"><input type="radio" name="feel" value="' + v + '"' + (on === v ? " checked" : "") + "> " + words + "</label>"; };
      html += (a ? '<div class="card best" id="wk-said" role="status"><p>' + said(a) + "</p></div>" : "") + '<form id="wk-form"><label class="wk-n">' + (S.unit === "km" ? "Kilometres" : "Miles") + ' this week, walking breaks included <input id="wk-ran" inputmode="decimal" size="6" maxlength="6" value="' + esc(n) + '"></label><fieldset><legend>How do you feel?</legend>' +
        (paused ? radio("ok", "I can run easy without pain") + radio("sore", "No pain, but still very tired") + radio("hurt", "Not yet: it still hurts, or I'm still sick") : radio("ok", "Fine, or normal tired legs") + radio("sore", "Very sore or worn out") + radio("hurt", "Something hurts when I run, or I'm sick")) +
        '</fieldset><button class="btn" type="submit" id="wk-save">' + (a ? "Change my answer" : "Save my week") + '</button><p class="note" id="wk-say" role="status"></p></form>';
    }
    var now = a ? a.week : S.week; html += weekHtml(now, (a && a.what === "made" ? "Your new week, from " : "Next week, from ") + esc(day(S.start)));
    if (now && !S.closed) html += '<p class="note">' + (a && a.what === "made" ? "All your new weeks are on your plan page: use the link in the email. If you use the calendar file, add it again from there and delete the old sessions. " : "") + "Worked out by a program from your numbers, not by a coach. Training guidance, not medical advice.</p>";
    root.innerHTML = html + stopBox(); wire();
  }
  function send(body, say) {
    if (busy) return; busy = true;
    call(body).then(function (r) {
      busy = false;
      if (r.j && r.j.race) { S = r.j; draw(); if (r.s === 200 && body.do === "save") document.getElementById("wk-said").scrollIntoView({ block: "center" }); return; }
      say(r.s === 429 ? "That was a lot of tries today. Please try again tomorrow." : "That didn't save. Please try again in a minute.");
    }).catch(function () { busy = false; say("That didn't save. Please check your connection and try again."); });
  }
  function wire() {
    var el = function (id) { return document.getElementById(id); }, note = function (x) { var n = el("wk-say") || el("wk-stop-say"); n.textContent = x; }; // never into #wk-stop: that would wipe the button he has to press again
    if (el("wk-off")) el("wk-off").addEventListener("click", function () { send({ do: "stop" }, note); });
    if (el("wk-on")) el("wk-on").addEventListener("click", function () { send({ do: "start" }, note); });
    if (el("wk-form")) el("wk-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = el("wk-ran").value.trim().replace(",", "."), feel = root.querySelector("input[name=feel]:checked");
      if (!/^\d+(\.\d+)?$/.test(v)) return note("Type how much you ran this week as a number, like 25. If you didn't run, type 0.");
      if (!feel) return note("Choose how you feel, then press the button again.");
      if (Number(v) > (S.unit === "km" ? 480 : 300)) return note("That number looks too high. Please check it.");
      note("Saving\u2026"); send({ do: "save", ran: Number(v), feel: feel.value }, note);
    });
  }
  if (!/^[0-9a-f-]{36}\.[0-9a-f]{40}$/.test(t)) return lost("The link is not complete. Use the button in the Sunday email again." + HELP);
  call().then(function (r) { if (r.s !== 200 || !r.j.race) return lost(r.s === 404 ? "It isn't one of ours, or it was cut off. Use the button in the Sunday email again." + HELP : "Something went wrong on our side. Please try again in a few minutes."); S = r.j; draw(); })
    .catch(function () { lost("We can't reach the server right now. Please try again in a few minutes."); });
})();
