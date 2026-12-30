// What search engines see of each page (search.mjs) and the entry dates other sites can use (entrytable.mjs).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { build, files, read, words, unesc } from "./helpers.mjs";
import { fixture, crowd, BUILD_TIME } from "./fixtures/export.mjs";
process.env.BUILD_TIME = BUILD_TIME;
const { fitTitle, fitDesc, guideTitle, guideDesc, realFaq, listDesc } = await import("../search.mjs");

const race = (title, o = {}) => ({ edition_date: "2027-08-20", content: { title, meta_description: o.desc }, facts: { registration: { type: o.type || "first-come", status: "open", source_url: "https://x.example/" } }, ...o });
const AID = [{ name: "Creek", mile: 15, cutoff: "Sat 11:00 AM" }, { name: "Finish", mile: 100, cutoff: "36 h limit" }], NO_CUT = [{ name: "Creek", mile: 15 }, { name: "Finish", mile: 100, cutoff: "36 h limit" }];

test("guide titles: a bare one says what the page has, and only that; all get the year of an edition still ahead", () => {
  assert.equal(guideTitle(race("Ute 100 Race Guide"), "Ute 100", AID), "Ute 100 2027 Race Guide: Course, Cutoffs, Aid Stations");
  assert.equal(guideTitle(race("Ute 100 Race Guide"), "Ute 100", NO_CUT), "Ute 100 2027 Race Guide: Course, Aid Stations, Training Plan", "a finish limit alone is not a cutoff table");
  assert.equal(guideTitle(race("Ute 100 Race Guide"), "Ute 100", []), "Ute 100 2027 Race Guide: Course, Training Plan");
  assert.match(guideTitle(race("HURT 100 Race Guide", { type: "lottery" }), "HURT 100", AID), /: Lottery, Course, Cutoffs$/);
  assert.equal(guideTitle(race("Western States 100 Training Plan & Course Guide", { type: "lottery" }), "Western States 100", AID), "Western States 100 2027 Race Guide: Lottery, Course, Cutoffs", "labels go, the race's name stays whole");
  assert.equal(guideTitle(race("Bighorn 100 Race Guide: Course, Cutoffs & Training"), "Bighorn 100", AID), "Bighorn 100 2027 Race Guide: Course, Cutoffs & Training", "a stored title that says something keeps its words");
  assert.equal(guideTitle(race("Way Too Cool 50K 2027 Race Guide"), "Way Too Cool 50K", []), "Way Too Cool 50K 2027 Race Guide: Course, Training Plan", "the year once");
  for (const d of ["2026-08-20", null]) assert.doesNotMatch(guideTitle(race("Ute 100 Race Guide", { edition_date: d }), "Ute 100", AID), /20\d\d/, "no year once the race is run or without a date");
  for (const t of ["Ute 100 Race Guide", "A Race With A Really Long Name That Goes On 100 Mile Race Guide", "Umstead 100 Race Guide: Course, Training and Race Day, Weather"]) assert.ok(guideTitle(race(t), t.split(" Race Guide")[0], AID).length <= 60 || t.length > 55, t);
});
test("the five retitled pages (test 434) name what runners look for, only while the race's data has it", () => {
  const crew = [{ name: "Creek (crew)", mile: 15, cutoff: "Sat 11:00 AM" }, { name: "Finish", mile: 100, cutoff: "36 h limit" }], none = crew.map((a) => ({ ...a, name: a.name.replace("(crew)", "(no crew)") }));
  const t = (slug, rows, o = {}) => guideTitle(race(`${slug} Race Guide`, { slug, ...o }), slug, rows);
  assert.equal(t("high-lonesome-100", crew, { type: "lottery" }), "High Lonesome 100 2027: Lottery Tickets, Wait List, Cutoffs");
  assert.equal(t("wasatch-100", crew, { type: "lottery" }), "Wasatch 100 2027: Lottery Dates, Cutoffs, Aid Stations");
  assert.equal(t("gorge-waterfalls-100k", crew), "Gorge Waterfalls 100K 2027: Cutoffs, Aid Stations, Crew");
  assert.equal(t("zion-100", crew), "Zion Ultras 100 Mile 2027: Aid Stations, Crew and Pacers");
  for (const s of ["high-lonesome-100", "wasatch-100", "gorge-waterfalls-100k", "zion-100"]) {
    assert.ok(t(s, crew, { type: "lottery" }).length <= 60, s);
    assert.match(t(s, crew, { type: "lottery", edition_date: "2026-08-20" }), /Race Guide/, `${s}: no old year once the race is run`);
  }
  assert.match(t("wasatch-100", crew), /Race Guide/, "no lottery, no lottery title"); assert.match(t("wasatch-100", [], { type: "lottery" }), /Race Guide/, "no cutoffs, no cutoff title");
  for (const s of ["gorge-waterfalls-100k", "zion-100"]) assert.match(t(s, none), /Race Guide/, "'no crew' is not a crew point");
});
test("a race without aid stations never gets them in its title; the three titles of job 1403 follow the race's data", () => {
  const rows = [{ name: "Creek (crew)", mile: 15, cutoff: "Sat 11:00 AM" }, { name: "Finish", mile: 100, cutoff: "36 h limit" }];
  const t = (slug, facts = {}, o = {}, a = rows) => { const r = race(`${slug} Race Guide`, { slug, ...o }); Object.assign(r.facts, facts); return guideTitle(r, slug, a); };
  const none = { aid_list_note: "KEYS100 has no aid stations, so these are timing points." };
  assert.equal(t("keys-100", none), "Keys 100 2027: Crew Rules, Cutoffs, No Aid Stations");
  assert.doesNotMatch(t("other-100", none), /Aid Stations/); assert.match(t("other-100", { aid_list_note: "The list is not complete yet." }), /Aid Stations/);
  assert.equal(t("midstate-massive-ultra-trail-100-mile"), "Midstate Massive 100 2027: Cutoffs, Aid Stations, Crew");
  assert.equal(t("georgia-death-race", { gear: { required: ["Headlamp"] } }), "Georgia Death Race 2027: Cutoffs, Crew Rules, Required Gear");
  assert.match(t("georgia-death-race"), /Race Guide/, "no gear list, no gear title"); assert.match(t("keys-100"), /Race Guide/);
  for (const s of ["keys-100", "midstate-massive-ultra-trail-100-mile", "georgia-death-race"]) assert.doesNotMatch(t(s, { ...none, gear: {} }, { edition_date: "2026-08-20" }), /20\d\d/, s);
});
test("the three races of job 1496 name the race day first, and fall back once the race is run or the facts change", () => {
  const rows = [{ name: "Creek (crew)", mile: 15, cutoff: "Sat 11:00 AM" }, { name: "Finish", mile: 100, cutoff: "32 h limit" }];
  const r = (slug, o = {}, status = "full") => { const x = race(`${slug} Race Guide`, { slug, desc: "Old words.", ...o }); Object.assign(x.facts, { elevation_gain_ft: 5219, time_limit_hours: 20, registration: { type: "first-come", status, source_url: "https://x.example/" } }); return x; };
  const all = { "sean-obrien-100k": "Sean O'Brien 100K 2027: Cutoffs, Aid Stations, Crew", "rocky-raccoon-100": "Rocky Raccoon 100 2027: Cutoffs, Aid Stations, Waitlist", "black-canyon-100k": "Black Canyon 100K 2027: Cutoffs, Aid Stations, Crew" };
  for (const [s, title] of Object.entries(all)) {
    assert.equal(guideTitle(r(s), s, rows), title); assert.ok(title.length <= 60, s);
    const d = guideDesc(r(s)); assert.match(d, / is August 20, 2027\. /); assert.match(d, /20-hour limit/); assert.ok(d.length <= 160, `${s}: ${d.length}`);
    const past = r(s, { edition_date: "2026-08-20" }); assert.match(guideTitle(past, s, rows), /Race Guide/); assert.equal(guideDesc(past), "Old words.");
    assert.match(guideDesc(r(s, { date_estimated: true })), /^Old words\./, "no expected date sold as a fact");
  }
  assert.doesNotMatch(guideTitle(r("rocky-raccoon-100", {}, "open"), "Rocky Raccoon 100", rows) + guideDesc(r("rocky-raccoon-100", {}, "open")), /waitlist/i, "no waitlist, no waitlist title");
});
test("long titles lose list items, long descriptions end on a real word", () => {
  assert.equal(fitTitle("Leadville 100 Crew Sheet: Crew Stops, Shuttles, Cutoffs and Pacer Rules"), "Leadville 100 Crew Sheet: Crew Stops, Shuttles, Cutoffs");
  assert.equal(fitTitle("Running Ultras in the Cold: How to Stay Warm, Fed, and Moving"), "Running Ultras in the Cold: How to Stay Warm, Fed", "no comma left behind");
  assert.equal(fitTitle("Pacing a 100-Miler: What to Carry and How to Get Your Runner Through the Low Points"), "Pacing a 100-Miler: What to Carry and How to Get Your Runner Through the Low Points", "nothing to drop: left alone");
  const d = fitDesc(`${"Course, training focus and race-day notes for the ".repeat(3)}with an 8.5 hour limit and more`);
  assert.ok(d.length <= 160); assert.doesNotMatch(d, /\b(with|an|the|for|\d+)\.\.\.$/);
});
test("descriptions: the race day is added when there is room, never for a date that is only expected", () => {
  assert.equal(guideDesc(race("x", { desc: "Ute 100 guide: course and cutoffs" })), "Ute 100 guide: course and cutoffs. Race day: August 20, 2027.");
  assert.equal(guideDesc(race("x", { desc: "Ute 100 guide.", date_estimated: true })), "Ute 100 guide.");
  assert.equal(guideDesc(race("x", { desc: "Ute 100, July 2027." })), "Ute 100, July 2027.");
  assert.equal(guideDesc(race("x", { desc: "a".repeat(140) })), "a".repeat(140));
  const l = listDesc("9 ultras in Utah", ["Bear 100", ...Array(8).fill("Some Quite Long Race Name")], "Dates."); assert.ok(l.length <= 160); assert.match(l, /Bear 100, .* and \d more\. Dates\.$/);
});
test("questions that only say 'not published' are left out, answers with anything in them stay", () => {
  const a = (t) => realFaq([{ q: "?", a: t }]).length;
  for (const t of ["The finish rate is not published.", "The finish rate is not published. The field size is not published.", "The entry price is not published yet.", "The field size and finish rate are not published."]) assert.equal(a(t), 0, t);
  for (const t of ["163 finishers were recorded in the 2026 results. The 2027 field size is not published.", "The time limit is 36 hours.", "The race is not a loop."]) assert.equal(a(t), 1, t);
});

