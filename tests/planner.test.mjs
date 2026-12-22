// Finish and cutoff planner: the maths and warnings (assets/pace.js), the year of a station list (planner.mjs) and the built page. No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { listYear } from "../planner.mjs";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";
const P = globalThis.RacePace;
const race = (o = {}) => ({ distance: 100, start: "6:00 AM, Friday", date: "2027-08-20", limit: 36, year: 2027, raceYear: 2027, aids: [], ...o });
const aids = (...l) => l.map(([name, mile, cutoff = null]) => ({ name, mile, cutoff }));
/** Each cutoff in hours after the start. */
const hours = (D) => P.cutoffs(D, P.start(D).at).map((c) => (!c ? null : (c.after ?? c.at - P.start(D).at) / 60));

test("slowdown: the second half takes that much longer and the finish stays the goal", () => {
  for (const [f] of P.fades) {
    assert.equal(P.share(0, f), 0); assert.ok(Math.abs(P.share(1, f) - 1) < 1e-12);
    const half = P.share(0.5, f); assert.ok(Math.abs((1 - half) / half - (1 + f / 100)) < 1e-9, `${f}%`);
    for (let x = 0; x < 1; x += 0.01) assert.ok(P.share(x + 0.01, f) > P.share(x, f));
  }
  const p = P.plan(race({ aids: aids(["Half", 50], ["Finish", 100]) }), { goal: 22 * 60, fade: 20 });
  assert.deepEqual(p.rows.map((r) => [P.dur(r.elapsed), r.clock]), [["10:00", "Fri 4:00 PM"], ["22:00", "Sat 4:00 AM"]]);
});
test("start time: the right one of several, 24-hour clocks, waves without a time", () => {
  const at = (start, more) => { const s = P.start(race({ start, ...more })); return [s.at == null ? null : P.hhmm(s.at), s.dow]; };
  assert.deepEqual(at("6:00 AM MDT, Saturday"), ["06:00", 6]); assert.deepEqual(at("18:00 Friday"), ["18:00", 5]); assert.deepEqual(at("05:00"), ["05:00", 5]);
  assert.deepEqual(at("Friday 12:00 PM (noon)"), ["12:00", 5]); assert.deepEqual(at("4:00am"), ["04:00", 5]); assert.deepEqual(at("2027-08-13 12:00 p.m."), ["12:00", 5]);
  assert.deepEqual(at("7:00 AM early start; 8:00 AM mass start", { limit: 8, aids: aids(["Finish", 100, "4:00 PM"]) }), ["08:00", 5], "the start that fits the limit");
  assert.deepEqual(at("Wave start Saturday (2026 waves ran from about 7:00 AM to 1:30 PM)"), [null, 6]); assert.deepEqual(at(null), [null, 5]); assert.deepEqual(at("5:00"), [null, 5], "morning or evening?");
});
test("cutoffs in the ways races write them", () => {
  const one = (cutoff, mile = 50, o) => hours(race({ aids: aids(["A", mile, cutoff]), ...o }))[0];
  assert.equal(one("Sat 12:30 AM"), 18.5); assert.equal(one("2:30 AM Sat"), 20.5); assert.equal(one("Saturday 7:10 PM", 90), 37 + 1 / 6);
  assert.equal(one("Leave by 5:00 AM Sat"), 23); assert.equal(one("9:15 AM (3 h 15 min after start)", 10), 3.25); assert.equal(one("Runners must leave by 1:00 p.m.", 20), 7);
  assert.equal(one("1:15pm", 20), 7.25); assert.equal(one("11:15 AM moved to 50M; pulled at 12:00 PM", 15), 5.25);
  assert.equal(one("1:30:00 elapsed"), 1.5); assert.equal(one("38.67 h limit"), 38.67); assert.equal(one("30 hours"), 30);
  for (const s of ["when the sweeps arrive", "5:00", "", null]) assert.equal(one(s), null, s);
  assert.equal(one("Sat 9:00 AM", 50, { start: null }), null, "no start, no time ahead");
});
test("cutoffs without a day name land on the right day, over two nights", () => {
  assert.deepEqual(hours(race({ limit: 35, start: "9:00 AM Friday", aids: aids(["A", 13, "3:00 PM"], ["B", 48, "4:00 AM"], ["C", 66, "10:00 AM"], ["Finish", 100, "8:00 PM"]) })), [6, 19, 25, 35]);
  assert.deepEqual(hours(race({ limit: null, start: "6:00 AM", aids: aids(["A", 30, "3:00 PM"], ["B", 60, "2:00 PM"]) })), [9, 32], "no limit: the next one after the last");
  assert.deepEqual(hours(race({ limit: 107, distance: 200, start: "12:00 PM Friday", aids: aids(["A", 20, "Fri 11:00 PM"], ["Finish", 200, "Tue 11:00 PM"]) })), [11, 107]);
});
test("time ahead, the ones missed and the slowest finish that makes them all", () => {
  const D = race({ aids: aids(["Creek", 25, "Fri 2:00 PM"], ["Ridge", 50], ["Lake", 75, "Sat 9:00 AM"], ["Finish", 100, "Sat 6:00 PM"]) });
  const p = P.plan(D, { goal: 32 * 60, fade: 0 });
  assert.deepEqual(p.rows.map((r) => P.ahead(r)?.text), ["0:00 ahead", undefined, "3:00 ahead", "4:00 ahead"]);
  assert.equal(P.verdict(p), "You make all 3 cutoffs we have. Tightest: Creek, 0:00 ahead. The slowest finish that still makes them all with this slowdown is 32:00.");
  const q = P.plan(D, { goal: 34 * 60, fade: 0 });
  assert.match(P.verdict(q), /^This plan misses the cutoff at Creek\. With this slowdown you need to finish in 32:00 or faster/); assert.equal(P.ahead(q.rows[0]).text, "misses by 0:30");
  for (const [f] of P.fades) { const x = P.plan(D, { goal: 60, fade: f }).latest; assert.equal(P.plan(D, { goal: x - 1, fade: f }).missed.length, 0); assert.ok(P.plan(D, { goal: x + 5, fade: f }).missed.length); }
  assert.equal(P.ahead(P.plan(D, { goal: 32 * 60, fade: 0, start: 7 * 60 }).rows[0]).text, "misses by 1:00", "a later start: clock cutoffs stay where they are");
  assert.equal(P.ahead(P.plan(race({ aids: aids(["A", 50, "20 h"]) }), { goal: 1800, fade: 0, start: 7 * 60 }).rows[0]).text, "5:00 ahead", "a cutoff in race hours moves with the start");
});
test("the goal is the time at the listed finish, also when it is short of or past the distance", () => {
  for (const mile of [99.8, 102.5]) { const r = P.plan(race({ aids: aids(["A", 50], ["Finish", mile]) }), { goal: 1800, fade: 30 }).rows.at(-1); assert.equal(P.dur(r.elapsed), "30:00"); assert.equal(P.ahead(r).text, "6:00 ahead", "the time limit counts when the row has no cutoff"); }
});
test("goal times people type", () => {
  assert.deepEqual(["28:30", "28", "28h", "28h30", " 9:05 ", "28:75", "soon", "0:00", "", null].map(P.goal), [1710, 1680, 1680, 1710, 545, null, null, null, null, null]);
});
test("warnings: no list, partial list, last year's list, unknown year, no cutoffs, no start time, held already, mistake in the list", () => {
  const say = (o) => { const D = race(o); return P.notes(D, P.plan(D, { goal: 1800, fade: 0 }), true).join("\n"); }, full = aids(["A", 50, "Sat 1:00 AM"], ["Finish", 100, "Sat 6:00 PM"]);
  assert.equal(say({ aids: full }), "");
  assert.match(say({ year: null }), /^No station list: we do not have the aid station miles for this race.*official 2027 runner guide\.$/);
  assert.match(say({ aids: full, year: 2026 }), /^Last year's list: these stations and cutoffs are from the 2026 race\. The 2027 ones can be different\.$/);
  assert.match(say({ aids: full, year: 2023 }), /^Old list: .* from the 2023 race/); assert.match(say({ aids: full, year: null }), /does not say which year/);
  assert.match(say({ aids: full, past: 1 }), /^This list is for the 2027 race, which has already been held/); assert.match(say({ aids: full, partial: 1 }), /^Not the full station list/);
  assert.match(say({ aids: aids(["A", 50], ["Finish", 100, "36 h limit"]) }), /^No station cutoffs: we only have the 36-hour limit for the finish/);
  assert.match(say({ aids: full, start: null }), /do not have a start time.*Type yours/); assert.match(say({ aids: full, start: "6:00 AM (2026 edition)" }), /start time we have is from 2026/);
  assert.match(say({ aids: aids(["A", 40, "Sat 1:00 AM"], ["B", 60, "Fri 11:00 PM"], ["Finish", 100, "Sat 6:00 PM"]) }), /earlier than the one before it/);
  assert.match(say({ aids: aids(["A", 40, "when swept"], ["B", 60, "Sat 1:00 AM"], ["Finish", 100, "Sat 6:00 PM"]) }), /could not be worked out/);
});
test("no station list: mile marks to the finish, never called aid stations", () => {
  const p = P.plan(race({ distance: 100.5 }), { goal: 1800, fade: 0 });
  assert.deepEqual(p.rows.map((r) => r.name), ["Mile 10", "Mile 20", "Mile 30", "Mile 40", "Mile 50", "Mile 60", "Mile 70", "Mile 80", "Mile 90", "Finish"]); assert.equal(P.ahead(p.rows.at(-1)).text, "6:00 ahead"); assert.equal(P.verdict(p), "You finish 6:00 inside the time limit, the only cutoff we have.");
});
test("which year a station list is from", () => {
  const y = (fields, url = "https://x.example/", note) => listYear({ sources: [{ fields, url }], aid_list_note: note }, 2027);
  assert.equal(y("2026 aid stations, miles, cutoffs, crew rules"), 2026); assert.equal(y("aid_stations (2027 Runner Manual table)"), 2027); assert.equal(y("aid station cutoffs (2025-2026 table)"), 2026);
  assert.equal(y("aid miles and cutoffs", "https://x.example/docs/Pace%20Charts-50K-2025.pdf"), 2025); assert.equal(y("aid stations with miles (2026 edition page)"), 2026);
  assert.equal(y("aid stations with miles (2026 list; no 2027 list published)"), 2026, "a list that was not found counts for nothing");
  assert.equal(y("aid station list with miles (2025 guide). The 2027 guide was not found"), 2025);
  for (const s of ["edition_date 2027-04-30, 32-hour cutoff", "race date Oct 9, 2027, aid stations", "2027 event listing used for the date, aid stations", "aid stations (checked by hand Dec 16 2026)"]) assert.equal(y(s), null, s);
  assert.equal(y("", undefined, "Miles are from the 2025 runner guide. Check the 2027 guide before race week."), 2025); assert.equal(listYear({}, 2027), null);
});

test("the page: every race in it, plain title, linked from the hub, each guide and the how-to guides, no database call of its own", async () => {
  const f = fixture(); f.races[0].facts.sources.push({ url: "https://bear-100.example/a", fields: "2026 aid stations and cutoffs" }); f.races[1].name = f.races[1].content.title = "</script><b>Lap & Co";
  const { code, log, out } = await build(f); assert.equal(code, 0, log);
  const s = read(out, "planner/index.html"), data = JSON.parse(s.match(/id="pl-data">([\s\S]*?)<\/script>/)[1]);
  assert.match(s, /<title>Race Finish and Cutoff Planner with Printable Crew Sheet<\/title>/);
  assert.deepEqual(Object.keys(data).sort(), f.races.map((r) => r.slug).sort()); assert.equal((s.match(/<option value="[a-z][^"]*">/g) || []).length, 8);
  assert.equal(data["bear-100"].year, 2026); assert.equal(data["bear-100"].aids.length, 5); assert.equal(data["vermont-100"].partial, 1); assert.deepEqual(data["no-list-100"].aids, []);
  assert.match(words(s), /We have stations for 6 of 8 races/);
  for (const js of ["pace.js", "planner.js"]) assert.doesNotMatch(read(out, `assets/${js}`), /fetch|XMLHttp|https?:|supabase/, js);
  assert.match(read(out, "index.html"), /href="\/races\/planner\/"/);
  for (const { slug } of f.races) { const g = read(out, `${slug}/index.html`); assert.match(g, new RegExp(`id="crew-print" href="/races/planner/\\?race=${slug}"`)); assert.ok(g.indexOf("assets/pace.js") > 0 && g.indexOf("assets/pace.js") < g.indexOf("assets/race.js"), "the maths loads first"); }
  for (const g of ["how-to-pace-a-100-mile-race", "first-time-crew-guide", "crewing-a-race-you-have-never-seen"]) assert.match(read(out, `guides/${g}/index.html`), /href="\/races\/planner\/"/, g);
});
