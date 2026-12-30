// The picker on /races/ultramarathon-training-apps/ says who fits; a wrong "fits" would sell somebody the wrong app.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { createRequire } from "node:module";
const { judge } = createRequire(import.meta.url)(process.env.TOOL_APPS || "../assets/tool-apps.js");
const html = readFileSync(process.env.APPS_PAGE || "tools/static/ultramarathon-training-apps.html", "utf8");
const apps = [...html.matchAll(/<tr[^>]* data-name="([^"]+)" data-max="(\d+)" data-phones="([^"]+)" data-sync="(\d)" data-year="([\d.]+)" data-syear="([\d.]+)"[^>]*>/g)].map((m) => ({ name: m[1], max: +m[2], phones: m[3], sync: m[4] === "1", year: +m[5], syear: +m[6], own: /data-own="1"/.test(m[0]) }));
const get = (n) => apps.find((a) => a.name.startsWith(n));
test("seven apps can be picked", () => assert.equal(apps.length, 7));
test("Runna stops at 50K", () => { assert.ok(judge(get("Runna"), { miles: 31, phone: "Android", sync: true }).fits); assert.ok(!judge(get("Runna"), { miles: 50, phone: "iPhone", sync: true }).fits); });
test("ours: iPhone only, up to 100 miles, runs are typed in", () => {
  const a = get("100 Mile Coach"); assert.ok(judge(a, { miles: 100, phone: "iPhone", sync: false }).fits);
  for (const w of [{ miles: 200, phone: "iPhone", sync: false }, { miles: 50, phone: "Android", sync: false }, { miles: 50, phone: "iPhone", sync: true }]) assert.ok(!judge(a, w).fits);
});
test("an app that names no limit is a maybe above 50 miles", () => assert.ok(judge(get("TrainAsONE"), { miles: 100, phone: "iPhone", sync: true }).ask));
test("watch sync costs Premium in MOTTIV", () => assert.equal(judge(get("MOTTIV"), { miles: 62, phone: "iPhone", sync: true }).year, 179.99));
test("MOTTIV above 100K: we say its website has 100-mile plans", () => {
  const past = html.match(/data-name="MOTTIV"[^>]* data-past="([^"]+)"/)[1];
  assert.deepEqual(judge({ ...get("MOTTIV"), past }, { miles: 100, phone: "iPhone", sync: false }).why, [past]); assert.match(past, /100-mile plans/);
});
