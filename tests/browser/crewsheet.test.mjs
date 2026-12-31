// The crew sheet on a phone and on paper: opened from the pace calculator, a guide and a crew's link. It reads the race list out of the built planner page. Run: see pages.test.mjs.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { chromium } from "playwright-core";
import { build, read } from "../helpers.mjs";
import { crowd } from "../fixtures/export.mjs";

const HOST = "https://site.example", TYPES = { ".css": "text/css", ".js": "text/javascript", ".html": "text/html" };
let site, browser, ctx, errors = [];
before(async () => {
  site = await build(crowd()); assert.equal(site.code, 0, site.log);
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" });
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/Chicago" });
  await ctx.route("**/*", (r) => {
    // The page asks 100milesupply.com for the race list when it runs anywhere else, so both names get the made-up site.
    const u = new URL(r.request().url()); if (u.origin !== HOST && u.origin !== "https://100milesupply.com") return r.abort();
    const p = u.pathname.replace(/^\/races\//, ""), f = join(site.out, p.endsWith("/") || !p ? `${p}index.html` : p);
    return existsSync(f) ? r.fulfill({ contentType: TYPES[extname(f)] || "application/octet-stream", headers: { "access-control-allow-origin": "*" }, body: readFileSync(f) }) : r.fulfill({ status: 404, body: "" });
  });
});
after(async () => { await browser?.close(); });
async function open(path) {
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(`${HOST}/races/${path}`); return p;
}
const names = (p) => p.$$eval("#rowsb th", (l) => l.map((x) => x.firstChild.textContent));
const noSpill = async (p) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing sticks out sideways");

test("the planner page still holds the race list the crew sheet reads", () => {
  const list = JSON.parse(read(site.out, "planner/index.html").match(/<script type="application\/json" id="pl-data">([\s\S]*?)<\/script>/)[1]);
  assert.ok(list["bear-100"].aids.length && list["bear-100"].date && list["bear-100"].name); assert.match(read(site.out, "assets/tool-crew.js"), /id="pl-data"/);
});
test("the calculator hands over race, goal and slowdown", async () => {
  const p = await open("100-mile-pace-calculator/"); await p.selectOption("#race", "ver"); await p.fill("#goal", "27.5"); await p.waitForFunction(() => /g=27\.5/.test(document.querySelector("#crewl").href));
  await p.click("#crewl"); await p.waitForSelector("#rowsb tr");
  assert.equal(await p.inputValue("#goal"), "27.5"); assert.match(await p.innerText("#who"), /Vermont 100/); assert.match(await p.innerText("#from"), /27h 30m plan came along from the pace calculator/); await noSpill(p); await p.close();
});
test("any 100-mile race becomes a sheet with a mark every 10 miles", async () => {
  const p = await open("100-mile-pace-calculator/"); await p.selectOption("#race", "any"); await p.click("#crewl"); await p.waitForSelector("#rowsb tr");
  assert.match(await p.innerText("#who"), /My race/); assert.deepEqual((await names(p)).slice(0, 2), ["Mile 10", "Mile 20"]); assert.equal((await names(p)).length, 10); await p.close();
});
test("a guide's link shows that race's own stations, and the finish once", async () => {
  const at = async (slug) => { const p = await open(`${slug}/`); await p.click('a[href*="/crew-sheet/"]'); await p.waitForFunction(() => document.querySelectorAll("#rowsb tr").length); const n = await names(p); await noSpill(p); await p.close(); return n; };
  assert.deepEqual(await at("estimated-100k"), ["Mill", "Gap", "Finish"]); assert.equal((await at("lap-test-100")).length, 8); assert.match((await at("no-list-100"))[0], /^Mile \d+$/);
});
test("the crew's link shows only the crew stops and where to be first, and prints black on white", async () => {
  const p = await open("crew-sheet/?race=western-states-100&g=28"); await p.waitForSelector("#rowsb tr"); const all = (await names(p)).length;
  await p.evaluate(() => { window.sent = ""; navigator.clipboard.writeText = (t) => { window.sent = t; return Promise.resolve(); }; }); await p.click("#share"); const link = await p.evaluate(() => window.sent);
  assert.match(link, /\/races\/crew-sheet\/\?v=crew#/);
  const c = await open(link.slice(`${HOST}/races/`.length)); await c.waitForSelector("#rowsb tr"); assert.match(await c.innerText("#next"), /^(Your first|Next) stop: /);
  assert.ok((await names(c)).length < all); assert.equal(await c.isVisible("#form"), false); await noSpill(c); await c.close();
  await p.emulateMedia({ media: "print" }); const [bg, ink] = await p.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector("#rowsb td")).color]); assert.deepEqual([bg, ink], ["rgb(255, 255, 255)", "rgb(0, 0, 0)"]); await p.close();
});
test("the finish time calculator opens from a guide with its race, answers, and hands the time to the planner", async () => {
  // The made-up site has fewer races than the calculator accepts as a whole file, so it gets the built file's own columns with 25 rows.
  const [head] = read(site.out, "data/ultra-race-data-2027.csv").split("\r\n"), row = (slug, name) => head.split(",").map((c) => ({ race: name, distance_mi: 99.7, climb_ft: 15492, time_limit_hours: 30, guide: `https://100milesupply.com/races/${slug}/` })[c] ?? "").join(",");
  await ctx.route("**/data/ultra-race-data-2027.csv", (r) => r.fulfill({ contentType: "text/csv", body: [head, row("leadville-100", "Leadville 100"), ...Array.from({ length: 24 }, (_, i) => row(`more-${i}`, `More ${i}`))].join("\r\n") }));
  const p = await open("leadville-100/"); await p.click('a[href*="/finish-time-calculator/"]'); await p.waitForFunction(() => document.querySelector("#ft-race")?.value === "leadville-100");
  await p.selectOption("#ft-dist", "50"); await p.selectOption("#ft-hill", "hilly"); await p.fill("#ft-time", "banana"); await p.click("#ft-go"); assert.ok(await p.isVisible("#ft-msg"), "a time it can't read gets a plain word");
  await p.fill("#ft-time", "9:20"); await p.click("#ft-go"); await p.waitForSelector("#ft-res .on b");
  const plan = await p.innerText("#ft-res .on b"); assert.equal(plan, "23:30"); assert.match(await p.innerText("#ft-res h2"), /Leadville/); await noSpill(p);
  await p.click("#ft-next"); await p.waitForSelector("#pl-table tr"); const time = async () => `${await p.inputValue("#pl-h")}:${(await p.inputValue("#pl-m")).padStart(2, "0")}`; assert.equal(await time(), plan); await noSpill(p); await p.close();
});
test("no script error on any of them", () => assert.deepEqual(errors, []));
