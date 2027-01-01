// The gel question on a phone: one tap, one email, and a visitor who is on the list is not asked again. Run: see pages.test.mjs. Nothing leaves this computer.
import { test, before, after } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { chromium } from "playwright-core";
import { gelAsk } from "../../gelask.mjs";
const js = readFileSync(new URL("../../assets/gelask.js", import.meta.url), "utf8"), HOST = "https://site.example";
let browser; before(async () => { browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" }); }); after(() => browser?.close());
async function open(answer = { ok: true }) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), sent = [], errors = [];
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url());
    if (u.pathname.endsWith("/aimax-list")) { if (r.request().method() === "POST") sent.push(r.request().postDataJSON()); return r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" }, body: JSON.stringify(answer) }); }
    if (u.pathname.endsWith("gelask.js")) return r.fulfill({ contentType: "text/javascript", body: js });
    return r.fulfill({ contentType: "text/html", body: `<!doctype html><meta name="viewport" content="width=device-width"><body><script>window.axEv=function(e,l){(window.EV=window.EV||[]).push(e+" "+l)}</script>${gelAsk("x-test")}</body>` }); });
  const page = await ctx.newPage(); page.on("pageerror", (e) => errors.push(String(e))); page.setDefaultTimeout(5000); await page.goto(`${HOST}/a`); return { ctx, page, sent, errors };
}
test("tap a flavor, type an email, done; then it stays away", async () => {
  const { ctx, page, sent, errors } = await open();
  assert.equal(await page.locator("form").isVisible(), false); assert.equal(await page.locator("[data-gel-link]").count(), 0);
  await page.click("text=Salted lime"); assert.equal(await page.locator("input[name=email]").isVisible(), true);
  await page.click("text=Put me on the gel list"); assert.match(await page.innerText("[role=status]"), /check your email/); assert.equal(sent.length, 0);
  await page.fill("input[name=email]", "runner@trail.net"); await page.click("text=Put me on the gel list"); await page.waitForSelector("text=You're on the gel list");
  await page.click("text=$2.50"); await page.click("text=$3"); await page.click("text=Too sweet"); await page.click("text=Too thick");
  assert.deepEqual(await page.locator("[aria-pressed=true]").allInnerTexts(), ["$3", "Too sweet", "Too thick"]); // one price, any number of problems
  assert.equal(sent.length, 1); assert.deepEqual([sent[0].list, sent[0].email, sent[0].path], ["gel", "runner@trail.net", "/gel/?flavor=salted-lime&problem=&src=x-test"]);
  assert.deepEqual(await page.evaluate(() => window.EV), ["signup gel-salted-lime:x-test"]);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const again = await ctx.newPage(); await again.goto(`${HOST}/b`); await again.waitForTimeout(200); assert.equal(await again.locator("[data-gel-ask]").isVisible(), false); assert.deepEqual(errors, []); await ctx.close();
});
test("an own flavor is needed when 'Something else' is picked, and a refusal is shown in words", async () => {
  const { ctx, page, sent } = await open({ error: "Too many sign-ups" }); await page.click("text=Something else"); await page.fill("input[name=email]", "runner@trail.net");
  await page.click("text=Put me on the gel list"); assert.match(await page.innerText("[role=status]"), /Type the flavor/); assert.equal(sent.length, 0);
  await page.fill(".go", "Pickle & <lime>"); await page.click("text=Put me on the gel list"); await page.waitForSelector("text=Too many sign-ups");
  assert.equal(sent[0].path, "/gel/?flavor=other:Pickle lime&problem=&src=x-test"); assert.equal(await page.evaluate(() => localStorage.getItem("ax_list_gel")), null); await ctx.close();
});
