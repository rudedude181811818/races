import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync, writeFileSync } from "node:fs"; import { join } from "node:path";
import { build } from "./helpers.mjs"; import { fixture } from "./fixtures/export.mjs"; import { tempDir } from "./tmp.mjs";
import { aidTable, withAidPicture, withSitemapPictures } from "../aidpics.mjs";
const page = (cutoff = "9:00 PM") => `<main><h2 id="cutoffs">Aid stations and cutoffs</h2><table><thead><tr><th>Aid station</th><th>Mile</th><th>Cutoff</th></tr></thead><tbody><tr><td><b>Tom &amp; Ann</b></td><td>10</td><td>${cutoff}</td></tr></tbody></table><p class="mini">Check the race's own list.</p><p>After</p></main>`;
const man = { "a-100": { file: "a-100.png", w: 1080, h: 1500, sig: aidTable(page()).sig, alt: 'A "100" & more' } };
test("the picture stands once under the note below the table", () => {
  const o = withAidPicture(page(), "a-100", man);
  assert.ok(o.indexOf("own list.</p>") < o.indexOf("<figure") && o.indexOf("</figure>") < o.indexOf("<p>After</p>"));
  assert.ok(o.includes('alt="A &quot;100&quot; &amp; more"')); assert.equal(withAidPicture(o, "a-100", man), o);
});
test("a changed cutoff takes the old picture off", () => { const p = page("8:30 PM"); assert.equal(withAidPicture(p, "a-100", man), p); });
test("a race without a picture, or without a table, stays as it was", () => { assert.equal(withAidPicture(page(), "b-100", man), page()); assert.equal(withAidPicture("<main></main>", "a-100", man), "<main></main>"); });
test("the sitemap gets the picture on the right line and keeps its lines", () => {
  const x = '<urlset xmlns="s">\n<url><loc>https://100milesupply.com/races/a-100/crew/</loc><lastmod>2026-12-31</lastmod></url>\n<url><loc>https://100milesupply.com/races/a-100/</loc><lastmod>2026-12-31</lastmod></url>\n</urlset>';
  const l = withSitemapPictures(x, [["a-100", "/img/aid/a-100.png"], ["gone", "/x.png"]]).split("\n");
  assert.equal(l.length, 4); assert.ok(l[0].includes("xmlns:image=")); assert.ok(!l[1].includes("image:"));
  assert.ok(l[2].endsWith("</lastmod><image:image><image:loc>https://100milesupply.com/img/aid/a-100.png</image:loc></image:image></url>")); assert.ok(!l.join("").includes("/x.png"));
});
test("Western States has no picture (its name needs written permission), and every entry is complete", () => {
  const m = JSON.parse(readFileSync(new URL("../aidpics.json", import.meta.url), "utf8")); assert.ok(!m["western-states-100"]);
  for (const [s, p] of Object.entries(m)) { assert.match(p.file, /^[a-z0-9-]+\.png$/, s); assert.match(p.sig, /^[0-9a-f]{12}$/, s); assert.ok(p.w === 1080 && p.h > 1000 && p.alt, s); }
});
test("the real build puts the picture on the guide and names it in the sitemap, and leaves a guide with another table alone", async () => {
  const plain = await build(fixture()), sig = aidTable(readFileSync(join(plain.out, "bear-100/index.html"), "utf8")).sig, file = join(tempDir("aid"), "aid.json");
  const entry = { file: "x.png", w: 1080, h: 1500, alt: "x" }; writeFileSync(file, JSON.stringify({ "bear-100": { ...entry, sig }, "soon-50k": { ...entry, sig: "000000000000" } }));
  const { code, out, log } = await build(fixture(), { env: { AID_PICS_FILE: file } }), read = (f) => readFileSync(join(out, f), "utf8");
  assert.equal(code, 0, log); assert.match(log, /aid station table: 1 of 2/);
  assert.equal(read("bear-100/index.html").split("<figure class=\"noprint\"").length, 2); assert.ok(!read("soon-50k/index.html").includes("/img/aid/"));
  assert.match(read("sitemap.xml"), /races\/bear-100\/<\/loc><lastmod>[\d-]+<\/lastmod><image:image><image:loc>https:\/\/100milesupply\.com\/img\/aid\/x\.png</); assert.equal(read("sitemap.xml").split("/img/aid/").length, 2);
});
