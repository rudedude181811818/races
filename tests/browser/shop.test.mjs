// The shop's own pages (saved Dec 22 2026) with our script on a phone, clock on Dec 23. Run: see pages.test.mjs. Nothing leaves this computer.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
const at = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), shop = (f) => at(`../fixtures/shop/${f}`);
const FILES = { "/assets/app.js": ["app.js.txt", "text/javascript"], "/assets/catalog.json": ["catalog.json", "application/json"], "/assets/site.css": ["site.css", "text/css"] };
let browser; before(async () => { browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" }); }); after(() => browser?.close());
async function open(file, path, cart, edit = (h) => h) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  await page.clock.setFixedTime(new Date("2026-12-23T18:00:00Z"));
  await page.route("**/*", (r) => { const p = new URL(r.request().url()).pathname, f = FILES[p];
    if (p === path) return r.fulfill({ contentType: "text/html", body: edit(shop(file)) });
    if (f) return r.fulfill({ contentType: f[1], body: shop(f[0]) });
    if (p.startsWith("/races/assets/")) return r.fulfill({ contentType: "text/javascript", body: at(`../../assets/${p.split("/").pop()}`) });
    return r.abort(); });
  if (cart) await page.addInitScript((c) => localStorage.setItem("ms_cart_v1", c), JSON.stringify(cart));
  await page.goto(`https://shop.example${path}`); return { page, errors };
}
const DATE = "Order today and it should arrive between Jan 5 and Jan 14, 2027. It will not be there for Christmas.";
test("tech tee: date, size from a shirt you own, then the cart holds that size", async () => {
  const { page, errors } = await open("tech-tee.html", "/products/tech-tee/");
  await page.waitForSelector(".ms-date"); assert.equal(await page.innerText(".ms-date"), DATE); assert.equal(await page.locator(".ms-date").count(), 1);
  await page.fill("#ms-w", "23.2"); assert.match(await page.innerText("#ms-say"), /Closest: L, 23 in across/);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/tee.png`, fullPage: true });
  await page.click("#ms-say button"); await page.click("#buy button[type=submit]");
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("ms_cart_v1"))), [{ handle: "tech-tee", variantId: "l", quantity: 1 }]);
  await page.fill("#ms-w", "58"); assert.match(await page.innerText("#ms-say"), /centimeters/); await page.fill("#ms-w", "33"); assert.match(await page.innerText("#ms-say"), /largest size, 4XL/);
  assert.equal(await page.locator('details a[href^="/races/help/"]').count(), 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(errors, []); await page.close();
});
test("cap and gaiter: a date, no shirt question", async () => {
  for (const f of ["dad-cap", "neck-gaiter"]) { const { page, errors } = await open(`${f}.html`, `/products/${f}/`); await page.waitForSelector(".ms-date"); assert.equal(await page.locator("#ms-w").count(), 0); assert.deepEqual(errors, []); await page.close(); }
});
test("cart with our script: one date line, also after a change", async () => {
  const { page, errors } = await open("cart.html", "/cart/", [{ handle: "tech-tee", variantId: "l", quantity: 1 }], (h) => h.replace("</body>", '<script src="/races/assets/shop.js" defer></script></body>'));
  await page.waitForSelector(".ms-date"); assert.equal(await page.innerText(".ms-date"), DATE);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/cart.png`, fullPage: true });
  await page.click('[data-d="1"]'); await page.waitForSelector(".ms-date"); assert.equal(await page.locator(".ms-date").count(), 1); assert.deepEqual(errors, []); await page.close();
});
