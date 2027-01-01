// The January tracker and the shift plan on a phone, over several visits: what a runner logged must still be there. Run: see pages.test.mjs. Nothing leaves this computer.
import { test, before, after } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { chromium } from "playwright-core";
const root = new URL("../../", import.meta.url), HOST = "https://site.example", JAN = `${HOST}/races/100-miles-in-january/`, SHIFT = `${HOST}/races/shift-work-running-plan/`;
let browser; before(async () => { browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" }); }); after(() => browser?.close());
async function phone(day, files = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/Chicago" }), errors = [];
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin !== HOST) return r.abort(); const p = u.pathname.replace(/^\/races\//, ""); if (files[p]) return r.fulfill({ contentType: "text/plain", body: files[p] });
    try { return r.fulfill({ contentType: p.endsWith(".js") ? "text/javascript" : "text/html", body: readFileSync(new URL(p.startsWith("assets/") ? p : `tools/static/${p.replace(/\/$/, "")}.html`, root)) }); } catch { return r.fulfill({ status: 404, body: "" }); } });
  const tab = async (url) => { const p = await ctx.newPage(); p.setDefaultTimeout(5000); p.on("pageerror", (e) => errors.push(String(e))); await p.clock.install({ time: new Date(day) }); await p.goto(url); return p; };
  return { tab, done: async () => { assert.deepEqual(errors, []); await ctx.close(); } };
}
const log = async (p, n, miles) => { await p.locator("#cal button").nth(n - 1).click(); await p.fill("#mi", miles); await p.click("#ed button[type=submit]"); };
const back = async (p) => { await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(400); };

test("a plan opened from its own link is still there on the next visit", async () => {
  const f = await phone("2027-01-05T18:00:00-06:00"), p = await f.tab(`${JAN}#t=150~30~1111111~2-5_3-4~~2`); assert.equal(await p.innerText("#st"), "9 of 150 miles");
  await p.goto(`${JAN}?again=1`); assert.equal(await p.innerText("#st"), "9 of 150 miles"); assert.match(await p.innerText("#rcg"), /Vermont 100/);
  const s = await f.tab(`${SHIFT}#s=f1~2027-01-04~30~10~`); await s.goto(`${SHIFT}?again=1`); assert.equal(await s.innerText("#pre [aria-pressed=true]"), "24 on, 48 off"); assert.equal(await s.inputValue("#start"), "2027-01-04"); await f.done(); });
test("the link brings the goal to a phone without miles, and never replaces miles that are there", async () => {
  const f = await phone("2027-01-05T18:00:00-06:00"), p = await f.tab(JAN); await p.locator("#goal button").first().click(); await p.goto("about:blank"); await p.goto(`${JAN}#t=150~30~1111111~2-5_3-4~~2`); assert.equal(await p.innerText("#st"), "9 of 150 miles");
  await p.goto("about:blank"); await p.goto(`${JAN}#t=50~x~1011101~2-1_4-3~~0`); assert.equal(await p.innerText("#st"), "12 of 150 miles"); await f.done(); });
test("a tab left open overnight lets the runner log the new day", async () => {
  const f = await phone("2027-01-05T21:00:00-06:00"), p = await f.tab(JAN); await log(p, 2, "5"); await p.clock.setFixedTime(new Date("2027-01-06T18:00:00-06:00")); await back(p); await p.waitForLoadState();
  await log(p, 6, "4"); assert.equal(await p.innerText("#st"), "9 of 100 miles"); await f.done(); });
test("two open tabs do not wipe each other's miles, and coming back does not close a day that is being filled in", async () => {
  const f = await phone("2027-01-05T18:00:00-06:00"), a = await f.tab(JAN), b = await f.tab(JAN); await log(a, 2, "5"); await b.waitForFunction(() => /^5 of/.test(document.getElementById("st").textContent)); await log(b, 3, "4"); await a.goto(`${JAN}?again=1`); assert.equal(await a.innerText("#st"), "9 of 100 miles");
  await a.locator("#cal button").nth(3).click(); await a.fill("#mi", "7.5"); await back(a); assert.equal(await a.inputValue("#mi"), "7.5"); await f.done(); });
