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
const LONG = "Wed: 9 miles, with one or two long climbs, 15 to 25 min each, as hard as you will climb in the race. Run down slowly, with short steps";
const PLAN = { status: "ready", tier: "plan", race: { name: "Bear 100", edition_date: "2027-08-20", date_estimated: true, aid_stations: [{ name: "Creek", mile: 15, cutoff: "Sat 11:00 AM" }] }, app: { code: "MADEUPCODE", url: "https://apps.apple.com/" },
  plan: { summary: "A made-up plan.", weeks: [{ n: 1, phase: "Base", focus: "Easy miles", hours: 5, vert_ft: 1200, days: ["Mon: rest", "Tue: 5 mi", LONG] }], kit: { pacing: ["Start slow."], fueling: ["Eat early."] } } };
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
    "missed-utmb-lottery-2027/", "ultramarathon-calendar-2027/", "ultramarathons-august-2027/", "guides/", "podcast/", "share-your-race/", "legal/", "plan/", "planner/", "first-week/", "unsubscribed/"]) assert.ok(pages.includes(p), p);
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
    const box = page.locator("#calc-out + .card"), sent = [];
    page.on("request", (r) => { if (r.url().includes("route=subscribe") && r.method() === "POST") sent.push(r.postDataJSON()); });
    await page.fill("#goal", "soon"); await page.click("#calc"); await look("pace calculator, not a time"); assert.equal(await box.isVisible(), false, "no chart, no box to keep it");
    await page.fill("#goal", "30:30"); await page.click("#calc"); assert.equal(await box.locator("button").innerText(), "Email me my 30:30 chart");
    assert.match(await box.locator("a").getAttribute("href"), /^\/races\/planner\/\?race=bear-100&goal=30:30&fade=\d+$/);
    await box.locator("input").fill("runner@example.com"); await box.locator("button").click(); await box.getByText(/^Sent!/).waitFor(); await look("chart asked for");
    assert.equal(sent.length, 1); assert.equal(sent[0].slug, "bear-100"); assert.equal(sent[0].goal, 1830); assert.equal(typeof sent[0].fade, "number");
    await page.reload();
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

for (const size of Object.keys(SIZES)) test(`the free first week at ${SIZES[size].width} px: from a guide, keyboard only, database down, printed`, async () => {
  const t = await open(size), { page } = t, bad = [], look = async (when) => { for (const b of await t.look()) bad.push(`${when}: ${b}`); }, on = () => page.evaluate(() => document.activeElement.id);
  await page.route(/supabase/, (r) => r.abort()); await page.clock.setFixedTime(new Date("2026-12-22T18:00:00Z"));
  // A goal typed on the guide comes along.
  await page.goto(`${origin}bear-100/`); await page.fill("#goal", "31:15"); await page.click("#calc"); await page.click("#week-link"); await page.waitForSelector("#fw-form");
  assert.deepEqual([await page.inputValue("#fw-race"), await page.inputValue("#fw-h"), await page.inputValue("#fw-m")], ["bear-100", "31", "15"]); assert.equal(await page.isVisible("#fw-out"), false); await look("race only");
  await page.focus("#fw-m"); await page.keyboard.press("Tab"); assert.equal(await on(), "fw-miles"); await page.keyboard.type("35"); await page.keyboard.press("Tab"); assert.equal(await on(), "fw-long"); await page.keyboard.type("14");
  assert.equal(await page.locator("#fw-table tbody tr").count(), 7); assert.match(await page.innerText("#fw-out"), /no rush/); assert.match(await page.innerText("#fw-next"), /Not yet: the \$29 race plan/); await look("early");
  for (const id of ["fw-days", "fw-print", "fw-ics"]) { await page.keyboard.press("Tab"); assert.equal(await on(), id); } assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), "solid", "the focus can be seen");
  const [file] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]), ics = readFileSync(await file.path(), "utf8"); assert.equal(ics.match(/BEGIN:VEVENT/g).length, 6, "five runs and race day"); assert.ok(ics.split("\r\n").every((l) => l.length <= 75));
  const was = await page.innerText("#fw-out"); await page.reload(); assert.equal(await page.innerText("#fw-out"), was, "the address brings the week back");
  // Close enough to buy, a 50K with the free plan first, too soon (no plan sold, later races offered), not a number, no date.
  await page.clock.setFixedTime(new Date("2027-04-10T12:00:00Z")); await page.reload(); assert.match(await page.getAttribute("#fw-next [data-ax-buy=plan]", "href"), /client_reference_id=bear-100&utm_source=races&utm_medium=first_week/); await look("plan offered");
  await page.selectOption("#fw-race", "soon-50k"); assert.match(await page.innerText("#fw-next .card"), /^Free: all 12 weeks/); await look("free 50K plan");
  await page.clock.setFixedTime(new Date("2027-06-20T12:00:00Z")); await page.goto(`${origin}first-week/?race=lap-test-100&miles=10`); assert.match(await page.innerText("#fw-out"), /too soon to train/); assert.equal(await page.locator("#fw-next [data-ax-buy]").count(), 0); await look("too soon");
  await page.clock.setFixedTime(new Date("2027-08-20T12:00:00Z")); await page.reload(); assert.match(await page.innerText("#fw-out"), /too late to train/); assert.equal(await page.locator("#fw-next [data-ax-buy=plan]").count(), 0); assert.equal(await page.locator("#fw-next [data-ax-buy=kit]").count(), 1); await look("too late");
  await page.fill("#fw-h", "3"); assert.match(await page.innerText("#fw-hint"), /faster than anyone/); assert.doesNotMatch(await page.innerText("#fw-out"), /a mile with stops/);
  await page.fill("#fw-miles", "lots"); assert.match(await page.innerText("#fw-hint"), /as a number/); assert.equal(await page.isVisible("#fw-out"), false); await look("not a number");
  await page.selectOption("#fw-race", "bare-marathon"); await page.fill("#fw-miles", "0"); assert.match(await page.innerText("#fw-out"), /no date yet/); await look("no date, not running yet");
  // Paper: the week, no form and nothing for sale.
  await page.emulateMedia({ media: "print" }); const paper = await page.innerText("body"); assert.match(paper, /first week/); assert.match(paper, /8 rounds/); assert.doesNotMatch(paper, /Choose a race|App Store|Print this|How we work it out|All race guides/);
  await t.close(); assert.deepEqual(bad, []);
});

