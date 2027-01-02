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
   * 450-750 ml an hour"). Only that amount goes, and the first one becomes FILL. A line that also says how much to EAT keeps its carbs and sodium (nd-0800-f: "Aim for
   * 60-90 g of carbs, 500 ml and 400 mg of sodium per hour" used to lose all three). "Carry 3 bottles: the climb takes more than an hour" is no amount per hour.
   * Used for the buyer's page and for the sample on the guides. The same words stand in races-engine, cleanKit (outreach repo). */
  var UNIT = "(?:ml|millilit(?:er|re)s?|fl\\.? oz|oz|ounces?|lit(?:er|re)s?|cups?|bottles?|flasks?)\\b", RATE = "(?:\\b(?:an|a|per|each|every)\\b|\\/) ?(?:h|hr|hour)\\b";
  var COUNT = "(?:\\d[ -]?|\\b(?:an?|one|two|three|four|half|full|couple of|few)[ -](?:(?:a|an|full|small|large|soft|\\w+[ -]ounce)[ -])?)";
  var AMOUNT = new RegExp(COUNT + UNIT + "(?:(?!\\b(?:takes?|taking|than|over|half|until|within|next|ask|check|(?:eat|eats|eating)(?! (?:about |around )?\\d))\\b)[^.;])*?" + RATE +
    "|\\b(?:hourly|(?:an|per|each|every) hour)\\b(?:(?!\\b(?:eat(?! (?:about |around )?\\d)|until|to reach)\\b)[^.;])*?\\d ?" + UNIT, "i");
  // "450-750 ml (15-25 oz) of water per hour" and the "and", "with" or comma before it.
  var DRINK = new RegExp("(?:[,+]? ?\\b(?:and|with|plus|or)\\b ?|[,+] ?)?(?:\\b(?:drink|sip|fill (?:your )?bottles (?:for|with)|about|around|roughly|up to) )*(?:\\d[\\d.,]*(?: ?(?:-|\\u2013|to) ?\\d[\\d.,]*)?[ -]?|\\b(?:an?|one|two|three|half an?) )" + UNIT +
    "(?: ?\\([^)]*\\))?(?: (?:of )?(?:plain |cold )?(?:water|fluids?|liquid|sports drink)| ?" + RATE + ")*", "gi");
  var FOOD = /\d ?(?:g|grams?|mg|milligrams?|k?cal|calories)\b/i;
  var FILL = "Fill your bottles at each aid station and carry enough to reach the next one";
  function foodOnly(bit) {
    if (!FOOD.test(bit)) return "";
    var s = bit.replace(DRINK, "").replace(/([:(]) ?, ?/g, "$1 ").replace(/^[\s,]+/, "").replace(/\s+([,.;])/g, "$1").replace(/ {2,}/g, " ").replace(/^(?:and|with|plus) /i, "").replace(/[.;,\s]+$/, "").replace(/(?:,? (?:and|then|or|with|plus|drink))+$/i, "");
    // The hour goes back only to plain carbs, sodium or calories. "200 mg caffeine before the start" is taken once: it must never read "per hour".
    if (!new RegExp(RATE + "|\\bhourly\\b", "i").test(s) && /\b(?:carb\w*|sodium|salt|calories|k?cal)\b/i.test(s) && !/\b(?:caffeine|before|after|start|finish|once|first|last|at|when|then|if|until|during|breakfast|dinner|gels?|bars?|tablets?|capsules?|pills?)\b/i.test(s)) s += " per hour";
    return FOOD.test(s) && !AMOUNT.test(s) ? up(s) + ". " : "";
  }
  function noAmount(list) {
    var put = false, out = [];
    (list || []).forEach(function (line) {
      var bits = String(line).match(/[^.;]+(?:[.;](?!\s)[^.;]*)*[.;]?\s*/g) || [];
      if (!bits.some(function (b) { return AMOUNT.test(b); })) { out.push(line); return; }
      var s = bits.map(function (b, i) { if (!AMOUNT.test(b)) return i && AMOUNT.test(bits[i - 1]) ? up(b) : b; var food = foodOnly(b); if (put) return food; put = true; return food + FILL + ". "; }).join("").trim().replace(/;$/, ".");
      if (s) out.push(up(s));
    });
    return out;
  }
  /** The last look at a kit, on the page only (nd-0840-d): the kit's own lists through noAmount, and what noAmount leaves because it only knows amounts per hour.
   * "Eat 200 calories, washed down with a cup of water", "Drink 500 ml before each climb" and "Hand over a full 500 ml bottle at every stop" are amounts to drink too.
   * And a gear line about a vest "sized for 450-800 ml per hour" stays a line about a vest. */
  var SIZE = "(?:\\d[\\d.,]*(?: ?(?:-|\\u2013|to) ?\\d[\\d.,]*)?[ -]?|(?:an?|one|two|three|half an?|a full|a small|a large) )(?:ml|millilit(?:er|re)s?|fl\\.? oz|oz|ounces?|lit(?:er|re)s?|cups?|bottles?|flasks?)\\b(?: ?\\([^)]*\\))?(?! of (?:broth|soup|coffee|tea|cola|coke|noodles))";
  var WASH = new RegExp(",? (?:washed down |taken |together )?with " + SIZE + "(?: of (?:plain |cold )?(?:water|fluids?|sports drink))?", "gi");
  var ORDER = new RegExp("\\b(?:drink|sip|chug|swallow|finish|get in|hand (?:over|him|her|them|your runner|the runner))\\b(?:(?!\\b(?:thirst|thirsty|carry|carrying|fill|bring|pack)\\b)[^.;:])*?\\b" + SIZE, "i"), CARRY = /\b(?:vest|handhelds?|pack|belt|bladder|bottles|flasks)\b/i;
  function bits(t) { return String(t).match(/[^.;]+(?:[.;](?!\s)[^.;]*)*[.;]?\s*/g) || []; }
  function gear(line) {
    if (line === FILL + ".") return "A vest, belt or bottles that hold enough to reach the next aid station."; // the shop put the filling line in place of a vest "sized for 450-800 ml per hour"
    var m = AMOUNT.exec(line); if (!m || /^\s*(?:fill|drink|sip)/i.test(line)) return line;
    var head = line.slice(0, m.index).replace(/[\d\s.,:(\u2013-]+$/, "").replace(/(?:,? (?:sized|sized for|with|with room|for|that holds?|holding|to hold|to carry|big enough|enough|room|at least|about|around|up to|roughly))+$/i, "");
    return CARRY.test(head) && !/[.;]/.test(head) ? head + ", big enough to reach the next aid station." : line;
  }
  // "Fill bottles for 450-750 ml per hour; hot days 500-800 ml. Thirst decides" (a real kit): the shop takes the first amount and leaves "Hot days 500-800 ml".
  var RANGE = /\d ?(?:-|\u2013|to) ?\d[\d.,]* ?(?:ml|millilit|fl|oz|ounces?|l\b|lit)/i, HOLD = /\b(?:carry|carrying|pack|bring|hold|holds|vest|bladder|flasks?|until|gap)\b/i;
  function thirst(line) {
    return bits(line).map(function (b) { var s = b.replace(WASH, ""); if (RANGE.test(s) && !FOOD.test(s) && !HOLD.test(s)) return ""; return ORDER.test(s) ? (/\b(?:hand|runner)\b/i.test(s) ? "Have the bottles full at every stop; thirst decides how much the runner drinks. " : "Drink when you are thirsty. ") : s; }).join("").trim();
  }
  function kit(k) {
    var out = {}; Object.keys(k || {}).forEach(function (x) { out[x] = Array.isArray(k[x]) ? noAmount(k[x].map(function (t) { return x === "gear" ? gear(String(t)) : String(t); })).map(thirst).filter(function (t, i, all) { return t && all.indexOf(t) === i; }) : k[x]; });
    return out;
  }
  /** The kit's parts in the order both pages show them. */
  var KIT_PARTS = [["Pacing", "pacing"], ["Fueling and hydration", "fueling"], ["Drop bags", "drop_bags"], ["Gear", "gear"], ["Crew", "crew"], ["Running at night", "night"]];
  root.PlanView = { kit: kit, KIT_PARTS: KIT_PARTS, noAmount: noAmount, AMOUNT: AMOUNT, week: week, glance: glance, notes: notes, key: key, row: row, short: short, CSS: CSS };
})(typeof globalThis !== "undefined" ? globalThis : this);
