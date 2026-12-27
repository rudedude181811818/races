// Free 12-week first 50K plan signup (lead magnet) on every 100 Mile Supply race/guide page and the store pages. Posts to ms-club
// ?route=plan, which emails the dated plan now, 3 training emails over 9 days, then The Long Run weekly newsletter. Added Dec 18 2026.
// Dec 21 (job 640): one-field form (race day and miles fold into a "Change" line), the first race day that gives a full 12 weeks,
// the visitor's real source on the signup, and a one-tap plan offer after a race-guide email signup.
(function () {
  var FN = "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/ms-club?route=plan";
  var LATER = "You're in. We've had a lot of signups today, so your plan can take up to a day to arrive."; // the daily send limit was reached; ms-club mails it from its queue
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  var plus = function (d, n) { return new Date(d.getTime() + n * 864e5); };
  var nice = function (s) { return new Date(s + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }); };
  // Week 1 is the Monday 11 weeks before race week, so the earliest race week starts 77 days after the next Monday (same maths as the plan site).
  var now = new Date(), today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12));
  var first = plus(today, (8 - today.getUTCDay()) % 7 + 77);
  var min = iso(first), max = iso(plus(today, 790)), def = iso(plus(first, 5));
  if (def < "2027-03-27") def = "2027-03-27"; // New Year start: week 1 is Monday, January 4
  var q = new URLSearchParams(location.search), seen = {};
  try { seen = JSON.parse(sessionStorage.getItem("ax_utm") || "null") || {}; } catch (e) { seen = {}; } // the visit's first source, kept by aimax-track
  // Store pages (Netlify): thumb-sized header and footer links on phones (job 777).
  if (document.querySelector("footer.foot")) {
    var st = document.createElement("style");
    st.textContent = "@media screen and (max-width:640px){.logo,nav.links a{display:inline-flex;align-items:center;min-height:44px}nav.links .hide-sm{display:none}footer.foot li{margin:0}footer.foot li a{display:inline-block;padding:11px 0}}";
    document.head.appendChild(st);
  }
  // Product pages (Netlify): arrival date, size help and a way to reach us (nd-0915-g). A page that loads shop.js itself is left alone.
  if (document.getElementById("buy") && !document.querySelector('script[src*="/assets/shop.js"]')) {
    var sh = document.createElement("script"); sh.src = "/races/assets/shop.js"; document.head.appendChild(sh);
  }
  function utm(src) {
    return { utm_source: q.get("utm_source") || seen.s || "races_site", utm_medium: q.get("utm_medium") || seen.m || "plan_box", utm_campaign: q.get("utm_campaign") || seen.c || "free_plan", utm_content: src };
  }
  function send(email, race, base, company, src) {
    return fetch(FN, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email, race: race, base: base, company: company, utm: utm(src) }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j.ok && window.axEv) window.axEv("signup", (/test/i.test(email) ? "test:" : "") + "plan:" + src); return j; });
  }
  var fits = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || "") && s >= min && s <= max; };

  document.querySelectorAll("form[data-plan]").forEach(function (f) {
    var d = f.querySelector("input[name=race]"), base = f.querySelector("select[name=base]"), btn = f.querySelector("button");
    var msg = f.parentNode.querySelector("[data-plan-msg]"), src = f.getAttribute("data-src") || location.pathname;
    if (!d || !base) return;
    var start = fits(f.getAttribute("data-race")) ? f.getAttribute("data-race") : def;
    // Store pages (Netlify) still carry the first version of the box, which didn't say this is a 50K plan.
    if (/^store:/.test(src)) {
      var h = f.parentNode.querySelector("h3"), p = f.parentNode.querySelector("h3 + p");
      if (h) h.textContent = "Free 12-week plan for your first 50K";
      if (p) p.textContent = "Every run for 12 weeks by email, on real dates, plus a calendar file. You also get 3 short training emails, then The Long Run, our weekly newsletter. Unsubscribe anytime.";
    }
    d.min = min; d.max = max; d.value = start; d.removeAttribute("required"); // a required field inside a closed <details> would block the form silently
    var box = document.createElement("details"), sum = document.createElement("summary"), row = document.createElement("div");
    box.setAttribute("data-plan-set", ""); box.style.cssText = "flex:1 1 100%;background:none;border:0;padding:0;margin:0";
    sum.style.cssText = "display:flex;align-items:center;min-height:44px;font-size:14px;font-weight:400;color:#d4d4d4;cursor:pointer";
    row.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;padding:2px 0 6px";
    [d, base].forEach(function (el) { el.style.width = "100%"; el.parentNode.style.flex = "1 1 130px"; row.appendChild(el.parentNode); });
    var show = function () {
      sum.innerHTML = "<span>Race day <b></b>, about <b></b> miles a week. <u>Change</u></span>";
      var b = sum.querySelectorAll("b"); b[0].textContent = nice(d.value || start); b[1].textContent = base.value === "35" ? "35+" : base.value;
    };
    box.appendChild(sum); box.appendChild(row); btn.insertAdjacentElement("afterend", box);
    d.addEventListener("change", show); base.addEventListener("change", show); show();

    f.noValidate = true; // checked below, so a bad date in the closed "Change" line opens it instead of blocking the form silently
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.email.reportValidity()) return;
      var race = d.value || start;
      if (!fits(race)) { box.open = true; msg.textContent = "This plan needs a full 12 weeks. Pick a race day from " + nice(min) + " on."; return; }
      btn.disabled = true; msg.textContent = "Sending your plan...";
      send(f.email.value.trim(), race, Number(base.value), (f.company || {}).value || "", src)
        .then(function (j) {
          btn.disabled = false;
          if (j.ok) { msg.textContent = j.queued ? LATER : "Sent. Check your inbox for the plan (and the spam folder, just in case)."; f.email.value = ""; }
          else msg.textContent = j.error || "That didn't work. Try again?";
        })
        .catch(function () { btn.disabled = false; msg.textContent = "Something went wrong. Try again in a minute."; });
    });
  });

  // After a race-guide or race-update signup (race.js): offer the plan to the same address in one tap. Nothing is sent unless they tap.
  window.msPlanOffer = function (email, after, src) {
    var own = document.querySelector("form[data-plan][data-race]"), race = own && fits(own.getAttribute("data-race")) ? own.getAttribute("data-race") : def;
    var old = after.parentNode.querySelector("[data-plan-offer]"); if (old) old.remove();
    var el = document.createElement("div"), t = document.createElement("p"), b = document.createElement("button"), m = document.createElement("p");
    el.setAttribute("data-plan-offer", ""); el.style.marginTop = "12px";
    t.textContent = "Want the free 12-week 50K plan too? Every run dated for race day " + nice(race) + ", then 3 training emails and our weekly newsletter.";
    b.type = "button"; b.className = "btn"; b.style.width = "100%"; b.textContent = "Yes, send me the plan";
    m.className = "note"; m.setAttribute("role", "status");
    b.addEventListener("click", function () {
      b.disabled = true; m.textContent = "Sending your plan...";
      send(email, race, 25, "", "after:" + src)
        .then(function (j) { if (j.ok) { b.remove(); t.remove(); m.textContent = j.queued ? LATER : "Sent. The plan is on its way to your inbox."; } else { b.disabled = false; m.textContent = j.error || "That didn't work. Try again?"; } })
        .catch(function () { b.disabled = false; m.textContent = "Something went wrong. Try again in a minute."; });
    });
    el.appendChild(t); el.appendChild(b); el.appendChild(m); after.insertAdjacentElement("afterend", el);
  };
})();

