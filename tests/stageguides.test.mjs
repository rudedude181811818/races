import test from "node:test";
import assert from "node:assert/strict";
import { stageGuides } from "../prepguides.mjs";
import { loadGuides } from "../guides.mjs";

const guides = loadGuides(), GROUPS = ["50k", "50-mile", "100k", "100-mile", "200-plus"];
const slugs = (group, shown) => stageGuides(group, guides, shown).flatMap(([, l]) => l.map((g) => g.slug));

test("every ultra distance gets guides, each one real and listed once", () => {
  for (const g of GROUPS) {
    const s = slugs(g);
    assert.ok(s.length >= 5, g);
    assert.equal(new Set(s).size, s.length);
    for (const x of s) assert.ok(guides.some((y) => y.slug === x), x);
  }
});
test("every guide named in the list exists, so a renamed guide is noticed", () => {
  assert.equal(new Set(GROUPS.flatMap((g) => slugs(g))).size, 19);
});
test("marathons and shorter get none", () => {
  for (const g of ["marathon", "half-and-shorter"]) assert.deepEqual(stageGuides(g, guides), []);
});
test("a guide the page already shows is not listed again", () => {
  assert.ok(!slugs("100-mile", ["how-to-fuel-a-100-mile-race"]).includes("how-to-fuel-a-100-mile-race"));
});
