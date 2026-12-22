// The feed the podcast robot checks (podcast/bot/feed.mjs) must be the feed the site build publishes. The rest is in tests/test_podcast_bot.py.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { build, read } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";

test("the podcast robot checks the same feed the build publishes", async () => {
  const site = await build(fixture());
  assert.equal(site.code, 0, site.log);
  const robot = spawnSync(process.execPath, ["podcast/bot/feed.mjs"], { cwd: fileURLToPath(new URL("..", import.meta.url)), encoding: "utf8" });
  assert.equal(robot.status, 0, robot.stderr);
  assert.match(robot.stdout, /<item>/);
  assert.equal(robot.stdout, read(site.out, "podcast/feed.xml"));
});
