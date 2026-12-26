// Couch to half marathon (assets/tool-first.js, tools/static/couch-to-half-marathon.html, job 1278).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const js = readFileSync(new URL("../assets/tool-first.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../tools/static/couch-to-half-marathon.html", import.meta.url), "utf8");
const W = JSON.parse(/var W=(\[.*?\]\]);/.exec(js)[1]);
test("every id the script asks for is on the page", () => {
  for (const [, id] of js.matchAll(/\$\("([a-z0-9]+)"\)/gi)) assert.ok(page.includes(`id="${id}"`), id);
});
test("the calendar button is a link to our calendar function, and the plan goes with it", () => {
  assert.ok(js.includes("/functions/v1/races-cal?route=first")); assert.match(js, /"&t="\+pack\(\)/); assert.match(page, /<a class="btn" id="cal2"/);
});
test("Android gets no iPhone store button in the app card", () => {
  assert.match(js, /if\(DROID\)\{\$\("appios"\)\.hidden=true/); assert.match(page, /id="appdroid" hidden/);
});
test("the table in the page is the table in the script, week by week", () => {
  const rows = [...page.slice(page.indexOf('<tbody id="rows">'), page.indexOf("</tbody>")).matchAll(/<tr>(.*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((c) => c[1].replace(/<[^>]+>/g, "")));
  assert.equal(W.length, 25); assert.equal(rows.length, 24);
  rows.forEach((r, i) => { const [run, walk, a, b, l] = W[i + 1], n = l.slice(1); assert.equal(r[0], String(i + 1)); assert.equal(r[2], `${run} / ${walk}`); assert.equal(r[3], `${a}x, ${b}x`);
    assert.ok(r[4].startsWith(i === 23 ? "race, 13.1 mi" : l[0] === "w" ? n + " min walk" : l[0] === "x" ? (run + walk) * n + " min" : n + " miles"), `week ${i + 1}: ${r[4]}`); });
});
test("the long day never grows by more than a mile past the longest so far, up to the race", () => {
  const m = W.slice(9, 24).map((w) => +w[4].slice(1)); let top = m[0]; for (const x of m) { assert.ok(x <= top + 1, String(x)); top = Math.max(top, x); } assert.equal(top, 10);
});
