// The sign-up box may promise an entry reminder only while races-regmail (daily, 15:10 UTC, last on the day before entry opens) will still send one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { reminderComing } from "../entrycal.mjs";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";

const race = (opens) => ({ slug: "x", state: "IN", edition_date: "2027-10-09", facts: { registration: { type: "first-come", status: "not_open", opens, source_url: "https://example.com" } } });

test("a reminder is promised until six hours before the last daily run", () => {
  const r = race("2026-12-24"); // last run: Dec 23, 15:10 UTC
  assert.equal(reminderComing(r, "2026-12-21T12:00:00Z"), true);
  assert.equal(reminderComing(r, "2026-12-23T09:10:00Z"), true);
  assert.equal(reminderComing(r, "2026-12-23T09:11:00Z"), false);
  assert.equal(reminderComing(r, "2026-12-23T23:00:00Z"), false);
  assert.equal(reminderComing(r, "2026-12-25T12:00:00Z"), false);
  assert.equal(reminderComing(race("2027-01-01"), "2026-12-31T03:00:00Z"), true);
  assert.equal(reminderComing(race("2027-01-01"), "2026-12-31T16:00:00Z"), false);
  assert.equal(reminderComing(race(null), "2026-12-21T12:00:00Z"), false);
});

test("the guide's box says what will happen (entry opens Jan 15, 2027)", async () => {
  const at = async (BUILD_TIME) => { const b = await build(fixture(), { env: { BUILD_TIME } }); assert.equal(b.code, 0, b.log); return read(b.out, "soon-50k/index.html"); };
  const [early, late] = await Promise.all([at("2027-01-12T12:00:00Z"), at("2027-01-14T18:00:00Z")]);
  const box = (h) => h.match(/<div class="capture noprint">[\s\S]*?<\/form>/)[0];
  assert.match(words(box(early)), /opens Jan(uary)? 15, 2027\. We'll email you a reminder before it opens\. You also get .* now: /);
  assert.match(box(early), /Remind me/);
  assert.match(words(box(late)), /opens Jan(uary)? 15, 2027\. Sign up and you get .* now: /);
  assert.doesNotMatch(box(late), /remind me|email you a reminder/i);
});
