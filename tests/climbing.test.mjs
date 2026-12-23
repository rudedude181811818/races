// climbing.mjs: every climbing figure has a source, and guide, lists, plan maker, finish rates and kit pages show the same number.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CLIMB, CLIMB_FIXES, YEAR, climb, climbWarnings, perMile } from "../climbing.mjs";
import { clashes, finishRows } from "../agree.mjs";
import { isDay } from "../entrystatus.mjs";
import { build, files, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";

const race = (slug, ft, content = {}) => ({ slug, content, facts: { distance_mi: 100, elevation_gain_ft: ft } });
/** The old race as the export has it: the old figure and every old sentence, inside other text and at any depth. */
const old = (x) => race(x.slug, x.was || CLIMB[x.slug].ft, Object.fromEntries(x.text.map(([k, was]) => [k, k === "course_summary" ? `Before, ${was} After.` : [{ title: "T", detail: `Before. ${was} After.` }]])));
const n = (ft) => ft.toLocaleString("en-US");

test("every figure has a page it was read on, a day, and who published it", () => {
  assert.ok(Object.keys(CLIMB).length >= 58);
  for (const [slug, c] of Object.entries(CLIMB)) {
    assert.ok(Number.isInteger(c.ft) && c.ft >= 500 && c.ft <= 50000, slug);
    assert.ok(new URL(c.url).protocol === "https:" && isDay(c.checked) && ["race", "entry", "listing", "unproven"].includes(c.by), slug);
    if (c.by === "unproven") { assert.ok(["rabid-raccoon-100", "salt-flats-100"].includes(slug), `${slug}: find a page that gives the figure first`); continue; }
    // Somebody else's list is never called the race's own page.
    assert.equal(/ultrarunning\.com|goatmaps|trainerday|ultramarathondatabase/.test(c.url), c.by === "listing", slug);
    assert.equal(/ultrasignup\.com|runsignup\.com/.test(c.url), c.by === "entry", slug);
  }
});

test("a guide without a source, or with another figure, is named at the build", () => {
  assert.deepEqual(climbWarnings(Object.entries(CLIMB).map(([s, c]) => race(s, c.ft))), []);
  assert.match(climbWarnings([race("new-race-100", 9000)])[0], /new-race-100: 9000 ft of climbing has no source/);
  assert.match(climbWarnings([race("zion-100", 9000)])[0], /zion-100.*9000.*10481/);
  assert.match(climbWarnings([race("zion-100", null)])[0], /says no ft/);
  assert.deepEqual(climbWarnings([race("yeti-100", null), { slug: "x-50", facts: { distance_mi: 50, elevation_gain_ft: 1 } }]), []);
});

test("a fix changes figure and sentences together, once, or nothing at all", () => {
  for (const x of CLIMB_FIXES) {
    const said = [], before = old(x), copy = structuredClone(before), a = climb(before, (l) => said.push(l)), s = JSON.stringify(a);
    assert.equal(a.facts.elevation_gain_ft, CLIMB[x.slug].ft); assert.deepEqual(before, copy); assert.deepEqual(said, []);
    for (const [, was, now] of x.text) { assert.ok(s.includes(now)); if (!now.includes(was)) assert.ok(!s.includes(was)); }
    if (x.was) assert.ok(!s.includes(n(x.was)));
    assert.equal(climb(a, (l) => said.push(l)), a, "a second run, or the database after all.sql, changes nothing"); assert.match(said[0], /Take the line out/);
    const half = old(x); half.content[x.text.at(-1)[0]] = "Rewritten."; assert.equal(climb(half, () => {}), half, "one text gone: nothing changes");
  }
  assert.equal(climb(race("zion-100", 5), () => assert.fail("no fix, no word")).facts.elevation_gain_ft, 5);
});

test("the finish rates of 2026 show the climb that was run in 2026", () => {
  const rows = finishRows();
  for (const [slug, x] of Object.entries(rows)) for (const ft of [x.climb, x.onPage]) assert.equal(ft, YEAR[slug]?.[2026] || CLIMB[slug].ft, slug);
  assert.equal(rows["leadville-100"].climb, 13357);
  assert.deepEqual(clashes([race("leadville-100", 15492)], () => [], {}, rows), []);
  assert.match(clashes([race("leadville-100", 15492)], () => [], {}, { "leadville-100": { climb: 15492 } })[0], /2026 course had 13357/);
});

test("kit and crew pages that name the climb of their race name this one", () => {
  const dir = new URL("../guides/", import.meta.url), seen = [];
  for (const f of readdirSync(dir)) {
    const slug = Object.keys(CLIMB).find((s) => f.startsWith(s.replace(/-mile$/, "")) && /crew-sheet|race-week-kit/.test(f));
    if (!slug) continue;
    for (const m of readFileSync(new URL(f, dir), "utf8").matchAll(/([\d,]+) (?:ft|feet)(?: of (?:climbing|climb|gain)| gain|\s+for the race)/g)) { seen.push(slug); assert.equal(Number(m[1].replace(/,/g, "")), CLIMB[slug].ft, `${f}: ${m[0]}`); }
  }
  assert.ok(seen.includes("cactus-rose-100-mile"));
});

test("a built site shows the new number everywhere and the old one nowhere", async () => {
  const x = CLIMB_FIXES[0], data = fixture(), base = data.races.find((r) => r.slug === "bear-100"), o = old(x);
  data.races.push({ ...structuredClone(base), slug: x.slug, name: "Cactus Rose 100 Mile", state: "TX", city: "Bandera", lat: 29.8, lon: -99.2, edition_date: "2027-10-22",
    facts: { ...base.facts, elevation_gain_ft: x.was, registration: { ...base.facts.registration } }, content: { ...base.content, title: "Cactus Rose", ...o.content, stats: { ...base.content.stats, gain_per_mile_ft: 103 } } });
  const b = await build(data); assert.equal(b.code, 0, b.log);
  const all = [...files(b.out)].filter((f) => /\.(html|js|json|csv|ics|xml|md)$/.test(f)), ft = CLIMB[x.slug].ft;
  for (const f of all) assert.doesNotMatch(read(b.out, f), /10,?341/, f);
  const page = read(b.out, `${x.slug}/index.html`);
  assert.match(words(page), /Elevation gain 10,000 ft/); assert.match(words(page), new RegExp(`Gain per mile ${perMile({ elevation_gain_ft: ft, distance_mi: 100 })} ft`));
  assert.match(read(b.out, "first-week/index.html"), new RegExp(`"${x.slug}":\\{[^}]*"gain":10000`));
  assert.ok(all.filter((f) => /10,000 ft/.test(words(read(b.out, f)))).length >= 3, "lists show it too");
});
