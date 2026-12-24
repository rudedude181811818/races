// The help and refund page: every refund line leads to it, and the form sends what the shop's contact route expects.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build, read } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";
const x = fixture(), { out, code, log } = await build(x);
test("the page has the four subjects the shop knows, and is not for search engines", () => {
  assert.equal(code, 0, log); const h = read(out, "help/index.html");
  assert.deepEqual([...h.matchAll(/<option value="(\w+)"/g)].map((m) => m[1]), ["refund", "email", "plan", "other"]);
  for (const n of ["email", "message", "site"]) assert.match(h, new RegExp(`name="${n}"`));
  assert.match(h, /noindex/); assert.match(h, /Within 30 days you get all of it back/);
});
test("legal, the footer and the buyer's page lead there", () => {
  assert.match(read(out, "legal/index.html"), /\/help\/\?topic=refund/); assert.match(read(out, "index.html"), /\/help\/">Help and refunds/);
  assert.match(readFileSync(new URL("../assets/plan.js", import.meta.url), "utf8"), /\/help\/\?topic=refund/);
  assert.match(read(out, "legal/index.html"), /Claude, an AI made by Anthropic, helps write your plan/);
});
