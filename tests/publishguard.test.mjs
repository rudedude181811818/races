// The build refuses to publish an empty export, or one much smaller than the site that is up. See publishguard.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { refusal, lastCount, lastOffers } from "../publishguard.mjs";
import { fixture } from "./fixtures/export.mjs";
import { build, has, read } from "./helpers.mjs";

const rows = (n) => ({ races: Array.from({ length: n }, (_, i) => ({ slug: `r${i}`, content: { title: `Race ${i}` }, facts: { distance_mi: 50 } })) });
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

test("rule: rows without a title or without facts are not races", () => {
  const blank = (o) => ({ races: rows(100).races.map((r) => ({ ...r, ...o })) });
  for (const o of [{ content: {} }, { content: { title: "" } }, { content: "x" }, { facts: {} }, { facts: "x" }, { facts: null }]) assert.match(refusal(blank(o), 100) || "", /no usable races/, JSON.stringify(o));
});
test("rule: an export that lost every buy link is refused, one offer less is fine", () => {
  const sells = (...k) => ({ ...rows(100), offers: Object.fromEntries(k.map((x) => [x, { link: "https://buy.example/", price: "$1" }])) }), both = ["plan", "kit"];
  for (const d of [rows(100), sells(), { ...rows(100), offers: { plan: {}, kit: null } }]) assert.match(refusal(d, 100, false, both) || "", /no buy links and the live site sells plan and kit/);
  assert.equal(refusal(sells("plan"), 100, false, both), null);
  assert.equal(refusal(rows(100), 100, true, both), null, "deliberate override");
  assert.equal(refusal(rows(100), 100, false, []), null, "the live site sells nothing, or its manifest is from before this rule");
});
test("rule: exactly 90% is always enough, whatever the size of the site", () => {
  for (let n = 1; n <= 400; n++) assert.equal(refusal(rows(Math.ceil((n * 9) / 10)), n), null, `${n} races live`);
});

const refused = {
  "all pages would be blank (no facts)": { answer: { races: fixture().races.map((r) => ({ ...r, facts: {} })) } },
  "all pages would crash (no titles)": { answer: { races: fixture().races.map((r) => ({ ...r, content: {} })) } },
  "buy links gone from every guide": { answer: fixture(), env: { LAST_MANIFEST: (() => { const f = manifest(8); writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f)), offers: ["plan"] })); return f; })() } },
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

test("one broken race doesn't hold up the others, and the log names it", async () => {
  const f = fixture(); f.races.push({ slug: "half-saved-100", content: {}, facts: { distance_mi: 100 } });
  f.offers = { plan: { link: "https://buy.example/plan", price: "$29" } };
  const r = await build(f, { env: { LAST_MANIFEST: manifest(8) } });
  assert.equal(r.code, 0, r.log); assert.match(r.log, /built 8 race pages/);
  assert.match(r.log, /^::warning::No page for half-saved-100:/m); assert.ok(!has(r.out, "half-saved-100/index.html"));
  assert.deepEqual(lastOffers(join(r.out, "manifest.json")), ["plan"]);
});

// Runs the workflow's own shell step against a made-up gh-pages branch on this computer.
const git = (cwd, ...a) => { const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); };
function saveStep(manifestText, { branch = "gh-pages", allow = "false", repo } = {}) {
  const src = dir(), tmp = dir(), yml = readFileSync(new URL("../.github/workflows/build.yml", import.meta.url), "utf8");
  git(src, "init", "-q", "-b", branch); if (manifestText != null) writeFileSync(join(src, "manifest.json"), manifestText); writeFileSync(join(src, "x"), "x"); git(src, "add", "-A"); git(src, "commit", "-qm", "x");
  const script = yml.match(/name: Save the last published race list[\s\S]*?run: \|\n([\s\S]*?)\n {6}- /)[1].replace(/^ {10}/gm, "").replace("sleep 10", "sleep 0");
  writeFileSync(join(tmp, "output"), "");
  const r = spawnSync("bash", ["-e", "-c", script], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: tmp, REPO: repo || `file://${src}`, RUNNER_TEMP: tmp, GITHUB_OUTPUT: join(tmp, "output"), ALLOW_SMALLER: allow } });
  return { code: r.status, log: r.stdout + r.stderr, set: readFileSync(join(tmp, "output"), "utf8").trim().replaceAll(tmp, ""), files: join(tmp, "last-files") };
}
test("workflow step: reads the live list, and only the override gets past a broken one", () => {
  const good = JSON.stringify({ races: rows(3).races });
  const ok = saveStep(good); assert.equal(ok.code, 0, ok.log); assert.equal(ok.set, "files=/last-files\nmanifest=/last-manifest.json"); assert.equal(readFileSync(ok.files, "utf8"), "manifest.json\0x\0");
  const first = saveStep(good, { branch: "main" }); assert.equal(first.code, 0, first.log); assert.equal(first.set, "manifest=none");
  for (const broken of [null, "", "{}", '{"races":[]}', "<html>"]) {
    const no = saveStep(broken); assert.equal(no.code, 1, no.log); assert.match(no.log, /::error::The live race list/); assert.doesNotMatch(no.set, /manifest=/);
    const asked = saveStep(broken, { allow: "true" }); assert.equal(asked.code, 0, asked.log); assert.equal(asked.set, "files=/last-files\nmanifest=none");
  }
  const down = saveStep(good, { repo: "file:///nowhere/x.git", allow: "true" }); assert.equal(down.code, 1); assert.match(down.log, /Could not read gh-pages/);
});

test("workflows: publishing is wired to the rule, and tests run on pull requests only", () => {
  const yml = (f) => readFileSync(new URL(`../.github/workflows/${f}`, import.meta.url), "utf8");
  const b = yml("build.yml"), at = (s) => { const i = b.indexOf(s); assert.ok(i > 0, `build.yml lost: ${s}`); return i; };
  assert.ok(at("name: Save the last published race list") < at("node build.mjs"));
  assert.ok(at("node build.mjs") < at("name: Publish to gh-pages"));
  at("LAST_MANIFEST: ${{ steps.last.outputs.manifest }}");
  assert.doesNotMatch(b, /continue-on-error|always\(\)|failure\(\)|\|\| true/);
  const t = yml("test.yml");
  assert.match(t, /^on:\n  pull_request:\n(?=\S)/m);
  assert.doesNotMatch(t, /secrets\.|EXPORT_URL|run: node build\.mjs|indexnow/);
});
