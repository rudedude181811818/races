// What a buyer of the $39 plan or the race day kit is told before and after paying (nd-0000-d). Made-up races, no requests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build, read, words } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";
const KIT = { race: "Made-up 50", kit: { pacing: ["Walk the first climb."], fueling: ["Thirst decides <how much>."], crew: [] } };
const shop = (sample, change = () => {}) => { const f = crowd(); change(f); return { ...f, offers: { plan: { link: "https://buy.example/plan", price: "$39", maker: 2 }, kit: { link: "https://buy.example/kit", price: "$19", ...(sample ? { sample } : {}) } } }; };
const bear = (f) => f.races.find((r) => r.slug === "bear-100");

test("the kit promises only the table the buyer's page can draw", async () => {
  const full = await build(shop()), none = await build(shop(null, (f) => { bear(f).facts.aid_stations = []; })), part = await build(shop(null, (f) => { bear(f).facts.aid_list_note = "Only two stops are confirmed."; }));
  for (const s of [full, none, part]) assert.equal(s.code, 0, s.log);
  const t = (s) => { const g = read(s.out, "bear-100/index.html"); return [words(g), JSON.parse(g.match(/id="yp-data">([\s\S]*?)<\/script>/)[1]).times]; };
  for (const x of [full, await build(shop(), { env: { PLAN_OFFER: "off" } })]) assert.equal(read(x.out, "bear-100/index.html").split('id="kit"').length, 2, "the race emails link to #kit");
  assert.match(t(full)[0], /Your time at each aid station.*for any goal you type/); assert.match(t(full)[1], /^your time at each aid station/);
  assert.match(t(none)[0], /at the mile marks \(this race has no station list yet\)/); assert.doesNotMatch(t(none)[1], /each aid station/); assert.match(t(part)[1], /the stations we know/);
  assert.match(read(full.out, "plan/index.html"), /assets\/pace\.js/); assert.match(read(full.out, "plan/index.html"), /RACES_BASE="\/races"/); // the table needs both
  assert.ok(JSON.parse(read(full.out, "bear-100/index.html").match(/id="calc-data">([\s\S]*?)<\/script>/)[1]).aids.length > 1, "the buyer's table reads this");
});
test("a real kit is shown when the shop has one, word for word and safe; without it nothing is promised", async () => {
  const yes = read((await build(shop(KIT))).out, "bear-100/index.html"); assert.match(yes, /See a real one: from the Made-up 50 kit/); assert.match(yes, /Walk the first climb\./); assert.match(yes, /Thirst decides &lt;how much&gt;/); assert.doesNotMatch(yes, /<h4>Crew<\/h4>/);
  for (const bad of [null, {}, { race: "X" }, { race: "X", kit: {} }, { race: "X", kit: { pacing: "text" } }]) { const s = await build(shop(bad)); assert.equal(s.code, 0, s.log); assert.doesNotMatch(read(s.out, "bear-100/index.html"), /See a real one/); }
});
test("plan or app: next to a plan the box says who each is for; without a plan the app stands alone, and Android never gets its button", async () => {
  const s = await build(shop()), g = read(s.out, "bear-100/index.html"), box = g.slice(g.indexOf('id="app"')); assert.match(box, /The race plan or our app\?/); assert.match(box, /You pay \$39 once/); assert.match(box, /class="[^"]*\bios\b[^"]*"[^>]*><a class="btn ghost" data-ax-app="bear-100"/); assert.match(g, /\.android #app \.ios\{display:none\}/);
  const off = read((await build(shop(), { env: { PLAN_OFFER: "off" } })).out, "bear-100/index.html"); assert.match(off, /Build your Bear 100 training plan in the 100 Mile Coach app/); assert.match(off, /\.android #app\{display:none\}/);
});
test("before paying: the store that sells it is named, and the app bonus says that it renews", async () => {
  const LINK = "https://shop.example/functions/v1/races-engine?route=checkout&tier=", with_ = (link) => { const f = shop(KIT); f.offers.plan = { ...f.offers.plan, link: link + "plan", app_bonus: "3 months of the app free" }; f.offers.kit.link = link + "kit"; return f; };
  const g = (s, p = "bear-100/index.html") => { assert.equal(s.code, 0, s.log); return read(s.out, p); }, data = (h) => JSON.parse(h.match(/id="yp-data">([\s\S]*?)<\/script>/)[1]), NAMED = /sold through our store, Pocket Props\. That name may appear/, RENEWS = /if you turn it on, the app renews at its normal yearly price after 3 months unless you cancel/;
  const on = await build(with_(LINK)), h = g(on); assert.match(data(h).seller, NAMED); assert.match(data(h).bonus, RENEWS); assert.match(words(h.slice(h.indexOf('id="kit"'))), NAMED); assert.match(words(g(on, "legal/index.html")), NAMED); assert.match(words(h.slice(h.indexOf('id="app"'))), /Want both\? The race plan comes with 3 months of the app free\. It is up to you: if you turn it on/);
  const js = (f) => readFileSync(new URL("../assets/" + f, import.meta.url), "utf8"); assert.match(js("plan.js"), /After 3 months it renews at the normal yearly price unless you cancel/, "the buyer's page says the same"); assert.match(js("planoffer.js"), /esc\(D\.seller\)/);
  const old = g(await build(with_(LINK), { env: { PLAN_OFFER: "off" } })); assert.match(words(old), NAMED); assert.match(words(old), RENEWS); assert.doesNotMatch(old, /Delivered instantly/);
  const other = await build(with_("https://buy.example/")), o = g(other); assert.equal(data(o).seller, ""); assert.doesNotMatch(words(o), /Pocket Props/); assert.doesNotMatch(words(g(other, "legal/index.html")), /Pocket Props/);
  assert.equal(data(g(await build(shop()))).bonus, "", "no codes left, no bonus");
});
test("a race too near for any plan offers the kit near the top; further out the plan card comes first and names the kit", async () => {
  const top = (s, slug = "bear-100") => { assert.equal(s.code, 0, s.log); const g = read(s.out, `${slug}/index.html`); return g.slice(0, g.indexOf("The course</h2>")); }, day = bear(crowd()).edition_date, before = (n) => ({ env: { BUILD_TIME: new Date(Date.parse(day + "T12:00:00Z") - n * 864e5).toISOString() } });
  for (const n of [3, 20, 45]) { const t = top(await build(shop(KIT), before(n))); assert.match(t, /id="kit-card"[\s\S]*href="#kit"/, `${n} days`); assert.match(t, /\$19, ready a few minutes after you pay/); assert.doesNotMatch(t, /yp-card/, "nobody can buy a plan now"); }
  const far = top(await build(shop(KIT), before(120))); assert.match(far, /id="yp-card"[\s\S]*Already entered and trained\? <a href="#kit"[^>]*>See the Race Day Kit, \$19/); assert.doesNotMatch(far, /kit-card/);
  const none = shop(KIT); none.offers.kit = null; assert.doesNotMatch(top(await build(none, before(45))), /kit-card|#kit"/, "no kit on sale, nothing to point at");
});
test("the kit offer shows two drop bag lines open and every written part inside, without an amount to drink", async () => {
  const kit = { race: "Made-up 50", kit: { pacing: ["Walk."], fueling: ["Eat 100 calories, washed down with a cup of water."], drop_bags: ["Creek: socks.", "Lake: headlamp.", "Barn: jacket."], gear: ["Vest sized for 450-800 ml per hour."], crew: ["Hand over a full 500 ml bottle at every stop."], night: ["Spare batteries."] } };
  const g = read((await build(shop(kit))).out, "bear-100/index.html"), box = g.slice(g.indexOf('id="kit"'), g.indexOf("Race-day tips")), open = box.slice(0, box.indexOf("<details>"));
  assert.match(open, /Creek: socks[\s\S]*Lake: headlamp/); assert.doesNotMatch(open, /Barn/); for (const h of ["Pacing", "Fueling and hydration", "Drop bags", "Gear", "Crew", "Running at night"]) assert.ok(box.includes(`<h4>${h}</h4>`), h);
  assert.match(box, /Vest, big enough to reach the next aid station/); assert.doesNotMatch(box, /\d ?ml|cup of water/); assert.match(box, /The calculator on this page is free/);
});
test("a buyer is sent to the help form, which reaches us, and never only to the mailbox", async () => {
  const s = await build(shop(KIT)); for (const f of ["assets/plan.js", "assets/planoffer.js"]) assert.doesNotMatch(read(s.out, f), /support@|email us/, f);
  const topics = [...read(s.out, "help/index.html").matchAll(/<option value="(\w+)"/g)].map((m) => m[1]); for (const f of ["assets/plan.js", "assets/planoffer.js"]) for (const m of read(s.out, f).matchAll(/topic=(\w+)|help\("(\w+)"/g)) assert.ok(topics.includes(m[1] || m[2]), m[0]);
});
