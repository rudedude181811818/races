// "Put my runs in my calendar" on the January page (Dec 25 2026). Job 1272.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const js = readFileSync(new URL("../assets/tool-january.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../tools/static/100-miles-in-january.html", import.meta.url), "utf8");
test("every id the script asks for is on the page", () => {
  for (const [, id] of js.matchAll(/\$\("([a-z0-9]+)"\)/gi)) if (id !== "mi" && id !== "kbgo") assert.ok(page.includes(`id="${id}"`), id);
});
test("the calendar button is a link to our calendar function, and the plan goes with it", () => {
  assert.ok(js.includes("/functions/v1/races-cal?route=jan")); assert.match(js, /"&t="\+pack\(\)/); assert.match(page, /<a class="btn alt" id="cal2"/);
});
test("Android gets no iPhone store button in the app card", () => {
  assert.match(js, /if\(DROID\)\{\$\("applink"\)\.hidden=true/); assert.match(page, /id="appdroid" hidden/);
});
test("one app line stands right under the calendar, hidden on Android, with its own campaign", () => {
  assert.equal(page.split('id="apptop"').length, 2); assert.match(page, /<div class="apptop ios" id="apptop">/); assert.match(page, /ct=jan100top&amp;mt=8">See my score in the app</);
  assert.ok(page.indexOf('id="print"') < page.indexOf('id="apptop"') && page.indexOf('id="apptop"') < page.indexOf('id="applink"'));
});
test("the reminder bar at the bottom of the screen uses the same calendar link, is counted apart and stays closed", () => {
  assert.ok(js.includes('id="kbgo"')); assert.ok(js.includes('this.id==="kbgo"?"bar"')); assert.match(js, /go\.href=DROID\?gcalUrl\(\):icsUrl\(\)/); assert.match(js, /localStorage\.setItem\(KB,"1"\)/);
});
test("a runner can set the miles of a day ahead: it is in the link only when used, and the script version is new", () => {
  assert.match(js, /\.concat\(h\.length\?\[h\.join\("_"\)\]:\[\]\)/); assert.ok(js.includes('" set by you"')); assert.ok(page.includes("a day to set its miles"));
  assert.ok(!page.includes("tool-january.js?v=2026-12-28c"), "phones would keep the old script");
});
