// "Which ones fit you?" on /races/ultramarathon-training-apps/, Dec 25 2026. Reads the facts from the table rows on the same page, so there is one list to keep right.
(function (root) {
  "use strict";
  var NAMES = { 31: "50K", 50: "50 miles", 62: "100K", 100: "100 miles", 200: "200 miles" };
  // app = { name, max (0 = names none), own (takes any distance you type), past (what to say above max), phones, sync, year, syear }, want = { miles, phone, sync } -> { fits, ask, why, year }
  function judge(app, want) {
    var why = [];
    var past = app.max && app.max < want.miles;
    if (past && !app.own) why.push(app.past || "its longest plan is " + NAMES[app.max]);
    if (app.phones.indexOf(want.phone) < 0) why.push("only on iPhone");
    if (want.sync && !app.sync) why.push("you type your runs in");
    return { fits: !why.length, ask: (!app.max && want.miles > 50) || !!(past && app.own), why: why, year: want.sync ? app.syear : app.year };
  }
  function money(n) { return n ? "$" + (n % 1 ? n.toFixed(2) : n) + " a year" : "Free plan"; }
  var API = { judge: judge, money: money };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }
  root.AppPick = API;
  var $ = function (id) { return document.getElementById(id); }, form = $("ap-form"), out = $("ap-out");
  if (!form || !out) return;
  var apps = [].map.call(document.querySelectorAll("table.apps tr[data-name]"), function (r) {
    var d = r.dataset; return { name: d.name, max: Number(d.max), phones: d.phones, sync: d.sync === "1", year: Number(d.year), syear: Number(d.syear), one: d.one, link: d.link, play: d.play, past: d.past, own: d.own === "1" };
  });
  function mine(a) { return /ours/.test(a.name) ? 1 : 0; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function show() {
    var want = { miles: Number($("ap-dist").value), phone: $("ap-phone").value, sync: $("ap-runs").value === "1" };
    var all = apps.map(function (a) { return { a: a, j: judge(a, want) }; });
    var fits = all.filter(function (x) { return x.j.fits; }).sort(function (x, y) { return mine(y.a) - mine(x.a) || x.j.year - y.j.year; });
    var yes = fits.filter(function (x) { return !x.j.ask; }), ask = fits.filter(function (x) { return x.j.ask; }), no = all.filter(function (x) { return !x.j.fits; });
    var race = want.miles === 31 ? "a 50K" : want.miles === 62 ? "a 100K" : want.miles === 200 ? "200 miles or more" : NAMES[want.miles];
    function card(x) {
      var ours = !!mine(x.a), h = el("div", ours ? "hit me" : "hit"), t = el("h3", "", x.a.name); t.appendChild(el("span", "", x.a.name === "Ultra Plan" ? "$99.99" : money(x.j.year))); h.appendChild(t);
      h.appendChild(el("p", "", x.a.one));
      var play = want.phone === "Android", a = el("a", ours ? "btn" : "go", ours ? "Start free on the App Store" : "Open " + x.a.name + (play ? " on Google Play" : " on the App Store"));
      a.href = play && x.a.play ? "https://play.google.com/store/apps/details?id=" + x.a.play : x.a.link; if (!ours) { a.rel = "nofollow noopener"; a.target = "_blank"; }
      h.appendChild(a); out.appendChild(h);
    }
    out.textContent = "";
    out.appendChild(el("h2", "", yes.length + (yes.length === 1 ? " app plans" : " apps plan") + " for " + race + " and fit" + (yes.length === 1 ? "s" : "") + " you"));
    if (yes.length > 1) out.appendChild(el("p", "note", yes.some(function (x) { return mine(x.a); }) ? "Ours first (this is our site), then the cheapest." : "Cheapest first."));
    yes.forEach(card);
    if (ask.length) { out.appendChild(el("h2", "", "Maybe: check your distance before you pay")); out.appendChild(el("p", "note", (ask.length === 1 ? "This one doesn't" : "These don't") + " say how far the plans go.")); ask.forEach(card); }
    if (no.length) {
      out.appendChild(el("h2", "", "Not for this race or phone")); var u = el("ul", "miss");
      no.forEach(function (x) { var l = el("li"), w = x.j.why.join(", and "); l.appendChild(el("b", "", x.a.name)); l.appendChild(document.createTextNode(": " + w)); u.appendChild(l); }); out.appendChild(u);
    }
  }
  // An Android phone: its choice is made, and the names in the table open Google Play. An app that is not there is a name without a link.
  if (/Android/i.test(navigator.userAgent)) {
    $("ap-phone").value = "Android";
    [].forEach.call(document.querySelectorAll("table.apps tbody tr"), function (r) {
      var a = r.querySelector("a"), id = r.dataset.play; if (!a) return;
      if (id) a.href = "https://play.google.com/store/apps/details?id=" + id; else a.replaceWith(a.textContent);
    });
  }
  form.addEventListener("change", show); form.addEventListener("submit", function (e) { e.preventDefault(); show(); }); show();
})(typeof window !== "undefined" ? window : this);
