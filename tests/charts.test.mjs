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
    assert.match(html, new RegExp(`<p class="lead">[^<]*</p>\\s*<p[^>]*><a href="/races/assets/${name}\\.pdf"`), `${page}: the chart link stands right under the first lines`);
  }
});