let site, page;
before(async () => {
  const f = crowd(); f.races[0].content.faq.push({ q: "Finish rate?", a: "The finish rate is not published." });
  f.races.push({ ...structuredClone(f.races[6]), slug: "evil-50k", name: "Evil", state: null, edition_date: "2027-09-01", content: { ...structuredClone(f.races[6].content), title: `=HYPERLINK("x") <b>, "50K" | Race Guide`, meta_description: "Evil test guide." } });
  site = await build(f); assert.equal(site.code, 0, site.log);
  page = (p) => read(site.out, p);
});
const csv = (s) => s.trim().split("\r\n").map((l) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)].slice(0, 12).map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"')));

test("distance and state pages: every race side by side with its own numbers, no copy of the front page's cards", () => {
  const s = page("distance/100-mile/index.html"), t = words(s);
  assert.match(t, /Bear 100 100 miles · Testville, UT August 20, 2027 usually 49 to 78°F 21,000 ft 36 h limit, 21:36\/mi Open now/);
  assert.match(t, /Estimated 100 .*?~August 7, 2027/); assert.match(t, /No climb figure yet/);
  assert.doesNotMatch(s.match(/<main[\s\S]*<\/main>/)[0], /class="cards list"/);
  assert.match(s, /<title>100-Mile Races in the US 2027: \d+ Compared/);
});
test("a race guide links up to its distance and state page, and says so in its breadcrumb", () => {
  const s = page("bear-100/index.html");
  assert.match(s, /class="kicker">[\s\S]{0,300}href="\/races\/distance\/100-mile\/"[\s\S]{0,200}href="\/races\/state\/ut\/"/);
  assert.match(s, /"position":2,"name":"100-Mile Races","item":"https:\/\/100milesupply\.com\/races\/distance\/100-mile\/"\},\{"@type":"ListItem","position":3/);
  assert.doesNotMatch(s, /Finish rate\?/, "left out on the page and in the FAQ data");
});
test("how-to guides link to the race list that answers the next question, only where that list exists", () => {
  const next = (g, o = site.out) => read(o, `guides/${g}/index.html`).match(/<p class="note noprint" id="find-race">[\s\S]*?<\/p>/)?.[0] || "";
  assert.match(next("how-to-run-your-first-50k"), /href="\/races\/first-50k-races\/"/); assert.match(next("how-to-run-your-first-50-miler"), /first-50-mile-races/);
  assert.match(next("ultra-lotteries-and-qualifiers"), /western-states-qualifiers[\s\S]*registration-2027|registration-2027[\s\S]*western-states-qualifiers/);
  assert.equal(next("trekking-poles-for-a-100-mile-race"), "");
});
test("how-to guides: every one has a date, on the page, in its data and in the sitemap", () => {
  const map = page("sitemap.xml");
  for (const f of readdirSync(new URL("../guides/", import.meta.url)).filter((x) => x.endsWith(".md"))) {
    const slug = f.slice(0, -3), head = readFileSync(new URL(`../guides/${f}`, import.meta.url), "utf8").split("\n---\n")[0], pub = head.match(/^published: (\d{4}-\d\d-\d\d)$/m)?.[1], up = head.match(/^updated: (\d{4}-\d\d-\d\d)$/m)?.[1] || pub;
    assert.ok(pub, `${f}: add "published: YYYY-MM-DD" to its front matter`); assert.ok(up >= pub, f);
    const s = page(`guides/${slug}/index.html`);
    assert.ok(s.includes(`"datePublished":"${pub}","dateModified":"${up}"`), slug); assert.match(s, /Last updated \w+ \d+, 20\d\d\./);
    assert.ok(map.includes(`/guides/${slug}/</loc><lastmod>${up}<`), slug);
  }
});

