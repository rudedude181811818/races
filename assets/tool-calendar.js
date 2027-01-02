/* 2027 ultramarathon calendar: distance, state, month and entry. The page is complete without this script. */
(function () {
  var $ = function (i) { return document.getElementById(i) }, box = $("cf"); if (!box) return;
  var MI = { "50k": [30, 32.1], "50": [48, 55], "100k": [60, 66], "100": [95, 110], "200": [190, 999] },
    NAME = { "50k": "50K", "50": "50 mile", "100k": "100K", "100": "100 mile", "200": "200 mile or longer" }, now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  function band(m) { for (var k in MI) if (m >= MI[k][0] && m <= MI[k][1]) return k; return "" }
  function also(t) { // "also 100K, 50 miles, Marathon, 100 mile relay": relays and kids' races are not a distance you enter alone
    var o = {}; (t || "").split(",").forEach(function (x) { if (/relay|kid|ruck/i.test(x)) return; var m = /(\d+(?:\.\d+)?)[\s-]*(k|km|mi|miles?|miler|m)\b/i.exec(x); if (m) { var b = band(m[1] * (/^k/i.test(m[2]) ? .621371 : 1)); if (b) o[b] = 1 } }); return o
  }
  var secs = [].map.call(document.querySelectorAll(".calp h2[id]"), function (h) {
    var parts = [h], n = h.nextElementSibling; while (n && n.tagName !== "H2") { if (!n.classList.contains("capture")) parts.push(n); n = n.nextElementSibling }
    return { id: h.id, h: h, title: h.textContent, parts: parts, rows: [].map.call(parts[1].querySelectorAll("tbody tr"), function (tr) {
      var c = function (l) { var e = tr.querySelector('[data-l="' + l + '"]'); return e || {} }, place = tr.querySelector(".r small").textContent.split(" · "), e = c("Entry").className,
        d = tr.querySelector(".d"), day = Date.parse(d.querySelector("b").textContent + " 2027 UTC"), left = Math.round((day - today) / 864e5);
      if (left > 0) { var w = document.createElement("span"); w.className = "wk"; w.textContent = left < 14 ? "in " + left + (left > 1 ? " days" : " day") : Math.round(left / 7) + " weeks away"; d.appendChild(w) }
      return { tr: tr, main: band(parseFloat(c("Distance").textContent)), also: also((place[1] || "").replace(/^also /, "")), state: place[0].split(",").pop().trim().toLowerCase().replace(/[^a-z]+/g, "-"), month: h.id, e: e === "e-open" ? "open" : /closed|done/.test(e) ? "no" : "later" }
    }) }
  });
  var all = [].concat.apply([], secs.map(function (s) { return s.rows })), cap = document.querySelector(".calp .capture"), f = { d: "", s: "", m: "", e: "" }, btn = box.querySelectorAll("[data-d]"), sel = { s: $("cf-state"), m: $("cf-month"), e: $("cf-entry") };
  function fits(r, g) { return (!g.d || r.main === g.d || r.also[g.d]) && (!g.s || r.state === g.s) && (!g.m || r.month === g.m) && (!g.e || (g.e === "not-full" ? r.e !== "no" : r.e === g.e)) }
  function count(g) { return all.filter(function (r) { return fits(r, g) }).length }
  function but(k, v) { var g = { d: f.d, s: f.s, m: f.m, e: f.e }; g[k] = v; return g }
  function link(text, g) { var b = document.createElement("button"); b.type = "button"; b.textContent = text; b.onclick = function () { f = g; draw(1) }; return b }
  function races(n) { return n + (n === 1 ? " race" : " races") }
  function draw(tapped) {
    var n = 0, side = 0, seen = [];
    secs.forEach(function (s) { var k = 0; s.rows.forEach(function (r) { var ok = fits(r, f); r.tr.hidden = !ok; if (ok) { k++; if (f.d && r.main !== f.d) side++ } }); n += k; if (k) seen.push(s); s.parts.forEach(function (p) { p.hidden = !k }); s.h.textContent = f.d || f.s || f.e ? s.title.replace(/\(\d+\)/, "(" + k + ")") : s.title });
    if (cap) { cap.hidden = !n; if (n) { var p = seen[Math.min(1, seen.length - 1)].parts; if (!f.d && !f.s && !f.m && !f.e) p = seen[0].parts; p[p.length - 1].after(cap) } }
    btn.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.d === f.d) }); for (var k in sel) sel[k].value = f[k];
    var line = $("cf-n"), b = document.createElement("b"), any = f.d || f.s || f.m || f.e, o = count(but("e", "open")); line.textContent = ""; b.textContent = races(n); line.appendChild(b);
    if (n && !f.e && o && o < n) line.appendChild(link("Only the " + o + " open", but("e", "open"))); if (any) line.appendChild(link("Show all", { d: "", s: "", m: "", e: "" }));
    var a = $("cf-a"); a.hidden = !side; a.textContent = side ? (side === n ? "" : side + " of them ") + (side === n ? "The " : "have the ") + NAME[f.d] + (side === n ? " here is a second distance." : " as a second distance.") + " Climb and time limit are for the distance shown." : "";
    var z = $("cf-0"); z.hidden = !!n; z.textContent = "";
    if (!n) { // never a bare no: say which single change brings races back
      z.appendChild(document.createTextNode("No race in our list fits all of that."));
      [["e", "with any entry status"], ["m", "in other months"], ["s", "in other states"], ["d", "of another distance"]].forEach(function (x) { if (!f[x[0]]) return; var g = but(x[0], ""), c = count(g); if (c) { var q = document.createElement("div"); q.appendChild(link("Show " + races(c) + " " + x[1], g)); z.appendChild(q) } })
    }
    if (tapped) { var u = new URL(location.href); for (var y in f) f[y] ? u.searchParams.set(y, f[y]) : u.searchParams.delete(y); u.hash = ""; try { history.replaceState(null, "", u.pathname + u.search) } catch (err) { } }
  }
  btn.forEach(function (b) { b.onclick = function () { f = but("d", b.dataset.d); draw(1) } });
  Object.keys(sel).forEach(function (k) { sel[k].onchange = function () { f = but(k, sel[k].value); draw(1) } });
  var q = new URLSearchParams(location.search); if (MI[q.get("d")]) f.d = q.get("d"); for (var k in sel) { var v = q.get(k); if (v && [].some.call(sel[k].options, function (o) { return o.value === v })) f[k] = v }
  draw(0);
})();
