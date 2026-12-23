// How a race plan looks: one week, the weeks at a glance, the key and the notes. The guide (planoffer.mjs, planoffer.js) and the buyer's page (plan.js) draw with
// this same file, so what a visitor sees before paying is what they get. No page access and no network. Needs firstweek.js and planmaker.js first.
(function (root) {
  "use strict";
  var F = root.FirstWeek, M = root.PlanMaker;
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function short(iso) { return F.nice(iso).replace(/, \d+$/, "").replace(/^(\w{3})\w*/, "$1"); }
  function up(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  /** "Tue: 5 miles, easy" -> { day, run: "5 mi", text: "Easy", kind }. Older plans written in free words come back whole. */
  function row(t) {
    var m = /^(\w{3}): (?:([\d.]+) (miles?|km)\b(?:, )?)?([\s\S]*)$/.exec(t); if (!m) return { day: "", run: "", text: t, kind: "" };
    if (m[2]) return { day: m[1], run: m[2] + (m[3] === "km" ? " km" : " mi"), text: up(m[4]), kind: "run" };
    if (/^RACE DAY/.test(m[4])) return { day: m[1], run: "Race", text: m[4], kind: "race" };
    var r = /^Rest\b[.,]? ?([\s\S]*)$/.exec(m[4]); return r ? { day: m[1], run: "Rest", text: up(r[1]), kind: "rest" } : { day: m[1], run: "", text: up(m[4]), kind: "" };
  }
  /** One week. start = its Monday (the buyer can move the race date). */
  function week(w, start) {
    var u = w.unit === "km" ? "km" : "miles", from = start || w.start, sum = [];
    if (w.miles != null) sum.push("<b>" + esc(w.miles) + "</b> " + u); if (w.long) sum.push("long run <b>" + esc(w.long) + "</b>"); if (w.vert_ft) sum.push("<b>" + esc(M.comma(w.vert_ft)) + "</b> " + (w.unit === "km" ? "m" : "ft") + " climbing"); if (w.hours) sum.push("about <b>" + esc(w.hours) + "</b> hours");
    return '<div class="week pv"><h3>Week ' + esc(w.n) + ' <span class="pill">' + esc(w.phase) + "</span></h3><p class=\"note\">" + (from ? esc(short(from) + " to " + short(F.add(from, 6)) + ", " + F.add(from, 6).slice(0, 4)) + ". " : "") + esc(w.focus || "") + '</p><p class="pv-sum">' + sum.join(" · ") + "</p><ol>" +
      (w.days || []).map(function (t, i) { var r = row(t); return '<li data-d="' + esc(t) + '"' + (r.kind ? ' class="pv-' + r.kind + '"' : "") + "><span class=\"pv-d\">" + esc(r.day) + (r.day && from ? " <small>" + esc(short(F.add(from, i))) + "</small>" : "") + '</span> <b class="pv-m">' + esc(r.run) + "</b> <span>" + esc(r.text) + "</span></li>"; }).join("") + "</ol></div>";
  }
  /** All weeks in one table with a bar for the miles. starts(n) gives the Monday of week n. */
  function glance(weeks, starts) {
    var u = weeks[0] && weeks[0].unit === "km" ? ["Km", "Climb, m"] : ["Miles", "Climb, ft"], top = Math.max.apply(null, weeks.map(function (w) { return w.miles || 0; })) || 1;
    return '<table class="pv-all"><thead><tr><th>Week</th><th>Part</th><th class="n">' + u[0] + '</th><th class="n">Long run</th><th class="n">' + u[1] + "</th></tr></thead><tbody>" + weeks.map(function (w) {
      return '<tr><th scope="row">' + w.n + "<small>" + esc(short(starts ? starts(w.n) : w.start)) + "</small></th><td>" + esc(w.phase) + '<i style="width:' + Math.round(w.miles / top * 100) + '%"></i></td><td class="n">' + w.miles + '</td><td class="n">' + (w.long || "-") + '</td><td class="n">' + (w.vert_ft ? M.comma(w.vert_ft) : "-") + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  /** "Heat: ..." gets its first word in bold. */
  function notes(list) { return "<ul>" + list.map(function (t) { var m = /^([A-Z][^:.]{2,30}): ([\s\S]*)$/.exec(t); return "<li>" + (m ? "<b>" + esc(m[1]) + ".</b> " + esc(up(m[2])) : esc(t)) + "</li>"; }).join("") + "</ul>"; }
  var KEY = [["Easy", "you can talk in full sentences. Most of your running is this"], ["Steady", "an effort you could hold for hours. You can still speak a short sentence"], ["Hard uphill hiking", "fast walking up a steep hill, hands on your knees if it helps"], ["Climbing", "all the uphill of the week added together, from your watch or map"], ["Taper", "the easier weeks before the race, so you start rested"]];
  function key() { return '<dl class="pv-key">' + KEY.map(function (k) { return "<div><dt>" + k[0] + "</dt><dd>" + up(k[1]) + ".</dd></div>"; }).join("") + "</dl>"; }
  var CSS = ".pv ol{margin-top:6px}.week.pv li{display:grid;grid-template-columns:58px 62px 1fr;gap:8px;padding:8px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.45}.week.pv li:last-child{border:0}.pv-d{font-weight:700}.pv-d small{display:block;font-weight:400;color:var(--muted);font-size:12px}.pv-m{white-space:nowrap}.pv-rest,.pv-rest .pv-m{color:var(--muted)}.pv-rest .pv-m{font-weight:400}.pv-race .pv-m{color:var(--accent)}.pv>.note{margin:2px 0}.pv-sum{margin:2px 0;font-size:14px}@media screen{#plan-root input,#plan-root select{color-scheme:dark}}" +
    ".pv-all th small{display:block;font-weight:400;color:var(--muted);text-transform:none;letter-spacing:0}.pv-all th[scope=row]{color:var(--text)}.pv-all i{display:block;height:6px;margin-top:5px;border-radius:3px;background:var(--accent);-webkit-print-color-adjust:exact;print-color-adjust:exact}.pv-key{margin:0;display:grid;gap:8px}.pv-key dt{font-weight:700;display:inline}.pv-key dt:after{content:\": \"}.pv-key dd{display:inline;margin:0}" +
    "@media (max-width:560px){.pv-all td,.pv-all th{padding:8px 6px}.week.pv{padding:14px 12px}}" +
    "@media print{.week.pv li{grid-template-columns:66px 42px 1fr;gap:6px;padding:2px 0;font-size:8.5pt;line-height:1.3;border-bottom:1px solid #ddd}.pv-d small{display:inline;font-size:7pt}.pv-d{white-space:nowrap}.pv-sum{font-size:8.5pt}#weeks{display:grid;grid-template-columns:1fr 1fr;gap:6px;align-items:start}#weeks .week{margin:0}.pv-all td,.pv-all th{padding:2px 6px}.pv-all th small{display:inline;margin-left:6px}.pv-all i{height:4px;margin-top:2px}.pv-key{grid-template-columns:1fr 1fr;font-size:9pt;gap:3px 14px}}";
  /** Kit lines without an amount to drink per hour: thirst decides, and a number is read as a target. Kits written before Dec 23 2026 have one ("Fill bottles for
   * 450-750 ml an hour"). Only that part of the line goes, and the first one becomes FILL. Used for the buyer's page and for the sample on the guides. */
  var AMOUNT = /\b(?:ml|millilit(?:er|re)s?|oz|ounces?|lit(?:er|re)s?|cups?|bottles?|flasks?)\b[^.;]*?(?:\b(?:an|a|per|each|every)\b|\/) ?(?:h|hr|hour)\b|\b(?:hourly|(?:an|per|each|every) hour)\b[^.;]*?\d ?(?:ml|oz|ounces?|lit(?:er|re)s?)\b/i;
  var FILL = "Fill your bottles at each aid station and carry enough to reach the next one";
  function noAmount(list) {
    var put = false, out = [];
    (list || []).forEach(function (line) {
      var bits = String(line).match(/[^.;]+(?:[.;](?!\s)[^.;]*)*[.;]?\s*/g) || [];
      if (!bits.some(function (b) { return AMOUNT.test(b); })) { out.push(line); return; }
      var s = bits.map(function (b) { if (!AMOUNT.test(b)) return b; if (put) return ""; put = true; return FILL + ". "; }).join("").trim().replace(/;$/, ".");
      if (s) out.push(up(s));
    });
    return out;
  }
  root.PlanView = { noAmount: noAmount, AMOUNT: AMOUNT, week: week, glance: glance, notes: notes, key: key, row: row, short: short, CSS: CSS };
})(typeof globalThis !== "undefined" ? globalThis : this);