/* ---- First tap, first answer (builder, Dec 27 2026) ----
   On a phone the result of these tools starts 750 to 1,550 px down, so the first tap changed nothing on the screen.
   After a visitor changes something, one line at the bottom says the result and a button goes to it.
   It leaves by itself while the result is on the screen. The button's words are the count in aimax_web_events (click, "Show my result"). */
(function () {
  if (typeof document === "undefined" || !document.getElementById) return;
  var m = /^\/races\/([^\/]+)\//.exec(location.pathname), $ = function (i) { return document.getElementById(i); };
  var tx = function (i) { var e = $(i); return e ? (e.innerText || e.textContent || "").replace(/\s*\n\s*/g, "\n").trim() : ""; };
  var one = function (s) { return s.split(/\.\s+(?=[A-Z])/)[0].replace(/\.$/, "") + "."; };
  var T = { // page: [where the result starts, the line]
    "1000-miles-in-a-year": ["st", function () { return one(tx("verdict")); }],
    "couch-to-half-marathon": ["verdict", function () { return one(tx("verdict")); }],
    "shift-work-running-plan": ["sum", function () { return one(tx("sum")); }],
    "when-to-start-training-for-a-100-miler": ["ttl", function () { var s = tx("sum").split("\n"); return /week 1/i.test(s[1] || "") ? tx("ttl") + ". Week 1: " + s[0] + "." : tx("ttl"); }],
    "100-mile-pace-calculator": ["ttl", function () { var s = tx("sum").split("\n"); return /per mile/.test(s[1] || "") ? tx("ttl") + ": " + s[0] + " a mile." : tx("ttl"); }],
    "crew-sheet": ["who", function () { return tx("sub"); }]
  }[m && m[1]];
  if (!T || !$(T[0])) return;
  var bar, txt, used = false, wait, at = 0, to = $(T[0]);
  function make() {
    var st = document.createElement("style");
    st.textContent = "#ansbar{position:fixed;left:0;right:0;bottom:0;z-index:20;background:#1b210f;border-top:2px solid #92be2b;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));display:flex;gap:12px;align-items:center;box-shadow:0 -8px 24px rgba(0,0,0,.5)}#ansbar[hidden]{display:none}#ansbar p{margin:0;flex:1;font-size:15px;line-height:1.35;font-weight:600;color:#f3f6ea}#ansbar button{flex:none;min-height:44px;padding:0 14px;border:0;border-radius:8px;background:#92be2b;color:#10130a;font:700 15px Inter,system-ui,sans-serif;cursor:pointer}@media(min-width:900px){#ansbar{justify-content:center}#ansbar p{flex:none;max-width:640px}}@media print{#ansbar{display:none!important}}";
    document.head.appendChild(st);
    bar = document.createElement("div"); bar.id = "ansbar"; bar.hidden = true;
    bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Your result");
    txt = document.createElement("p"); bar.appendChild(txt);
    var b = document.createElement("button"); b.type = "button"; b.textContent = "Show my result"; bar.appendChild(b);
    b.onclick = function () {
      if (!to.hasAttribute("tabindex")) to.setAttribute("tabindex", "-1");
      var head = document.querySelector("header.top"), y = to.getBoundingClientRect().top + window.pageYOffset - (head ? head.offsetHeight : 0) - 14;
      bar.hidden = true; window.scrollTo(0, y); to.focus({ preventScroll: true });
    };
    document.body.appendChild(bar);
  }
  function look() { // only while the result is still below the screen
    if (!used) return;
    var r = to.getBoundingClientRect(), s = r.height && r.top > window.innerHeight - 70 ? T[1]() : "";
    if (!bar && s) make();
    if (!bar) return;
    if (s && s !== txt.textContent) txt.textContent = s;
    var was = bar.hidden; bar.hidden = !(s && s.length > 3);
    if (was && !bar.hidden && at) { // never cover what was just tapped
      var d = at - window.pageYOffset - (window.innerHeight - bar.offsetHeight - 12);
      if (d > 0 && d < 200) window.scrollBy({ top: d, behavior: "smooth" });
    }
    at = 0;
  }
  function soon(e) {
    var t = e.target;
    if (!t || !t.closest || t.closest("#ansbar") || !t.closest("main") || t.closest("form[data-planbox],details")) return;
    if (e.type === "click" && !t.closest("button[aria-pressed]")) return;
    if (/^(email|email2|em|company)$/.test(t.id || t.name || "")) return;
    at = (t.closest("button,select,input,label") || t).getBoundingClientRect().bottom + window.pageYOffset;
    used = true; clearTimeout(wait); wait = setTimeout(look, 120);
  }
  ["click", "change", "input"].forEach(function (n) { document.addEventListener(n, soon, true); }); // capture: the tools redraw their buttons on a tap
  window.addEventListener("scroll", function () { if (used) look(); }, { passive: true });
  window.addEventListener("resize", look);
})();
