// The help and refund form (build.mjs, /races/help/). Says "sent" only after the server has saved the message.
(function () {
  var f = document.getElementById("help"), say = document.getElementById("help-say"), btn = f.querySelector("button"), topic = new URLSearchParams(location.search).get("topic");
  if (topic && f.topic.querySelector('option[value="' + topic.replace(/[^a-z]/g, "") + '"]')) f.topic.value = topic;
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var order = ""; try { order = sessionStorage.getItem("ms_help_order") || ""; } catch (x) { /* private window */ }
    btn.disabled = true; say.textContent = "Sending…";
    fetch(window.RACES_API + "?route=contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic: f.topic.value, email: f.email.value, message: f.message.value, site: f.site.value, order: order }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.ok, say: j.say }; }); })
      .then(function (r) { say.textContent = r.say || (r.ok ? "Thanks." : "That didn't send. Your text is still here: please try again."); btn.disabled = false; if (r.ok) f.message.value = ""; })
      .catch(function () { say.textContent = "That didn't send. Your text is still here: please try again, or write to support@100milesupply.com."; btn.disabled = false; });
  });
})();
