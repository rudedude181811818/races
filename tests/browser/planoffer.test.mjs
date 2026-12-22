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
const M = globalThis.PlanMaker, NOW = "2027-05-01T12:00:00Z", TYPES = { ".css": "text/css", ".js": "text/javascript", ".html": "text/html" };
let site, server, origin, browser;
before(async () => {
  site = await build({ ...crowd(), offers: { plan: { link: "https://buy.example/plan", price: "$39", maker: 1, app_bonus: "A made-up bonus" }, kit: { link: "https://buy.example/kit", price: "$19" } } }, { env: { BUILD_TIME: NOW } }); assert.equal(site.code, 0, site.log);
  server = createServer((q, r) => { const p = new URL(q.url, "http://x").pathname.replace(/^\/races\//, ""), f = join(site.out, p === "" || p.endsWith("/") ? `${p}index.html` : p); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }).end(readFileSync(f)); });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); origin = `http://127.0.0.1:${server.address().port}/races/`;
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" });
});
after(async () => { await browser?.close(); server?.close(); });
const days = (t) => t.split("\n").filter((x) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun):/.test(x));

for (const [size, w, h] of [["phone", 390, 844], ["laptop", 1366, 768]]) test(`from the cutoffs to the plan at ${size} width`, async () => {
  const phone = size === "phone", ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone }), page = await ctx.newPage(), bad = [], sent = []; let order = null;
  await ctx.route((u) => u.hostname !== "127.0.0.1", (r) => { sent.push(r.request().url()); return order && /route=plan&/.test(r.request().url()) ? r.fulfill({ json: order, headers: { "access-control-allow-origin": "*" } }) : r.abort(); });
  page.on("pageerror", (e) => bad.push(e.message)); const look = async (when) => { await page.evaluate(() => document.querySelectorAll("#plan details, #plan-root details").forEach((d) => { d.open = true; })); for (const b of await page.evaluate(audit, { phone })) bad.push(`${when}: ${b}`); };
  const type = async (id, v) => { await page.fill(`#yp-${id}`, v); await page.waitForTimeout(420); };
  await page.clock.setFixedTime(new Date(NOW)); await page.goto(`${origin}bear-100/`);
  assert.match(await page.innerText("#yp-example"), /runs 35 miles a week/); assert.equal(await page.locator("#yp-buy").count(), 0, "no price before the runner has said anything"); await look("example"); await page.waitForTimeout(500); const loaded = sent.length;
  await page.fill("#goal", "33:00"); await page.click("#calc"); await type("long", "15"); await type("miles", "40");
  const seen = days(await page.innerText("#yp-out")); assert.equal(seen.length, 14); assert.match(await page.innerText("#yp-out .yp-say"), /for a finish in 33:00/); await look("own weeks");
  const href = await page.getAttribute("#yp-buy a.btn", "href"), ref = new URL(href).searchParams.get("client_reference_id"); assert.ok(href.startsWith("https://buy.example/plan?")); assert.match(ref, /^bear-100_m40_l15_g1980_w\d\d$/); assert.match(await page.innerText("#yp-buy"), /\$39[\s\S]*day by day|day by day[\s\S]*\$39/);
  // Not sold: too soon, hurt. Not a number: said so, nothing sold.
  await type("miles", "12"); assert.match(await page.innerText("#yp-out"), /too soon/); assert.equal(await page.locator("#yp-buy").count(), 0); await look("too soon");
  await type("miles", "40"); await page.check("#yp-hurt"); await page.waitForTimeout(420); assert.match(await page.innerText("#yp-out"), /looked at first/); assert.equal(await page.locator("#yp-buy").count(), 0); await page.uncheck("#yp-hurt");
  await type("miles", "lots"); assert.match(await page.innerText("#yp-hint"), /as a number/); assert.equal(await page.locator("#yp-buy").count(), 0);
  assert.deepEqual(sent.slice(loaded), [], "typing sends nothing");
  // After paying: the same two weeks, then new numbers after a missed week, kept, and undone.
  const code = M.fromRef(ref), D = JSON.parse(await page.textContent("#yp-data")), p = M.make(D.race, code.runner, { today: NOW.slice(0, 10), weeks: code.runner.weeks });
  order = { status: "ready", tier: "plan", app: null, race: { name: "Bear 100", edition_date: D.race.date, aid_stations: [] }, make: { race: D.race, runner: p.runner, assumed: false }, plan: { summary: "Made up.", weeks: p.weeks, notes: p.notes, kit: { pacing: ["Start slow."] } } };
  await page.goto(`${origin}plan/?sid=cs_test_madeup1`); await page.waitForSelector("#weeks .week"); const first = async () => days(await page.innerText("#weeks")).slice(0, 14);
  assert.deepEqual(await first(), seen, "what was shown is what was bought"); await look("buyer's page");
  await page.clock.setFixedTime(new Date("2027-06-10T12:00:00Z")); await page.fill("#rm-miles", "30"); await page.fill("#rm-long", "10"); await page.click("#rm-go"); assert.match(await page.innerText("#weeks .week h3 >> nth=0"), /Jun/); const again = await first(); assert.notDeepEqual(again, seen); await look("made again");
  await page.reload(); await page.waitForSelector("#weeks .week"); assert.deepEqual(await first(), again, "kept"); await page.evaluate(() => { document.getElementById("remake").open = true; }); await page.click("#rm-undo"); assert.deepEqual(await first(), seen); assert.equal(await page.isVisible("#rm-undo"), false);
  await ctx.close(); assert.deepEqual(bad, []);
});
