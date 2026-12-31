/* First 100-mile races: weekly miles and state in, races with enough time out. Reads the page's own ranking table; the weeks come from firstweek.js, the same file the race guides use. The page is complete without this script. */
(function () {
  var $ = function (i) { return document.getElementById(i) }, box = $("fp"), F = window.FirstWeek; if (!box || !F) return;
  var n0 = new Date(), today = new Date(Date.UTC(n0.getFullYear(), n0.getMonth(), n0.getDate())).toISOString().slice(0, 10), BASE = 15, MIN = { 15: "15", 20: "20", 30: "30", 40: "40" };
  var all = [].map.call(document.querySelectorAll(".f100t tbody tr"), function (tr) {
    var c = tr.cells, a = c[1] && c[1].querySelector("a"), w = c[1] && /(~?)([A-Z][a-z]+ \d+, \d{4}) · ([A-Z]{2})/.exec(c[1].textContent); if (!a || !w) return null;
    return { url: a.getAttribute("href"), name: a.textContent, est: !!w[1], day: w[2], date: new Date(w[2] + " 12:00 UTC").toISOString().slice(0, 10), st: w[3], distance: 100, limit: c[2].textContent.trim(), climb: c[3].textContent.trim(), format: c[4].textContent.trim(), gap: c[5].textContent.trim(), entry: c[7].textContent.trim(), note: c[7].getAttribute("data-n") || "" };
  }).filter(function (r) { return r && r.date >= today && !/^full|closed|sold out|cancel/i.test(r.entry) });
  var sel = $("fp-st"), btn = box.querySelectorAll("[data-mi]"), out = $("fp-out"), ten = $("fp-ten"), say = $("fp-n"), mi = null, st = "", show = 6;
  function add(p, tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; p.appendChild(e); return e }
  function link(p, text, href, cls) { var a = add(p, "a", text, cls); a.href = href; return a }
  function press(p, text, f, cls) { var b = add(p, "button", text, cls || "btn ghost"); b.type = "button"; b.onclick = f; return b }
  function where() { return st ? sel.options[sel.selectedIndex].text.replace(/ \(\d+\)$/, "") : "" }
  function here(r) { return !st || r.st === st }
  function fit(day, m) { return all.map(function (r) { return { r: r, s: F.status(r, day, m) } }).filter(function (x) { return /good|early|tight/.test(x.s) }).sort(function (a, b) { return (a.s === "tight") - (b.s === "tight") }) } // the table's order stays inside each group
  function races(n) { return n + (n === 1 ? " race" : " races") }
  function card(x) {
    var r = x.r, d = add(out, "div", null, "card fp-r"), w = F.count(today, r.date).weeks, need = F.needs(100, mi), p; d.style.marginTop = "12px";
    link(add(d, "h3"), r.name, r.url); add(d, "small", (r.est ? "Expected " : "") + r.day + " · " + r.st, "note");
    if (mi != null) { p = add(d, "p"); add(p, "b", x.s === "tight" ? "Short, but it can work. " : "You have time. "); p.appendChild(document.createTextNode(w + " weeks to go. From " + MIN[mi] + " miles a week, plan on about " + need + ".")) }
    add(d, "p", [r.limit.replace(/ h$/, "-hour limit"), /\d/.test(r.climb) ? r.climb + " of climbing a mile" : "", r.format === "—" ? "" : r.format.toLowerCase(), /\d/.test(r.gap) ? "longest gap between aid " + r.gap : ""].filter(Boolean).join(" · "), "note");
    add(d, "p", "Entry: " + (r.note ? r.note.replace(/\.$/, "") : r.entry.replace(/ · qualifier/, "")) + (/qualifier/.test(r.entry) && !/needs|qualif|require/i.test(r.note) ? ". You need a qualifying finish first." : r.note ? "." : ""), /qualifier/.test(r.entry) ? "note fp-w" : "note");
    link(d, mi != null ? "Your first two weeks, free" : "Course, cutoffs and pace chart", r.url + (mi != null ? "?miles=" + mi + "#yp-out" : ""), "btn");
  }
  function draw(tapped) {
    btn.forEach(function (b) { b.setAttribute("aria-pressed", mi != null && Number(b.dataset.mi) === mi) }); sel.value = st; say.textContent = ""; out.textContent = "";
    var on = mi != null || st; out.hidden = !on || mi === 0; ten.hidden = !!on && mi !== 0; if (!on) return url(tapped);
    if (mi === 0) { // never a bare no: what to do first, and by when a 100 is still possible
      var by = F.add(F.count(today, F.add(today, 60)).first, 84), left = fit(by, BASE).filter(function (x) { return here(x.r) }).length, p = add(say, "div");
      add(p, "b", "Start with a shorter race. "); p.appendChild(document.createTextNode("Our 100-mile plans need about " + BASE + " miles a week to start from." + (left ? " Get there by " + F.nice(by) + " and " + races(left) + (where() ? " in " + where() : "") + " on this page " + (left === 1 ? "is" : "are") + " still possible." : "")));
      p = add(say, "div"); link(p, "First 50Ks you can enter", "/races/first-50k-races/"); p = add(say, "div"); link(p, "Couch to half marathon", "/races/couch-to-half-marathon/");
      return url(tapped);
    }
    var ok = mi == null ? all.map(function (r) { return { r: r } }) : fit(today, mi), list = ok.filter(function (x) { return here(x.r) }), line = add(say, "div");
    add(line, "b", (list.length ? races(list.length) : "No race") + (where() ? " in " + where() : "") + (list.length ? ". " : " ")); line.appendChild(document.createTextNode(mi == null ? "Friendliest first. Tap your miles to see which ones you have time for." : list.length ? "Not full, with enough time from " + MIN[mi] + " miles a week. Friendliest first." : "with enough time left from " + MIN[mi] + " miles a week."));
    if (!list.length && st) press(add(say, "div"), "Show " + races(ok.length) + " in other states", function () { st = ""; show = 6; draw(1) });
    if (mi != null) { var q = add(say, "div"); q.appendChild(document.createTextNode("Never run an ultra? ")); link(q, "Run a 50K first", "/races/first-50k-races/") }
    list.slice(0, show).forEach(card);
    if (list.length > show) press(add(out, "div", null, "fp-more"), "Show " + Math.min(12, list.length - show) + " more", function () { show += 12; draw(0) });
    if (list.length && mi != null) { var a = add(out, "p", "Rather have it on your phone? 100 Mile Coach, our iPhone app, builds a week-by-week plan from your current running to your goal race, and eases it off after two hard runs. Free to download; the full plan is a paid subscription. ", "note ios"); a.style.marginTop = "16px"; link(a, "See it on the App Store", "https://apps.apple.com/app/id6773119878?pt=128939698&ct=first100&mt=8") }
    url(tapped);
  }
  function url(tapped) { if (!tapped) return; var u = new URL(location.href); mi != null ? u.searchParams.set("mi", mi) : u.searchParams.delete("mi"); st ? u.searchParams.set("s", st) : u.searchParams.delete("s"); u.hash = ""; try { history.replaceState(null, "", u.pathname + u.search) } catch (e) { } }
  btn.forEach(function (b) { b.onclick = function () { var v = Number(b.dataset.mi); mi = mi === v ? null : v; show = 6; draw(1) } });
  sel.onchange = function () { st = sel.value; show = 6; draw(1) };
  var q = new URLSearchParams(location.search), m = q.get("mi"), s = q.get("s"); if (/^(0|15|20|30|40)$/.test(m || "")) mi = Number(m); if (s && [].some.call(sel.options, function (o) { return o.value === s })) st = s;
  draw(0);
})();
