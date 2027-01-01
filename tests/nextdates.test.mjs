import test from "node:test"; import assert from "node:assert/strict"; import { nextDates, events, hour } from "../nextdates.mjs";
const tr = (n, dist, win, how = "x") => `<tr data-dist="${dist}"><td><a href="/races/${n}/"><b>${n}</b></a><br><small>100 miles · Town</small></td>\n<td>June 12, 2027</td><td>${win}</td><td>${how}</td></tr>`;
const days = Array.from({ length: 12 }, (_, i) => tr("r" + i, "100-mile", `Opens January ${i + 5}, 2027<br>Closes February ${i + 5}, 2027<br><a class="addcal">Add to calendar</a>`)).join("");
const page = '<link rel="canonical" href="https://100milesupply.com/races/registration-2027/"><section class="hero"><h1>T</h1>\n<p class="sub">How to get into 141 trail races and ultras in 2027: which. Updated December 27, 2026.</p>\n<p class="sub" id="next-deadlines"><b>Closing next:</b> x.</p>\n\n<p class="calsub noprint">cal</p></section>\n<p class="noprint"><label for="regdist">Distance: </label><select id="regdist"><option value="">All</option></select></p>\n<h2 id="lottery">Lottery (12)</h2><table>' + days + '</table><h2 id="full">Full</h2><table>' + tr("full1", "100k", "Closes January 3, 2027") + '</table><h2 id="more">More</h2><table>' + tr("m1", "more", "Opens December 31, 2026", "Lottery on x") + tr("old", "more", "Opens December 1, 2026") + "</table>";
test("dates come from the tables, full races and past days stay out", () => { const o = nextDates(page), box = o.slice(o.indexOf('id="next-dates"'), o.indexOf("</ol>")); assert.ok(box.indexOf("Thu, Dec 31") > 0 && box.indexOf("Thu, Dec 31") < box.indexOf("Tue, Jan 5")); assert.ok(!box.includes("full1") && !box.includes(">old<")); assert.ok(box.includes('href="#more">m1</a> <small>lottery</small>')); assert.equal(o.split('id="regdist"').length, 2); assert.ok(!o.includes("next-deadlines")); assert.equal(nextDates(o), o); assert.equal(events(page).length, 26) });
test("other pages stay, a changed page stops the build", () => { const a = page.replace("registration-2027/\"", "x/\""); assert.equal(nextDates(a), a); assert.throws(() => nextDates(page.replace("Updated", "Checked"))) });
test("no lottery left to close: the box still comes", () => { const o = nextDates(page.replace(/<p class="sub" id="next-deadlines">.*?<\/p>\n/, "")); assert.ok(o.includes('id="next-dates"')) });
test("the opening hour comes only from the words right behind the opening day", () => {
  const d = "2027-01-01", is = (note, want) => assert.equal(hour(note, d), want, note);
  is("Opens Jan 1, 2027 at 8:00 PM EST on UltraSignup.", "8 PM EST"); is("Lottery window Jan 1 (9:00 AM CST) to Jan 15, 2027", "9 AM CST");
  is("The 100 Mile and 100K open Friday, January 1, 2027 at 12:00 AM Arizona time (MST), on RaceGoat. The 31K opens January 3 at 12:00 PM MST.", "12 AM MST");
  is("Opens Jan 1, 2027 at 12:01 AM on UltraSignup.", "12:01 AM"); is("Opens Jan 1, 2027 at 10 AM.", "10 AM"); is("Opens January 1, 2027 at 12:00 PM ET", "noon ET");
  is("Lottery registration opens Jan 1 and runs to Jan 8, 2027; live draw Jan 10, 2027 at 9 AM ET.", ""); is("Early entry closes Jan 1 at 11:59 PM ET.", ""); is("Opens Jan 12, 2027 at 8:00 AM MT", ""); is("Opens Jan 1, 2026 at 8 AM MT", "");
});
test("the hour stands behind the race, never behind a closing day", () => {
  const o = nextDates(page.replace('Opens December 31, 2026</td><td>Lottery on x', 'Opens December 31, 2026<br>Closes January 9, 2027</td><td>Lottery from Dec 31, 2026 at 9:00 AM CST to Jan 9 at 11:59 PM CST'));
  assert.ok(o.includes('">m1</a> <small>lottery</small> <small>(9 AM CST)</small>')); assert.equal(o.split("(9 AM CST)").length, 2); assert.ok(!o.includes('class="nd-t"'));
  assert.ok(nextDates(page.replace("Lottery on x", "Lottery from Dec 31, 2026 at 9 AM on x")).includes('class="nd-t"'));
});
