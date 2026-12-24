// The plan offer on a guide and the buyer's page in Chrome, phone and laptop width, with the plan maker switched on (planoffer.mjs). Made-up races, nothing leaves this computer.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { chromium } from "playwright-core";
import { build } from "../helpers.mjs";
import { crowd } from "../fixtures/export.mjs";
import { audit } from "./audit.mjs";
import "../../assets/firstweek.js";
import "../../assets/planmaker.js";
const M = globalThis.PlanMaker, F = globalThis.FirstWeek, NOW = "2027-05-01T12:00:00Z", TYPES = { ".css": "text/css", ".js": "text/javascript", ".html": "text/html" };
let site, server, origin, browser;
before(async () => {
  site = await build({ ...crowd(), offers: { plan: { link: "https://buy.example/plan", price: "$39", maker: 4, app_bonus: "A made-up bonus" }, kit: { link: "https://buy.example/kit", price: "$19" } } }, { env: { BUILD_TIME: NOW } }); assert.equal(site.code, 0, site.log);
  server = createServer((q, r) => { const p = new URL(q.url, "http://x").pathname.replace(/^\/races\//, ""), f = join(site.out, p === "" || p.endsWith("/") ? `${p}index.html` : p); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }).end(readFileSync(f)); });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); origin = `http://127.0.0.1:${server.address().port}/races/`;
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" });
});
after(async () => { await browser?.close(); server?.close(); });
const days = (page, box) => page.$$eval(`${box} li[data-d]`, (a) => a.slice(0, 14).map((x) => x.getAttribute("data-d")));

for (const [size, w, h] of [["phone", 390, 844], ["laptop", 1366, 768]]) test(`from the cutoffs to the plan at ${size} width`, async () => {
  const phone = size === "phone", ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone }), page = await ctx.newPage(), bad = [], sent = []; let order = null;
  await ctx.route((u) => u.hostname !== "127.0.0.1", (r) => { sent.push(r.request().url()); return order && /route=plan&/.test(r.request().url()) ? r.fulfill({ json: order, headers: { "access-control-allow-origin": "*" } }) : r.abort(); });
  page.on("pageerror", (e) => bad.push(e.message)); const look = async (when) => { await page.evaluate(() => document.querySelectorAll("#plan details, #plan-root details").forEach((d) => { d.open = true; })); for (const b of await page.evaluate(audit, { phone })) bad.push(`${when}: ${b}`); };
  const type = async (id, v) => { await page.fill(`#yp-${id}`, v); await page.waitForTimeout(420); };
  await page.clock.setFixedTime(new Date(NOW)); await page.goto(`${origin}bear-100/`);
  assert.match(await page.innerText("#yp-example"), /runs 35 miles a week/); assert.equal(await page.locator("#yp-buy").count(), 0, "no price before the runner has said anything"); await look("example"); await page.waitForTimeout(500); const loaded = sent.length;
  // The card near the top: its miles land in the form, the weeks appear, and the page moves to them.
  const at = await page.evaluate(() => document.querySelector("#yp-card").getBoundingClientRect().top + scrollY); assert.ok(at < h * 4, `the card is ${Math.round(at / h)} screens down`);
  await page.fill("#yp-quick", "40"); await page.click("#yp-card button"); await page.waitForTimeout(1500); assert.equal(await page.inputValue("#yp-miles"), "40"); assert.equal(await page.locator("#yp-buy").count(), 1); assert.ok(Math.abs(await page.evaluate(() => document.querySelector("#yp-out").getBoundingClientRect().top)) < 120, "the weeks are in view"); assert.equal(new URL(page.url()).search, ""); await page.fill("#yp-miles", ""); await page.waitForTimeout(420); assert.equal(await page.locator("#yp-buy").count(), 0);
  await page.fill("#goal", "33:00"); await page.click("#calc"); await type("long", "15"); await type("miles", "40");
  const seen = await days(page, "#yp-out"); assert.equal(seen.length, 14); assert.match(await page.innerText("#yp-out .yp-say"), /for a finish in 33:00/); await look("own weeks");
  const href = await page.getAttribute("#yp-buy a.btn", "href"), ref = new URL(href).searchParams.get("client_reference_id"); assert.ok(href.startsWith("https://buy.example/plan?")); assert.match(ref, /^bear-100_m40_l15_g1980_w\d\d$/); assert.match(await page.innerText("#yp-buy"), /\$39[\s\S]*day by day|day by day[\s\S]*\$39/);
  // Not sold: too soon, hurt. Not a number: said so, nothing sold.
  await type("miles", "12"); assert.match(await page.innerText("#yp-out"), /too soon/); assert.equal(await page.locator("#yp-buy").count(), 0); await look("too soon");
  // One or two miles short: the page says the number, the number is right, and typing it gives the plan. The same in kilometres.
  await page.clock.setFixedTime(new Date(`${F.add(JSON.parse(await page.textContent("#yp-data")).race.date, -54)}T12:00:00Z`)); await type("miles", "46"); assert.match(await page.innerText("#yp-out"), /at least 9 weeks[\s\S]*8 are left/); await look("close");
  const near = /starts at (\d+) miles/.exec(await page.innerText("#yp-near"))[1]; await type("miles", String(near - 1)); assert.equal(await page.locator("#yp-buy").count(), 0); await type("miles", near); assert.equal(await page.locator("#yp-buy").count(), 1);
  await page.selectOption("#yp-unit", "km"); await type("long", "24"); await type("miles", "73"); const metric = /starts at (\d+) km/.exec(await page.innerText("#yp-near"))[1]; await type("miles", metric); assert.equal(await page.locator("#yp-buy").count(), 1); await page.selectOption("#yp-unit", "mi"); await type("long", "15"); await page.clock.setFixedTime(new Date(NOW));
  await type("miles", "40"); await page.selectOption("#yp-hurt", "1"); await page.waitForTimeout(420); assert.match(await page.innerText("#yp-out"), /looked at first/); assert.equal(await page.locator("#yp-buy").count(), 0); await page.selectOption("#yp-hurt", "0");
  // One real week from later is the week the plan holds. Another race too close is refused, one that fits travels in the link. Kilometres in, kilometres out.
  const own = M.make(JSON.parse(await page.textContent("#yp-data")).race, M.fromRef(ref).runner, { today: NOW.slice(0, 10), weeks: M.fromRef(ref).runner.weeks }), one = M.sample(own); assert.match(await page.innerText("#yp-later"), new RegExp(`week ${one.n} of ${own.weeks.length}`)); assert.deepEqual(await page.$$eval("#yp-later ~ .week li[data-d]", (a) => a.slice(0, 7).map((x) => x.getAttribute("data-d"))), one.days);
  const raceDay = JSON.parse(await page.textContent("#yp-data")).race.date, put = async (days) => { await page.fill("#yp-odate", F.add(raceDay, -days)); await page.selectOption("#yp-odist", "31"); await page.waitForTimeout(420); };
  await put(10); assert.match(await page.innerText("#yp-out"), /don't fit together/); assert.equal(await page.locator("#yp-buy").count(), 0); await look("two races too close"); await put(42); assert.match(await page.getAttribute("#yp-buy a.btn", "href"), /_b42_c31/); await page.selectOption("#yp-odist", ""); await page.waitForTimeout(420); assert.match(await page.innerText("#yp-hint"), /both its date and its length/); await page.fill("#yp-odate", ""); await page.waitForTimeout(420);
  await page.selectOption("#yp-unit", "km"); await type("long", "24"); await type("miles", "64"); assert.match(await page.innerText("#yp-out"), /64(\.5)? km/); assert.doesNotMatch(await page.innerText("#yp-out"), /\d miles|\d mi\b| ft\b/); assert.match(await page.getAttribute("#yp-buy a.btn", "href"), /_m39-8_.*_u1_/); await look("kilometres"); await page.selectOption("#yp-unit", "mi"); await type("long", "15");
  await type("miles", "lots"); assert.match(await page.innerText("#yp-hint"), /as a number/); assert.equal(await page.locator("#yp-buy").count(), 0);
  assert.deepEqual(sent.slice(loaded), [], "typing sends nothing");
  // After paying: the same two weeks, then new numbers after a missed week, kept, and undone.
  const code = M.fromRef(ref), D = JSON.parse(await page.textContent("#yp-data")), p = M.make(D.race, code.runner, { today: NOW.slice(0, 10), weeks: code.runner.weeks });
  order = { status: "ready", tier: "plan", app: null, race: { name: "Bear 100", edition_date: D.race.date, aid_stations: [] }, make: { race: D.race, runner: p.runner, assumed: false }, plan: { summary: "Made up.", weeks: p.weeks, notes: p.notes, kit: { pacing: ["Start slow."] } } };
  await page.goto(`${origin}plan/?sid=cs_test_madeup1`); await page.waitForSelector("#weeks .week"); const first = async () => days(page, "#weeks");
  assert.deepEqual(await first(), seen, "what was shown is what was bought"); await look("buyer's page");
  await page.clock.setFixedTime(new Date("2027-06-10T12:00:00Z")); await page.fill("#rm-miles", "30"); await page.fill("#rm-long", "10"); await page.click("#rm-go"); assert.match(await page.innerText("#weeks .week >> nth=0"), /Jun/); const again = await first(); assert.notDeepEqual(again, seen); await look("made again");
  await page.reload(); await page.waitForSelector("#weeks .week"); assert.deepEqual(await first(), again, "kept"); await page.evaluate(() => { document.getElementById("remake").open = true; }); await page.click("#rm-undo"); assert.deepEqual(await first(), seen); assert.equal(await page.isVisible("#rm-undo"), false);
  await page.selectOption("#unit", "km"); assert.match(await page.innerText("#weeks"), /\d km/); assert.doesNotMatch(await page.innerText("#weeks"), /\d miles?\b/); await look("buyer's page in km"); await page.reload(); await page.waitForSelector("#weeks .week"); assert.equal(await page.inputValue("#unit"), "km", "kept"); await page.selectOption("#unit", "mi");
  await page.evaluate(() => { document.getElementById("remake").open = true; }); await page.selectOption("#rm-hurt", "1"); await page.click("#rm-go"); assert.match(await page.innerText("#rm-say"), /Don't train on an injury/); assert.deepEqual(await first(), seen, "no new weeks for a hurt runner");
  await ctx.close(); assert.deepEqual(bad, []);
});

// A race months away: easy base weeks from next Monday. Only with another race in those weeks does the plan still start later, and there the app is offered (appline.mjs), not on Android.
test("a race months away starts next Monday with base weeks; the app for the weeks before only when another race is in them, on an iPhone", async () => {
  const ask = async (now, userAgent, other) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, userAgent }), page = await ctx.newPage(); await ctx.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
    await page.clock.setFixedTime(new Date(now)); await page.goto(`${origin}bear-100/`); await page.fill("#yp-miles", "40"); if (other) { await page.fill("#yp-odate", other); await page.selectOption("#yp-odist", "31"); } await page.waitForTimeout(500);
    const say = await page.innerText("#yp-out .yp-say"), links = await page.locator('#yp-out a[data-ax-app="wait:bear-100"]').count(); await ctx.close(); return { say, links }; };
  const jan = await ask("2027-01-04T15:00:00Z", "iPhone"); assert.match(jan.say, /33 weeks to Bear 100[\s\S]*It starts on January 4, 2027 with 13 easy base weeks\. Race training follows from April 5, 2027/); assert.equal(jan.links, 0);
  const two = await ask("2027-01-04T15:00:00Z", "iPhone", "2027-03-20"); assert.match(two.say, /The plan starts on/); assert.match(two.say, /weeks before that\? Set an earlier race, 5K or longer, in our iPhone app, 100 Mile Coach\. It builds a week-by-week plan/); assert.equal(two.links, 1);
  const droid = await ask("2027-01-04T15:00:00Z", "Android", "2027-03-20"); assert.match(droid.say, /The plan starts on/); assert.equal(droid.links, 0);
  const near = await ask("2027-06-10T15:00:00Z", "iPhone"); assert.doesNotMatch(near.say, /starts on/); assert.equal(near.links, 0);
});
test("buyer's page: numbers we would not sell a plan for never show base weeks that miss a limit", async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage(), race = { name: "Test 100", date: "2027-06-05", distance: 100, gain: 20000, loss: 20000, limit: 36, hot: 1 }, p = M.make(race, { miles: 45 }, { today: "2026-12-22" });
  const order = { status: "ready", tier: "plan", app: null, race: { name: race.name, edition_date: race.date, aid_stations: [] }, make: { race, runner: p.runner, assumed: false }, plan: { summary: "Made up.", weeks: p.weeks, notes: p.notes, kit: { pacing: ["Start slow."] } } };
  await ctx.route((u) => u.hostname !== "127.0.0.1", (r) => /route=plan&/.test(r.request().url()) ? r.fulfill({ json: order, headers: { "access-control-allow-origin": "*" } }) : r.abort());
  await page.clock.setFixedTime(new Date("2026-12-22T15:00:00Z")); await page.goto(`${origin}plan/?sid=cs_test_madeup2`); await page.waitForSelector("#weeks .week"); assert.equal(await page.locator("#weeks .week").count(), p.weeks.length); assert.ok(p.base);
  await page.evaluate(() => { document.getElementById("remake").open = true; }); await page.fill("#rm-miles", "22"); await page.fill("#rm-long", "14"); await page.fill("#rm-age", "58"); await page.selectOption("#rm-hills", "0"); await page.click("#rm-go");
  assert.match(await page.innerText("#rm-say"), /does not get you ready/); assert.equal(await page.locator("#weeks .week").count(), 20); await ctx.close();
});
