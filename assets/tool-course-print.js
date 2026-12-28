/* The course print page (/races/course-print/). The watch file is read here and never leaves the phone. Only the drawing (a shape and the typed words, tool-print-draw.js)
   goes to ms-print, and only when someone taps Buy, so the print file can be opened again from the email. */
(function () {
"use strict";
var P = window.MSPrint, API = "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/ms-print", KEEP = "ms-course-print", MARK = "Made free at 100milesupply.com/print";
var TEST = /utm_source=aimax_check|[?&]test=1/.test(location.search) || /AIMaxSiteCheck/.test(navigator.userAgent);
var $ = function (id) { return document.getElementById(id); }, FIELDS = ["title", "place", "date", "dist", "time", "climb", "dark", "line"], d = P.sample(), mine = false, paid = false, token = (/[?&]o=([0-9a-f-]{36})/.exec(location.search) || [])[1];
function ev(l) { try { if (window.axEv) window.axEv("tool", (TEST ? "test:" : "") + "print:" + l); } catch (_) {} }
function say(id, text, bad) { var m = $(id); m.textContent = text || ""; m.hidden = !text; m.className = "msg" + (text ? bad ? " err" : " ok" : ""); }
function keep() { if (mine && !paid) try { localStorage.setItem(KEEP, JSON.stringify(d)); } catch (_) {} }
function show() {
  var c = $("pic"), wide = Math.min(1400, Math.round((c.clientWidth || 340) * Math.min(window.devicePixelRatio || 1, 3))); c.width = wide; c.height = Math.round(wide * P.H / P.W);
  P.paint(c.getContext("2d"), P.draw(d), wide / P.W); c.setAttribute("aria-label", (mine || paid ? "Your print: " : "Sample print: ") + [d.t.title, d.t.dist, d.t.time].filter(Boolean).join(", "));
  $("tag").hidden = mine || paid; $("edit").hidden = !(mine || paid); $("buybox").hidden = !mine || paid; $("donebox").hidden = !paid; $("pickbox").hidden = $("how").hidden = paid; $("again").hidden = !mine; $("pick").hidden = mine;
  document.querySelectorAll("[data-style]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.style === d.s)); });
  var no = P.missing(FIELDS.map(function (f) { return d.t[f]; }).join(" ")); say("lmsg", no.length ? "The print can't show these: " + no.join(" ") + ". Please leave them out." : "", true);
}
function fill() { FIELDS.forEach(function (f) { $("f-" + f).value = d.t[f] || ""; }); $("f-units").value = d.u; $("f-units").disabled = !d.raw; }
function start(x) { d = x; mine = true; fill(); show(); keep(); }

function pick(files) {
  if (!files || !files.length) return; files = [].slice.call(files); say("fmsg", "Reading your run\u2026"); ev("file");
  new Promise(function (ok) { setTimeout(ok, 30); }).then(function () { return Promise.all(files.map(P.open)); }).then(function (l) {
    var x = P.design(P.join(l), d.u); if (mine) { ["title", "place", "line"].forEach(function (f) { if (d.t[f]) x.t[f] = d.t[f]; }); x.s = d.s; } start(x); ev("drawn");
    say("fmsg", x.h.length ? x.n.length ? "Here it is. Check the words below." : "Here it is. You finished in daylight, so there is no night on it." : "Here it is. This file has no times in it, so there are no hours and no night. Type your finish time below."); $("pic").scrollIntoView({ block: "start", behavior: "smooth" });
  }).catch(function (e) { ev("nofile"); say("fmsg", /[.]$/.test(e.message || "") ? e.message : "We couldn't read that file. Please try the GPX or FIT file of your run.", true); });
}
function name() { return (d.t.title || "my race").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "my-race"; }
function save(blob, file, id) {
  var f; try { f = new File([blob], file, { type: blob.type }); } catch (_) {}
  var phone = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  if (phone && f && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function (e) { if (e.name !== "AbortError") link(); });
  link();
  function link() { var a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); say(id, "Saved as " + file + "."); }
}
function picture() { var c = document.createElement("canvas"); c.width = 1080; c.height = 1440; P.paint(c.getContext("2d"), P.draw(d, MARK), 1080 / P.W); ev("picture"); c.toBlob(function (b) { if (b) save(b, name() + ".png", paid ? "dmsg" : "bmsg"); else say(paid ? "dmsg" : "bmsg", "Your browser couldn't make the picture. A screenshot of the preview works too.", true); }, "image/png"); }

function buy() {
  if (P.missing(FIELDS.map(function (f) { return d.t[f]; }).join(" ")).length) return $("lmsg").scrollIntoView({ block: "center" });
  if (!d.t.title.trim()) { say("bmsg", "Give your print a title first: your race, or anything you like.", true); return $("f-title").focus(); }
  var b = $("buy"); b.disabled = true; say("bmsg", "Opening the payment page\u2026"); keep(); ev("buy");
  fetch(API + "?route=checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ design: { v: 1, r: d.r, n: d.n, h: d.h, p: d.p, u: d.u, s: d.s, t: d.t }, test: TEST }) }).then(function (r) { return r.json(); }).then(function (r) { if (!r.url) throw new Error(r.error || ""); location.href = r.url; })
    .catch(function (e) { b.disabled = false; say("bmsg", /[.]$/.test(e.message || "") ? e.message : "The payment page didn't open, and you have not been charged. Please try again in a minute.", true); });
}
/* After paying, and from the email. Stripe can need a few seconds, so ask again for a minute. */
function order(n) {
  $("pickbox").hidden = true; if (!n) say("omsg", "Checking your payment\u2026");
  fetch(API + "?route=order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: token }) }).then(function (r) { return r.json(); }).then(function (r) {
    if (r.status === "paid") { paid = true; d = r.design; try { localStorage.removeItem(KEEP); } catch (_) {} say("omsg", ""); fill(); show(); if (/[?&]new=1/.test(location.search)) ev("paid"); return; }
    if (r.status === "refunded") return say("omsg", "This order was refunded, so its print file is closed.", true);
    if (r.status === "missing") return say("omsg", "We can't find that order. Please use the link in your email, or write to us on the help page.", true);
    if (n < 15) return setTimeout(function () { order(n + 1); }, 4000);
    say("omsg", "Your payment isn't confirmed yet. The link to your print comes by email as soon as it is, usually within 10 minutes.", true);
  }).catch(function () { if (n < 15) setTimeout(function () { order(n + 1); }, 4000); else say("omsg", "We can't reach our server. Please open this page again in a few minutes. Your order is safe.", true); });
}

$("file").addEventListener("change", function () { pick(this.files); this.value = ""; }); $("file2").addEventListener("change", function () { pick(this.files); this.value = ""; });
var card = $("frame"); ["dragover", "drop"].forEach(function (e) { card.addEventListener(e, function (x) { x.preventDefault(); if (e === "drop" && !paid) pick(x.dataTransfer.files); }); });
FIELDS.forEach(function (f) { $("f-" + f).addEventListener("input", function () { d.t[f] = this.value; show(); keep(); }); });
$("f-units").addEventListener("change", function () { d.u = this.value; if (d.raw) { d.t.dist = P.lengthText(d.raw.m, d.u); if (d.p.length) d.t.climb = P.climbText(d.raw.up, d.u); fill(); } show(); keep(); });
document.querySelectorAll("[data-style]").forEach(function (b) { b.addEventListener("click", function () { d.s = b.dataset.style; show(); keep(); }); });
$("share").addEventListener("click", picture); $("share2").addEventListener("click", picture); $("buy").addEventListener("click", buy);
$("get").addEventListener("click", function () { ev("pdf"); save(new Blob([P.pdf(P.draw(d))], { type: "application/pdf" }), name() + "-18x24.pdf", "dmsg"); });
var w = innerWidth; addEventListener("resize", function () { if (innerWidth !== w) { w = innerWidth; show(); } }); addEventListener("pageshow", function () { $("buy").disabled = false; });
if (!token) try { var old = JSON.parse(localStorage.getItem(KEEP) || "null"); if (old && old.v === 1 && old.r.length > 3) start(old); } catch (_) {}
show(); if (token) order(0);
})();