test("the finish names the day the goal was reached, also when the page is opened later", async () => {
  for (const day of ["2027-01-30", "2027-01-31", "2027-02-02"]) { const f = await phone(`${day}T18:00:00-06:00`), p = await f.tab(`${JAN}#t=100~20~1011101~2-50_3-40_9-10_12-3~~0`); assert.equal(await p.innerText("#su"), "103 miles in January. You got to 100 on Sat, January 9."); await f.done(); } });
test("lottery results: ticks, my days in the calendar and what comes after the draw are there on the next visit", async () => {
  const DRAWS = `${HOST}/races/ultra-lottery-results-2027/`, f = await phone("2027-01-10T09:00:00-06:00"), p = await f.tab(DRAWS);
  for (const s of ["vermont-100", "moab-240"]) await p.check(`#list input[value=${s}]`);
  assert.equal(await p.innerText("#next"), "Your next one: Vermont 100 today."); assert.equal(await p.innerText("#cal"), "Put my 2 days in my calendar");
  assert.match(await p.getAttribute("#cal", "href"), /route=draws&d=20270110_vermont-100~20270112T1700_moab-240$/);
  await p.click("#vermont-100 button[data-r=in]"); assert.match(await p.innerText("#vermont-100 .nx"), /Race day is 26 weeks away\. A 24-week plan starts Monday, January 25\./);
  const q = await f.tab(DRAWS); assert.equal(await q.innerText("#next"), "Your next one: Moab 240 on Tuesday, January 12, in 2 days."); assert.match(await q.innerText("#vermont-100 .nx"), /26 weeks/); await f.done(); });
test("the year page takes back one entry, not the whole day, also after the page was closed", async () => {
  const YEAR = `${HOST}/races/1000-miles-in-a-year/`, f = await phone("2027-01-04T18:00:00-06:00"), p = await f.tab(YEAR), st = (t) => t.innerText("#st");
  const add = async (t, n) => { await t.fill("#mi", n); await t.click("#logf button[type=submit]"); };
  await add(p, "3"); await add(p, "4"); await add(p, "15"); assert.equal(await st(p), "22 of 1,000 miles");
  await p.click("#undo"); assert.equal(await st(p), "7 of 1,000 miles"); assert.equal(await p.innerText("#lmsg2"), "The last entry is gone. 7 miles so far.");
  await p.locator("#mode button").nth(1).click(); await add(p, "2"); assert.equal(await st(p), "2 of 1,000 miles"); await p.click("#undo"); assert.equal(await st(p), "7 of 1,000 miles");
  const q = await f.tab(`${YEAR}?again=1`); await q.click("#undo"); assert.equal(await st(q), "3 of 1,000 miles"); await q.click("#undo"); assert.match(await st(q), /^1,000 miles, \d+ days left$/); assert.equal(await q.isHidden("#undo"), true);
  await add(q, "3"); await add(q, "4"); await q.click("#more summary"); await q.locator("#unit button").nth(1).click(); await q.click("#undo"); assert.match(await st(q), /^1,000 km, \d+ days left$/); await f.done(); });
test("couch to half marathon: a tick and a repeated week are there on the next visit, and the calendar knows them", async () => {
  const HALF = `${HOST}/races/couch-to-half-marathon/`, f = await phone("2027-01-04T18:00:00-06:00"), p = await f.tab(HALF);
  assert.match(await p.innerText("#verdict"), /24 weeks, from Monday, January 4 to Saturday, June 19\./); assert.match(await p.innerText("#wk"), /7 times: run 1 min, walk 2 min/);
  assert.match(await p.getAttribute("#cal2", "href"), /route=first&s=2027-01-04/);
  await p.locator("#wk .tk").first().click(); await p.click("#rep");
  const q = await f.tab(HALF); assert.equal(await q.locator("#wk .tk").first().getAttribute("aria-pressed"), "true"); assert.match(await q.innerText("#verdict"), /25 weeks/); await f.done(); });
