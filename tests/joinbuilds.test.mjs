// Triggers that come close together become one build, and the last change is never lost. See joinbuilds.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { plan, facts, GAP_MS } from "../joinbuilds.mjs";
import { DEC22 } from "./fixtures/triggers.mjs";
import { fixture } from "./fixtures/export.mjs";
import { build, files, read } from "./helpers.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), MIN = 60000, S = 1000, NOW = Date.parse("2026-12-22T06:00:00Z");
const yml = readFileSync(join(ROOT, ".github/workflows/build.yml"), "utf8");

// ---------- one decision ----------
const base = { now: NOW, asked: NOW - 5 * MIN, built: NOW - 4 * MIN, sha: "a", head: "a" };
test("covered only when a published build of the newest code started after the trigger", () => {
  assert.equal(plan(base).build, false);
  for (const [why, o] of Object.entries({ "new code": { head: "b" }, "asked after the build started": { asked: NOW - 3 * MIN }, "too close to call": { asked: base.built - 10 * S }, "trigger time unknown": { asked: null }, "live site from before this rule": { sha: null }, "newest code unknown": { sha: null, head: null }, "no site yet": { built: null, sha: null }, "allow_smaller": { force: true } }))
    assert.equal(plan({ ...base, ...o }).build, true, why);
});
test("waits until 15 minutes after the last build or the last failure, never longer, and not at all for a lone change", () => {
  const wait = (o) => plan({ ...base, asked: NOW, ...o }).waitMs / MIN;
  assert.equal(wait({}), 11);
  assert.equal(wait({ failed: NOW - MIN }), 14, "a busy database is left alone after a failed build");
  assert.equal(wait({ built: NOW - 16 * MIN }), 0);
  assert.equal(wait({ built: null, sha: null }), 0, "first publish");
  assert.equal(wait({ failed: NOW + 60 * MIN }), 15, "a clock that is far off cannot stall it");
  assert.equal(wait({ force: true }), 0);
});

// ---------- a whole night, with GitHub's own queue: one run at a time, one waiting, a newer one replaces the waiting one ----------
function night(triggers, { fails = () => false } = {}) {
  const todo = [...triggers].sort((a, b) => a.t - b.t), built = [], skipped = [];
  const head = (t) => todo.filter((x) => x.push && x.t <= t).length; // the newest code at that moment
  let live = null, failed = null, free = -Infinity;
  for (let i = 0; i < todo.length;) {
    let start = Math.max(todo[i].t, free); while (i + 1 < todo.length && todo[i + 1].t <= start) i++; // replaced by a newer one
    const run = todo[i++], now = start + 10 * S, p = plan({ now, asked: run.t, built: live?.built ?? null, sha: live ? String(live.sha) : null, head: String(head(now)), failed });
    if (!p.build) { skipped.push(run); free = now + 5 * S; continue; }
    const read = now + p.waitMs, b = { built: read, sha: head(read), up: read + 45 * S, ok: !fails(built.length) };
    built.push(b); free = b.up; if (b.ok) live = b; else failed = b.up;
  }
  return { built, skipped };
}
/** Every change is in a build that was published, and how long that took. */
function delays(triggers, { built }) {
  return triggers.map((x) => { const b = built.find((y) => y.ok && y.built >= x.t && y.sha >= triggers.filter((z) => z.push && z.t <= x.t).length); assert.ok(b, `the change of ${new Date(x.t).toISOString()} was lost`); return b.up - x.t; });
}
const dec22 = Object.entries(DEC22).flatMap(([k, l]) => l.split(" ").map((t) => ({ t: Date.parse(`2026-12-22T${t}Z`), push: k === "push" })));

