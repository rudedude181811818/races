// What the site says once a race day has passed: the same made-up races, built before the first of them and between two of them.
import test from "node:test"; import assert from "node:assert"; import { readFileSync } from "node:fs"; import { join } from "node:path";
import { build } from "./helpers.mjs"; import { fixture } from "./fixtures/export.mjs";
const races = fixture().races.filter((r) => r.edition_date).sort((a, b) => a.edition_date.localeCompare(b.edition_date)), first = races[0], ahead = races.filter((r) => r.edition_date > first.edition_date);
const dayAfter = new Date(Date.parse(first.edition_date) + 864e5).toISOString().slice(0, 10);
const site = (guess) => { const x = fixture(); x.races.find((r) => r.slug === first.slug).date_estimated = guess; return x; };
const at = async (day, guess = false) => { const b = await build(site(guess), { env: { BUILD_TIME: `${day}T18:00:00Z` } }); assert.equal(b.code, 0, b.log); return (p) => readFileSync(join(b.out, p, "index.html"), "utf8"); };
const similar = (html) => html.split("<h2>Similar races</h2>")[1]?.split('id="app"')[0] ?? "";

test("on race day itself nothing changes: the guide still names its race as the goal", async () => {
  const page = await at(first.edition_date), html = page(first.slug);
  assert.doesNotMatch(html, /id="over"/); assert.doesNotMatch(html, /Picked your next race/); assert.doesNotMatch(page(""), /<h2>Already run<\/h2>/);
});
test("the day after, the guide says race day has passed and it is no goal race any more", async () => {
  const page = await at(dayAfter), html = page(first.slug);
  assert.match(html, /<b>Race day has passed\.<\/b>/); assert.match(html, /Picked your next race\?/); assert.doesNotMatch(html, /Set [^<]{3,80} as your goal race/);
  for (const r of ahead) assert.doesNotMatch(page(r.slug), /id="over"|Picked your next race/, r.slug);
});
test("the day after, no other guide suggests that race, and the front page has it last", async () => {
  const page = await at(dayAfter);
  for (const r of ahead) assert.ok(!similar(page(r.slug)).includes(`/races/${first.slug}/`), r.slug);
  const home = page(""), run = home.indexOf("<h2>Already run</h2>"); assert.ok(run > 0); assert.ok(home.lastIndexOf(`/races/${first.slug}/"><div`) > run); for (const r of ahead) assert.ok(home.indexOf(`/races/${r.slug}/"><div`) < run, r.slug);
});
test("an expected day that passed is not called the race day", async () => assert.doesNotMatch((await at(dayAfter, true))(first.slug), /id="over"/));
test("a year later every race has been run: the site still builds, and suggests none of them", async () => {
  const page = await at("2028-12-31"); for (const r of races) for (const x of races) assert.ok(!similar(page(r.slug)).includes(`/races/${x.slug}/`), `${r.slug} suggests ${x.slug}`);
});
