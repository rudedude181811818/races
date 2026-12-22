// Opens every page of the made-up site in Chrome at phone and laptop width and looks for things a visitor trips over (audit.mjs).
// Needs a browser: npm install --no-save playwright-core@1.66.1, then node --test tests/browser/pages.test.mjs
// Nothing leaves this computer: pages come from a local folder, the site's own functions get made-up answers, the rest is blocked.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { chromium } from "playwright-core";
import { build, files, read } from "../helpers.mjs";
import { crowd } from "../fixtures/export.mjs";
import { audit } from "./audit.mjs";

const SIZES = { phone: { width: 390, height: 844 }, laptop: { width: 1366, height: 768 } };
const TYPES = { ".css": "text/css", ".js": "text/javascript", ".html": "text/html" };
const PLAN = { status: "ready", tier: "plan", race: { name: "Bear 100", edition_date: "2027-08-20", date_estimated: true, aid_stations: [{ name: "Creek", mile: 15, cutoff: "Sat 11:00 AM" }] }, app: { code: "MADEUPCODE", url: "https://apps.apple.com/" },
  plan: { summary: "A made-up plan.", weeks: [{ n: 1, phase: "Base", focus: "Easy miles", hours: 5, vert_ft: 1200, days: ["Mon: rest", "Tue: 5 mi"] }], kit: { pacing: ["Start slow."], fueling: ["Eat early."] } } };
const REPLY = { "races-engine?route=plan": PLAN, "races-engine?route=subscribe": { ok: true }, "ms-club?route=plan": { ok: true }, "ms-club?route=spotlight": { ok: true } };

