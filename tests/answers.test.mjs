import test from "node:test";
import assert from "node:assert/strict";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";
import { startText, limitText, dayText, mustDo, splitCrew } from "../answers.mjs";
import { clashes, toolRaces, finishRows } from "../agree.mjs";

const race = (facts, o = {}) => ({ slug: "x", edition_date: "2027-07-09", facts, ...o });
test("a start time only an earlier year published is not shown as this year's", () => {
  assert.deepEqual(startText(race({ start_time: "5:00 AM Saturday (2026 edition)" })), { main: "Not published yet", more: "2026: 5:00 AM" });
  assert.deepEqual(startText(race({ start_time: null })), { main: "Not published yet" });
  assert.deepEqual(startText(race({ start_time: "6:00 a.m. (Friday, July 9, 2027)" })), { main: "6:00 AM" });
  assert.deepEqual(startText(race({ start_time: "2027-08-13 12:00 p.m. (Sno-Park)" })), { main: "12:00 PM" });
  assert.deepEqual(startText(race({ start_time: "16:00" })), { main: "4:00 PM" });
  assert.equal(startText(race({ start_time: "Monday, July 19, 2027 in three waves: 8:00 PM, 9:00 PM and 10:00 PM" })).main, "8:00 PM");
  assert.match(startText(race({ start_time: "7:00 AM (wave 1), 7:30 AM (wave 2)" })).more, /More than one/);
});
test("limits and days: never a guess", () => {
  assert.equal(limitText(race({ time_limit_hours: 38.67 })).main, "38 h 40 min");
  assert.equal(limitText(race({})).main, "Not published yet");
  assert.deepEqual(dayText(race({}, { date_estimated: true })), { main: "Not published yet", more: "Expected around Jul 9, 2027" });
  assert.equal(dayText(race({})).main, "Fri, Jul 9, 2027");
});
test("must-do dates: passed ones go, ones without a source never show, soonest first", () => {
  const r = race({ must_do: [{ by: null, text: "No refunds.", source_url: "https://a.example/" }, { by: "2027-06-21", text: "Form.", source_url: "https://a.example/" },
    { by: "2026-12-01", text: "Old.", source_url: "https://a.example/" }, { by: "2027-05-01", text: "No source." }] });
  assert.deepEqual(mustDo(r, "2026-12-23").map((x) => x.text), ["Form.", "No refunds."]);
  assert.deepEqual(mustDo(r, "2027-06-21").map((x) => x.text), ["Form.", "No refunds."]);
  assert.deepEqual(mustDo(r, "2027-06-22").map((x) => x.text), ["No refunds."]);
  assert.deepEqual(mustDo(race({ must_do: "text" })), []);
});
test("the built guide: answers stand before the sign-up box, every jump link lands, nothing is said twice", async () => {
  const x = fixture(), bear = x.races.find((r) => r.slug === "bear-100");
  bear.content.faq.push({ q: "Where can crew and pacers meet me?", a: "At Ridge & Lake only." });
  bear.facts.must_do = [{ by: "2027-06-21", text: "Send the <service> form.", source_url: "https://bear-100.example/form" }];
  const { code, log, out } = await build(x);
  assert.equal(code, 0, log);
  for (const r of x.races) {
    const html = read(out, `${r.slug}/index.html`);
    assert.ok(html.indexOf('class="key"') > 0 && html.indexOf('class="key"') < html.indexOf('class="capture'), r.slug);
    for (const [, id] of (html.match(/<p class="jump[\s\S]*?<\/p>/)?.[0] || "").matchAll(/href="#([^"]+)"/g)) assert.equal(html.split(`id="${id}"`).length, 2, `${r.slug} #${id}`);
  }
  const html = read(out, "bear-100/index.html"), text = words(html);
  assert.match(text, /Race day Fri, Aug 20, 2027 Start 6:00 AM Time limit 36 hours Entry Open now/);
  assert.match(text, /By Mon, Jun 21, 2027: Send the <service> form\./);
  assert.equal(html.replace(/<script[\s\S]*?<\/script>/g, "").split("At Ridge &amp; Lake only.").length, 2); // in its section, not in the FAQ as well
  assert.ok(html.includes('"At Ridge & Lake only."')); // still in the search data
  assert.match(words(read(out, "estimated-100k/index.html")), /Race day Not published yet Expected around/);
  assert.ok(!read(out, "full-50/index.html").includes('href="#crew"'));
});
test("crew questions are split off, the rest keeps its order", () => {
  const { crew, rest } = splitCrew([{ q: "When?" }, { q: "Can I have a pacer?" }, { q: "How much?" }]);
  assert.deepEqual([crew.length, ...rest.map((q) => q.q)], [1, "When?", "How much?"]);
});
test("the tool copies are compared with the guide", () => {
  const aids = (cut) => [{ name: "Camp 10 Bear", mile: 69.2, cutoff: cut }, { name: "Rest", mile: 80, cutoff: null }, { name: "Finish", mile: 100, cutoff: "Sun 10:00 AM" }];
  const r = (cut) => ({ slug: "vermont-100", edition_date: "2027-07-17", state: "VT", facts: { distance_mi: 100, time_limit_hours: 30, start_time: "4:00 AM Saturday", elevation_gain_ft: 17000 } , aids: aids(cut) });
  const tool = { "vermont-100": { s: "2027-07-17T04:00", l: 30, d: 100, a: [["Camp 10 Bear (2nd)", 69.4, "1 01:00"]] } }, go = (cut) => clashes([r(cut)], (x) => x.aids, tool, {});
  assert.equal(go("Sun 12:45 AM").length, 1);
  assert.equal(go("Sun 1:00 AM").length, 0);
  assert.equal(go(null).length, 1);
  assert.match(clashes([r("Sun 1:00 AM")], (x) => x.aids, {}, { "vermont-100": { climb: 17500, onPage: 17000 } })[0], /17500/);
  assert.ok(Object.keys(toolRaces()).length >= 20 && Object.keys(finishRows()).length >= 9);
  for (const [slug, x] of Object.entries(finishRows())) assert.equal(x.climb, x.onPage, slug);
});
