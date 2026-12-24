// Three buyers on a phone, with a made-up shop: numbers survive a refresh, the right offer for the right person, and the buyer's page after paying. Nothing leaves this computer.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { chromium } from "playwright-core";
import { build } from "../helpers.mjs";
import { crowd } from "../fixtures/export.mjs";
import { audit } from "./audit.mjs";
const NOW = "2027-05-01T12:00:00Z", TYPES = { ".css": "text/css", ".js": "text/javascript", ".html": "text/html" }, ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 Instagram 360.0.0 Android";
let site, server, origin, browser;
before(async () => {
  site = await build({ ...crowd(), offers: { plan: { link: "https://buy.example/plan", price: "$39", maker: 3 }, kit: { link: "https://buy.example/kit", price: "$19", sample: { race: "Made-up 50", kit: { pacing: ["Walk the first climb."] } } } } }, { env: { BUILD_TIME: NOW } }); assert.equal(site.code, 0, site.log);
  server = createServer((q, r) => { const p = new URL(q.url, "http://x").pathname.replace(/^\/races\//, ""), f = join(site.out, p === "" || p.endsWith("/") ? `${p}index.html` : p); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }).end(readFileSync(f)); });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); origin = `http://127.0.0.1:${server.address().port}/races/`;
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" });
});
after(async () => { await browser?.close(); server?.close(); });
async function phone(now, order, userAgent) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...(userAgent ? { userAgent } : {}) }), page = await ctx.newPage(), bad = [];
  await ctx.route((u) => u.hostname !== "127.0.0.1", (r) => (/buy\.example/.test(r.request().url()) ? r.fulfill({ contentType: "text/html", body: "<h1>Pay</h1>" }) : order && /route=plan&/.test(r.request().url()) ? r.fulfill({ json: order(), headers: { "access-control-allow-origin": "*" } }) : r.abort()));
  page.on("pageerror", (e) => bad.push(e.message)); await page.clock.setFixedTime(new Date(now));
  return { page, ctx, bad, look: async (when) => { for (const b of await page.evaluate(audit, { phone: true })) bad.push(`${when}: ${b}`); }, done: async () => { await ctx.close(); assert.deepEqual(bad, []); } };
}
test("typed numbers and the goal survive a refresh and the way back from the payment page", async () => {
  const { page, look, done } = await phone(NOW); await page.goto(`${origin}bear-100/`); await page.fill("#goal", "33:00"); await page.click("#calc"); await page.fill("#yp-long", "15"); await page.fill("#yp-miles", "40"); await page.selectOption("#yp-hills", "0"); await page.waitForTimeout(450);
  const link = await page.getAttribute("#yp-buy a.btn", "href"); await page.reload(); assert.equal(await page.getAttribute("#yp-buy a.btn", "href"), link); assert.equal(await page.inputValue("#goal"), "33:00"); assert.match(await page.innerText("#calc-out"), /33:00/); await look("after a refresh");
  await page.click("#yp-buy a.btn"); await page.waitForURL(/buy\.example/); await page.goBack(); assert.equal(await page.getAttribute("#yp-buy a.btn", "href"), link);
  await page.goto(`${origin}bear-100/?miles=50`); assert.equal(await page.inputValue("#yp-miles"), "50", "the address wins"); assert.match(await page.innerText("#yp-buy"), /opens in your browser a few minutes after you pay/); await done();
});
test("five weeks to go: a trained runner is shown the kit, a new one is not", async () => {
  const { page, look, done } = await phone("2027-07-15T12:00:00Z"); await page.goto(`${origin}bear-100/`); const say = async (m) => { await page.fill("#yp-miles", m); await page.waitForTimeout(450); return page.innerText("#yp-out"); };
  assert.match(await say("50"), /too soon[\s\S]*Already entered[\s\S]*\$19/); assert.match(await page.getAttribute("#yp-out [data-ax-buy=kit]", "href"), /kit\?client_reference_id=bear-100/); assert.equal(await page.locator("#yp-buy").count(), 0); await look("five weeks"); assert.doesNotMatch(await say("15"), /\$19/); await done();
});
test("Android never gets an App Store button on a guide, an iPhone does", async () => {
  for (const [ua, sees] of [[ANDROID, false], [undefined, true]]) { const { page, look, done } = await phone(NOW, null, ua); await page.goto(`${origin}bear-100/`); assert.equal(await page.locator("#app a[data-ax-app]").isVisible(), sees); assert.match(await page.innerText("#app"), sees ? /with an iPhone/ : /for iPhone only/); await look(sees ? "iPhone" : "Android"); await done(); }
});
test("the buyer's page: the typo is pointed at, the times follow the goal, a new goal is kept, and the guide being away hurts nothing", async () => {
  const race = { slug: "bear-100", name: "Bear 100", edition_date: "2027-08-20", aid_stations: [{ name: "Creek", mile: 15, cutoff: "Sat 11:00 AM" }] }; let status = "generating", mail = "ru***@gmial.com";
  const { page, ctx, look, done } = await phone(NOW, () => ({ status, tier: "kit", mail, race, make: null, app: null, progress: { done: 0, total: null }, plan: status === "ready" ? { summary: "Made up.", kit: { pacing: ["Start slow."] } } : null }));
  const url = `${origin}plan/?sid=cs_test_madeup2`; await page.goto(url); await page.waitForSelector("#sent-to"); assert.match(await page.innerText("#sent-to"), /Is this address right\?[\s\S]*ru\*\*\*@gmial\.com/); await look("being written");
  status = "ready"; await page.reload(); await page.waitForSelector("#pt-goal"); assert.equal(await page.locator("#sent-to").count(), 0); assert.match(await page.innerText("#plan-sub"), /Is this address right/); assert.match(await page.innerText("#pt"), /no goal time in it/); assert.equal(await page.isVisible("#aid-plain"), false); await look("delivered");
  await page.fill("#pt-goal", "30:00"); await page.click("#pt-go"); assert.match(await page.innerText("#pt-out"), /Goal 30:00[\s\S]*Lake[\s\S]*ahead/); assert.doesNotMatch(await page.innerText("#pt-out"), /no goal time/); await page.reload(); await page.waitForSelector("#pt-goal"); assert.equal(await page.inputValue("#pt-goal"), "30:00");
  await page.fill("#pt-goal", "fast"); await page.click("#pt-go"); assert.match(await page.innerText("#pt-out"), /finish time like 28:30/);
  for (const ok of ["ru***@gmail.com", "ru***@hotmail.co.uk", "ru***@yahoo.com", "ru***@ymail.com", "ru***@company.co", "ru***@outlook.com", "ru***@gmx.com"]) { mail = ok; await page.reload(); await page.waitForSelector("#pt-goal"); assert.doesNotMatch(await page.innerText("#plan-sub"), /Is this address right/, ok); }
  await ctx.route("**/races/bear-100/", (r) => r.abort()); await page.reload(); await page.waitForSelector("#aid-plain"); assert.equal(await page.isVisible("#aid-plain"), true); assert.equal(await page.isVisible("#pt"), false); await done();
});