test("couch to half marathon: a first run for today while the plan waits for its Monday, and only then", async () => {
  const HALF = `${HOST}/races/couch-to-half-marathon/`, NEW_YEAR = "2027-01-01T09:00:00-06:00";
  const f = await phone(NEW_YEAR), p = await f.tab(HALF), line = () => p.innerText("#gotoday");
  assert.equal(await line(), "Want to go today? Do the first run now: walk 5 minutes, then run 1 minute and walk 2, seven times, then walk 5 minutes. Rest the day after. Your plan still starts on Monday, January 4.");
  await p.locator("#from button").nth(1).click(); assert.match(await line(), /run 3 minutes and walk 2, five times/); await p.locator("#from button").nth(2).click(); assert.match(await line(), /run 8 minutes and walk 2, three times/);
  await p.locator("#from button").first().click(); await p.locator("#mode button").nth(1).click(); assert.equal(await p.isHidden("#gotoday"), true); await p.fill("#rdate", "2027-10-10"); assert.equal(await p.isHidden("#gotoday"), true); await p.fill("#rdate", "2027-06-19"); assert.match(await line(), /January 4\./); await f.done();
  for (const day of ["2027-01-04", "2027-01-06"]) { const g = await phone(`${day}T09:00:00-06:00`), t = await g.tab(HALF); const shown = !(await t.isHidden("#gotoday")); assert.equal(shown, day === "2027-01-06", day); await g.done(); }
  const h = await phone("2027-01-03T09:00:00-06:00"), s = await h.tab(HALF); assert.equal(await s.isHidden("#gotoday"), false); await s.locator("#days button").first().click(); await s.locator("#days button").nth(1).click(); assert.equal(await s.isHidden("#gotoday"), true); await h.done(); });
test("/races/time opens the calculator with a marathon picked, with or without its own query, and the table goes back to a 50K", async () => {
  const rows = [["Leadville 100", "leadville-100", 99.7, 15492, 30], ["Hardrock 100", "hardrock-100", 101.8, 33441, 48], ...Array.from({ length: 20 }, (_, i) => [`Race ${i}`, `race-${i}`, 100, 5000, 40])];
  const csv = `race,state,distance_mi,climb_ft,time_limit_hours,race_date,race_date_status,finish_rate_pct,finish_rate_year,guide\n${rows.map(([n, s, mi, ft, h]) => `${n},CO,${mi},${ft},${h},2027-08-21,confirmed,,,https://100milesupply.com/races/${s}/`).join("\n")}\n`;
  const f = await phone("2027-01-07T18:00:00-06:00", { "data/ultra-race-data-2027.csv": csv }), leadville = (p) => p.locator("#ft-askrows tr", { hasText: "Leadville" }).locator("td").nth(1).innerText();
  for (const [query, has] of [["", "utm_campaign=marathon-time"], ["?utm_source=x", "utm_source=x"], ["?from=marathon", "from=marathon"]]) {
    const p = await f.tab(`${HOST}/races/time/${query}`); await p.waitForURL(/finish-time-calculator/); const u = new URL(p.url()); assert.deepEqual(u.searchParams.getAll("from"), ["marathon"]); assert.ok(u.search.includes(has), u.search);
    await p.waitForSelector("#ft-askrows tr"); assert.equal(await p.inputValue("#ft-dist"), "26.2"); assert.equal(await p.inputValue("#ft-hill"), "road"); assert.equal(await p.innerText("#ft-askc"), "Marathon"); assert.equal(await leadville(p), "3:55");
    await p.selectOption("#ft-askk", "31.1"); assert.equal(await p.innerText("#ft-askc"), "50K"); assert.equal(await leadville(p), "5:30"); }
  const p = await f.tab(`${HOST}/races/finish-time-calculator/`); await p.waitForSelector("#ft-askrows tr"); assert.equal(await p.inputValue("#ft-askk"), "31.1"); assert.equal(await leadville(p), "5:30");
  const s = await f.tab(`${HOST}/races/shift/`); await s.waitForURL(/shift-work-running-plan\/\?utm_source=short&utm_medium=social&utm_campaign=shift$/);
  const y = await f.tab(`${HOST}/races/score/`); await y.waitForURL(`${HOST}/races/how-far-can-i-run/?utm_source=short&utm_medium=social&utm_campaign=year-miles`);
  for (const [short, long] of [["apps", "ultramarathon-training-apps"], ["crew", "crew-sheet"]]) {
    const own = await f.tab(`${HOST}/races/${short}/`); await own.waitForURL(`${HOST}/races/${long}/?utm_source=short&utm_medium=social&utm_campaign=${short}`);
    const kept = await f.tab(`${HOST}/races/${short}/?utm_source=x#a`); await kept.waitForURL(`${HOST}/races/${long}/?utm_source=x#a`); }
  await f.done(); });
