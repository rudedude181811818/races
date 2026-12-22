// The build refuses to publish an empty export, or one much smaller than the site that is up. See publishguard.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { refusal, lastCount } from "../publishguard.mjs";
import { fixture } from "./fixtures/export.mjs";
import { build, has, read } from "./helpers.mjs";

const rows = (n) => ({ races: Array.from({ length: n }, (_, i) => ({ slug: `r${i}`, content: {}, facts: {} })) });
const dir = () => mkdtempSync(join(tmpdir(), "guard-"));
const manifest = (n) => { const f = join(dir(), "last.json"); writeFileSync(f, JSON.stringify({ races: rows(n).races })); return f; };
/** A folder with a site already in it: a refused build must leave it exactly as it was. */
const oldSite = () => { const out = join(dir(), "out"); mkdirSync(out); writeFileSync(join(out, "index.html"), "old site"); return out; };

test("rule: empty is always refused, under 90% of the live site is refused", () => {
  for (const d of [null, {}, { races: null }, { races: [] }, { races: [{ slug: "x" }] }]) for (const over of [false, true]) assert.match(refusal(d, 10, over) || "", /no usable races/);
  assert.match(refusal(rows(89), 100), /89 usable races and the live site has 100/);
  assert.equal(refusal(rows(90), 100), null);
  assert.equal(refusal(rows(130), 100), null);
  assert.equal(refusal(rows(1), null), null, "first publish: nothing to compare with");
  assert.equal(refusal(rows(5), 100, true), null, "deliberate override");
});
test("rule: the same race sent many times counts once", () => {
  assert.match(refusal({ races: Array(100).fill(rows(1).races[0]) }, 100) || "", /1 usable/);
});
test("last manifest: missing, broken or empty stops the build instead of skipping the check", () => {
  assert.equal(lastCount(manifest(3)), 3);
  const twice = join(dir(), "twice.json"); writeFileSync(twice, JSON.stringify({ races: [...rows(3).races, ...rows(3).races] }));
  assert.equal(lastCount(twice), 3, "a race listed twice counts once, like in the export");
  assert.equal(lastCount("none"), null);
  assert.equal(lastCount(undefined), null);
  assert.throws(() => lastCount("/nowhere/last.json"));
  for (const body of ["", "{}", '{"races":[]}']) { const f = join(dir(), "m.json"); writeFileSync(f, body); assert.throws(() => lastCount(f)); }
});

const refused = {
  "empty export": { answer: { races: [] } },
  "races without content": { answer: { races: fixture().races.map(({ content, ...r }) => r) } },
  "server error": { answer: { status: 503, body: { error: "busy" } } },
  "server error that carries races": { answer: { status: 500, body: fixture() } },
  "not JSON": { answer: { body: "<html>busy</html>" } },
  "much smaller than the live site": { answer: fixture(), env: { LAST_MANIFEST: manifest(100) } },
  "live site size unknown": { answer: fixture(), env: { LAST_MANIFEST: "/nowhere/last.json" } },
  "empty export, even with the override": { answer: { races: [] }, env: { ALLOW_SMALLER: "true", LAST_MANIFEST: manifest(100) } },
};
for (const [name, { answer, env }] of Object.entries(refused)) test(`build refuses: ${name}`, async () => {
  const out = oldSite(), r = await build(answer, { env, out });
  assert.equal(r.code, 1, r.log);
  assert.match(r.log, /Not publishing, the live site stays as it is|ENOENT.*last\.json/);
  assert.equal(read(out, "index.html"), "old site");
  assert.ok(!has(out, "manifest.json"));
});
test("build goes on: a busy database that recovers, a site of the same size, the override", async () => {
  const ok = fixture(), again = await build([{ status: 503, body: {} }, { races: [] }, { races: ok.races.slice(0, 2) }, ok], { env: { EXPORT_TRIES: "4", LAST_MANIFEST: manifest(8) } });
  assert.equal(again.code, 0, again.log);
  assert.equal(again.calls, 4);
  assert.equal(lastCount(join(again.out, "manifest.json")), 8, "the manifest it writes is what the next build compares with");
  const small = await build(ok, { env: { LAST_MANIFEST: manifest(100), ALLOW_SMALLER: "true" } });
  assert.equal(small.code, 0, small.log);
});

test("workflows: publishing is wired to the rule, and tests run on pull requests only", () => {
  const yml = (f) => readFileSync(new URL(`../.github/workflows/${f}`, import.meta.url), "utf8");
  const b = yml("build.yml"), at = (s) => { const i = b.indexOf(s); assert.ok(i > 0, `build.yml lost: ${s}`); return i; };
  assert.ok(at("name: Save the last published race list") < at("run: node build.mjs"));
  assert.ok(at("run: node build.mjs") < at("name: Publish to gh-pages"));
  at("LAST_MANIFEST: ${{ steps.last.outputs.manifest }}");
  assert.doesNotMatch(b, /continue-on-error|always\(\)|failure\(\)|\|\| true/);
  const t = yml("test.yml");
  assert.match(t, /^on:\n  pull_request:\n(?=\S)/m);
  assert.doesNotMatch(t, /secrets\.|EXPORT_URL|run: node build\.mjs|indexnow/);
});