/** The crowd of made-up races, one of them with the longest words and lists a race could send. */
function races() {
  const f = crowd(), r = f.races.find((x) => x.slug === "lap-test-100"), name = "Llanfairpwllgwyngyllgogerychwyrndrobwll Mountain Endurance Run";
  Object.assign(r, { name, city: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch" });
  Object.assign(r.content, { title: `${name} Training Plan`, faq: [{ q: `Where do I park for the ${name}?`, a: `At https://parking.example/${"a-very-long-address".repeat(6)}` }] });
  Object.assign(r.facts, { official_name: name, start_time: "6:00 AM CST, Saturday, in three waves ten minutes apart", course_type: "multi-loop, out-and-back, point-to-point" });
  for (const a of r.facts.aid_stations) Object.assign(a, { name: a.name.replace("Far Side", "Far Side of the Reservoir Parking Lot Pavilion"), cutoff: "Sunday 11:30 AM (leave the station by then, no exceptions)" });
  r.facts.sources.push({ url: `https://long.example/${"unbroken".repeat(20)}`, fields: "aid_stations" });
  f.offers = { plan: { link: "https://buy.example/plan", price: "$29" }, kit: { link: "https://buy.example/kit", price: "$12" } }; // as on the live site
  return f;
}

let site, server, origin, browser, pages;
before(async () => {
  site = await build(races()); assert.equal(site.code, 0, site.log);
  pages = [...files(site.out)].filter((f) => (f.endsWith("index.html") || f === "404.html") && !read(site.out, f).includes('http-equiv="refresh"')).map((f) => f.replace(/index\.html$/, ""));
  server = createServer((req, res) => {
    const p = new URL(req.url, "http://x").pathname.replace(/^\/races\//, ""), f = join(site.out, p === "" || p.endsWith("/") ? `${p}index.html` : p);
    if (!existsSync(f)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }).end(readFileSync(f));
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  origin = `http://127.0.0.1:${server.address().port}/races/`;
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" });
});
after(async () => { await browser?.close(); server?.close(); });

async function open(size) {
  const phone = size === "phone", ctx = await browser.newContext({ viewport: SIZES[size], isMobile: phone, hasTouch: phone });
  await ctx.route((u) => u.hostname !== "127.0.0.1", (route) => {
    const u = new URL(route.request().url()), answer = u.hostname.endsWith(".supabase.co") && REPLY[`${u.pathname.split("/").pop()}?route=${u.searchParams.get("route")}`];
    return answer ? route.fulfill({ json: answer, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } }) : route.abort();
  });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(`script error: ${e.message}`));
  return { page, close: () => ctx.close(), look: async () => [...errors.splice(0), ...await page.evaluate(audit, { phone })] };
}

test("the site has every page type", () => {
  assert.ok(pages.length > 100, `${pages.length} pages`);
  for (const p of ["", "404.html", "bear-100/", "distance/50k/", "state/ut/", "registration-2027/", "first-100-mile-races/", "first-50-mile-races/", "first-50k-races/", "western-states-qualifiers/", "hardrock-100-qualifiers/", "100-mile-races-still-open-2027/",
    "missed-utmb-lottery-2027/", "ultramarathon-calendar-2027/", "ultramarathons-august-2027/", "guides/", "podcast/", "share-your-race/", "legal/", "plan/", "planner/", "unsubscribed/"]) assert.ok(pages.includes(p), p);
});
for (const size of Object.keys(SIZES)) {
  test(`every page at ${SIZES[size].width} px: nothing sticks out, readable colors, thumb-sized taps, headings in order, everything named`, async () => {
    const found = new Map(), todo = [...pages];
    await Promise.all(Array.from({ length: 4 }, async () => {
      const t = await open(size);
      for (let p; (p = todo.pop()) !== undefined;) {
        await t.page.goto(origin + p);
        await t.page.evaluate(() => document.querySelectorAll("details").forEach((d) => { if (d.textContent.length < 2500) d.open = true; }));
        for (const b of await t.look()) found.set(b, [...(found.get(b) || []), p]);
      }
      await t.close();
    }));
    assert.deepEqual([...found].map(([b, on]) => `${b} | on ${on.length}: /${on.slice(0, 3).join(" /")}`), []);
  });
  test(`what appears after a tap, at ${SIZES[size].width} px`, async () => {
    const t = await open(size), { page } = t, bad = [], look = async (when) => { for (const b of await t.look()) bad.push(`${when}: ${b}`); };
    await page.goto(`${origin}bear-100/`);
    await page.fill("#goal", "70:00"); await page.click("#calc");
    assert.match(await page.innerText("#calc-out"), /misses by/); await look("pace calculator, too slow");
    await page.fill("#goal", "soon"); await page.click("#calc"); await look("pace calculator, not a time");
    const form = page.locator("form[data-signup]").first();
    await form.locator("input").fill("runner@example.com"); await form.locator("button").click();
    await page.waitForSelector("[data-plan-offer]"); await look("signup sent");
    await page.locator("[data-plan-offer] button").click(); await page.waitForFunction(() => !document.querySelector("[data-plan-offer] button")); await look("plan asked for");
    await page.goto(`${origin}share-your-race/`);
    await page.click("#share button"); assert.match(await page.innerText("#share .msg"), /first name/); await look("race report, name missing");
    await page.fill("[name=name_]", "Test"); await page.fill("[name=race]", "Bear 100"); await page.selectOption("[name=distance]", "100 miles"); await page.check("[name=result][value=dnf]");
    await page.fill("[name=tip]", "Start slower than you think you should, then slower again."); await page.check("[name=permission]");
    await page.click("#share button"); await page.waitForSelector(".done"); await look("race report sent");
    await page.goto(`${origin}plan/`); await look("plan page without an order");
    await page.goto(`${origin}plan/?sid=cs_test_madeup`); await page.waitForSelector("#weeks .week"); await look("plan page, ready");
    await page.evaluate(() => document.querySelector("#plan-root .best").remove()); await look("plan page without the app bonus");
    await t.close();
    assert.deepEqual(bad, []);
  });
}

for (const size of Object.keys(SIZES)) test(`the planner at ${SIZES[size].width} px: keyboard only, database down, printed`, async () => {
  const t = await open(size), { page } = t, bad = [], look = async (when) => { for (const b of await t.look()) bad.push(`${when}: ${b}`); }, on = () => page.evaluate(() => document.activeElement.id || document.activeElement.dataset.i);
  await page.route(/supabase/, (r) => r.abort()); // nothing on this page may need it
  await page.goto(`${origin}planner/`); await look("empty"); assert.equal(await page.isVisible("#pl-out"), false);
  // Keyboard: type the race's name in the list, tab on, type a goal, tick a crew stop with the space bar.
  await page.focus("#pl-race"); await page.keyboard.type("Bear 100"); await page.keyboard.press("Tab"); assert.equal(await on(), "pl-h");
  assert.equal(await page.inputValue("#pl-race"), "bear-100"); assert.equal(await page.inputValue("#pl-h"), "33"); assert.equal(await page.inputValue("#pl-start"), "06:00");
  await page.keyboard.type("30"); await page.keyboard.press("Tab"); await page.keyboard.type("30"); await page.keyboard.press("Tab"); assert.equal(await on(), "pl-fade");
  assert.match(await page.innerText("#pl-say"), /^You make all 3 cutoffs we have\. Tightest: /); await look("bear");
  await page.focus('[data-i="1"]'); await page.keyboard.press("Space"); assert.equal(await on(), "1", "the same box keeps the focus"); await page.keyboard.press("Tab"); assert.equal(await on(), "2");
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle); assert.equal(ring, "solid", "the focus can be seen");
  assert.match(page.url(), /\?race=bear-100&goal=30%3A30&fade=20&start=06%3A00&crew=1$/);
  const before = await page.innerText("#pl-table"); await page.reload(); assert.equal(await page.innerText("#pl-table"), before, "the address brings the plan back");
  // The guide's calculator and the planner agree, and hand over the plan.
  await page.goto(`${origin}bear-100/`); await page.fill("#goal", "30:30"); await page.selectOption("#fade", "20"); await look("guide with a slowdown");
  const cells = await page.$$eval("#calc-out tbody tr", (l) => l.map((r) => r.cells[3].textContent)); await page.click("#crew-print"); await page.waitForSelector("#pl-table tbody tr");
  assert.deepEqual(await page.$$eval("#pl-table tbody td:nth-child(2) b", (l) => l.map((b) => b.textContent)), cells);
  // Too slow, no list, no cutoffs, no start time, a race with very long names.
  await page.fill("#pl-h", "50"); assert.match(await page.innerText("#pl-say"), /misses/); await look("too slow");
  await page.fill("#pl-h", ""); await page.fill("#pl-m", ""); assert.match(await page.innerText("#pl-say"), /Type a goal/); assert.ok(await page.isDisabled("#pl-print")); await look("no goal");
  for (const [slug, note] of [["no-list-100", /No station list/], ["vermont-100", /Not the full station list[\s\S]*No station cutoffs/], ["bare-marathon", /do not have a start time/], ["lap-test-100", /does not say which year/]]) { await page.selectOption("#pl-race", slug); assert.match(await page.innerText("#pl-notes"), note); await look(slug); if (slug === "bare-marathon") { assert.equal(await page.inputValue("#pl-h"), "", "no limit, so no made-up goal"); await page.fill("#pl-h", "5"); assert.match(await page.innerText("#pl-table"), /Mile 5\s+0:53/); await page.fill("#pl-start", "07:00"); assert.match(await page.innerText("#pl-table"), /12:00 PM/); await look("own start time"); } }
  // Paper: the sheet and its warnings, nothing else.
  await page.selectOption("#pl-race", "full-50"); await page.fill("#pl-name", "Sam <Runner>"); await page.check('[data-i="0"]'); await page.check("#pl-only"); await page.emulateMedia({ media: "print" });
  const paper = await page.innerText("body"); assert.match(paper, /crew sheet/); assert.match(paper, /Runner: Sam <Runner>/); assert.match(paper, /CREW/); assert.match(paper, /does not say which year/); assert.match(paper, /Crew phone/);
  assert.doesNotMatch(paper, /Lookout|How the slowdown works|Choose a race|first 50K|All race guides/); assert.doesNotMatch(page.url(), /Sam/);
  await t.close(); assert.deepEqual(bad, []);
});
