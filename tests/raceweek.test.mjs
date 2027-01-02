// The race week lines (raceweek.mjs): dated, sourced, gone when they no longer help, and never beside a sentence that says something else.
import { test } from "node:test";
import assert from "node:assert/strict";
import { WEEK, TEXTS, raceWeek, raceWeekBlock, agreeTexts } from "../raceweek.mjs";
import { isDay } from "../entrystatus.mjs";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const race = (slug, o = {}) => ({ slug, edition_date: WEEK[slug]?.day, facts: {}, content: {}, ...o });
const before = (iso, n) => new Date(Date.parse(iso) - n * 864e5).toISOString().slice(0, 10);

test("every line has a label, a page and a day it was read; what is missing is said and has a day to look again", () => {
  for (const [slug, w] of Object.entries(WEEK)) {
    assert.ok(isDay(w.day) && isDay(w.look) && w.look < w.day && Array.isArray(w.open), slug);
    assert.equal(new Set(w.rows.map((x) => x.label)).size, w.rows.length, slug);
    for (const x of w.rows) {
      assert.ok(x.label && /[.!]$/.test(x.text) && /^https:\/\//.test(x.url) && isDay(x.read) && x.read <= new Date().toISOString().slice(0, 10), `${slug} ${x.label}`);
      assert.ok(!x.until || x.until < w.day, slug);
      assert.doesNotMatch(x.text, /\b(?:oz|ounces?|ml|lit(?:er|re)s?)\b/i, "no drink amounts");
    }
  }
});
test("HURT names its live links, and says nothing is missing once the race has published them", () => {
  const html = raceWeekBlock(race("hurt-100"), { esc, name: "HURT 100" }, "2027-01-02");
  for (const u of ["https://live.enabledtracking.com/hurt100-2027/", "https://www.webscorer.com/hurthawaii", "https://www.youtube.com/@hurt100/streams"]) assert.ok(html.includes(`<a href="${u}"`), u);
  assert.doesNotMatch(html, /Not published on the pages we read/);
  for (const w of Object.values(WEEK)) for (const x of w.rows) for (const [t, u] of x.links) assert.ok(t && /^https:\/\//.test(u), x.label);
});
test("a weekday beside a date is the right one, and the credit days are 30 days before the start", () => {
  const months = { January: 1, February: 2 }, names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  let seen = 0;
  for (const t of [...Object.values(WEEK).flatMap((w) => w.rows.map((x) => x.text)), ...TEXTS.map((x) => x.now)])
    for (const [, wd, m, d] of t.matchAll(/\b(\w+day), (January|February) (\d+)/g)) { seen++; assert.equal(names[new Date(Date.UTC(2027, months[m] - 1, +d)).getUTCDay()], wd, t); }
  assert.ok(seen >= 6);
  for (const slug of ["outlaw-100", "black-canyon-100k"]) assert.equal(WEEK[slug].rows.find((x) => x.label === "Last day for credit").until, before(WEEK[slug].day, 30));
});
test("a passed deadline leaves, the block leaves after the race, and a moved race day hides it", () => {
  const r = race("outlaw-100"), labels = (day) => raceWeek(r, day)?.rows.map((x) => x.label);
  assert.ok(labels("2027-01-13").includes("Last day for credit"));
  assert.ok(!labels("2027-01-14").includes("Last day for credit"));
  assert.ok(labels("2027-02-13").includes("If you stop"));
  assert.equal(raceWeek(r, "2027-02-14"), null);
  assert.equal(raceWeek({ ...r, edition_date: "2027-02-19" }, "2027-01-01"), null);
  assert.equal(raceWeek({ ...r, date_estimated: true }, "2027-01-01"), null);
  assert.match(raceWeekBlock(r, { esc, name: "Outlaw" }, "2027-01-01"), />Sign-up page<\/a>, read Dec 24, 2026/);
  assert.equal(raceWeekBlock(race("bear-100"), { esc, name: "Bear" }), "");
});
test("an old sentence is put right everywhere; newer words in the database win and the log says so", () => {
  for (const t of TEXTS) {
    assert.notEqual(t.was, t.now);
    const r = race(t.slug, { facts: { notable: [t.was] }, content: { faq: [{ q: "?", a: `A. ${t.was}` }] } }), said = [], a = agreeTexts(r, (l) => said.push(l), [t]);
    assert.deepEqual([a.facts.notable[0], a.content.faq[0].a, said.length], [t.now, `A. ${t.now}`, 0]);
    assert.equal(r.facts.notable[0], t.was);
    const again = agreeTexts(a, (l) => said.push(l), [t]);
    assert.deepEqual(again, a); assert.match(said[0], /Take the line out/);
  }
});
test("on the built guide the block stands above the numbers, once, with its jump link", async () => {
  const x = fixture(), base = x.races.find((r) => r.slug === "bear-100");
  x.races.push({ ...structuredClone(base), slug: "rocky-raccoon-100", name: "Rocky Raccoon 100", state: "TX", edition_date: "2027-02-06", content: { ...structuredClone(base.content), title: "Rocky Raccoon 100 Training Plan", meta_description: "Rocky test.", pin_title: "Rocky" } });
  const { code, log, out } = await build(x);
  assert.equal(code, 0, log);
  const html = read(out, "rocky-raccoon-100/index.html");
  assert.equal(html.split('id="week-answers"').length, 2);
  assert.ok(html.indexOf('id="week-answers"') < html.indexOf("at a glance</h2>"));
  assert.ok(html.includes('href="#week-answers"'));
  assert.match(words(html), /Headphones: Only bone conduction ones.*Race's page , read Dec 23, 2026/);
  assert.ok(!read(out, "bear-100/index.html").includes('id="week-answers"'));
});