test("Dec 22: 54 triggers become 17 builds or fewer, and every change is live within 17 minutes", () => {
  assert.equal(dec22.length, 54);
  const n = night(dec22), d = delays(dec22, n);
  console.log(`Dec 22 again: ${n.built.length} builds, ${n.skipped.length} runs skipped, slowest change ${(Math.max(...d) / MIN).toFixed(1)} min, median ${(d.sort((a, b) => a - b)[27] / MIN).toFixed(1)} min`);
  assert.ok(n.built.length <= 17, `${n.built.length} builds`);
  assert.ok(Math.max(...d) <= 17 * MIN);
});
test("a normal day keeps its speed: changes an hour apart all build at once", () => {
  const day = Array.from({ length: 12 }, (_, i) => ({ t: NOW + i * 60 * MIN, push: i % 2 === 0 })), n = night(day);
  assert.equal(n.built.length, 12); assert.ok(Math.max(...delays(day, n)) < MIN);
});
test("any pattern of triggers: nothing lost, builds at least 15 minutes apart", () => {
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let k = 0; k < 3000; k++) {
    const spread = [1, 5, 20, 90][k % 4] * MIN; let t = NOW;
    const list = Array.from({ length: 1 + Math.floor(rnd() * 25) }, () => ({ t: (t += Math.floor((rnd() * spread) / S) * S), push: rnd() < 0.5 })), n = night(list);
    assert.ok(Math.max(...delays(list, n)) <= 17 * MIN);
    n.built.forEach((b, i) => i && assert.ok(b.built - n.built[i - 1].built >= GAP_MS));
  }
});
test("a night with a dead database: triggers every minute give 4 tries an hour, and the first good build has everything", () => {
  const list = Array.from({ length: 180 }, (_, i) => ({ t: NOW + i * MIN, push: true })), n = night(list, { fails: (i) => i < 6 });
  assert.ok(n.built.filter((b) => b.built < NOW + 60 * MIN).length <= 4);
  assert.equal(n.built.find((b) => b.ok).sha, list.filter((x) => x.t <= n.built.find((b) => b.ok).built).length);
});

