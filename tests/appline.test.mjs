// The one sentence about the app (appline.mjs): where it stands, who sees it, and that no page of the site promises more than the app does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, read, files, words } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";
import { loadGuides } from "../guides.mjs";
import { APP_FACT, HUB_LEAD, janLine, raceLead, stateLead } from "../appline.mjs";
const LINE = /<div class="appline noprint">[\s\S]*?<\/div>/g;
const site = await build(crowd()), get = (p) => read(site.out, p);

test("a race guide names the app right after its training part, once, and keeps the box at the end", () => {
  assert.equal(site.code, 0, site.log);
  const g = get("bear-100/index.html"), at = g.indexOf('class="appline');
  assert.equal(g.match(LINE).length, 1);
  assert.ok(g.indexOf("<h2>How to train for") < at && at < g.indexOf("<h2>Race-day tips"), "between training and race day");
  assert.ok(at < g.indexOf('id="app"'), "the box is still there, below");
  assert.match(g.match(LINE)[0], /data-ax-app="line:bear-100" href="https:\/\/apps\.apple\.com\/app\/id6773119878\?pt=128939698&amp;ct=raceguide&amp;mt=8"/);
});
test("every guide with app_lead shows it once, right after the free plan; the first 50K guide has one", () => {
  const led = loadGuides().filter((g) => g.appLead);
  assert.ok(led.some((g) => g.slug === "how-to-run-your-first-50k"));
  for (const g of led) {
    const h = get(`guides/${g.slug}/index.html`); assert.equal(h.match(LINE)?.length, 1, g.slug); assert.ok(!g.app, `${g.slug}: box or line, not both`);
    assert.ok(h.indexOf('id="free-plan"') < h.indexOf('class="appline'), g.slug); assert.ok(words(h).includes(`${g.appLead} Our iPhone app, 100 Mile Coach, ${APP_FACT}`), g.slug);
  }
});
test("Android phones never see it, paper neither, and it can be switched off", async () => {
  assert.match(get("bear-100/index.html"), /\.android \.appline\{display:none\}/);
  const off = await build(crowd(), { env: { APP_LINE: "off" } }); assert.equal(off.code, 0, off.log);
  for (const p of files(off.out)) if (p.endsWith("index.html")) assert.doesNotMatch(read(off.out, p), /class="appline/, p);
});
test("no page says the app reacts to a missed run, has no limit on questions, or has a free full plan", () => {
  for (const p of files(site.out)) if (p.endsWith("index.html")) {
    // A transcript stays word for word what the audio says; a wrong episode carries a correction above it instead (next test).
    const t = words(p === "podcast/index.html" ? read(site.out, p).replace(/<details><summary>Transcript[\s\S]*?<\/details>/g, "") : read(site.out, p));
    assert.doesNotMatch(t, /unlimited (chat|coach|questions)|full adaptive|miss a (run|day|workout)[^.]{0,40}(plan|next workouts?) (change|adjust|adapt)/i, p);
  }
  assert.match(APP_FACT, /eases it off after two hard runs/); assert.match(APP_FACT, /paid subscription/);
});
test("the podcast episode that promised too much says so on the page and in the feed", () => {
  for (const p of ["podcast/index.html", "podcast/feed.xml"]) assert.match(get(p), /changes your next runs when you miss one\. It doesn(&#39;|')t\./, p);
});
test("the race list opens with the free score and the app, before the email box; the planner names the app after a result", async () => {
  const h = get("index.html"), score = h.indexOf(">How far could you run today?</a>"), app = h.indexOf('data-ax-app="hub:app"');
  assert.ok(score > 0 && score < app && app < h.indexOf('data-src="hub:index:top"'), "score, app, email");
  assert.match(h, /ct=races-hub&amp;mt=8/); assert.equal(h.match(LINE).length, 1);
  assert.ok(words(h).includes("An estimate, not a promise."));
  const p = get("planner/index.html"), at = p.indexOf('data-ax-app="tool:planner"');
  assert.ok(at > p.indexOf('id="pl-week"') && at < p.indexOf("How the slowdown works")); assert.match(p, /ct=races-tools&amp;mt=8/);
  assert.doesNotMatch(get("distance/50k/index.html"), /hubstart"/, "other lists keep their email box first");
  const off = await build(crowd(), { env: { HUB_APP: "off" } }); assert.equal(off.code, 0, off.log);
  for (const f of ["index.html", "planner/index.html"]) assert.doesNotMatch(read(off.out, f), /class="(appline|capture noprint hubstart)/, f);
  assert.match(read(off.out, "bear-100/index.html"), /class="appline/, "the guides' own test stays on");
});
test("two App Store links on one page never have the same words: the tracker stores only words, host and path", () => {
  for (const p of files(site.out)) if (p.endsWith("index.html")) {
    const w = [...read(site.out, p).matchAll(/<a [^>]*href="https:\/\/apps\.apple\.com[^>]*>([\s\S]*?)<\/a>/g)].map((m) => words(m[1]).trim());
    assert.equal(new Set(w).size, w.length, `${p}: ${w}`);
  }
});
test("the podcast page and every episode's notes offer the app with their own campaign, and stop with the switch", async () => {
  const h = get("podcast/index.html"), f = get("podcast/feed.xml");
  assert.equal(h.match(LINE)?.length, 1); assert.match(h, /data-ax-app="podcast:app" href="https:\/\/apps\.apple\.com\/app\/id6773119878\?pt=128939698&amp;ct=podcast&amp;mt=8"/);
  assert.ok(h.indexOf('class="appline') < h.indexOf('class="ep"'), "before the first episode");
  assert.equal(f.match(/ct=podcast&mt=8/g)?.length, f.match(/<item>/g).length); assert.equal(f.match(/ct=podcast&amp;mt=8/g).length, f.match(/<item>/g).length);
  const off = await build(crowd(), { env: { APP_LINE: "off" } }); assert.equal(off.code, 0, off.log);
  for (const p of ["podcast/index.html", "podcast/feed.xml"]) assert.doesNotMatch(read(off.out, p), /ct=podcast/, p);
});
// Every kind of page and whether Safari's install bar (test 431) is on it. A new page built by page() with noindex and without smart: true lands in WITHOUT and must be named here.
const TAG = '<meta name="apple-itunes-app" content="app-id=6773119878, affiliate-data=pt=128939698&amp;ct=smartbanner&amp;mt=8">';
const WITH = { "the race list": "index.html", "a race guide": "bear-100/index.html", "a crew card": "bear-100/crew-card/index.html", "a distance list": "distance/50k/index.html", "a state list, also a small one": "state/ut/index.html",
  "entry dates": "registration-2027/index.html", "first 100s": "first-100-mile-races/index.html", "first 50Ks": "first-50k-races/index.html", "the planner": "planner/index.html", "the pace calculator": "100-mile-pace-calculator/index.html",
  "the first week tool": "first-week/index.html", "a how-to": "guides/how-to-run-downhill-in-an-ultra/index.html", "a race week kit": "guides/cactus-rose-100-race-week-kit/index.html", "a crew sheet": "guides/leadville-100-crew-sheet/index.html" };
const WITHOUT = ["404.html", "help/index.html", "plan/index.html", "plan/week/index.html", "unsubscribed/index.html"]; // not found, refunds, the paid plan and its Sunday question, goodbye
test("Safari's install bar: which pages have it, which don't, once, in the head, and off with either switch", async () => {
  const without = [];
  for (const p of files(site.out)) if (p.endsWith(".html")) {
    const h = get(p), n = h.split('name="apple-itunes-app"').length - 1;
    if (!h.includes('content="100ms-races"')) { assert.equal(n, 0, `${p}: a redirect or a table for other sites`); continue; }
    if (!n) { without.push(p); continue; }
    assert.equal(n, 1, p); assert.ok(h.slice(0, h.indexOf("</head>")).includes(TAG), p);
  }
  assert.deepEqual(without.sort(), WITHOUT);
  for (const [what, p] of Object.entries(WITH)) assert.ok(get(p).includes(TAG), what);
  for (const env of [{ APP_LINE: "off" }, { SMART_BAR: "off" }]) { const off = await build(crowd(), { env }); assert.equal(off.code, 0, off.log); for (const p of files(off.out)) if (p.endsWith(".html")) assert.doesNotMatch(read(off.out, p), /apple-itunes-app/, p); }
});
test("the most opened pages say what they are about before the app's name, only while the race's facts say so", () => {
  const rr = { slug: "rocky-raccoon-100", edition_date: "2027-02-06", facts: { registration: { status: "full" } } }, n = "Rocky Raccoon 100", general = `Training for ${n} and running all year?`;
  assert.equal(raceLead(rr, n, "2026-12-23"), "Didn't get into Rocky Raccoon 100 for 2027? It is full, so start on your next race.");
  assert.equal(raceLead(rr, n, "2027-02-07"), general, "race day is over"); assert.equal(raceLead({ ...rr, facts: { registration: { status: "open" } } }, n, "2026-12-23"), general);
  assert.equal(raceLead({ ...rr, date_estimated: true }, n, "2026-12-23"), general); assert.equal(raceLead({ slug: rr.slug }, n, "2026-12-23"), general, "no facts, no crash");
  const sd = (facts) => raceLead({ slug: "san-diego-100", edition_date: "2027-04-30", facts }, "San Diego 100", "2026-12-23");
  assert.equal(sd({ time_limit_hours: 32, entry: "Open, with a qualifier required (a 50-mile race)." }), "San Diego 100 asks for a qualifying race first and gives you 32 hours. Training for either one?");
  assert.equal(sd({ time_limit_hours: 32, entry: "Open." }), "Training for San Diego 100 and running all year?");
  assert.ok(words(get("index.html")).includes(`${HUB_LEAD} Our iPhone app, 100 Mile Coach, ${APP_FACT}`)); assert.ok(words(get("bear-100/index.html")).includes("Training for Bear 100 and running all year?"));
  assert.doesNotMatch(get("state/ut/index.html"), LINE, "other states keep their page as it is");
  assert.ok(loadGuides().find((g) => g.slug === "how-to-run-downhill-in-an-ultra").appLead);
});
test("the California list names the app once, after its table", async () => {
  const c = crowd(); for (const r of c.races) if (r.state === "UT") r.state = "CA";
  const s = await build(c); assert.equal(s.code, 0, s.log); const h = read(s.out, "state/ca/index.html"), at = h.indexOf('data-ax-app="line:state-ca"');
  assert.equal(h.match(LINE)?.length, 1); assert.ok(h.lastIndexOf("</table>") < at && at < h.indexOf("<h2>More lists and tools</h2>")); assert.ok(words(h).includes(stateLead("CA", "California"))); assert.match(h, /ct=races-hub&amp;mt=8/);
});
test("the New Year line names both pages until Jan 10, then only the year page, and is gone after June", async () => {
  assert.match(get("bear-100/index.html"), /<b>New Year:<\/b> <a href="\/races\/1000-miles-in-a-year\/">run 1,000 miles in 2027<\/a>[^\n]*<a href="\/races\/100-miles-in-january\/">100 miles in January/);
  const on = (today) => janLine({ esc: (s) => s, today });
  assert.match(on("2027-01-10"), /100-miles-in-january/); assert.doesNotMatch(on("2027-01-11"), /january|New Year/i); assert.match(on("2027-01-11"), /<b>This year:<\/b> <a href="\/races\/1000-miles-in-a-year\/">/);
  assert.match(on("2027-06-30"), /This year/); assert.equal(on("2027-07-01"), "");
  const b = await build(crowd(), { env: { BUILD_TIME: "2027-02-01T15:00:00Z" } }); assert.equal(b.code, 0, b.log); assert.ok(read(b.out, "bear-100/index.html").includes("<b>This year:</b>"));
});
