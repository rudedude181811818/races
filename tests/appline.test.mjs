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
