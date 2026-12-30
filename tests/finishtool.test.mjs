// The finish time calculator (assets/tool-finish.js): it reads the open data file, and guides only name a race that is in it.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { COLUMNS } from "../racedata.mjs";
import { MOVED, movedAddresses } from "../corrections.mjs";
import { build, files, read } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";

const F = createRequire(import.meta.url)("../assets/tool-finish.js"), CSV = "data/ultra-race-data-2027.csv";
let site, list;
before(async () => { site = await build(crowd()); assert.equal(site.code, 0, site.log); list = F.races(read(site.out, CSV)); });

test("the data file still has every column the calculator reads, and gives it races", () => {
  const have = COLUMNS.map((c) => c[0]);
  for (const c of ["race", "state", "distance_mi", "climb_ft", "time_limit_hours", "race_date", "race_date_status", "finish_rate_pct", "finish_rate_year", "guide"]) assert.ok(have.includes(c), c);
  assert.match(read(site.out, "assets/tool-finish.js"), new RegExp(`"/races/${CSV}"`));
  assert.ok(list.length > 5); assert.ok(list.some((r) => r.limit)); for (const r of list) assert.ok(r.slug && r.name && r.miles <= 135, r.slug);
});
test("the line under a goal box names the race only when the calculator lists it", () => {
  const known = new Set(list.map((r) => r.slug)); let named = 0;
  for (const f of files(site.out)) if (f.endsWith("index.html")) {
    const s = read(site.out, f), links = [...s.matchAll(/href="(\/races\/finish-time-calculator\/[^"]*)"/g)].map((m) => m[1]), guide = s.includes('id="calc-data"') && f.slice(0, -"/index.html".length);
    for (const l of links) { const m = l.match(/^\/races\/finish-time-calculator\/(?:\?race=([a-z0-9-]+))?$/); assert.ok(m, `${f}: ${l}`); if (m[1]) { named++; assert.ok(known.has(m[1]), `${f}: ${m[1]}`); } }
    if (guide) assert.equal(links.filter((l) => l.endsWith(`?race=${guide}`)).length, known.has(guide) ? 1 : 0, f);
  }
  assert.ok(named > 5);
  for (const f of ["planner/index.html", "100-mile-pace-calculator/index.html", "guides/index.html", "index.html", "guides/how-to-pace-a-100-mile-race/index.html", "guides/how-to-pick-your-first-100-mile-race/index.html"]) assert.match(read(site.out, f), /href="\/races\/finish-time-calculator\/"/, f);
});
test("a 9:20 fifty on hilly trail points at 23:30 for a 100 with 15,492 ft", () => {
  const p = F.predict({ miles: 50, ft: 6000, min: F.minutes("9:20") }, { miles: 99.7, ft: 15492 });
  assert.deepEqual([p.good, p.plan, p.hard].map((x) => F.hm(F.five(x))), ["21:25", "23:30", "25:40"]);
  assert.equal(F.verdict(p, 1800), "safe"); assert.equal(F.minutes("4:75"), null); assert.equal(F.minutes("11h20"), 680);
});
test("up to the marathon we assume a road, beyond it rolling trail", () => {
  assert.deepEqual(["13.1", "26.2", "31.1", "50", "62.2", "100"].map(F.groundFor), ["road", "road", "rolling", "rolling", "rolling", "rolling"]);
});
test("texts that still name a moved tool by its old address show the new one", () => {
  const r = { slug: "x", content: { faq: [{ a: `Use our maker at ${MOVED[0][0]} and send it. See ${MOVED[1][0]}.` }] } }, now = movedAddresses(r);
  assert.equal(now.content.faq[0].a, `Use our maker at ${MOVED[0][1]} and send it. See ${MOVED[1][1]}.`); assert.match(r.content.faq[0].a, /ai-systems/, "the given race is left alone");
});
// Dec 29 2026: a phone's number pad has no colon, and "430" was refused while "4.30" was read as 4:18.
test("a time is read the way people type it on a phone", () => {
  const want = { "4:30": ["430","4.30","4 30","4:30","4:30:00","4;30","4,30","4h30","4h 30m","4 h 30 min","4hr30","4hrs 30mins","4 hours 30 minutes","0430","4.5","4,5","4-30","4'30","04:30","4：30","4:30 ","4.30.00","4:30h","4h30m00s","43000","4 : 30","4.5h","4.5 hours"],
  "11:20": ["1120","11.20","11h20","11:20:15","11 20"], "4:05": ["4:05","4:5","405","4:05:30"], "3:45": ["345","3:45:12","34512","3.45","3.75"], "27:45": ["2745","27:45","27h45"], "30:00": ["30","30h","30 hours","30:00"], "4:00": ["4","4h","400"], null: ["","abc","475","4:75","4:30:99","-","4::x"] };
  for (const [w, list] of Object.entries(want)) for (const t of list) { const m = F.minutes(t); assert.equal(m ? F.hm(Math.floor(m)) : "null", w, JSON.stringify(t)); }
});