test("entry dates: the CSV, the embed and the page hold the same races, nearest date first, nothing guessed", () => {
  const rows = csv(page("data/ultra-entry-dates-2027.csv")), head = rows.shift(), col = (n) => head.indexOf(n), by = (slug) => rows.find((r) => r[col("race_guide")].endsWith(`/${slug}/`));
  const e = page("embed/entry-dates.html");
  assert.equal((e.match(/<tr data-d=/g) || []).length, rows.length);
  assert.equal(JSON.parse(page("entry-dates-table/index.html").match(/id="et-data">([\s\S]*?)<\/script>/)[1]).length, rows.length);
  assert.ok(!by("bare-marathon"), "no race day, no row");
  assert.deepEqual(["entry_opens", "entry_closes", "status"].map((c) => by("soon-50k")[col(c)]), ["2027-01-15", "", "Opens Jan 15"]);
  assert.deepEqual(["entry_opens", "entry_closes"].map((c) => by("no-list-100")[col(c)]), ["", ""]);
  assert.equal(by("estimated-100k")[col("race_date_expected_only")], "yes");
  assert.equal(by("vermont-100")[col("status")], "Lottery closed");
  assert.equal(rows[0][col("entry_opens")], "2027-01-15", "nearest date first");
  assert.match(by("evil-50k")[col("race")], /^'=HYPERLINK/, "a name is never a formula");
  assert.doesNotMatch(e, /<b>/);
  const next = page("entry-dates-table/index.html").match(/<table class="ettable">[\s\S]*?<\/table>/)[0];
  assert.doesNotMatch(next, /vermont-100|full-50/, "a passed date or a full race is not a next date");
});
test("the embed is clean: asks no other server for anything, stays out of search, links back in plain words", () => {
  const e = page("embed/entry-dates.html");
  assert.doesNotMatch(e, /supabase|aimax|<link rel="stylesheet"|googleapis|<img|<form|cookie|localStorage/i);
  assert.doesNotMatch(e, /<script[^>]+src=/);
  assert.match(e, /content="noindex"/); assert.ok(!page("sitemap.xml").includes("/embed/"));
  assert.match(e, /Source: <a [^>]*>100 Mile Supply<\/a>/);
});
test("with no race left the page goes away, the embed stays", async () => {
  const r = await build(fixture(), { env: { BUILD_TIME: "2027-12-22T18:00:00Z" } });
  assert.equal(r.code, 0, r.log); 
  for (const f of ["embed/entry-dates.html", "data/ultra-entry-dates-2027.csv"]) assert.ok(files(r.out).has(f), `${f}: other sites point at it, so it stays`);
  assert.match(read(r.out, "entry-dates-table/index.html"), /url=\/races\/registration-2027\//);
  assert.doesNotMatch(read(r.out, "index.html"), /href="\/races\/entry-dates-table\//, "no link to a page that is not there");
});
