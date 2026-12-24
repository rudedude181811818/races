// The sitemap says the day a page's words changed (pagedates.mjs), not the day its database row changed.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build, read } from "./helpers.mjs";
import { tempDir } from "./tmp.mjs";
import { fixture } from "./fixtures/export.mjs";
import { pageDates, texts, MANY_PAGES } from "../pagedates.mjs";
import { changedUrls } from "../indexnow.mjs";

const SITE = "https://100milesupply.com/races", LAST = "2026-01-02";
const days = (out) => new Map([...read(out, "sitemap.xml").matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)</g)].map((m) => [m[1], m[2]]));
const manifest = (out) => JSON.parse(read(out, "manifest.json"));
let first, live;
before(async () => {
  first = await build(fixture()); assert.equal(first.code, 0, first.log);
  live = join(tempDir("live"), "site"); cpSync(first.out, live, { recursive: true });
  const map = join(live, "sitemap.xml"); writeFileSync(map, readFileSync(map, "utf8").replace(/<lastmod>[^<]+/g, `<lastmod>${LAST}`));
});

test("no live site to compare with: the day of the race data, and nothing counts as changed", () => {
  assert.deepEqual(manifest(first.out).changed, []); assert.equal(days(first.out).get(`${SITE}/bear-100/`), fixture().races.find((r) => r.slug === "bear-100").updated_at.slice(0, 10));
});
test("the same words again: every page keeps its day, also when the race row was touched", async () => {
  const f = fixture(); for (const r of f.races) r.updated_at = "2027-01-01T00:00:00Z";
  const r = await build(f, { env: { LAST_SITE: live } }); assert.equal(r.code, 0, r.log);
  assert.deepEqual(manifest(r.out).changed, []);
  const d = days(r.out); assert.equal(d.get(`${SITE}/bear-100/`), LAST); assert.equal(d.get(`${SITE}/`), LAST);
});
test("new words on one guide: that guide gets today, the others keep their day, and IndexNow hears about it", async () => {
  const f = fixture(), bear = f.races.find((r) => r.slug === "bear-100");
  bear.content.course_summary += " The second half follows a high ridge with long views, two creek crossings, loose rock on every descent, and one last climb of a mile before the finish."; bear.facts.start_time = null;
  const r = await build(f, { env: { LAST_SITE: live } }); assert.equal(r.code, 0, r.log);
  const d = days(r.out), today = manifest(r.out).built.slice(0, 10);
  assert.equal(d.get(`${SITE}/bear-100/`), today); assert.equal(d.get(`${SITE}/vermont-100/`), LAST);
  assert.deepEqual(manifest(r.out).changed, [`${SITE}/bear-100/`]);
  assert.doesNotMatch(read(r.out, "bear-100/index.html"), /"endDate"/, "no start time, so no guess");
  assert.deepEqual(changedUrls({ races: [], changed: [`${SITE}/bear-100/`, `${SITE}/gone/`] }, [...d.keys()]), [`${SITE}/bear-100/`]);
});

const mem = (list, liveDir, more = {}) => pageDates(list.map(([url]) => ({ url, file: `${url}.html`, day: "2026-03-03", ...more })), { liveDir, read: (f) => list.find(([u]) => `${u}.html` === f)[1], today: "2026-05-05" });
function site(list) {
  const d = tempDir("mini");
  for (const [u, h] of list) writeFileSync(join(d, `${u}.html`), h);
  writeFileSync(join(d, "sitemap.xml"), list.map(([u]) => `<url><loc>${u}</loc><lastmod>${LAST}</lastmod></url>`).join(""));
  return d;
}
const LONG = "<p>one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone</p>";
test("a small edit, a script, a style or removed words are no news; a new page is", () => {
  const old = [["a", "<main><p>Hello there</p><p>bye</p></main>"]], d = site(old);
  for (const html of ["<main><p>Hello again</p></main>", `<main><p>Hello there</p><script>${LONG}</script><style>${LONG}</style></main>`, `<main><p>Hello there</p></main>${LONG}`]) assert.equal(mem([["a", html]], d).days.get("a"), LAST, html);
  const r = mem([["a", `<main><p>Hello there</p>${LONG}</main>`], ["b", "<main>x</main>"]], d);
  assert.equal(r.days.get("a"), "2026-05-05"); assert.equal(r.days.get("b"), "2026-03-03"); assert.deepEqual(r.changed, ["a", "b"]);
  assert.equal(mem(old, d, { floor: "2026-02-02" }).days.get("a"), "2026-02-02", "never older than its own newest source");
});
test("one new template line on many pages at once is not news about each of them", () => {
  const n = MANY_PAGES + 1, list = Array.from({ length: n }, (_, i) => [`p${i}`, `<main><p>page ${i}</p></main>`]);
  const next = list.map(([u, h]) => [u, h.replace("</main>", `${LONG}</main>`)]);
  assert.deepEqual(mem(next, site(list)).changed, []);
  assert.equal(mem(next.slice(0, 3), site(list.slice(0, 3))).changed.length, 3);
});
test("the date of the build itself is the clock, not news; any other new date is", () => {
  const html = (day) => `<main><p>As of ${day} every one of these races was checked against its own page and the entry status says what we found on that day.</p></main>`;
  const d = site([["a", html("January 2, 2026")]]); writeFileSync(join(d, "manifest.json"), JSON.stringify({ built: `${LAST}T10:00:00.000Z` }));
  assert.deepEqual(mem([["a", html("May 5, 2026")]], d).changed, []); assert.deepEqual(mem([["a", html("May 5")]], d).changed, []);
  assert.deepEqual(mem([["a", html("June 9, 2026")]], d).changed, ["a"]);
});
test("texts: one per block, tags and entities do not split a sentence", () => {
  assert.deepEqual(texts('<head><title>T</title></head><main><p>A <b>bold</b> word</p><ul><li>x</li></ul></main>'), ["A bold word", "x"]);
});
test("search data of a race: its picture, one sentence, and the day the time limit runs out", () => {
  const ld = (slug) => [...read(first.out, `${slug}/index.html`).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])).find((x) => x["@type"] === "SportsEvent");
  const bear = ld("bear-100");
  assert.deepEqual(bear.image, [`${SITE}/pins/bear-100.png`]); assert.equal(bear.description, "100 miles race with 21,000 ft of climbing and a 36-hour time limit.");
  assert.equal(bear.endDate, "2027-08-21", "6 AM on August 20 and 36 hours");
});
