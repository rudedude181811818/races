// The runner tools (toolpages.mjs): start dates follow the race data, and links to guides that are not built become text.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { planStart, SCORE_URL, drawsLine, drawsHubLine, DRAW_RACES, DRAWS_PATH, startRaces, STATIC_TOOLS, TOOLS, TOOL_ASSETS, TOOL_FILES, toolFile } from "../toolpages.mjs";
import { build, has, read } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";

const START = "when-to-start-training-for-a-100-miler/index.html", iso = (d) => d.toISOString().slice(0, 10);
let now, later;
before(async () => { [now, later] = await Promise.all([build(fixture()), build(fixture(), { env: { BUILD_TIME: "2027-12-22T18:00:00Z" } })]); });

test("week 1 is a Monday, counted back from the Monday of race week", () => {
  assert.equal(iso(planStart("2027-06-26", 24)), "2027-01-04"); // Saturday, the example on the page
  assert.equal(iso(planStart("2027-05-02", 16)), "2027-01-04"); // Sunday
  assert.equal(iso(planStart("2027-06-21", 24)), "2027-01-04"); // Monday
});
test("only races of 95 miles and up in 2027 that are still to come", () => {
  const r = (slug, distance_mi, edition_date) => ({ slug, distance_mi, edition_date });
  assert.deepEqual(startRaces([r("late", 100, "2027-08-01"), r("short", 62, "2027-08-01"), r("run", 100, "2027-02-01"), r("next", 100, "2028-02-01"), r("none", 100, null), r("soon", 240, "2027-04-01")], "2027-03-01").map((x) => x.slug), ["soon", "late"]);
});
test("start dates come from the race data, in the table and in the picker", () => {
  const s = read(now.out, START), row = s.match(/<tr data-d="2027-08-20">[\s\S]*?<\/tr>/)[0];
  assert.match(row, /href="\/races\/bear-100\/">Bear 100<\/a><small>UT · 100 mi<\/small><\/td><td>Aug 20, 2027<\/td><td>Mar 1, 2027<\/td><td>Mar 29, 2027<\/td><td>Apr 26, 2027<\/td>/);
  assert.match(s, /var R=\[.*\["bear-100","Bear 100","2027-08-20","UT",100,0\]/);
  assert.match(s.match(/<tr data-d="2027-08-07">[\s\S]*?<\/tr>/)[0], /date not final/);
  assert.match(read(later.out, START), /<section hidden>/, "no race left: no empty table");
  assert.match(read(later.out, START), /var R=\[\];/);
});
test("tools and their files are built and linked from the front page and the guides page", () => {
  for (const f of ["index.html", "guides/index.html"]) assert.ok(read(now.out, f).includes(`href="${SCORE_URL.replace(/&/g, "&amp;")}"`), `${f} links the free score`);
  for (const [p] of TOOLS) for (const f of ["index.html", "guides/index.html"]) assert.ok(read(now.out, f).includes(`href="/races${p}"`), `${f} ${p}`);
  for (const [p] of TOOL_FILES) assert.ok(has(now.out, p.slice(1)), p);
  const s = read(now.out, "100-mile-race-finish-rates/index.html");
  assert.match(s, /href="\/races\/western-states-100\/"|Course guide/); assert.doesNotMatch(s, /\{\{\w+\}\}/);
});
test("HURT 100 by year: the download, the table and the script on the page hold the same numbers", () => {
  const page = toolFile("100-mile-race-finish-rates.html"), rows = toolFile("hurt-100-finish-rates.csv").trim().split("\n").slice(1).map((l) => l.split(","));
  const sum = (i) => rows.reduce((n, r) => n + Number(r[i]), 0);
  assert.equal(rows.length, 25); assert.ok(page.includes(`${sum(2).toLocaleString("en-US")} of ${sum(1).toLocaleString("en-US")} starters`));
  for (const [y, s, f, p] of rows) { assert.equal(p, ((f / s) * 100).toFixed(1), y); assert.ok(page.includes(`<tr><td>${y}</td><td>${s}</td><td>${f}</td><td>${p}%</td></tr>`), y); assert.ok(page.includes(`[${y},${s},${f}]`), y); }
});
test("the finished tools are built, dated, linked and in the sitemap, and /jan, /1000, /results, /half, /time, /shift, /apps and /crew lead to their pages", () => {
  const map = read(now.out, "sitemap.xml"), guides = read(now.out, "guides/index.html"), front = read(now.out, "index.html");
  for (const [p] of STATIC_TOOLS) {
    const s = read(now.out, `${p.slice(1)}index.html`);
    assert.ok(s.includes(`<link rel="canonical" href="https://100milesupply.com/races${p}">`), p); assert.ok(map.includes(`/races${p}</loc>`), p); assert.ok(guides.includes(`href="/races${p}"`), p);
    assert.equal((s.match(/<h1/g) || []).length, 1, p); assert.ok(has(now.out, `${p.slice(1, -1)}.html`), `${p} without its slash`);
    assert.match(s, /<a href="\/races\/legal\/">Privacy<\/a>|\/races\/legal\//, p);
    for (const [, f] of s.matchAll(/\/races\/assets\/(tool-[\w-]+\.js)/g)) { assert.ok(TOOL_ASSETS.includes(f), f); assert.ok(has(now.out, `assets/${f}`), f); }
    assert.doesNotMatch(s, /\?v=2026-12-2[45]/, `${p}: the build's own day, not the day the file was made`);
  }
  for (const p of ["100-miles-in-january", "1000-miles-in-a-year", "ultra-lottery-results-2027", "couch-to-half-marathon", "50k-training-plan"]) assert.ok(front.includes(`href="/races/${p}/"`), p);
  for (const f of ["jan.html", "jan/index.html"]) { const s = read(now.out, f); assert.match(s, /noindex/); assert.match(s, /location\.replace\("\/races\/100-miles-in-january\/"/); assert.match(s, /\+location\.hash/); }
  for (const f of ["1000.html", "1000/index.html"]) { const s = read(now.out, f); assert.match(s, /noindex/); assert.match(s, /location\.replace\("\/races\/1000-miles-in-a-year\/"/); assert.match(s, /\+location\.hash/); }
  for (const f of ["results.html", "results/index.html"]) { const s = read(now.out, f); assert.match(s, /noindex/); assert.match(s, /location\.replace\("\/races\/ultra-lottery-results-2027\/"/); assert.match(s, /\+location\.hash/); }
  for (const f of ["half.html", "half/index.html"]) { const s = read(now.out, f); assert.match(s, /noindex/); assert.match(s, /location\.replace\("\/races\/couch-to-half-marathon\/"/); assert.match(s, /\+location\.hash/); }
  for (const f of ["time.html", "time/index.html"]) { const s = read(now.out, f); assert.match(s, /noindex/); assert.match(s, /location\.replace\("\/races\/finish-time-calculator\/"/); assert.match(s, /\+location\.hash/); }
  for (const f of ["shift.html", "shift/index.html"]) { const s = read(now.out, f); assert.match(s, /noindex/); assert.match(s, /location\.replace\("\/races\/shift-work-running-plan\/"/); assert.match(s, /\+location\.hash/); }
  for (const f of ["apps.html", "apps/index.html"]) { const s = read(now.out, f); assert.match(s, /noindex/); assert.match(s, /location\.replace\("\/races\/ultramarathon-training-apps\/"/); assert.match(s, /\+location\.hash/); }
  for (const f of ["crew.html", "crew/index.html"]) { const s = read(now.out, f); assert.match(s, /noindex/); assert.match(s, /location\.replace\("\/races\/crew-sheet\/"/); assert.match(s, /\+location\.hash/); }
  for (const f of ["coach.html", "coach/index.html"]) { const s = read(now.out, f); assert.match(s, /noindex/); assert.match(s, /Android\/i\.test\(navigator\.userAgent\)\)location\.replace\("https:\/\/apps\.apple\.com\/us\/app\/100-mile-coach\/id6773119878\?pt=128939698&ct=chart&mt=8"\)/); for (const [, p] of s.matchAll(/href="\/races\/([\w-]+)\/"/g)) assert.ok(has(now.out, `${p}/index.html`), p); }
  assert.ok(!map.includes("/races/coach</loc>") && !map.includes("/races/coach/</loc>"));
  for (const p of ["time", "shift"]) assert.ok(!map.includes(`/races/${p}</loc>`) && !map.includes(`/races/${p}/</loc>`), p);
  assert.ok(!map.includes("/races/half</loc>") && !map.includes("/races/half/</loc>"));
  assert.ok(!map.includes("/races/results</loc>") && !map.includes("/races/results/</loc>"));
  assert.ok(!map.includes("/races/1000</loc>") && !map.includes("/races/1000/</loc>"));
  assert.ok(!map.includes("/races/jan</loc>") && !map.includes("/races/jan/</loc>"));
});
test("plan links stay on this site, with the race day and its name, and no utm tags", () => {
  const s = read(now.out, "soon-50k/index.html") + read(now.out, "bear-100/index.html"), links = [...s.matchAll(/href="(\/races\/50k-training-plan\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(links.length); for (const l of links) assert.match(l, /^\/races\/50k-training-plan\/(\?race=\d{4}-\d\d-\d\d(&amp;for=[^&]+)?)?$/);
});
test("the lines to the results days open the right card, and go once the draws are over", () => {
  const page = toolFile("static/ultra-lottery-results-2027.html"), hub = (b) => read(b.out, "registration-2027/index.html"), utmb = (b) => read(b.out, "missed-utmb-lottery-2027/index.html");
  for (const s of DRAW_RACES) { assert.ok(page.includes(`id="${s}"`), s); assert.ok(drawsLine(s, "2026-12-26").includes(`href="/races${DRAWS_PATH}#${s}"`), s); assert.equal(drawsLine(s, "2027-03-01"), ""); }
  assert.match(drawsLine("badwater-135", "2026-12-26"), />Applied\?/); assert.equal(drawsLine("bear-100", "2026-12-26"), ""); assert.equal(drawsHubLine("2027-03-01"), "");
  assert.ok(hub(now).includes(`<b>Entered already?</b> <a href="/races${DRAWS_PATH}">`)); assert.ok(utmb(now).includes(`href="/races${DRAWS_PATH}#utmb">All results days</a>`));
  assert.ok(!hub(later).includes("Entered already?")); assert.ok(!utmb(later).includes("All results days"));
});
test("the pace calculator loads the planner's races after its own list and before its own script", () => {
  const s = read(now.out, "100-mile-pace-calculator/index.html"), at = (t) => s.indexOf(t);
  assert.ok(at("assets/tool-race-data.js") > 0 && at("assets/tool-race-data.js") < at("assets/tool-pace.js") && at("assets/tool-pace.js") < at("assets/tool-pace-more.js") && at("assets/tool-pace-more.js") < at('$("race").innerHTML'));
  assert.ok(has(now.out, "assets/tool-pace-more.js")); assert.match(read(now.out, "planner/index.html"), /id="pl-data"/, "tool-pace-more.js reads the races there");
});
