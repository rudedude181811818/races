import test from "node:test";
import assert from "node:assert/strict";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";
import { backupLine, backupPicks } from "../backup.mjs";

const day = "2026-12-23", group = (r) => ({ slug: r.group || "100k" });
const race = (slug, registration, more = {}) => ({ slug, edition_date: "2027-05-01", facts: { registration: { type: "first-come", source_url: "https://x.example/", ...registration } }, ...more });
const open = (slug, more) => race(slug, { status: "open" }, more);
const slugs = (r, list) => backupPicks(r, list, group, day).map((x) => x.slug);

test("full, closed and lottery races get a plan B; a race you can enter does not", () => {
  const list = [open("a"), open("b"), open("c"), open("d")];
  for (const reg of [{ status: "full" }, { status: "closed" }, { type: "lottery", status: "not_open", opens: "2027-01-15" }, { type: "lottery", status: "open", closes: "2026-12-10" }])
    assert.deepEqual(slugs(race("x", reg), list), ["a", "b", "c"], JSON.stringify(reg));
  assert.deepEqual(slugs(open("x"), list), []);
  assert.deepEqual(slugs(race("x", { status: "not_open", opens: "2027-01-15" }), list), []);
});
test("only races that can really be entered are offered", () => {
  const bad = [race("full", { status: "full" }), race("draw", { type: "lottery", status: "open", closes: "2027-02-01" }), race("shut", { status: "open", closes: "2026-12-20" }), race("later", { status: "not_open", opens: "2027-02-01" }),
    open("other-distance", { group: "50k" }), open("too-soon", { edition_date: "2027-01-10" }), open("guess", { date_estimated: true }), open("no-date", { edition_date: null })];
  const full = race("x", { status: "full" });
  assert.deepEqual(slugs(full, [...bad, open("a"), full, open("b")]), ["a", "b"]);
  assert.deepEqual(slugs(full, [...bad, open("a")]), [], "one race alone is not a choice");
});
test("a race that asks for a qualifier says so", () => {
  const line = words(backupLine(race("x", { status: "full" }), [race("q", { type: "qualifier", status: "open" }), open("a")], { BASE: "/races", esc: (t) => t, distGroup: group, shortName: (r) => r.slug }));
  assert.match(line, /q \(May 1[^)]*, you need a qualifying race\) · a \(May 1[^)]*\)\. Open/);
  assert.equal(line.match(/qualifying/g).length, 1);
});
test("the line is on the built guide with links, and not on an open race", async () => {
  const x = fixture(), { code, log, out } = await build(x);
  assert.equal(code, 0, log);
  const closed = read(out, "vermont-100/index.html"), line = closed.match(/<p[^>]*id="plan-b"[\s\S]*?<\/p>/)?.[0] || "";
  assert.match(words(line), /^Entry is closed\. Similar races still open: .*Bear 100 \(Aug 20, 2027, UT\)/);
  assert.match(line, /href="\/races\/bear-100\/"/); assert.match(line, /href="\/races\/lap-test-100\/"/);
  assert.doesNotMatch(read(out, "bear-100/index.html"), /id="plan-b"/);
});
