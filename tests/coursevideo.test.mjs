// The course film on a guide (coursevideo.mjs): only with a real video id, and only on the race that has one. Made-up races, no requests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { courseVideo } from "../coursevideo.mjs";
import { build, read } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const film = (course_video) => courseVideo({ facts: { course_video } }, { esc, name: 'A "B" 100' });
test("no field, or an id that is not a video id: nothing", () => {
  assert.equal(courseVideo({}, { esc, name: "x" }), "");
  for (const v of [null, {}, { youtube: "" }, { youtube: "short" }, { youtube: 'abc"><script' }]) assert.equal(film(v), "", JSON.stringify(v));
});
test("a film: no-cookie player, loaded late, with a title; an odd length is left out", () => {
  const h = film({ youtube: "abcDEF_12-3", length: "3:44" });
  assert.match(h, /youtube-nocookie\.com\/embed\/abcDEF_12-3\?/); assert.match(h, /loading="lazy"/); assert.match(h, /title="A &quot;B&quot; 100: /); assert.match(h, /course \(3:44\)</);
  assert.match(film({ youtube: "abcDEF_12-3", length: "<b>" }), /Fly the whole course</);
});
test("built site: the film stands after the aid stations of that race, and on no other guide", async () => {
  const x = crowd(), races = x.races || x; races.find((r) => r.slug === "bear-100").facts.course_video = { youtube: "abcDEF_12-3", length: "3:44" };
  const s = await build(x); assert.equal(s.code, 0, s.log);
  const bear = read(s.out, "bear-100/index.html"); assert.ok(bear.indexOf('id="course-video"') > bear.indexOf('id="cutoffs"')); assert.ok(bear.indexOf('id="course-video"') < bear.indexOf('id="pacing"'));
  assert.doesNotMatch(read(s.out, "vermont-100/index.html"), /course-video|youtube-nocookie/);
});
