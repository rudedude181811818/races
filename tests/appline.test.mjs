// The one sentence about the app (appline.mjs): where it stands, who sees it, and that no page of the site promises more than the app does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, read, files, words } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";
import { loadGuides } from "../guides.mjs";
import { APP_FACT } from "../appline.mjs";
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
test("Safari's install bar is on every page people can find in search and on no other, once, and stops with either switch", async () => {
  const TAG = '<meta name="apple-itunes-app" content="app-id=6773119878, affiliate-data=pt=128939698&amp;ct=smartbanner">';
  let on = 0, not = 0;
  for (const p of files(site.out)) if (p.endsWith("index.html")) {
    const h = get(p), n = h.split('name="apple-itunes-app"').length - 1;
    if (!h.includes('content="100ms-races"')) { assert.equal(n, 0, p); continue; } // redirect stubs and embeds are not built by page()
    if (/name="robots" content="noindex"/.test(h)) { assert.equal(n, 0, p); not++; } else { assert.equal(n, 1, p); assert.ok(h.slice(0, h.indexOf("</head>")).includes(TAG), p); on++; }
  }
  assert.ok(on > 20 && not > 2, `${on} with, ${not} without`); assert.ok(get("bear-100/index.html").includes(TAG)); assert.ok(get("registration-2027/index.html").includes(TAG));
  for (const env of [{ APP_LINE: "off" }, { SMART_BAR: "off" }]) { const off = await build(crowd(), { env }); assert.equal(off.code, 0, off.log); assert.doesNotMatch(read(off.out, "bear-100/index.html"), /apple-itunes-app/); }
});
test("the January line is on every race guide until Jan 10 and gone the day after", async () => {
  assert.match(get("bear-100/index.html"), /<a href="https:\/\/100mile\.ai-systems\.cc\/100-miles-in-january\/\?utm_source=races&amp;utm_medium=guide&amp;utm_campaign=jan100">/);
  for (const [day, there] of [["2027-01-10", true], ["2027-01-11", false]]) { const b = await build(crowd(), { env: { BUILD_TIME: `${day}T15:00:00Z` } }); assert.equal(b.code, 0, b.log); assert.equal(read(b.out, "bear-100/index.html").includes("100-miles-in-january"), there, day); }
});
