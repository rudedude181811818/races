// The last check before publishing: no page lost, no race day moved without a reason, no price changed, no dead link. See sitecheck.mjs.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { namesDay, movedDates, changedPrices, lostPages, deadLinks, raceDay, prices, allowList, problems, pageFaults, MAX_PAGE } from "../sitecheck.mjs";
import { fixture } from "./fixtures/export.mjs";
import { build, files } from "./helpers.mjs";

const SCRIPT = fileURLToPath(new URL("../sitecheck.mjs", import.meta.url)), ids = (l) => l.map((p) => p.id);
const tmp = [], dir = () => { const d = mkdtempSync(join(tmpdir(), "check-")); tmp.push(d); return d; };
process.on("exit", () => { for (const d of tmp) rmSync(d, { recursive: true, force: true }); });

test("a date note is a reason only when it names the new day", () => {
  for (const s of ["The page lists Saturday, August 21, 2027.", "Moved to Aug. 21", "21 August 2027", "Sat 21st Aug 2027", "2027-08-21", "Sept 1 or August 21, 2027"]) assert.ok(namesDay(s, "2027-08-21"), s);
  for (const s of ["", null, "August 20, 2027", "August 21, 2026", "August 211", "121 August", "May 21, 2027", "The date moved."]) assert.ok(!namesDay(s, "2027-08-21"), String(s));
  assert.ok(namesDay("May 8, 2027", "2027-05-08")); assert.ok(!namesDay("May 18, 2027", "2027-05-08")); assert.ok(!namesDay("8 Mayor", "2027-05-08")); assert.ok(!namesDay("x", null));
});
const day = (date, o = {}) => ({ races: [{ slug: "a", date, expected: false, date_named: false, ...o }] });
test("race days: moved, gone and un-confirmed are stopped; a named day, a confirmed day and a new race are fine", () => {
  const was = day("2027-08-20");
  assert.match(movedDates(was, day("2027-08-21"))[0].why, /moved from 2027-08-20 to 2027-08-21/);
  assert.match(movedDates(was, day(null))[0].why, /is gone/);
  assert.match(movedDates(was, day("2027-08-20", { expected: true }))[0].why, /only expected/);
  assert.deepEqual(movedDates(was, day("2027-08-21", { date_named: true })), []);
  assert.deepEqual(movedDates(was, was), []);
  assert.deepEqual(movedDates(day("2027-08-20", { expected: true }), was), [], "expected became confirmed");
  assert.deepEqual(movedDates(day(null), was), [], "a first date");
  assert.deepEqual(movedDates({ races: [{ slug: "a" }] }, was), [], "a manifest from before this check");
  assert.deepEqual(movedDates(null, was), []);
});
test("prices: any change of price or buy link, and a lost offer, is stopped; a new offer is fine", () => {
  const p = (price, link = "https://buy.example/1") => ({ prices: { plan: { price, link } } });
  assert.match(changedPrices(p("$39"), p("$29"))[0].why, /\$39 on the live site and \$29/);
  assert.match(changedPrices(p("$39"), p("$39", "https://buy.example/2"))[0].why, /buy link/);
  assert.match(changedPrices(p("$39"), { prices: {} })[0].why, /doesn't sell it/);
  assert.deepEqual(changedPrices(p("$39"), { prices: { ...p("$39").prices, kit: { price: "$19", link: "x" } } }), []);
  assert.deepEqual(changedPrices({}, p("$39")), []);
  assert.deepEqual(prices({ plan: { link: "l", price: "$39", app_bonus: "x" }, kit: { price: "$19" } }), { plan: { price: "$39", link: "l" } }, "no link, not for sale");
});
test("pages: every address stays, files that are not pages may go", () => {
  assert.deepEqual(ids(lostPages(["a/index.html", "a.html", "b/index.html", "index.html", "old-key.txt", "pins/a.png"], ["a/index.html", "a.html", "index.html"])), ["page:b/"]);
});
const links = (site) => ids(deadLinks(Object.keys(site), (f) => site[f]));
test("links: our own pages, files and anchors", () => {
  const site = { "index.html": '<a href="/races/a/">a</a><a href="https://100milesupply.com/races/a/#top-part">b</a><a href="a/">rel</a><img src="/races/pins/a.png"><a href="#here"></a><p id="here">', "a/index.html": '<h2 id="top-part">x</h2><a href="/races">home</a><a href="../">up</a><a href="/races/f.csv?v=1">f</a>', "pins/a.svg": "", "f.csv": "" };
  assert.deepEqual(links(site), []);
  const bad = (html) => links({ ...site, "b/index.html": html });
  assert.deepEqual(bad('<a href="/races/gone/">'), ["link:/races/gone/"]);
  assert.deepEqual(bad('<a href="../gone/?utm_source=x#y">'), ["link:/races/gone/"]);
  assert.deepEqual(bad('<a href="/races/a/#nope">'), ["link:/races/a/#nope"]);
  assert.deepEqual(bad('<img src="/races/pins/b.png">'), ["link:/races/pins/b.png"]);
  assert.deepEqual(bad('<form action="/races/gone.html">'), ["link:/races/gone.html"]);
  for (const fine of ['<a href="https://other.example/races/gone/">', '<a href="/products/hat/">', '<a href="mailto:a@b.c">', '<script>x=\'<a href="/races/gone/">\'</script>', '<!-- <a href="/races/gone/"> -->', '<a href="/races/a/?x=1&amp;y=2#top-part">', '<a href="/races/a/#top">']) assert.deepEqual(bad(fine), [], fine);
});
// ---------- faults on single pages ----------
const OWNER = "google2b041eb891db77ca.html";
const page = (title, body = "") => `<title>${title}</title><script src="t.js" defer data-aimax-track></script><body>${body}`;
const SOUND = { [OWNER]: `google-site-verification: ${OWNER}`, "sitemap.xml": "<loc>https://100milesupply.com/races/</loc><loc>https://100milesupply.com/races/a/</loc>" };
const faults = (site) => ids(pageFaults(Object.keys(site), (f) => site[f]));
test("faults: a sound site has none, and each fault is named with its page", () => {
  const site = { ...SOUND, "index.html": page("Home"), "a/index.html": page("A") };
  assert.deepEqual(faults(site), []);
  const a = (html) => faults({ ...site, "a/index.html": html });
  for (const junk of ["Cutoff: undefined", "NaN miles", "${race.name}", "{{name}}", "[object Object]", "Invalid Date", '<img alt="undefined">']) assert.deepEqual(a(page("A", junk)), ["fault:a/:text"], junk);
  for (const fine of ["<script>if (x === undefined || isNaN(NaN)) y(`${z}`)</script>", "<style>a{b:c}</style>", "<!-- undefined -->", "Nancy ran undefinedly"]) assert.deepEqual(a(page("A", fine)), [], fine);
  assert.deepEqual(a(page("Home")), ["fault:a/:title"], "a repeated title");
  assert.deepEqual(a(page(" ")), ["fault:a/:title"], "an empty title");
  assert.deepEqual(a("<title>A</title>"), ["fault:a/:counter"]);
  assert.deepEqual(a(page("A", "x".repeat(MAX_PAGE))), ["fault:a/:size"]);
  const ld = (json) => a(page("A", `<script type="application/ld+json">${json}</script>`));
  assert.deepEqual(ld('{"name":"A"}'), []);
  for (const json of ['{"name":"A",}', '{"name":undefined}', '{"startDate":"undefined"}', ""]) assert.deepEqual(ld(json), ["fault:a/:json-ld"], json);
});
test("faults: sitemap, Google's file, and pages that are bare on purpose", () => {
  const site = { ...SOUND, "index.html": page("Home"), "a/index.html": page("A") }, without = (k) => Object.fromEntries(Object.entries(site).filter(([f]) => f !== k));
  assert.deepEqual(faults({ ...site, "b/index.html": page("B") }), ["fault:b/:sitemap"]);
  assert.deepEqual(faults({ ...site, "b/index.html": page("B", '<meta name="robots" content="noindex">') }), []);
  assert.deepEqual(faults({ ...site, "b.html": '<meta http-equiv="refresh" content="0;url=/races/b/">', "embed/x.html": "<table></table>" }), []);
  assert.deepEqual(faults(without(OWNER)), [`fault:${OWNER}:missing`]);
  assert.deepEqual(faults({ ...site, [OWNER]: "" }), [`fault:${OWNER}:missing`]);
  assert.deepEqual(faults(without("sitemap.xml")), ["fault:sitemap.xml:empty"]);
});
test("allowed by hand: exactly the named change", () => {
  const run = (allow, smaller) => ids(problems({ liveFiles: ["x/index.html", "y/index.html"], live: { ...day("2027-08-20"), prices: { plan: { price: "$39", link: "l" } } }, files: ["index.html", ...Object.keys(SOUND)], manifest: { ...day("2027-08-21"), prices: { plan: { price: "$29", link: "l" } } }, read: (f) => SOUND[f] ?? page("Home", '<a href="/races/gone/">'), allow: allowList(allow), smaller }));
  assert.deepEqual(run(""), ["page:x/", "page:y/", "date:a", "price:plan", "link:/races/gone/"]);
  assert.deepEqual(run("page:x date:a,  price:plan\nlink:/races/gone/"), ["page:y/"]);
  assert.deepEqual(run("", true), ["date:a", "price:plan", "link:/races/gone/"], "allow_smaller is for pages only");
  assert.deepEqual(run("all date"), run(""), "no word opens everything");
});

// ---------- the real build, twice, and the script the workflow runs ----------
const sell = (d) => { d.offers = { plan: { link: "https://buy.example/plan", price: "$39" }, kit: { link: "https://buy.example/kit", price: "$19" } }; return d; };
let live;
before(async () => { const r = await build(sell(fixture())); assert.equal(r.code, 0, r.log); stubs(live = r.out); tmp.push(join(r.out, "..")); });
// The hand-written guides link to real races that the made-up export doesn't have: give those an empty page, in both builds.
const stubs = (out) => { for (const { id } of deadLinks([...files(out)], (f) => readFileSync(join(out, f), "utf8"))) { const p = id.match(/^link:\/races\/([a-z\d-]+)\/$/)?.[1]; if (p && !madeUp.has(p)) { mkdirSync(join(out, p), { recursive: true }); writeFileSync(join(out, p, "index.html"), '<meta http-equiv="refresh" content="0;url=/races/">'); } } };
const madeUp = new Set(fixture().races.map((r) => r.slug));
/** Checks a new build against the live one. change edits the data, after edits the finished folder. */
async function check(change = () => {}, { env = {}, after = () => {}, time } = {}) {
  const d = sell(fixture()); change(d);
  const r = await build(d, time ? { env: { BUILD_TIME: time } } : {}); assert.equal(r.code, 0, r.log); tmp.push(join(r.out, ".."));
  stubs(r.out); after(r.out);
  const list = join(dir(), "files"); writeFileSync(list, [...files(live)].join("\0") + "\0");
  const s = spawnSync(process.execPath, [SCRIPT], { encoding: "utf8", env: { PATH: process.env.PATH, OUT: r.out, LAST_MANIFEST: join(live, "manifest.json"), LAST_FILES: list, ...env } });
  return { code: s.status, log: s.stdout + s.stderr };
}
const bear = (d) => d.races.find((r) => r.slug === "bear-100");
test("build: the same data passes, also a year later when pages turn into redirects", async () => {
  for (const time of [undefined, "2027-01-04T18:00:00Z", "2027-12-22T18:00:00Z"]) { const r = await check(undefined, { time }); assert.equal(r.code, 0, `${time}: ${r.log}`); assert.match(r.log, /Site check passed/); }
});
test("build: a moved day stops it, and a date note or a name in allow lets it through", async () => {
  const move = (d) => { bear(d).edition_date = "2027-08-27"; };
  const no = await check(move); assert.equal(no.code, 1); assert.match(no.log, /::error::date:bear-100: .*2027-08-20 to 2027-08-27/); assert.match(no.log, /with allow: date:bear-100/);
  assert.equal((await check((d) => { move(d); bear(d).facts.date_note = "The race page now lists Friday, August 27, 2027."; })).code, 0);
  assert.equal((await check(move, { env: { ALLOW: "date:bear-100" } })).code, 0);
  assert.equal((await check(move, { env: { ALLOW: "date:other-100" } })).code, 1);
});
test("build: a price change, a lost race and a dead link each stop it", async () => {
  const price = await check((d) => { d.offers.plan.price = "$29"; }); assert.equal(price.code, 1); assert.match(price.log, /price:plan/);
  const race = await check((d) => { d.races = d.races.filter((r) => r.slug !== "bear-100"); }); assert.equal(race.code, 1); assert.match(race.log, /page:bear-100\//);
  const link = await check(undefined, { after: (out) => appendFileSync(join(out, "index.html"), '<a href="/races/gone/">x</a>') }); assert.equal(link.code, 1); assert.match(link.log, /link:\/races\/gone\//);
});
test("build: a planted fault on one page stops it, and its name in allow lets it through", async () => {
  const plant = { after: (out) => appendFileSync(join(out, "bear-100/index.html"), "<p>Cutoff: undefined hours</p>") };
  const no = await check(undefined, plant); assert.equal(no.code, 1); assert.match(no.log, /::error::fault:bear-100\/:text: the page shows "undefined".*Cutoff: undefined hours/);
  assert.equal((await check(undefined, { ...plant, env: { ALLOW: "fault:bear-100/:text" } })).code, 0);
});
test("build: unknown live site stops it, a first publish and an older manifest don't", async () => {
  for (const env of [{ LAST_FILES: "" }, { LAST_FILES: "/nowhere" }, { LAST_MANIFEST: "/nowhere" }, { LAST_FILES: "/dev/null" }]) { const r = await check(undefined, { env }); assert.equal(r.code, 1, JSON.stringify(env)); assert.match(r.log, /Not publishing/); }
  assert.equal((await check(undefined, { env: { LAST_FILES: "", LAST_MANIFEST: "none" } })).code, 0);
  const old = join(dir(), "m.json"), m = JSON.parse(readFileSync(join(live, "manifest.json"))); delete m.prices; for (const r of m.races) { delete r.date; delete r.expected; delete r.date_named; } writeFileSync(old, JSON.stringify(m));
  const r = await check((d) => { d.offers.plan.price = "$29"; }, { env: { LAST_MANIFEST: old } }); assert.equal(r.code, 0, r.log); assert.match(r.log, /compared from the next build on/);
});
test("manifest: what the next build compares with", () => {
  const m = JSON.parse(readFileSync(join(live, "manifest.json"))), b = m.races.find((r) => r.slug === "bear-100");
  assert.deepEqual({ date: b.date, expected: b.expected, date_named: b.date_named }, raceDay(bear(fixture())));
  assert.equal(m.prices.plan.price, "$39");
});
test("workflow: checked after the build and before anything is published, with the live page list and the names given by hand", () => {
  const y = readFileSync(new URL("../.github/workflows/build.yml", import.meta.url), "utf8"), at = (s) => { const i = y.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at("node build.mjs") < at("run: node sitecheck.mjs") && at("run: node sitecheck.mjs") < at("name: Publish to gh-pages"));
  at("LAST_FILES: ${{ steps.last.outputs.files }}"); at("ls-tree -r -z --name-only HEAD"); at("ALLOW: ${{ inputs.allow }}");
  assert.doesNotMatch(y.replace(/^\s+env:\n(\s+[A-Z_]+: .*\n)+/gm, ""), /\$\{\{ inputs\.allow \}\}/, "the typed text only travels as an environment value, never inside a shell line");
});
