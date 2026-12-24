// The page behind the Sunday email (assets/weekly.js) on a phone, with answers saved from the real shop code (fixtures/week.json, outreach edge/tests/races-week.test.mjs). Run: see pages.test.mjs. Nothing leaves this computer.
import { test, before, after } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { chromium } from "playwright-core";
import { build, read } from "../helpers.mjs"; import { crowd } from "../fixtures/export.mjs";
const X = JSON.parse(readFileSync(new URL("../fixtures/week.json", import.meta.url), "utf8")), T = "11111111-1111-4111-8111-111111111111." + "a".repeat(40);
let browser, site; before(async () => { site = await build(crowd()); assert.equal(site.code, 0, site.log); browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" }); }); after(() => browser?.close());
async function open(hash, reply = () => ({ s: 200, b: X.open })) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }), errors = [], posts = []; page.on("pageerror", (e) => errors.push(String(e)));
  page.setDefaultTimeout(5000); await page.route("**/*", (r) => { const q = r.request(), u = new URL(q.url());
    if (u.searchParams.get("route") === "week") { const body = q.method() === "POST" ? q.postDataJSON() : null; if (body) posts.push(body); const a = reply(body); return r.fulfill({ status: a.s, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" }, body: JSON.stringify(a.b) }); }
    if (u.host !== "site.example") return r.abort();
    try { return r.fulfill({ contentType: /\.js$/.test(u.pathname) ? "text/javascript" : /\.css$/.test(u.pathname) ? "text/css" : "text/html", body: read(site.out, u.pathname.replace(/^\/races\//, "").replace(/\/$/, "/index.html")) }); } catch { return r.fulfill({ status: 404, body: "" }); } });
  await page.goto("https://site.example/races/plan/week/" + hash); await page.waitForFunction(() => !/Opening/.test(document.getElementById("wk-title").textContent));
  const fine = async () => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "too wide"); assert.doesNotMatch(await page.innerText("main, body"), /undefined|NaN|\[object/); assert.deepEqual(errors, []); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/week-${fine.n = (fine.n ?? 0) + 1}-${hash.slice(-6).replace(/\W/g, "")}.png`, fullPage: true }); };
  return { page, posts, fine };
}
test("a tap in the email fills in the miles and saves nothing; the button saves them and shows the new week", async () => {
  const { page, posts, fine } = await open(`#t=${T}&r=22`, (b) => ({ s: 200, b: b ? X.made : X.open })); await page.waitForTimeout(300); assert.deepEqual(posts, []); assert.equal(await page.inputValue("#wk-ran"), "22"); await fine();
  await page.click("#wk-save"); await page.waitForSelector("#wk-said"); assert.deepEqual(posts, [{ do: "save", ran: 22, feel: "ok" }]); const t = await page.innerText("#wk"); assert.match(t, /made your weeks again from about 24 miles a week/); assert.match(t, /Your new week, from Monday, January 25/); assert.ok(t.includes(X.made.answer.week.days[5])); await fine(); await page.close(); });
test("'sore, hurt or sick' asks which one, and for the miles, before it saves", async () => {
  const { page, posts, fine } = await open(`#t=${T}&f=sore`, (b) => ({ s: 200, b: b ? X.paused : X.open })); await page.click("#wk-save"); assert.match(await page.innerText("#wk-say"), /as a number/); await page.fill("#wk-ran", "10,5"); await page.click("#wk-save"); assert.match(await page.innerText("#wk-say"), /how you feel/); assert.deepEqual(posts, []);
  await page.check("input[value=hurt]"); await page.click("#wk-save"); await page.waitForSelector("#wk-said"); assert.deepEqual(posts, [{ do: "save", ran: 10.5, feel: "hurt" }]); const t = await page.innerText("#wk"); assert.match(t, /Stop the plan for now/); assert.match(t, /call 911/); assert.doesNotMatch(t, /Next week, from/); await fine(); await page.close(); });
test("stop: opening the link asks, only the button stops, and it can be turned on again", async () => {
  let off = false; const { page, posts, fine } = await open(`#t=${T}&stop=1`, (b) => { if (b) off = b.do === "stop"; return { s: 200, b: { ...X.open, stopped: off } }; }); assert.match(await page.innerText("#wk-title"), /Stop the Sunday emails\?/); assert.deepEqual(posts, []); await fine();
  await page.click("#wk-off"); await page.waitForSelector("#wk-on"); assert.match(await page.innerText("#wk-title"), /are off/); await page.click("#wk-on"); await page.waitForSelector("#wk-off"); assert.deepEqual(posts, [{ do: "stop" }, { do: "start" }]); await page.close(); });
test("an old link, a cut-off link, a server that is down and a save that fails each say what to do", async () => {
  let o = await open(`#t=${T}&r=5`, () => ({ s: 200, b: { ...X.open, closed: "old" } })); assert.match(await o.page.innerText("#wk"), /newest Sunday email/); assert.equal(await o.page.locator("#wk-form").count(), 0); await o.fine(); await o.page.close();
  o = await open("#t=short"); assert.match(await o.page.innerText("#wk-sub"), /not complete/); await o.page.close();
  o = await open(`#t=${T}`, () => ({ s: 500, b: { error: "x" } })); assert.match(await o.page.innerText("#wk-sub"), /our side/); await o.page.close();
  o = await open(`#t=${T}&r=5`, (b) => (b ? { s: 500, b: {} } : { s: 200, b: X.open })); await o.page.click("#wk-save"); await o.page.waitForFunction(() => /didn't save/.test(document.getElementById("wk-say").textContent)); assert.equal(await o.page.locator("#wk-said").count(), 0); await o.page.close(); });