test("picking a marathon sets the ground to flat road until the runner picks a ground", async () => {
  const csv = "race,state,distance_mi,climb_ft,time_limit_hours,race_date,race_date_status,finish_rate_pct,finish_rate_year,guide\n" + ["Leadville 100,CO,99.7,15492,30,2027-08-21,confirmed,,,https://100milesupply.com/races/leadville-100/", ...Array.from({ length: 21 }, (_, i) => `Race ${i},CO,100,5000,40,2027-08-21,confirmed,,,https://100milesupply.com/races/race-${i}/`)].join("\n") + "\n";
  const f = await phone("2026-12-29T18:00:00-06:00", { "data/ultra-race-data-2027.csv": csv }), p = await f.tab(`${HOST}/races/finish-time-calculator/`), ground = () => p.inputValue("#ft-hill");
  await p.waitForSelector("#ft-askrows tr"); assert.equal(await ground(), "rolling"); await p.selectOption("#ft-dist", "26.2"); assert.equal(await ground(), "road");
  await p.fill("#ft-time", "4:30"); await p.click("#ft-go"); let t = await p.innerText("#ft-res"); assert.match(t, /32:30/); assert.match(t, /Only a good day makes it/);
  assert.match(t, /This result does fit 21 of the 22 100-mile races on our list\. See them\./); await p.selectOption("#ft-kind", "0"); await p.click("#ft-good"); assert.match(await p.innerText("#ft-fith"), /21 of 22 100-mile races fit/); assert.match(p.url(), /#ft-fits$/); // job 1510
  await p.selectOption("#ft-race", "race-1"); assert.equal(await p.locator("#ft-good").count(), 0); await p.selectOption("#ft-race", "leadville-100");
  await p.selectOption("#ft-dist", "50"); assert.equal(await ground(), "rolling"); await p.selectOption("#ft-hill", "mountain"); await p.selectOption("#ft-dist", "26.2"); assert.equal(await ground(), "mountain");
  await f.done(); });
test("a press the calculator can't answer is counted by box and way of typing, never with the time itself", async () => {
  const csv = "race,state,distance_mi,climb_ft,time_limit_hours,race_date,race_date_status,finish_rate_pct,finish_rate_year,guide\n" + Array.from({ length: 22 }, (_, i) => `Race ${i},CO,100,5000,40,2027-08-21,confirmed,,,https://100milesupply.com/races/race-${i}/\n`).join("");
  const f = await phone("2026-12-31T18:00:00-06:00", { "data/ultra-race-data-2027.csv": csv }), p = await f.tab(`${HOST}/races/finish-time-calculator/`);
  await p.waitForSelector("#ft-askrows tr"); await p.evaluate(() => { window.sent = []; window.axEv = (e, l) => window.sent.push([e, l]); });
  await p.selectOption("#ft-dist", "26.2"); for (const v of ["", "", "no idea", "99:99:99:99", "30:00"]) { await p.fill("#ft-time", v); await p.click("#ft-go"); }
  assert.deepEqual(await p.evaluate(() => window.sent), [["plan_finish_other", "no:time:26.2:empty"], ["plan_finish_other", "no:time:26.2:words"], ["plan_finish_other", "no:time:26.2:colon"]]);
  await p.fill("#ft-time", "4:30"); await p.click("#ft-go"); assert.equal((await p.evaluate(() => window.sent)).at(-1)[0], "plan_finish_done"); await f.done(); });
test("someone who starts late in January gets a plan from today, not question marks and a debt", async () => {
  const cal = (p) => p.evaluate(() => [...document.querySelectorAll("#cal .d b")].map((e) => e.textContent));
  let f = await phone("2027-01-05T10:00:00-06:00"), p = await f.tab(JAN); assert.equal(await p.innerText("#st"), "100 miles, starting today"); assert.ok(!(await cal(p)).includes("?")); assert.match(await p.innerText(".tool .hero .lead"), /^Starting January 5\? 100 miles by January 31 is 3\.7 a day/);
  await log(p, 5, "4"); assert.match(await p.innerText("#su"), /right on pace/); assert.ok(!(await cal(p)).includes("?")); await p.clock.setFixedTime(new Date("2027-01-08T10:00:00-06:00")); await p.goto(`${JAN}?again=1`); assert.deepEqual((await cal(p)).slice(3, 7), ["–", "4", "?", "?"]); await f.done();
  f = await phone("2027-01-20T10:00:00-06:00"); p = await f.tab(JAN); assert.equal(await p.innerText("#st"), "50 miles, starting today"); await p.locator("#goal button", { hasText: "100 mi" }).click(); assert.match(await p.innerText("#su"), /too short for 100\. Pick 50 below/); await f.done();
  f = await phone("2027-01-29T10:00:00-06:00"); p = await f.tab(JAN); assert.equal(await p.innerText("#st"), "January ends in 3 days"); assert.ok(!(await cal(p)).some((x) => +x > 0)); await f.done(); });
test("a first run added on January 12 is on the 1,000 miles plan, not behind it", async () => {
  const f = await phone("2027-01-12T10:00:00-06:00"), p = await f.tab(`${HOST}/races/1000-miles-in-a-year/`); await p.fill("#mi", "5"); await p.click("#logf button[type=submit]"); assert.match(await p.innerText("#su"), /on plan/); await p.reload(); assert.match(await p.innerText("#su"), /on plan/); await f.done(); });
test("the year page offers the first days for the calendar at once and the weeks after a chart was opened, stays closed once closed, and never covers the answer bar", async () => {
  const YEAR = `${HOST}/races/1000-miles-in-a-year/`, f = await phone("2026-12-29T18:00:00-06:00", { "assets/2027-1000-mile-chart.pdf": "x", "assets/2027-500-mile-chart.pdf": "x" }), p = await f.tab(YEAR); await p.waitForSelector("#kb:not([hidden])"); assert.match(await p.innerText("#kb"), /Jan 1 to 3: 8 miles[^]*Remind me/);
  await p.click("#pdf1"); await p.waitForURL(/chart\.pdf/); await p.goto(YEAR); await p.waitForSelector("#kb:not([hidden])"); assert.match(await p.innerText("#kb"), /Got your chart\?[^]*Add to calendar/); assert.match(await p.getAttribute("#kbgo", "href"), /races-cal\?route=year&s=2027-01-01&g=1000/);
  // The answer is on the first screen of a normal phone, so the answer bar has nothing to do there; on a very low screen it still wins over this line.
  const size = p.viewportSize(); await p.setViewportSize({ width: size.width, height: 460 }); await p.evaluate(() => scrollTo(0, 0));
  await p.locator("#goal button").first().click(); await p.waitForSelector("#ansbar:not([hidden])"); assert.equal(await p.isVisible("#kb"), false); assert.match(await p.getAttribute("#kbgo", "href"), /g=500/); await p.setViewportSize(size);
  await p.locator("#cal2").scrollIntoViewIfNeeded(); await p.waitForFunction(() => document.getElementById("kb").hidden); await p.evaluate(() => scrollTo(0, 0)); await p.goto(`${YEAR}?again=1`); await p.waitForSelector("#kb:not([hidden])"); await p.click("#kb .x"); assert.equal(await p.isVisible("#kb"), false);
  await p.goto(`${YEAR}?again=2`); await p.click("#pdf1"); await p.goto(`${YEAR}?again=3`); await p.waitForTimeout(500); assert.equal(await p.locator("#kb").count(), 0); await f.done(); });
test("the week table under the January calendar shows the same miles as the calendar, also after a change, and the page as written matches it", async () => {
  const same = (p) => p.evaluate(() => { const cells = [...document.querySelectorAll("#cal button")].map((b) => b.querySelector("b").textContent), rows = [...document.querySelectorAll("#weeks tr")], first = document.querySelectorAll("#cal > i").length;
    const flat = rows.flatMap((r) => [...r.children].slice(1, 8).map((c) => c.textContent)).slice(first, first + 31), n = (t) => Number(t) || 0;
    const bad = flat.map((t, i) => n(t) === n(cells[i]) ? "" : `Jan ${i + 1}: ${t} / ${cells[i]}`).filter(Boolean);
    for (const r of rows) { const c = [...r.children].map((x) => x.textContent); if (Math.abs(c.slice(1, 8).reduce((a, t) => a + n(t), 0) - n(c[8])) > .05) bad.push(c.join("|")); }
    return { bad, days: flat.length, text: rows.map((r) => [...r.children].map((c) => c.textContent).join("|")).join("\n") }; });
  const ok = async (p, why) => { const r = await same(p); assert.deepEqual([r.bad, r.days], [[], 31], why); return r.text; };
  const written = [...readFileSync(new URL("tools/static/100-miles-in-january.html", root), "utf8").match(/<tbody id="weeks">([\s\S]*?)<\/tbody>/)[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([, r]) => [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(([, c]) => c.replace(/<[^>]+>/g, "")).join("|")).join("\n");
  for (const day of ["2026-12-31", "2027-01-01", "2027-01-04", "2027-01-20", "2027-01-31"]) { const f = await phone(`${day}T09:00:00-06:00`), p = await f.tab(JAN), text = await ok(p, day); if (day <= "2027-01-01") assert.equal(text, written, day);
    await p.locator("#dy button").nth(1).click(); await ok(p, `${day} with Monday`); await p.locator("#goal button").first().click(); await ok(p, `${day} goal 50`);
    if (day === "2027-01-04") { await log(p, 2, "7.3"); await log(p, 4, "0"); assert.match(await ok(p, "logged"), /\|7\.3\|/); }
    if (day === "2026-12-31") { await p.locator("#cal button").nth(8).click(); await p.locator(".setmi button").last().click(); await ok(p, "a day set by hand"); }
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${day} scrolls sideways`); await f.done(); } });
test("the calendar file's one reminder is never in the past: after 9 AM the file starts with the next run, or the next Monday, and the page names that day (job 1526)", async () => {
  const YEAR = `${HOST}/races/1000-miles-in-a-year/`, first = async (p) => { const u = new URL(await p.getAttribute("#cal2", "href")); return u.searchParams.get("s") || Number(u.searchParams.get("d").split("-")[0]); };
  for (const [day, jan, janSays, year, yearSays] of [
    ["2026-12-31T20:00:00-06:00", 1, /January 1 at 9 AM/, "2027-01-01", /January 1 at 9 AM/], ["2027-01-01T08:59:00-06:00", 1, /January 1 at 9 AM/, "2027-01-01", /January 1 at 9 AM/],
    ["2027-01-01T09:00:00-06:00", null, null, "2027-01-04", /January 4 at 9 AM/], ["2027-01-04T10:00:00-06:00", null, null, "2027-01-11", /January 11 at 9 AM/]]) {
    const f = await phone(day), p = await f.tab(JAN), today = day < "2027" ? 0 : +day.slice(8, 10), n = await first(p), says = await p.innerText("#calnote");
    if (jan) { assert.equal(n, jan, day); assert.match(says, janSays); } else { assert.ok(n > today, `${day}: ${n}`); assert.ok(says.includes(`One reminder, on January ${n} at 9 AM.`), says); }
    const y = await f.tab(YEAR); assert.equal(await first(y), year, day); assert.match(await y.innerText("#calnote"), yearSays); await f.done(); }
  // Opened before 9, tapped after 9: the link is made again at the tap.
  const f = await phone("2027-01-01T08:50:00-06:00"), p = await f.tab(JAN); assert.equal(await first(p), 1); await p.clock.setFixedTime(new Date("2027-01-01T09:20:00-06:00"));
  await p.evaluate(() => document.addEventListener("click", (e) => e.preventDefault())); await p.click("#cal2"); assert.ok(await first(p) > 1); await f.done(); });
test("skipping the first question of How far could you run still gives an answer, and a picked goal wins", async () => { // job 1569
  const f = await phone("2027-01-01T07:10:00-06:00"), p = await f.tab(`${HOST}/races/how-far-can-i-run/`), tap = (k, t) => p.locator(`#${k} button`, { hasText: new RegExp(`^${t.replace("+", "\\+")}$`) }).click(), sub = () => p.innerText("#sub");
  await p.evaluate(() => { window.sent = []; window.axEv = (e, l) => window.sent.push([e, l]); });
  await tap("wk", "30"); await tap("lg", "6"); assert.equal(await p.innerText("#left"), "2 more to go"); await tap("dy", "4");
  assert.equal(await p.innerText("#head"), "You could likely finish a 10K today"); assert.equal(await sub(), "For a half marathon you score 86 out of 100. That's your next step up. Another goal? Pick it at the top."); assert.equal(await p.innerText("#goal [aria-pressed=true]"), "Half");
  assert.deepEqual(await p.evaluate(() => window.sent), [["plan_score_start", "wk"], ["plan_score_done", "Half 86 can:10K goal:ours"]]);
  await tap("goal", "100 miles"); assert.doesNotMatch(await sub(), /next step up|Another goal/); await tap("lg", "10"); assert.equal(await p.innerText("#goal [aria-pressed=true]"), "100 miles");
  const q = await f.tab(`${HOST}/races/how-far-can-i-run/?b`); await q.locator("#goal button").nth(3).click(); await q.locator("#wk button").nth(4).click(); await q.locator("#lg button").nth(3).click(); assert.equal(await q.innerText("#left"), "1 more to go: your running days"); await f.done(); });
test("100 miles in a month starts any day, adds up to the goal, keeps the miles and crosses into the next month", async () => {
  const M = `${HOST}/races/100-miles-in-a-month/`, f = await phone("2027-01-20T09:00:00-06:00"), p = await f.tab(M), sum = () => p.evaluate(() => Math.round(Object.values(MONTH.plan().m).reduce((a, b) => a + b, 0) * 10) / 10);
  assert.equal(await p.innerText("#st"), "100 miles, starting today"); assert.match(await p.innerText("#su"), /Last day: Thu, Feb 18\./); assert.equal(await sum(), 100);
  await p.locator("#dy button").nth(6).click(); assert.equal(await sum(), 100); await log(p, 1, "5.5"); assert.equal(await p.innerText("#st"), "5.5 of 100 miles"); assert.equal(await sum(), 94.5);
  await p.locator("#cal button").nth(5).click(); assert.equal(await p.locator("#ed input").count(), 0, "a day ahead can't be logged");
  await p.goto(`${M}?again=1`); assert.equal(await p.innerText("#st"), "5.5 of 100 miles"); assert.equal(await p.innerText("#p2a"), "Monday, February 22"); assert.equal(await p.innerText("#p2b"), "Saturday, May 15");
  const own = await p.evaluate(() => MONTH.pack()), g = await phone("2027-01-25T09:00:00-06:00"), o = await g.tab(`${M}#t=${own}`); assert.equal(await o.innerText("#st"), "5.5 of 100 miles"); await o.goto(`${M}?again=1`); assert.equal(await o.innerText("#st"), "5.5 of 100 miles");
  await o.goto("about:blank"); await o.goto(`${M}#t=100~2027-01-01~1111111~1-60_2-40`); assert.equal(await o.innerText("#st"), "5.5 of 100 miles", "a link never replaces miles that are there"); await g.done();
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await f.done(); });
test("a tapped goal is answered right under the buttons, in view on a phone", async () => { // Jan 1 2027: a runner tapped 50, 100K and 100 eight times and left
  const M = `${HOST}/races/100-miles-in-a-month/`, tap = (p, t) => p.locator("#goal button", { hasText: new RegExp(`^${t}$`) }).click(), seen = (p) => p.evaluate(() => { const r = document.getElementById("gl").getBoundingClientRect(); return r.height > 0 && r.top > 60 && r.bottom < innerHeight; });
  let f = await phone("2027-01-01T13:58:00-06:00"), p = await f.tab(JAN); await tap(p, "50 mi"); assert.equal(await p.innerText("#glt"), "50 miles: about 2.2 on a running day, 11 a week."); assert.equal(await seen(p), true);
  await tap(p, "100 mi"); assert.equal(await p.innerText("#glt"), "100 miles: about 4.3 on a running day, 23 a week."); await p.click("#gl a"); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => { const r = document.getElementById("wk").getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight; }), true);
  await log(p, 1, "100"); assert.equal(await p.isVisible("#gl"), false); await p.goto(`${M}?a`); await tap(p, "50 mi"); assert.match(await p.innerText("#gl"), /^50 miles: about 2\.\d on a running day, 12 a week\.$/); assert.equal(await seen(p), true); await log(p, 1, "10"); assert.match(await p.innerText("#gl"), /^The 40 miles left: about /); await f.done();
  f = await phone("2027-01-28T10:00:00-06:00"); p = await f.tab(JAN); await tap(p, "100 mi"); assert.equal(await p.isVisible("#gl"), false, "a goal that no longer fits has no pace"); await f.done();
  f = await phone("2027-02-03T10:00:00-06:00"); p = await f.tab(JAN); assert.equal(await p.isVisible("#gl"), false); await f.done(); });