test("buyer's page: progress while it is written, a changed date is kept, an empty date breaks nothing, a cut-off link says so, a kit can be printed", async () => {
  const t = await open("phone"), { page } = t, sid = "cs_test_madeup", root = "races-engine?route=plan", keep = REPLY[root], show = async (answer) => { REPLY[root] = answer; await page.goto(`${origin}plan/?sid=${sid}`); };
  try {
    await show({ status: "generating", tier: "plan", progress: { done: 7, total: 20, kit: true } }); await page.waitForFunction(() => /7 of 20 weeks/.test(document.getElementById("plan-sub").textContent));
    await show({ error: "bad id" }); await page.waitForFunction(() => /couldn't find/.test(document.getElementById("plan-title").textContent));
    await show(keep); await page.waitForSelector("#weeks .week"); await page.fill("#race-date", "2027-09-04"); await page.fill("#race-date", ""); assert.equal(await page.inputValue("#race-date"), "2027-09-04");
    await page.reload(); await page.waitForSelector("#weeks .week"); assert.equal(await page.inputValue("#race-date"), "2027-09-04");
    const [file] = await Promise.all([page.waitForEvent("download"), page.click("#ics")]); const cal = readFileSync(await file.path(), "utf8"); assert.doesNotMatch(cal, /cs_test/, "the private order code stays out of shared calendars");
    assert.ok(cal.split("\r\n").every((l) => Buffer.byteLength(l) <= 75), "calendar lines are folded"); assert.ok(cal.replace(/\r\n /g, "").includes(LONG.slice(5).replace(/,/g, "\\,")), "the whole session stands in the calendar, not its first 70 letters"); assert.match(cal.replace(/\r\n /g, ""), /SUMMARY:9 miles\\, with one or two long climbs[^\r]* \w+\u2026\r\n/);
    await show({ ...keep, tier: "kit", app: null, plan: { ...keep.plan, weeks: undefined } }); await page.waitForSelector("#plan-root .card"); assert.equal(await page.locator("#plan-root button", { hasText: "Print" }).count(), 1);
    assert.deepEqual(await t.look(), []);
  } finally { REPLY[root] = keep; await t.close(); }
});

for (const size of Object.keys(SIZES)) test(`entry dates table at ${SIZES[size].width} px: choices change the code and the preview, every copy button works, the embed asks nobody else`, async () => {
  const t = await open(size), { page } = t, asked = [];
  page.on("request", (r) => asked.push(r.url())); await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(origin).origin });
  await page.goto(`${origin}entry-dates-table/`); await page.selectOption("#et-d", "50k"); await page.selectOption("#et-o", "1"); await page.selectOption("#et-n", "5"); await page.selectOption("#et-t", "dark");
  const code = await page.inputValue("#et-code"); assert.match(code, /src="https:\/\/100milesupply\.com\/races\/embed\/entry-dates\.html\?d=50k&amp;dates=1&amp;n=5&amp;theme=dark"/);
  await page.locator("#et-view").scrollIntoViewIfNeeded();
  const frame = page.frameLocator("#et-view"); await frame.locator("body.dark").waitFor(); assert.equal(await frame.locator("tbody tr:visible").count(), 3, "the three 50Ks that open in January");
  const paste = async (what) => { await page.click(`[data-copy=${what}]`); await page.waitForFunction(() => /opied/.test(document.getElementById("et-msg").textContent)); return page.evaluate(() => navigator.clipboard.readText()); };
  assert.equal(await paste("embed"), code); assert.equal((await paste("tsv")).split("\n").length, 4); assert.match(await paste("md"), /^\| Race \| Distance[\s\S]*\| \[Soon 50K\]\(https:\/\/entry\.example\/\) \|[\s\S]*Source: \[100 Mile Supply\]/);
  const html = await paste("html"); assert.equal((html.match(/<tr>/g) || []).length, 4); assert.match(html, /2027-01-15/);
  assert.match(await page.innerText("#et-msg"), /Copied 3 races/); assert.deepEqual(await t.look(), []);
  // On its own, as another site shows it.
  asked.length = 0; await page.goto(`${origin}embed/entry-dates.html`); assert.ok(await page.locator("tbody tr:visible").count() > 10); assert.deepEqual(asked.filter((u) => !/entry-dates\.html$|favicon/.test(u)), []);
  assert.deepEqual((await t.look()).filter((b) => !/^tap:/.test(b)), []); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.goto(`${origin}embed/entry-dates.html?d=nothing`); assert.ok(await page.isVisible("#none"));
  await t.close();
});
