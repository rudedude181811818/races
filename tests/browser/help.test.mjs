// The help form on a phone: says "saved" only when the server did, keeps the text when it did not.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { chromium } from "playwright-core";
import { build } from "../helpers.mjs";
import { fixture } from "../fixtures/export.mjs";
import { audit } from "./audit.mjs";
let server, origin, browser;
before(async () => {
  const site = await build(fixture()), T = { ".css": "text/css", ".js": "text/javascript", ".html": "text/html" };
  server = createServer((q, r) => { const p = new URL(q.url, "http://x").pathname.replace(/^\/races\//, ""), f = join(site.out, p === "" || p.endsWith("/") ? `${p}index.html` : p); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": T[extname(f)] || "application/octet-stream" }).end(readFileSync(f)); });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); origin = `http://127.0.0.1:${server.address().port}/races/`;
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : { channel: "chrome" });
});
after(async () => { await browser?.close(); server?.close(); });
test("a refund request on a phone: failed, then sent, with the order from the buyer's page", async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }), page = await ctx.newPage(), sent = []; let down = true;
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
  await ctx.route((u) => u.hostname !== "127.0.0.1", (r) => { if (!/route=contact/.test(r.request().url())) return /route=plan/.test(r.request().url()) ? r.fulfill({ json: { status: "paid", tier: "kit", progress: { done: 0, total: 0 } }, headers: cors }) : r.abort(); if (r.request().method() === "OPTIONS") return r.fulfill({ status: 200, headers: cors }); sent.push(r.request().postDataJSON()); return down ? r.fulfill({ status: 500, headers: cors, json: { say: "That didn't save. Please try again." } }) : r.fulfill({ headers: cors, json: { ok: true, say: "We have your message and will answer by email to a@b.co." } }); });
  await page.goto(`${origin}plan/?sid=cs_live_abcdefghijkl`); await page.goto(`${origin}help/?topic=refund`);
  assert.deepEqual(await page.evaluate(audit, { phone: true }), []);
  await page.fill("[name=email]", "a@b.co"); await page.fill("[name=message]", "Refund please"); await page.click("#help button");
  await page.waitForFunction(() => /didn't save/.test(document.getElementById("help-say").textContent)); assert.equal(await page.inputValue("[name=message]"), "Refund please");
  down = false; await page.click("#help button"); await page.waitForFunction(() => /We have your message/.test(document.getElementById("help-say").textContent));
  assert.deepEqual(sent[1], { topic: "refund", email: "a@b.co", message: "Refund please", site: "", order: "cs_live_abcdefghijkl" }); assert.equal(await page.inputValue("[name=message]"), "");
  await ctx.close();
});
