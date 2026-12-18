// Free 12-week plan signup (lead magnet) on every 100 Mile Supply race/guide page. Posts to ms-club ?route=plan, which emails the
// dated plan now, 3 training emails over 9 days, then The Long Run weekly newsletter. Added Dec 18 2026.
(function () {
  var FN = "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/ms-club?route=plan";
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  var now = new Date(); now.setUTCHours(12, 0, 0, 0);
  var min = new Date(now.getTime() + 76 * 864e5);
  var def = new Date(now.getTime() + 84 * 864e5); while (def.getUTCDay() !== 6) def = new Date(def.getTime() + 864e5);
  var q = new URLSearchParams(location.search);
  document.querySelectorAll("form[data-plan]").forEach(function (f) {
    var d = f.querySelector("input[name=race]");
    if (d) { d.min = iso(min); d.max = iso(new Date(now.getTime() + 790 * 864e5)); if (!d.value) d.value = iso(def); }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = f.parentNode.querySelector("[data-plan-msg]"), email = f.email.value.trim(), btn = f.querySelector("button");
      var utm = { utm_source: q.get("utm_source") || "races_site", utm_medium: q.get("utm_medium") || "plan_box", utm_campaign: q.get("utm_campaign") || "free_plan", utm_content: f.getAttribute("data-src") || location.pathname };
      btn.disabled = true; msg.textContent = "Sending your plan...";
      fetch(FN, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email, race: d ? d.value : iso(def), base: Number((f.base || {}).value || 25), company: (f.company || {}).value || "", utm: utm }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          btn.disabled = false;
          if (j.ok) { msg.textContent = "Sent. Check your inbox for week 1 (and the spam folder, just in case)."; f.reset(); if (d) d.value = iso(def); if (window.axEv) window.axEv("signup", (/test/i.test(email) ? "test:" : "") + "plan:" + (f.getAttribute("data-src") || "")); }
          else msg.textContent = j.error || "That didn't work. Try again?";
        })
        .catch(function () { btn.disabled = false; msg.textContent = "Something went wrong. Try again in a minute."; });
    });
  });
})();
