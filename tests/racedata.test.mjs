// racedata.mjs: the open race data page and its CSV. No figure without a page it came from, and page, CSV and search data say the same.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceOf, sourceType, finishRates, dataRows, RATE_SLUGS, COLUMNS } from "../racedata.mjs";
import { CLIMB } from "../climbing.mjs";
import { build, read } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";

const race = (sources, facts = {}, more = {}) => ({ slug: "x-50", name: "X 50", state: "UT", distance_mi: 50, edition_date: "2027-06-05", content: { title: "X 50 Race Guide" }, ...more, facts: { official_website: "https://www.x50.com/", sources, ...facts } });
const src = (url, fields) => ({ url, fields }), H = { ORIGIN: "https://100milesupply.com", BASE: "/races", shortName: (r) => r.name };

test("a source must speak about the value, and must not name another figure", () => {
  const climb = (fields) => sourceOf("climb", 9000, race([src("https://x50.com/course", fields)]));
  assert.ok(climb("elevation_gain_ft")); assert.ok(climb("2027 course, 9,000 ft of climbing"));
  assert.equal(climb("aid stations, cutoffs"), null); assert.equal(climb("8,500 ft gain"), null);
  const limit = (fields, url = "https://x50.com/rules") => sourceOf("limit", 14, race([src(url, fields)]));
  assert.ok(limit("14-hour limit")); assert.ok(limit("time_limit_hours (14h)")); assert.ok(limit("aid stations and cutoffs"));
  assert.equal(limit("15 hour cutoff"), null); assert.equal(limit("aid station cutoffs", "https://blog.example/x"), null, "somebody else's cutoff list is not a time limit");
  const date = (fields) => sourceOf("date", "2027-06-05", race([src("https://x50.com/", fields)]));
  assert.ok(date("official_name, edition_date")); assert.ok(date("2027 date")); assert.equal(date("2026 race date"), null);
  assert.equal(sourceOf("climb", 9000, race(null)), null); assert.equal(sourceOf("climb", 9000, race([src("javascript:alert(1)", "elevation_gain_ft")])), null);
});
test("the race's own page goes before its sign-up page, and that before somebody else's list", () => {
  const all = [src("https://ultrarunning.com/x", "elevation_gain_ft"), src("https://ultrasignup.com/register.aspx?did=1", "elevation_gain_ft"), src("https://www.x50.com/course", "elevation_gain_ft")];
  assert.deepEqual([3, 2, 1].map((n) => sourceOf("climb", 9000, race(all.slice(0, n))).type), ["race page", "sign-up page", "other listing"]);
  assert.equal(sourceType("https://notx50.com/", race([])), "other listing");
});
test("a value without a page is empty, and a climb marked unproven is never published", () => {
  const [x] = dataRows([race([], { elevation_gain_ft: 9000, time_limit_hours: 14 })], H);
  assert.deepEqual([x.date, x.climb, x.perMile, x.limit, x.pace, x.rate], [null, null, null, null, null, null]);
  for (const [slug, c] of Object.entries(CLIMB)) {
    const [y] = dataRows([race([src("https://x50.com/", "elevation_gain_ft")], { elevation_gain_ft: c.ft }, { slug, distance_mi: 100 })], H);
    assert.equal(y.climb, c.by === "unproven" ? null : c.ft, slug);
  }
  assert.deepEqual(dataRows([race([], {}, { distance_mi: 26.2 })], H), [], "ultras only");
});
test("entry is given as stored, never open or full without a page, and the four columns stand last", () => {
  const e = (registration) => dataRows([race([], { registration })], H)[0].entry, page = { source_url: "https://x50.com/enter" };
  assert.deepEqual(e({ status: "sold_out", type: "first-come", ...page }), { status: "full", type: "first-come", opens: null, closes: null });
  assert.deepEqual(e({ status: "not_open", type: "lottery", opens: "2027-01-01", closes: "2027-01-08", ...page }), { status: "not_open", type: "lottery", opens: "2027-01-01", closes: "2027-01-08" });
  assert.equal(e({ status: "open", type: "first-come" }), null); assert.equal(e(undefined), null); assert.equal(e({ status: "open", opens: "soon", ...page }).opens, null);
  assert.deepEqual(COLUMNS.slice(-4).map((c) => c[0]), ["entry_status", "entry_type", "entry_opens", "entry_closes"]);
});
test("the miles are the measured course, not the round number in the name", () => {
  const [x] = dataRows([race([src("https://x50.com/", "14-hour limit")], { distance_mi: 52.5, time_limit_hours: 14 })], H);
  assert.deepEqual([x.mi, x.pace], [52.5, 16]);
});
test("finish rates: every race of the counted list has a guide name, and the rate is finishers over starters", () => {
  const rates = finishRates();
  assert.equal(rates.size, 13); assert.ok(!rates.has(undefined)); assert.deepEqual([...rates.keys()].sort(), Object.values(RATE_SLUGS).sort());
  for (const [slug, r] of rates) { assert.ok(Math.abs((r.finishers / r.starters) * 100 - r.pct) < 0.06, slug); assert.match(r.url, /^https:\/\//); }
  const lead = dataRows([race([], { elevation_gain_ft: CLIMB["leadville-100"].ft }, { slug: "leadville-100", distance_mi: 100 })], H)[0];
  assert.match(lead.note, /2026 finish rate is from a course with 13,357 ft/);
});

const made = fixture(), pick = (slug) => made.races.find((r) => r.slug === slug);
Object.assign(pick("bear-100").facts, { elevation_gain_ft: CLIMB["bear-100"].ft, time_limit_hours: 36, sources: [src("https://bear-100.example/info", "2027 date, 36-hour limit")] });
pick("soon-50k").content.title = '=HYPERLINK("https://evil.example","x")';
pick("vermont-100").content.title = "Vermont 100 Lottery 2027: Dates, Draw, Qualifier";
const site = await build(made);
const csv = (s) => s.trim().split("\r\n").map((l) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].slice(0, -1).map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"')));
test("the page, the CSV and the search data hold the same races", () => {
  assert.equal(site.code, 0, site.log);
  const html = read(site.out, "data/index.html"), raw = read(site.out, "data/ultra-race-data-2027.csv"), head = raw.split("\r\n")[0].split(",");
  assert.deepEqual(head, COLUMNS.map((c) => c[0]));
  const n = raw.trim().split("\r\n").length - 1;
  assert.equal((html.match(/<table class="dtable">[\s\S]*?<\/table>/)[0].match(/<th scope="row">/g) || []).length, n);
  for (const [k] of COLUMNS) assert.ok(html.includes(`<code>${k}</code>`), k);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((x) => x["@type"] === "Dataset");
  assert.equal(ld.license, "https://creativecommons.org/licenses/by/4.0/"); assert.equal(ld.distribution[0].contentUrl, "https://100milesupply.com/races/data/ultra-race-data-2027.csv");
  assert.ok(ld.description.length >= 50 && ld.description.length <= 5000); assert.match(ld.description, new RegExp(`\\b${n} US ultramarathons`));
  assert.match(raw, /'=HYPERLINK/, "a name is never a formula");
  // Every figure on a row has its page.
  const rows = csv(raw).slice(1), col = (r, k) => r[head.indexOf(k)];
  for (const r of rows) for (const [v, s] of [["race_date", "race_date_source"], ["climb_ft", "climb_source"], ["time_limit_hours", "time_limit_source"], ["finish_rate_pct", "finish_rate_source"]]) assert.equal(!!col(r, v), !!col(r, s), `${col(r, "race")}: ${v}`);
  assert.ok(rows.some((r) => col(r, "climb_ft")) && rows.some((r) => col(r, "time_limit_hours")));
});
test("it can be found: in the sitemap, on the race list and from the finish rates", () => {
  assert.ok(read(site.out, "sitemap.xml").includes("<loc>https://100milesupply.com/races/data/</loc>"));
  assert.match(read(site.out, "index.html"), /href="\/races\/data\/"/);
  assert.match(read(site.out, "100-mile-race-finish-rates/index.html"), /<a href="\/races\/data\/">our open race data<\/a>/);
});
test("a guide title written for the lottery search does not rename the race", () => {
  const raw = read(site.out, "data/ultra-race-data-2027.csv"), guide = read(site.out, "vermont-100/index.html");
  assert.match(raw, /^Vermont 100,/m); assert.doesNotMatch(raw, /Lottery,West Hill|Vermont 100 Lottery/);
  assert.match(guide, /<title>[^<]*Vermont 100 Lottery 2027/, "the title itself stays"); assert.doesNotMatch(read(site.out, "planner/index.html"), /Vermont 100 Lottery/);
});
