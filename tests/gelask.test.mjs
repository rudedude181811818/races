// The gel question (gelask.mjs, assets/gelask.js): where it stands, and what it must never say while there is no gel.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build, files, read, words } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";
import { gelAsk, lateMile } from "../gelask.mjs";

test("the mile fits the race", () => { assert.deepEqual([50, 62.2, 99.7, 101, 240].map(lateMile), [40, 50, 80, 80, 80]); });
test("a source name that would break the count is refused", () => { assert.throws(() => gelAsk("a&b")); assert.throws(() => gelAsk("")); });
test("nothing promises a gel, a price or a day", () => {
  const t = gelAsk("x-test") + readFileSync(new URL("../assets/gelask.js", import.meta.url), "utf8").replace(/^\/\/.*$/gm, "").replace(/^ *var PRICES.*$/m, ""); // the prices are a question, asked after the sign-up
  assert.match(t, /not for sale yet/); assert.doesNotMatch(t, /\$\d|pre-?order|buy now|coming soon|ships?\b|\b20(26|27)\b/i);
});
test("built site: once on each page that has it, never next to short races, and no marker is left over", async () => {
  const { out, code, log } = await build(crowd()); assert.equal(code, 0, log);
  const has = [];
  for (const f of [...files(out)].filter((x) => x.endsWith(".html"))) {
    const h = read(out, f), n = (h.match(/data-gel-ask="/g) || []).length; assert.ok(n <= 1, `${f}: ${n}`); assert.doesNotMatch(h, /gel-ask:/, f);
    if (n) { has.push(f); assert.match(h, /assets\/gelask\.js\?v=\d{4}/, f); assert.ok(words(h).includes("What could you still eat at mile"), f); }
  }
  for (const f of ["finish-time-calculator", "100-mile-pace-calculator", "guides/how-to-fuel-a-100-mile-race", "guides/ultra-fueling-schedule-by-the-hour", "guides/hydration-and-sodium-for-a-100", "guides/fix-nausea-and-stomach-problems-in-an-ultra", "first-100-mile-races"]) assert.ok(has.includes(`${f}/index.html`), f);
  for (const f of ["100-miles-in-january", "1000-miles-in-a-year", "couch-to-half-marathon", "50k-training-plan"]) assert.ok(!has.includes(`${f}/index.html`), f);
  assert.ok(has.some((f) => /^[a-z0-9-]*100[a-z0-9-]*\/index\.html$/.test(f)), "a 100-mile race guide");
});
