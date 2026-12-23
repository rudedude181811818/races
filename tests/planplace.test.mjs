// Where the free plan box sits in a guide (job 990): one box per guide, above the heading its front matter names, or at the end.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGuides, splitForPlan, guidesPages } from "../guides.mjs";

const esc = (s) => String(s ?? "");
const pages = guidesPages(loadGuides(), { BASE: "/races", ORIGIN: "https://100milesupply.com", esc, appUrl: () => "#", has: () => true,
  page: (o) => o.body, planBox: (src, o = {}) => `<box ${src}>${o.line || ""}</box>` });
const guides = loadGuides();

test("every guide has exactly one plan box, tied to its own slug", () => {
  for (const g of guides) {
    const html = pages.find((p) => p.path === `/races/guides/${g.slug}/`).html;
    assert.equal(html.split("<box ").length, 2, g.slug);
    assert.ok(html.includes(`<box guide:${g.slug}:${g.planBefore ? "mid" : "end"}>`), g.slug);
  }
});

test("a guide with plan_before shows its line right above that heading, and loses no text", () => {
  const placed = guides.filter((g) => g.planBefore);
  assert.ok(placed.length >= 5);
  for (const g of placed) {
    assert.ok(g.planLine, `${g.slug}: plan_line`);
    const html = pages.find((p) => p.path === `/races/guides/${g.slug}/`).html;
    const next = html.slice(html.indexOf("</box></div>") + 12).replace(/<script>if \(\/Android[\s\S]*?<div class="appline[\s\S]*?<\/div>/, "").trim(); // the app sentence (appline.mjs) may follow the box
    assert.match(next, /^<h[23]/, g.slug);
    assert.ok(next.slice(0, 200).includes(g.planBefore), g.slug);
    assert.equal(splitForPlan(g).join("\n"), g.md, g.slug);
  }
});

test("a heading that isn't in the guide stops the build", () => {
  assert.throws(() => splitForPlan({ slug: "x", md: "## A\ntext", planBefore: "B" }), /isn't there/);
});
