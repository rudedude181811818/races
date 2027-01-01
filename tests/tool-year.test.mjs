// The year page, "Run 1,000 miles in 2027" (Dec 25 2026). Job 1273.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const js = readFileSync(new URL("../assets/tool-year.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../tools/static/1000-miles-in-a-year.html", import.meta.url), "utf8");
test("every id the script asks for is on the page", () => {
  for (const [, id] of js.matchAll(/\$\("([a-z0-9]+)"\)/gi)) assert.ok(page.includes(`id="${id}"`), id);
});
test("the calendar button is a link to our calendar function, and the plan goes with it", () => {
  assert.ok(js.includes("/functions/v1/races-cal?route=year")); assert.match(js, /"&t="\+pack\(true\)/); assert.match(page, /<a class="btn" id="cal2"/);
});
test("Android gets no iPhone store button in the app card", () => {
  assert.match(js, /if\(DROID\)\{\$\("appios"\)\.hidden=true/); assert.match(page, /id="appdroid" hidden/);
});
test("the monthly plan adds up to the goal and never grows by more than 35 percent a month", () => {
  const cut = (a, b) => js.slice(js.indexOf(a), js.indexOf(b));
  const f = new Function("Y", "N", "S", `var UP=1.35;function date(d){return new Date(Date.UTC(Y,0,d))}${cut("function mEnd(m)", "function days()")}${cut("function rates(", "function walk(")}return rates`);
  for (const [Y, N] of [[2027, 365], [2028, 366]]) for (const u of ["mi", "km"]) { const rates = f(Y, N, { u });
    for (const g of [50, 500, 1000, 2027, 9999]) for (const b of [null, 0, 5, 15, 30]) for (const from of [1, 31, 32, 60, 200, N]) {
      const R = rates(from, g, b); assert.ok(Math.abs(R.w.reduce((t, o) => t + o.w * o.d / 7, 0) - g) < .01, `${g} from ${b} on day ${from}`);
      if (!R.hard) R.w.slice(1).forEach((o, i) => assert.ok(o.w <= R.w[i].w * 1.3501 && o.w >= R.w[i].w - 1e-6)); } }
});
test("the numbers in the text are right for 365 days", () => {
  assert.equal((1000 / 365 * 7).toFixed(1), "19.2"); assert.ok(page.includes("19.2 miles a week, or 2.74 miles a day")); assert.equal((2027 / 365 * 7).toFixed(1), "38.9"); assert.ok(page.includes("5.55 miles a day, every day, or 38.9 a week"));
});
test("the trail list shows only the places the goal reaches, in miles and in kilometers", () => {
  const src = js.slice(js.indexOf("var PCT="), js.indexOf("function list(id,L)"));
  const trail = (g, u) => { const out = {}, box = { hidden: false };
    new Function("S", "$", "list", "big", "unit", `${src}marks()`)({ g, u }, (id) => (id === "pctbox" ? box : {}), (id, L) => { out[id] = L; }, String, () => u);
    return { hidden: box.hidden, places: out.pct }; };
  assert.equal(trail(1000, "mi").places.length, 5); assert.equal(trail(1000, "mi").hidden, false); assert.equal(trail(100, "mi").hidden, true);
  assert.equal(trail(1000, "km").places.length, 2); assert.ok(Math.abs(trail(1000, "km").places[1][0] - 550.4) < .1); assert.equal(trail(2655, "mi").places.at(-1)[1], "Canada");
  assert.match(page, /id="pctbox"/); assert.ok(page.includes("Pacific Crest Trail Association, CC BY 4.0"));
});
test("the line after a chart is a calendar link of its own, stays closed once closed, and gives way to the answer bar", () => {
  assert.ok(js.includes('id="kbgo"')); assert.ok(js.includes('this.id==="kbgo"?took?"bar":"first":"main"')); assert.match(js, /mem\(localStorage,"1"\)/); assert.match(js, /body:has\(#ansbar:not\(\[hidden\]\)\) #kb\{display:none\}/);
  for (const id of ["pdf1", "pdf2", "pdf3"]) assert.ok(page.includes(`id="${id}"`), id);
});
test("on January 1 a new visitor reads the first week first, and is asked about earlier miles only from January 2", () => {
  const src = js.slice(js.indexOf("function status("), js.indexOf("/* ---- drawing")); assert.ok(src.length > 500);
  assert.ok(!js.includes("Did you run already this year")); assert.match(src, /!any&&TODAY===1\?"Your first":"The next"/); assert.match(src, /any\|\|TODAY<2\?"":" Ran already this year\? Set your total below\."/);
});
test("one app line stands right under the calendar buttons, hidden on Android, with its own campaign", () => {
  assert.equal(page.split('id="apptop"').length, 2); assert.match(page, /<div class="apptop ios" id="apptop">/); assert.match(page, /ct=year1000top&amp;mt=8">See my score in the app</);
  assert.ok(page.indexOf('id="cal2"') < page.indexOf('id="apptop"') && page.indexOf('id="apptop"') < page.indexOf('id="picbox"') && page.indexOf('id="picbox"') < page.indexOf('id="applink"'));
});
test("every ready goal has its own mountain trail: linked on the page, and the address the script makes is one of them", () => {
  const box = page.slice(page.indexOf('<div id="trails">')), links = new Set([...box.matchAll(/href="(\/img\/charts\/[^"]+\.pdf)"/g)].map((m) => m[1]));
  assert.equal(links.size, 8);
  for (const u of ["mile", "km"]) for (const g of [500, 1000, 1500, 2027]) assert.ok(links.has(`/races/assets/2027-${g}-${u}-chart`.replace("/races/assets/2027-", "/img/charts/").replace("-chart", "-tracker-2027-mountain-trail") + ".pdf"), `${g} ${u}`);
  assert.ok(js.includes('f.replace("/races/assets/2027-","/img/charts/").replace("-chart","-tracker-2027-mountain-trail")'));
});
