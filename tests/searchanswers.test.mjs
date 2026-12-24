// Three pages Google shows at place 6 to 9 and nobody opens (job 1165): the Brink 100 guide, the blister guide and the lottery guide.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, read, words } from "./helpers.mjs";
import { crowd, BUILD_TIME } from "./fixtures/export.mjs";
process.env.BUILD_TIME = BUILD_TIME;
const { WS27, chances, searchDesc } = await import("../lotteryodds.mjs");
const { guideTitle, fitDesc } = await import("../search.mjs");
await import("../assets/pace.js");
const { stretches, stretchBlock } = await import("../cutoffstretch.mjs");
const { loadGuides } = await import("../guides.mjs");
const h = { esc: (s) => String(s), name: "Brink 100" };

// The race's own table, siskiyououtback.com/100m, read December 23 2026.
const AID = [[5.2, "Ricketty"], [11, "Potlicker"], [19.6, "Wagner (crew, drop bag)"], [29.5, "Bald Mtn Rd (crew, drop bag)", "Sat 3:00 AM"], [42.8, "Sterling Mine (crew, drop bag)", "Sat 8:00 AM"], [58.4, "Wolf Gap"],
  [67.1, "Bear Gulch (crew, drop bag)", "Sat 4:30 PM"], [77.9, "Wrangle (crew, drop bag)", "Sat 9:15 PM"], [91, "Siskiyou Gap (drop bag)", "Sun 2:00 AM"], [100.2, "Finish, Mt. Ashland Lodge", "Sun 7:00 AM"]].map(([mile, name, cutoff = null]) => ({ mile, name, cutoff }));
const race = (o = {}, f = {}) => ({ slug: "brink-100", name: "The Brink 100", edition_date: "2027-07-09", content: { title: "Brink 100 Race Guide: Ashland, Oregon" }, ...o,
  facts: { distance_mi: 100.2, time_limit_hours: 38.67, elevation_gain_ft: 22800, start_time: "Friday, July 9, 2027, 4:20 PM (Lithia Park)", aid_stations: AID, ...f } });

test("Brink 100: the stretches between cutoffs agree with sums made by hand", () => {
  const l = stretches(race(), AID);
  assert.deepEqual(l.map((s) => s.to.min), [640, 940, 1450, 1735, 2020, 2320]);
  assert.deepEqual(l.map((s) => s.miles), [29.5, 13.3, 24.3, 10.8, 13.1, 9.2]);
  const s = words(stretchBlock(race(), AID, h));
  assert.match(s, /leaves 23:09 a mile over the whole course/); assert.match(s, /from Sterling Mine to Bear Gulch: 24\.3 miles at 20:59 a mile/);
  assert.match(s, /Start to Bald Mtn Rd 29\.5 Sat 3:00 AM 21:41/); assert.match(s, /Siskiyou Gap to the finish 9\.2 Sun 7:00 AM 32:36/);
});
test("no block for another race, without cutoffs, a start or a confirmed date, or with a cutoff nobody can read", () => {
  assert.equal(stretchBlock(race({ slug: "bear-100" }), AID, h), "");
  assert.equal(stretchBlock(race(), AID.map((a) => ({ ...a, cutoff: null })), h), "");
  assert.equal(stretchBlock(race({}, { start_time: null }), AID, h), "");
  assert.equal(stretchBlock(race({ date_estimated: true }), AID, h), "");
  assert.equal(stretchBlock(race({}, { aid_list_note: "Only some stations." }), AID, h), "");
  assert.equal(stretchBlock(race(), AID.map((a) => (a.mile === 77.9 ? { ...a, cutoff: "see map" } : a)), h), "");
});
test("Brink 100: title and description say what the page has, and fit", () => {
  const t = guideTitle(race(), "Brink 100", AID);
  assert.equal(t, "Brink 100 Mile Trail Run 2027: Cutoffs, Aid Stations, Crew"); assert.ok(t.length <= 60);
  assert.doesNotMatch(guideTitle(race({ edition_date: "2026-07-09" }), "Brink 100", AID), /20\d\d/);
  const d = searchDesc(race()); assert.match(d, /100\.2 miles .* 22,800 ft/); assert.ok(d.length <= 160, `${d.length}`); assert.equal(fitDesc(d), d);
  assert.equal(searchDesc(race({}, { aid_stations: [] })), "");
});

const f = crowd(), base = f.races.find((r) => r.slug === "bear-100");
f.races.push({ ...structuredClone(base), ...race(), content: { ...base.content, title: "Brink 100 Race Guide: Ashland, Oregon" }, facts: { ...structuredClone(base.facts), ...race().facts, aid_list_note: undefined } });
const site = await build(f), get = (p) => read(site.out, p);
test("the built Brink page: the block stands once, between the top and the numbers; no other guide has it", () => {
  assert.equal(site.code, 0, site.log);
  const s = get("brink-100/index.html");
  assert.equal(s.split('id="cutoff-pace"').length, 2); assert.ok(s.indexOf('id="cutoff-pace"') < s.indexOf("at a glance</h2>"));
  assert.match(s, /<title>Brink 100 Mile Trail Run 2027/); assert.match(s, /data-ax-app="line:brink-100" href="https:\/\/apps\.apple\.com[^"]*ct=raceguide/);
  assert.doesNotMatch(get("bear-100/index.html"), /cutoff-pace/);
});
test("the two guides give the answer in their first sentence, and the app with its install code after the plan", () => {
  const first = (g) => words(get(`guides/${g}/index.html`).split('<article class="guide">')[1]);
  assert.match(first("blisters-in-a-100-miler"), /^Got a blister from a marathon or a long run\? Wash it gently, cover it/);
  assert.match(first("ultra-lotteries-and-qualifiers"), /^An ultra lottery is a random draw for places/);
  for (const g of ["blisters-in-a-100-miler", "ultra-lotteries-and-qualifiers"]) {
    const s = get(`guides/${g}/index.html`); assert.match(s, new RegExp(`data-ax-app="line:${g}" href="https://apps\\.apple\\.com[^"]*ct=howto`));
    const m = loadGuides().find((x) => x.slug === g); assert.ok(m.description.length <= 160, `${g} ${m.description.length}`); assert.ok(m.title.length <= 60);
  }
});
test("the lottery guide's Western States numbers are the ones the odds table uses", () => {
  const md = loadGuides().find((x) => x.slug === "ultra-lotteries-and-qualifiers").md, n = (x) => x.toLocaleString("en-US");
  assert.ok(md.includes(`${n(WS27.entrants)} runners held ${n(WS27.tickets)} tickets for ${WS27.drawn} places`));
  assert.ok(md.includes(`1 in ${Math.round(100 / chances(WS27)[0].pct / 10) * 10} chance`));
  assert.doesNotMatch(md, /streak|every single year/);
});
