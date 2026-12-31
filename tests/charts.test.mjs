// The printable charts of the January and the 1,000 miles page (job 1310): the files the pages name are on the built site, unharmed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { build, read } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";
test("every chart a page links to or shows is published, byte for byte", async () => {
  const s = await build(fixture()); assert.equal(s.code, 0, s.log);
  for (const [page, name] of [["100-miles-in-january", "january-2027-100-mile-chart"], ["1000-miles-in-a-year", "2027-1000-mile-chart"]]) {
    const html = read(s.out, `${page}/index.html`);
    for (const [x, start] of [["pdf", "%PDF-"], ["webp", "RIFF"]]) {
      const f = `assets/${name}.${x}`, live = readFileSync(join(s.out, f)); assert.ok(html.includes(`"/races/${f}"`), f);
      assert.equal(live.subarray(0, start.length).toString("latin1"), start, f); assert.ok(live.equals(readFileSync(new URL(`../${f}`, import.meta.url))), f);
    }
    const lead = html.indexOf('<p class="lead">'), under = html.slice(html.indexOf("</p>", lead) + 4).trimStart();
    // The year page opens its line with the trail to color in (Dec 31), the box chart stands in the same line.
    if (page === "1000-miles-in-a-year") { assert.ok(under.startsWith('<div id="chr"')); assert.match(under.slice(0, under.indexOf("</div></div>")), new RegExp(`id="tr1" href="/img/charts/1000-mile-tracker-2027-mountain-trail\\.pdf"[^]*id="pdf1" href="/races/assets/${name}\\.pdf"`)); }
    else assert.match(under, new RegExp(`^<p[^>]*><a href="/races/assets/${name}\\.pdf"`), `${page}: the chart link stands right under the first lines`);
  }
});

test("the year page offers a ready chart for its four goals, in miles and km", async () => {
  const s = await build(fixture()); assert.equal(s.code, 0, s.log);
  const html = read(s.out, "1000-miles-in-a-year/index.html");
  for (const goal of [500, 1000, 1500, 2027]) for (const unit of ["mile", "km"]) for (const [x, start] of [["pdf", "%PDF-"], ["webp", "RIFF"]]) {
    const f = `assets/2027-${goal}-${unit}-chart.${x}`;
    assert.equal(readFileSync(join(s.out, f)).subarray(0, start.length).toString("latin1"), start, f);
    if (x === "pdf") assert.ok(html.includes(`"/races/${f}"`), f);
  }
});
