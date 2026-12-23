// Every place that reads the database: asks once, waits longer each time when it is busy, and says clearly what failed.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, waitFor, worthRetry, askedFor } from "../readdb.mjs";
import { changedUrls } from "../indexnow.mjs";
import { build, read } from "./helpers.mjs";
import { fixture, INDEXNOW_KEY } from "./fixtures/export.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), SITE = "https://100milesupply.com/races";
const dir = () => mkdtempSync(join(tmpdir(), "net-"));
/** Runs a script with made-up answers for every address it asks. */
function run(script, net, env = {}) {
  const FAKE_LOG = join(dir(), "log"); writeFileSync(FAKE_LOG, "");
  const r = spawnSync(process.execPath, ["--import", new URL("./fakenet.mjs", import.meta.url).href, script], { cwd: ROOT, encoding: "utf8", env: { PATH: process.env.PATH, FAKE_NET: JSON.stringify(net), FAKE_LOG, DB_WAIT_MS: "2", ...env } });
  return { code: r.status, log: r.stdout + r.stderr, asked: readFileSync(FAKE_LOG, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) };
}

// ---------- the shared reader ----------
test("waits double up to 5 minutes, a little shorter at random", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 9].map((i) => waitFor(i, 15000, 0) / 1000), [15, 30, 60, 120, 240, 300, 300]);
  assert.equal(waitFor(1, 15000, 1), 12000);
});
test("busy answers are worth another try, a wrong address or key is not", () => {
  for (const s of [429, 408, 500, 502, 503, 504, 546]) assert.ok(worthRetry(s), s);
  for (const s of [400, 401, 403, 404]) assert.ok(!worthRetry(s), s);
});
test("a server that never answers is cut off and named in the error", async () => {
  let calls = 0;
  const server = createServer(() => { calls++; });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  try { await assert.rejects(readJson(`http://127.0.0.1:${server.address().port}/`, { what: "Race export", tries: 2, waitMs: 1, timeoutMs: 700 }), /^Error: Race export failed after 2 tries: .*timeout/); } finally { server.closeAllConnections(); server.close(); }
  assert.equal(calls, 2);
});
test("only readdb.mjs and the two robots know a database address to read from", () => {
  // A new fetch() in a build script would bring back the unprotected read. Page scripts (assets/, share.mjs) run in the visitor's browser.
  const own = [...readdirSync(ROOT).filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs")), "podcast/bot/next.mjs"];
  assert.deepEqual(own.filter((f) => /\bfetch\(/.test(readFileSync(join(ROOT, f), "utf8"))).sort(), ["agree.mjs", "indexnow.mjs", "readdb.mjs", "share.mjs"]);
  for (const f of ["indexnow.mjs", "agree.mjs"]) assert.doesNotMatch(readFileSync(join(ROOT, f), "utf8"), /supabase|EXPORT_URL/); // public files only
});

test("a server that says how long to wait is left alone that long, 5 minutes at most", () => {
  const now = Date.parse("2026-12-22T06:00:00Z");
  assert.deepEqual(["90", "0", null, "soon", "99999", "Tue, 22 Dec 2026 06:01:00 GMT", "Tue, 22 Dec 2026 05:00:00 GMT"].map((h) => askedFor(h, now)), [90000, 0, 0, 0, 300000, 60000, 0]);
});

// ---------- the build ----------
test("build: a healthy export that is refused is read twice, not six times; an empty one is worth all tries", async () => {
  const last = join(dir(), "last.json"); writeFileSync(last, JSON.stringify({ races: Array.from({ length: 100 }, (_, i) => ({ slug: `r${i}` })) }));
  const small = await build(fixture(), { env: { EXPORT_TRIES: "6", LAST_MANIFEST: last } });
  assert.equal(small.code, 1); assert.equal(small.calls, 2, small.log); assert.match(small.log, /failed after 2 tries: the export has 8 usable races and the live site has 100/);
  const empty = await build({ races: [] }, { env: { EXPORT_TRIES: "6", EXPORT_WAIT_MS: "1", LAST_MANIFEST: last } });
  assert.equal(empty.calls, 6);
});
test("build: one read when the database answers, one clear line when it does not", async () => {
  const good = await build(fixture());
  assert.equal(good.calls, 1);
  const bad = await build({ status: 503, body: {} }, { env: { EXPORT_TRIES: "3" } });
  assert.equal(bad.code, 1); assert.equal(bad.calls, 3);
  assert.match(bad.log, /^::error::Not publishing, the live site stays as it is\. Race export failed after 3 tries: HTTP 503$/m);
  assert.doesNotMatch(bad.log, /\n\s+at /, "no stack trace");
  const wrong = await build({ status: 404, body: {} }, { env: { EXPORT_TRIES: "3" } });
  assert.equal(wrong.calls, 1);
});

// ---------- IndexNow, after publishing ----------
let site;
const LIVE = { [`${SITE}/`]: [{ body: '<meta name="generator" content="100ms-races">' }] }, API = "https://api.indexnow.org/";
before(async () => { // two of the eight races changed an hour ago
  const f = fixture(), now = new Date(Date.now() - 36e5).toISOString();
  for (const r of f.races) if (["bear-100", "full-50"].includes(r.slug)) r.updated_at = now;
  site = await build(f); assert.equal(site.code, 0, site.log);
});
test("IndexNow: sends the changed races and real hub pages from the build's own files, no database read", () => {
  const r = run("indexnow.mjs", { ...LIVE, [API]: [{ status: 202 }] }, { OUT: site.out });
  assert.equal(r.code, 0, r.log); assert.match(r.log, /IndexNow 202/);
  assert.deepEqual(r.asked.map((a) => new URL(a.url).hostname), ["100milesupply.com", "api.indexnow.org"]);
  assert.ok(r.asked.every((a) => a.timed), "every request has a time limit");
  const { key, keyLocation, urlList } = r.asked[1].body;
  assert.equal(key, INDEXNOW_KEY); assert.equal(keyLocation, `${SITE}/${INDEXNOW_KEY}.txt`);
  assert.equal(read(site.out, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
  for (const u of ["", "bear-100/", "full-50/", "registration-2027/", "ultramarathon-calendar-2027/"]) assert.ok(urlList.includes(`${SITE}/${u}`), u);
  assert.ok(!urlList.includes(`${SITE}/state/ut/`), "a state with a few races is not sent to search engines");
  for (const u of ["vermont-100/", "western-states-qualifiers/", "first-50k-races/"]) assert.ok(!urlList.includes(`${SITE}/${u}`), `${u} did not change, or is a redirect today`);
});
test("IndexNow: a problem after a good publish is a warning, never a failed run", () => {
  const cases = { "IndexNow is down": [{ ...LIVE, [API]: ["down"] }, site.out], "IndexNow says no": [{ ...LIVE, [API]: [{ status: 429 }] }, site.out], "no manifest": [LIVE, dir()] };
  for (const [name, [net, OUT]] of Object.entries(cases)) {
    const r = run("indexnow.mjs", net, { OUT });
    assert.equal(r.code, 0, name); assert.match(r.log, /^::warning::The site is published, but IndexNow was not told: \S/m, name);
  }
  const off = run("indexnow.mjs", { [`${SITE}/`]: ["down"] }, { OUT: site.out });
  assert.equal(off.code, 0); assert.match(off.log, /not live yet/);
});
test("IndexNow: nothing is sent when no race changed in 26 hours", () => {
  const m = JSON.parse(read(site.out, "manifest.json")), locs = m.urls;
  assert.deepEqual(changedUrls(m, locs, Date.now() + 27 * 36e5), []);
  assert.ok(changedUrls(m, locs).length > 5);
  assert.deepEqual(changedUrls({ races: [{ slug: "x" }] }, locs), [], "a race without dates");
});

// ---------- the podcast robot ----------
const SCRIPTS = "https://qgwbrwqyeyvrilwemtvy.supabase.co/rest/v1/podcast_episodes";
const ready = [{ id: 999999, title: "Made-up episode", summary: "Made up.", lines: Array(25).fill({ s: "A", t: "Twenty words and more, because a script that is too short to be an episode is refused before any voice is rendered." }) }];
function podcast(answers) {
  const d = dir(), env = { EPISODE_FILE: join(d, "episode.json"), GITHUB_OUTPUT: join(d, "output") };
  const r = run("podcast/bot/next.mjs", { [SCRIPTS]: answers }, env);
  return { ...r, episode: existsSync(env.EPISODE_FILE) && JSON.parse(readFileSync(env.EPISODE_FILE, "utf8")), output: existsSync(env.GITHUB_OUTPUT) ? readFileSync(env.GITHUB_OUTPUT, "utf8") : "" };
}
test("podcast: waits for a busy database, then picks the script", () => {
  const r = podcast([{ status: 503 }, "down", { body: { message: "statement timeout" } }, { body: ready }]);
  assert.equal(r.code, 0, r.log); assert.equal(r.asked.length, 4);
  assert.equal(r.episode.id, 999999); assert.equal(r.output, "has_work=true\n");
});
test("podcast: an empty list means no work, a database error is not mistaken for that", () => {
  const none = podcast([{ body: [] }]);
  assert.equal(none.output, "has_work=false\n"); assert.equal(none.asked.length, 1);
  const bad = podcast([{ status: 500, body: { message: "busy" } }]);
  assert.equal(bad.code, 1); assert.equal(bad.output, ""); assert.equal(bad.episode, false);
  assert.match(bad.log, /^::error::No episode was looked for, the next run tries again\. Podcast script list failed after 6 tries: HTTP 500$/m);
});
