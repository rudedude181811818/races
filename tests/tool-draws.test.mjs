// The lottery results page (Dec 25 2026).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const js = readFileSync(new URL("../assets/tool-draws.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../tools/static/ultra-lottery-results-2027.html", import.meta.url), "utf8");
const R = JSON.parse(js.match(/var R=(\[[\s\S]*?\]);\n/)[1]);
test("every id the script asks for is on the page", () => {
  for (const [, id] of js.matchAll(/\$\("([a-z0-9]+)"\)/gi)) assert.ok(page.includes(`id="${id}"`), id);
});
test("eleven days in order, and the list and the card of each race say the same day", () => {
  assert.equal(R.length, 11); assert.deepEqual(R.map((r) => r.d), R.map((r) => r.d).slice().sort());
  for (const r of R) {
    const d = new Date(r.d + "T00:00:00Z"), f = (o) => d.toLocaleDateString("en-US", { timeZone: "UTC", ...o });
    const li = page.slice(page.indexOf(`<li data-s="${r.s}">`)).split("</li>")[0], card = page.slice(page.indexOf(`<article class="card dr" id="${r.s}">`)).split("</article>")[0];
    assert.ok(li.includes(`<b>${f({ month: "short", day: "numeric" })}</b>`), r.s); assert.ok(card.includes(f({ weekday: "long", month: "long", day: "numeric" }) + ", " + r.d.slice(0, 4)), r.s);
    if (r.z) assert.equal(r.z.slice(0, 10), r.d);
  }
});
test("week 1 is a Monday, 24 or 20 weeks before the Monday of race week", () => {
  for (const r of R) { const a = Date.parse(r.w1 + "T00:00:00Z"), b = Date.parse(r.race + "T00:00:00Z"), wd = (new Date(b).getUTCDay() + 6) % 7; assert.equal(new Date(a).getUTCDay(), 1, r.s); assert.equal((b - wd * 864e5 - a) / 6048e5, r.w, r.s); }
});
test("the calendar button is a link to our calendar function; Android gets no iPhone store button", () => {
  assert.ok(js.includes("/functions/v1/races-cal?route=draws&d=")); assert.match(page, /<a class="btn" id="cal"/); assert.match(js, /if\(DROID\)\{\$\("appios"\)\.hidden=true/); assert.match(page, /id="appdroid" hidden/);
});
