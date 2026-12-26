// Help on the shop's product and cart pages (nd-0915-g, Dec 23 2026): a real arrival date, a size from a shirt you own, and a form that reaches us.
// The shop pages are on Netlify, in no repo. They already load planbox.js from here, and that loads this file when the page has a buy form.
// No numbers are kept here: the days come from the page's own shipping sentence, the sizes from its own chart. Can't read them? Then nothing is added.
// shopline.mjs uses arrive() for the race guides. Undo: take the shop.js lines out of planbox.js.
(function (root) {
  var D = function (y, m, d) { return new Date(Date.UTC(y, m, d, 12)); }, key = function (d) { return d.toISOString().slice(0, 10); };
  var nth = function (y, m, wd, n) { var d = D(y, m, 1); return D(y, m, 1 + (wd - d.getUTCDay() + 7) % 7 + (n - 1) * 7); };
  // Days without mail, plus Dec 24 and 31, when many print partners are closed (printify.com/network-fulfillment-status, read Dec 23 2026).
  function closed(y) {
    var out = {}, add = function (d) { out[key(d)] = 1; };
    [[0, 1], [5, 19], [6, 4], [10, 11], [11, 25]].forEach(function (x) { var d = D(y, x[0], x[1]); add(d); if (d.getUTCDay() === 0) add(D(y, x[0], x[1] + 1)); });
    [nth(y, 0, 1, 3), nth(y, 1, 1, 3), nth(y, 8, 1, 1), nth(y, 9, 1, 2), nth(y, 10, 4, 4)].forEach(add);
    var last = D(y, 5, 0); add(D(y, 4, 31 - (last.getUTCDay() + 6) % 7)); // Memorial Day: last Monday in May
    add(D(y, 11, 24)); add(D(y, 11, 31));
    return out;
  }
  function workdays(from, n) {
    var d = D(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
    while (n > 0) { d = new Date(d.getTime() + 864e5); var w = d.getUTCDay(); if (w && w !== 6 && !closed(d.getUTCFullYear())[key(d)]) n--; }
    return d;
  }
  function arrive(from, min, max) { return { first: workdays(from, min), last: workdays(from, max) }; }
  // "prints in 2–5 business days, then ships in 3–7 business days" is 5 to 12; "arrives in 5–12 business days" is 5 to 12.
  function days(text) {
    var a = 0, b = 0, n = 0; String(text).replace(/(\d+)\s*[–-]\s*(\d+) business days/g, function (_, x, y) { a += +x; b += +y; n++; });
    return n && n < 3 && a <= b && b < 60 ? [a, b] : null;
  }
  var nice = function (d, year) { var o = { month: "short", day: "numeric", timeZone: "UTC" }; if (year) o.year = "numeric"; return d.toLocaleDateString("en-US", o); };
  function dateLine(today, text) {
    var n = days(text); if (!n) return "";
    var a = arrive(today, n[0], n[1]), xmas = D(today.getUTCFullYear(), 11, 25), before = today < xmas && today.getUTCMonth() >= 10 && a.last >= xmas;
    return "Order today and it should arrive between " + nice(a.first) + " and " + nice(a.last, 1) + "." +
      (!before ? "" : a.first >= xmas ? " It will not be there for Christmas." : " Don't count on it for Christmas.");
  }
  // rows: [[size, width]]. The closest width; exactly between two, the bigger one, because a tight shirt can't be sent back.
  function pick(rows, w) {
    if (!(w > 0) || !rows.length) return null;
    var lo = rows[0], hi = rows[rows.length - 1];
    if (w < lo[1] - 1) return { none: "small", row: lo };
    if (w > hi[1] + 1) return { none: "big", row: hi };
    return { row: rows.reduce(function (p, r) { return Math.abs(r[1] - w) <= Math.abs(p[1] - w) ? r : p; }) };
  }
  root.MSShop = { arrive: arrive, dateLine: dateLine, days: days, pick: pick };
  if (typeof document === "undefined") return;

  var now = new Date(), today = D(now.getFullYear(), now.getMonth(), now.getDate());
  function note(text, cls) { var p = document.createElement("p"); p.className = "note " + cls; p.textContent = text; return p; }
  function notesWith(box, re) { return [].filter.call(box.querySelectorAll("p.note"), function (p) { return re.test(p.textContent) && !p.closest("details"); })[0]; }
  function helpLink(words) { var a = document.createElement("a"); a.href = "/races/help/?topic=other"; a.textContent = words; return a; }

  var form = document.getElementById("buy");
  if (form && !document.querySelector(".ms-date")) {
    var made = notesWith(form.parentNode, /business days/), line = made && dateLine(today, made.textContent);
    if (line) { var p = note("", "ms-date"), b = document.createElement("b"); b.textContent = line; p.appendChild(b); made.insertAdjacentElement("beforebegin", p); }
    var chart = document.getElementById("size-chart"), rows = [], heads = chart ? [].map.call(chart.querySelectorAll("th"), function (t) { return t.textContent; }) : [];
    if (/^Width \(in\)/.test(heads[1] || "") && /^Sleeve/.test(heads[3] || "")) [].forEach.call(chart.querySelectorAll("tbody tr"), function (tr) {
      var c = tr.children, w = parseFloat(c[1].textContent); if (w > 0) rows.push([c[0].textContent.trim(), w]);
    });
    if (rows.length) {
      var box = document.createElement("div"); box.className = "ms-size"; box.style.cssText = "margin:0 0 16px;padding:12px 14px;border:1px solid #333;border-radius:10px";
      box.innerHTML = '<label for="ms-w" style="display:block;font-weight:700;margin:0 0 4px">Not sure? Measure a shirt you like</label>' +
        '<p class="note" style="margin:0 0 8px">Lay it flat. Measure straight across, armpit to armpit, in inches.</p>' +
        '<input id="ms-w" inputmode="decimal" autocomplete="off" placeholder="e.g. 21.5" style="width:120px;font-size:16px;padding:11px 12px;border-radius:10px;border:1px solid #333;background:#0f0f0f;color:#f5f5f5">' +
        '<p id="ms-say" role="status" style="margin:8px 0 0"></p>';
      var opts = form.querySelector("fieldset.opts"); opts.insertAdjacentElement("afterend", box);
      var say = box.querySelector("#ms-say");
      box.querySelector("input").addEventListener("input", function () {
        var w = parseFloat(this.value.replace(",", ".")), r = pick(rows, w);
        say.textContent = "";
        if (!r || w < 10) return;
        if (w > 45) { say.textContent = "That looks like centimeters, or all the way around. We need the flat width in inches."; return; }
        if (r.none) { say.textContent = "Our " + (r.none === "big" ? "largest" : "smallest") + " size, " + r.row[0] + ", is " + r.row[1] + " in across. That is " + (r.none === "big" ? "narrower" : "wider") + " than your shirt, so this one may not fit you."; return; }
        say.textContent = "Closest: " + r.row[0] + ", " + r.row[1] + " in across. ";
        var radio = [].filter.call(form.querySelectorAll("input[name=variant]"), function (i) { var l = form.querySelector('label[for="' + i.id + '"]'); return l && l.textContent.trim() === r.row[0]; })[0];
        if (!radio) return;
        var b = document.createElement("button"); b.type = "button"; b.textContent = "Pick " + r.row[0]; b.style.cssText = "min-height:44px;padding:0 16px;font:inherit;font-weight:700;border-radius:10px;border:1px solid #92be2b;background:none;color:#f5f5f5;cursor:pointer";
        b.addEventListener("click", function () { radio.checked = true; radio.dispatchEvent(new Event("change", { bubbles: true })); b.textContent = r.row[0] + " picked"; });
        say.appendChild(b);
      });
    }
    var policy = [].filter.call(document.querySelectorAll("details p.note"), function (p) { return /returns/i.test(p.textContent); })[0];
    if (policy) { policy.appendChild(document.createTextNode(" · ")); policy.appendChild(helpLink("Send us a message")); }
  }

  // The cart is drawn again after every change, so look again each time.
  var cart = document.getElementById("cart");
  if (cart) {
    var see = function () {
      var sum = cart.querySelector(".summary"); if (!sum || sum.querySelector(".ms-date")) return;
      var n = notesWith(sum, /business days/), text = n && dateLine(today, n.textContent);
      if (text) sum.insertBefore(note(text, "ms-date"), sum.querySelector("#checkout"));
    };
    new MutationObserver(see).observe(cart, { childList: true, subtree: true }); see();
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
