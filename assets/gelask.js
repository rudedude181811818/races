// One question about the running gel we are making, with the sign-up for the gel list under it (Jan 1 2027, thread "Get runners on the gel list").
// Before this, the way to the list was: read a guide to the end, follow a link, answer two questions, type an email. Nobody did. Here the first tap is a flavor.
// Lives in <div data-gel-ask="<where>">, made by gelask.mjs, and on 100milesupply.com/gel/. Without script the link inside stays.
// Counting, nothing to set up: a tap on a flavor is a click on that page in aimax_web_events (label "Salted lime"), a sign-up is event signup "gel-<flavor>:<where>"
// and a row in aimax_list_signups (list gel, path /gel/?flavor=..&problem=&src=<where>).
// It is not for sale and nobody can pay for it: never write a date, our price or "order" here before there is a real gel. The prices below are a question.
(function () {
  var API = "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/aimax-list?route=join";
  var FLAVORS = [["salted-maple", "Salted maple"], ["salted-lime", "Salted lime"], ["plain", "Plain, almost no flavor"], ["cola", "Flat cola"], ["other", "Something else"]];
  var PRICES = ["$2 or less", "$2.50", "$3", "$3.50 or more"]; // for one packet; asked after the sign-up so it can't cost us one (Jan 1 2027, Max: a free yes isn't a sale)
  var PROBLEMS = ["Too sweet", "Too thick", "Upsets my stomach", "I get sick of the flavor", "Costs too much", "Nothing, I like mine"];
  function get(k) { try { return localStorage.getItem(k) || ""; } catch (_) { return ""; } }
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; }
  function press(row, b) { [].forEach.call(row.children, function (o) { o.setAttribute("aria-pressed", String(o === b)); }); }
  var boxes = document.querySelectorAll("[data-gel-ask]"); if (!boxes.length) return;
  var st = el("style");
  st.textContent = ".gelask .gr{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}.gelask .gr button{min-height:46px;padding:8px 14px;border:1px solid #525252;border-radius:10px;background:#0f0f0f;color:#f5f5f5;font:600 16px/1.25 inherit;font-family:inherit;cursor:pointer}.gelask .gr button[aria-pressed=true]{border-color:#92be2b;background:#1b210f}.gelask form{margin:16px 0 0}.gelask .gi{display:flex;flex-wrap:wrap;gap:8px}.gelask input{box-sizing:border-box;flex:1 1 200px;min-width:0;width:100%;min-height:48px;margin:0;padding:11px 13px;font-size:16px;font-family:inherit;border:1px solid #525252;border-radius:10px;background:#0f0f0f;color:#f5f5f5}.gelask .gi .btn{flex:1 1 150px;min-height:48px;margin:0}.gelask .go{margin:0 0 10px}.gelask .hp{position:absolute;left:-9999px}.gelask [hidden]{display:none!important}.gelask.gelask .gq{margin:18px 0 0;font-weight:700}.gelask.gelask .gn{font-size:14px;color:#a3a3a3;margin:10px 0 0}.gelask :focus-visible{outline:3px solid #92be2b;outline-offset:2px}@media print{.gelask{display:none!important}}";
  document.head.appendChild(st);
  [].forEach.call(boxes, function (box) {
    var src = box.getAttribute("data-gel-ask"), full = box.hasAttribute("data-gel-full"), pick = "";
    if (get("ax_list_gel") && !full) { box.hidden = true; return; } // already on the list: don't ask again
    var old = box.querySelector("[data-gel-link]"); if (old) old.remove();
    var row = el("div", "gr"); row.setAttribute("role", "group"); row.setAttribute("aria-label", "Gel flavors");
    var f = el("form"), why = el("p"), own = el("input", "go"), line = el("div", "gi"), mail = el("input"), hp = el("input", "hp"), go = el("button", "btn", "Put me on the gel list"), msg = el("p"), note = el("p", "gn");
    f.noValidate = true; f.hidden = true; msg.setAttribute("role", "status"); msg.hidden = true;
    own.type = "text"; own.maxLength = 40; own.placeholder = "Which flavor?"; own.setAttribute("aria-label", "Your own flavor"); own.autocomplete = "off"; own.hidden = true;
    mail.type = "email"; mail.name = "email"; mail.required = true; mail.placeholder = "you@email.com"; mail.autocomplete = "email"; mail.setAttribute("aria-label", "Email");
    hp.name = "company"; hp.tabIndex = -1; hp.autocomplete = "off"; hp.setAttribute("aria-hidden", "true"); go.type = "submit";
    note.appendChild(document.createTextNode("Emails about the gel only. Unsubscribe anytime. ")); var pv = el("a", "", "Privacy"); pv.href = "/privacy/"; note.appendChild(pv);
    FLAVORS.forEach(function (x) {
      var b = el("button", "", x[1]); b.type = "button"; b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        pick = x[0]; press(row, b); own.hidden = pick !== "other"; f.hidden = false; msg.hidden = true;
        why.textContent = (pick === "other" ? "Tell us which one." : "Got it, " + x[1].split(",")[0].toLowerCase() + ".") + " The first batch will be small, and the gel list hears about it before anyone else.";
        if (pick === "other") own.focus();
      });
      row.appendChild(b);
    });
    line.appendChild(mail); line.appendChild(go); [why, own, line, hp, note].forEach(function (n) { f.appendChild(n); });
    [row, f, msg].forEach(function (n) { box.appendChild(n); });
    // The answers are counted as clicks with their own words; the visitor number (vid) joins them to the sign-up.
    function ask(text, list, one) {
      var p = el("p", "gq", text), q = el("div", "gr"); q.setAttribute("role", "group"); q.setAttribute("aria-label", text);
      list.forEach(function (t) { var b = el("button", "", t); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.addEventListener("click", function () { if (one) press(q, b); else b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); }); q.appendChild(b); });
      box.appendChild(p); box.appendChild(q);
    }
    function say(t) { msg.hidden = false; msg.textContent = t; }
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (hp.value) return;
      var typed = own.value.replace(/[&=,<>]/g, " ").replace(/\s+/g, " ").trim(), email = mail.value.trim();
      if (pick === "other" && !typed) { say("Type the flavor you want."); own.focus(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) { say("Please check your email address."); mail.focus(); return; }
      go.disabled = true;
      fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ list: "gel", email: email, host: "100milesupply.com", path: "/gel/?flavor=" + (pick === "other" ? "other:" + typed : pick) + "&problem=&src=" + src, vid: get("ax_vid") }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          go.disabled = false; if (!j.ok) { say(j.error || "That didn't work. Try again?"); return; }
          try { localStorage.setItem("ax_list_gel", "1"); } catch (_) {}
          try { if (window.axEv) window.axEv("signup", (/test|example|resend\.dev/i.test(email) ? "test:" : "") + "gel-" + pick + ":" + src); } catch (_) {}
          f.remove(); row.remove(); say("You're on the gel list. Two quick ones, if you like.");
          ask("What would you pay for one gel like that?", PRICES, true); ask("What goes wrong with the gels you use now?", PROBLEMS, false);
        })
        .catch(function () { go.disabled = false; say("Something went wrong. Try again in a minute."); });
    });
  });
})();