// ---------- the script and the workflow ----------
const env = (o) => ({ GITHUB_API_URL: "https://api.github.example", GITHUB_REPOSITORY: "o/r", GITHUB_RUN_ID: "5", GITHUB_REF_NAME: "main", GITHUB_RUN_ATTEMPT: "1", GH_TOKEN: "x", HEAD_SHA: "a", ALLOW_SMALLER: "false", LAST_MANIFEST: "none", ...o });
test("facts: the run's time, the last failure and the live manifest; an unanswered question never skips a build", async () => {
  const f = join(mkdtempSync(join(tmpdir(), "join-")), "m.json"); writeFileSync(f, JSON.stringify({ built: "2026-12-22T05:56:00Z", sha: "a", races: [] }));
  const ask = async (u) => (u.endsWith("/runs/5") ? { created_at: "2026-12-22T05:55:00Z" } : /build\.yml\/runs\?status=failure&branch=main&per_page=1$/.test(u) ? { workflow_runs: [{ updated_at: "2026-12-22T05:50:00Z" }] } : assert.fail(u));
  const x = await facts(env({ LAST_MANIFEST: f }), ask);
  assert.deepEqual([x.asked, x.built, x.failed, x.sha, x.head, x.force], [NOW - 5 * MIN, NOW - 4 * MIN, NOW - 10 * MIN, "a", "a", false]);
  assert.equal(plan({ ...x, now: NOW }).build, false);
  assert.equal(plan({ ...await facts(env({ LAST_MANIFEST: f, GITHUB_RUN_ATTEMPT: "2" }), ask), now: NOW }).build, true, "somebody pressed Re-run");
  const down = await facts(env({ LAST_MANIFEST: f }), async () => { throw new Error("GitHub failed after 2 tries: HTTP 503"); });
  assert.equal(plan({ ...down, now: NOW }).build, true);
  assert.equal(plan({ ...await facts(env({}), async () => ({ message: "odd" })), now: NOW }).waitMs, 0);
});
test("the script tells the workflow what to do", () => {
  const d = mkdtempSync(join(tmpdir(), "join-")), m = join(d, "m.json"), go = (created, head) => {
    writeFileSync(join(d, "out"), ""); writeFileSync(m, JSON.stringify({ built: new Date(Date.now() - 2 * MIN).toISOString(), sha: "a" }));
    const r = spawnSync(process.execPath, ["--import", new URL("./fakenet.mjs", import.meta.url).href, "joinbuilds.mjs"], { cwd: ROOT, encoding: "utf8", env: { PATH: process.env.PATH, JOIN_DRY: "true", GITHUB_OUTPUT: join(d, "out"), FAKE_LOG: join(d, "log"), FAKE_NET: JSON.stringify({ "https://api.github.example/repos/o/r/actions/runs/5": [{ body: { created_at: created } }], "https://api.github.example/repos/o/r/actions/workflows/": [{ body: { workflow_runs: [] } }] }), ...env({ LAST_MANIFEST: m, HEAD_SHA: head }) } });
    assert.equal(r.status, 0, r.stdout + r.stderr); return [readFileSync(join(d, "out"), "utf8").trim(), r.stdout.trim()];
  };
  const old = new Date(Date.now() - 5 * MIN).toISOString();
  assert.deepEqual(go(old, "a"), ["build=false", "::notice::Not building: the site that is up was built after this was asked for, from the same code"]);
  const [out, log] = go(old, "b"); assert.equal(out, "build=true"); assert.match(log, /^::notice::Building in 13 min: /);
});
test("workflow: newest code after the wait, its sha in the manifest, and nothing published by a skipped run", async () => {
  const at = (s) => { const i = yml.indexOf(s); assert.ok(i > 0, `build.yml lost: ${s}`); return i; };
  assert.ok(at("name: Save the last published") < at("node joinbuilds.mjs") && at("node joinbuilds.mjs") < at("name: Take the newest code") && at("name: Take the newest code") < at("run: BUILD_SHA=$(git rev-parse HEAD) node build.mjs"));
  for (const step of ["Take the newest code", "Build site", "Pin images (SVG to PNG)", "Publish to gh-pages", "Ping IndexNow for new pages"]) assert.ok(yml.includes(`- name: ${step}\n        if: steps.join.outputs.build == 'true'\n`), step);
  assert.match(yml, /ref: \$\{\{ github\.ref \}\}/); assert.match(yml, /group: pages-build\n  cancel-in-progress: false/); assert.match(yml, /^  actions: read/m);
  assert.ok(Number(yml.match(/timeout-minutes: (\d+)/)[1]) * MIN > GAP_MS + 30 * MIN, "room for the wait, all tries and the build");
  const r = await build(fixture(), { env: { BUILD_SHA: "abc" } }), m = JSON.parse(read(r.out, "manifest.json"));
  assert.equal(m.sha, "abc"); assert.ok(Date.parse(m.built));
});
test("files that start no build really are in no page: the site is the same without them", async () => {
  const skip = JSON.parse(yml.match(/paths-ignore: (\[.*\])/)[1]), root = join(mkdtempSync(join(tmpdir(), "paths-")), "repo");
  cpSync(ROOT, root, { recursive: true, filter: (f) => !/(^|\/)(\.git|node_modules|out)$/.test(f) });
  for (const p of skip) { if (p === "*.test.mjs") { for (const f of readdirSync(root)) if (f.endsWith(".test.mjs")) rmSync(join(root, f)); } else { assert.ok(!p.slice(0, -3).includes("*"), p); rmSync(join(root, p.replace(/\/\*\*$/, "")), { recursive: true }); } }
  const [a, b] = await Promise.all([build(fixture()), build(fixture(), { root })]);
  assert.equal(b.code, 0, b.log);
  assert.deepEqual([...files(b.out)].sort(), [...files(a.out)].sort());
  for (const f of files(a.out)) assert.ok(readFileSync(join(a.out, f)).equals(readFileSync(join(b.out, f))), f);
});
