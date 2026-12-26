// The app is iPhone only (job 1279): opens every page as an Android phone, an iPhone and a laptop. No link to the App Store may show on Android; the others keep theirs. Run: see pages.test.mjs.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { chromium } from "playwright-core";
import { build, files, read } from "../helpers.mjs";
import { crowd } from "../fixtures/export.mjs";

const UA = { android: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36", iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1", laptop: "" };
const TYPES = { ".css": "text/css", ".js": "text/javascript", ".html": "text/html", ".csv": "text/csv" };
const SCORE = "how-far-can-i-run/", APPS = "ultramarathon-training-apps/", TOOLS = ["100-mile-pace-calculator/", "100-mile-race-finish-rates/", "when-to-start-training-for-a-100-miler/", "crew-sheet/", "50k-training-plan/", "shift-work-running-plan/", SCORE];
let site, server, origin, browser, pages;
before(async () => {
  site = await build(crowd()); assert.equal(site.code, 0, site.log);
  pages = [...files(site.out)].filter((f) => (f.endsWith("index.html") || f === "404.html") && read(site.out, f).includes('content="100ms-races"') && !read(site.out, f).includes('http-equiv="refresh"')).map((f) => f.replace(/index\.html$/, ""));
  server = createServer((req, res) => {
    const p = new URL(req.url, "http://x").pathname.replace(/^\/races\//, ""), f = join(site.out, p === "" || p.endsWith("/") ? `${p}index.html` : p);
    if (!existsSync(f)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }).end(readFileSync(f));
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); origin = `http://127.0.0.1:${server.address().port}/races/`;
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" });
});
after(async () => { await browser?.close(); server?.close(); });

async function open(who) {
  const phone = who !== "laptop", ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 768 }, isMobile: phone, hasTouch: phone, ...(UA[who] && { userAgent: UA[who] }) });
  await ctx.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort()); return ctx.newPage();
}
/** Links to the App Store a visitor can see, with closed questions opened. */
const store = (page) => page.evaluate(() => { document.querySelectorAll("details").forEach((d) => { d.open = true; }); return [...document.querySelectorAll('a[href*="apps.apple.com"]')].filter((a) => a.checkVisibility()).map((a) => a.textContent.trim()); });
const answer = async (page) => { for (const id of ["goal", "wk", "lg", "dy"]) await page.locator(`#${id} button`).nth(3).click(); await page.locator("#fine").waitFor(); };

test("no page shows an Android phone a link to the App Store, and its App link opens the comparison of training apps", async () => {
  const bad = [], todo = [...pages]; assert.ok(pages.length > 100);
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await open("android");
    for (let p; (p = todo.pop()) !== undefined;) {
      await page.goto(origin + p); if (p === SCORE) await answer(page);
      const seen = await store(page), nav = await page.locator("nav.links a:visible", { hasText: /^App$/ }).evaluateAll((l) => l.map((a) => a.getAttribute("href")));
      if (p === APPS) { assert.equal(await page.inputValue("#ap-phone"), "Android"); assert.match(await page.innerText("#ap-out"), /100 Mile Coach \(ours\): only on iPhone/); assert.equal(await page.locator('table.apps a[href^="https://play.google.com/store/apps/details?id="]').count(), 6); }
      if (seen.length) bad.push(`/${p}: ${seen}`);
      if (nav.join() !== "/races/ultramarathon-training-apps/") bad.push(`/${p}: menu ${nav}`);
    }
    await page.context().close();
  }));
  assert.deepEqual(bad, []);
});
for (const who of ["iphone", "laptop"]) test(`the tools still offer the app on ${who}, and nothing meant for Android shows`, async () => {
  const page = await open(who);
  for (const p of TOOLS) {
    await page.goto(origin + p); if (p === SCORE) await answer(page);
    const seen = await store(page); assert.ok(seen.includes("App"), p); assert.ok(seen.length > 1, `${p}: the app is offered on the page too`);
    assert.equal(await page.locator(".droid:visible").count(), 0, p); assert.doesNotMatch(await page.innerText("main"), /run on Android/, p);
  }
  await page.goto(origin + APPS); assert.equal(await page.inputValue("#ap-phone"), "iPhone");
  await page.context().close();
});
