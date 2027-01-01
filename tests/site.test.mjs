// Builds the whole site from made-up races (tests/fixtures/export.mjs) and checks the pages. No network: see offline.mjs.
// Three sites: the eight races, the same races copied so every hub page has enough of them, and the eight races a year later
// (all run, nothing left to enter). The checks that hold for any site run on all three.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build, files, read, words, unesc } from "./helpers.mjs";
import { fixture, crowd, INDEXNOW_KEY } from "./fixtures/export.mjs";
import { PICS } from "../sharepics.mjs";
import { CHART_PICS } from "../aidpics.mjs";
import { isSelfTalk, hasFieldName, cleanNote, sourceNote } from "../racetext.mjs";

const SITE = "https://100milesupply.com/races";
const LIVE = new Set(JSON.parse(readFileSync(new URL("./fixtures/live-slugs.json", import.meta.url), "utf8")));
const sites = {};
async function make(data, env) {
  const r = await build(data, { env });
  assert.equal(r.code, 0, r.log);
  assert.match(r.log, new RegExp(`built ${data.races.length} race pages`));
  const all = files(r.out), html = [...all].filter((f) => f.endsWith(".html") && !f.startsWith("google")).map((f) => [f, read(r.out, f)]);
  const stubs = new Map(html.filter(([, s]) => s.includes('http-equiv="refresh"'))), pages = new Map(html.filter(([f]) => !stubs.has(f)));
  assert.ok(pages.size > 60, `only ${pages.size} pages`);
  return { out: r.out, all, stubs, pages };
}
let out, all, pages, stubs;
before(async () => {
  [sites["eight races"], sites["every hub"], sites["a year later"]] = await Promise.all([make(fixture()), make(crowd()), make(fixture(), { BUILD_TIME: "2027-12-22T18:00:00Z" })]);
  ({ out, all, pages, stubs } = sites["eight races"]);
});
/** A check that must hold for any set of races. */
const everySite = (name, check) => { for (const which of ["eight races", "every hub", "a year later"]) test(`${name} (${which})`, () => check(sites[which])); };
const guide = (slug) => pages.get(`${slug}/index.html`);
const none = (list, what) => assert.deepEqual([...new Set(list)], [], what);
const stat = (html, label) => unesc(html.match(new RegExp(`<small>${label}</small><b>(.*?)</b>`))?.[1] || "") || null;
const aidTable = (html) => [...(html.match(/<th>Aid station<\/th>[\s\S]*?<\/table>/)?.[0] || "").matchAll(/<tr><td>(.*?)<\/td><td class="n">([\d.]+)<\/td>/g)].map((m) => [unesc(m[1]), Number(m[2])]);
const crewLink = (html) => unesc(html.match(/<p class="note noprint"><b>Crewing or pacing [\s\S]*?<\/p>/)?.[0] || "");

test("every kind of page was built", () => {
  for (const f of ["index.html", "404.html", "sitemap.xml", "robots.txt", "manifest.json", `${INDEXNOW_KEY}.txt`, "assets/site.css", "soon-50k/entry-opens.ics", "podcast/feed.xml", "pins/_races.svg"]) assert.ok(all.has(f), f);
  for (const d of ["registration-2027", "first-100-mile-races", "first-50-mile-races", "100-mile-races-still-open-2027", "missed-utmb-lottery-2027",
    "ultramarathon-calendar-2027", "ultramarathons-august-2027", "share-your-race", "guides", "podcast", "legal", "plan", "distance/100-mile", "state/ut"]) assert.ok(pages.has(`${d}/index.html`), d);
  for (const d of ["first-50k-races", "western-states-qualifiers", "hardrock-100-qualifiers", "distance/50k", "distance/50-mile"]) {
    assert.ok(sites["every hub"].pages.has(`${d}/index.html`), d);
    assert.ok(stubs.has(`${d}/index.html`) && stubs.has(`${d}.html`), `${d}: too few races, so the address redirects`);
  }
  assert.ok(sites["a year later"].stubs.has("100-mile-races-still-open-2027/index.html"));
  for (const { slug } of fixture().races) { assert.ok(guide(slug), slug); assert.ok(all.has(`${slug}.html`), `${slug} without the slash`); assert.ok(all.has(`pins/${slug}.svg`), `${slug} pin`); }
});

// ---------- finish rates ----------
test("a guide with a finish rate links the finish-rate page, and only a real starter count is called starters", () => {
  const g = (slug) => sites["every hub"].pages.get(`${slug}/index.html`), ws = g("western-states-100"), cc = g("cascade-crest-100");
  assert.equal(stat(ws, "Starters in 2026"), "370"); assert.equal(stat(ws, "Field size"), null);
  assert.equal(stat(cc, "Field size"), "180"); assert.equal(stat(cc, "Starters in 2026"), null);
  assert.match(ws, /href="\/races\/100-mile-race-finish-rates\/">Compare this finish rate with 12 other/);
  assert.match(cc, /finish rates of 13 US 100-mile races/);
  assert.doesNotMatch(g("bear-100"), /finish-rates\/">Compare/, "no rate, no link");
  assert.match(pages.get("index.html"), /How many finish a 100\?/);
});

// ---------- finish row ----------
test("the finish is not counted as an aid station", () => {
  const bear = guide("bear-100");
  assert.equal(stat(bear, "Aid stations"), "4", "stored count of 5 included the finish");
  assert.match(bear, /at all 4 aid stations for three finish goals, with your buffer on each of the 3 cutoffs/);
  assert.deepEqual(aidTable(bear).at(-1), ["Finish", 100]);
  for (const { slug } of fixture().races) {
    const s = guide(slug), rows = aidTable(s), n = Number(s.match(/at all (\d+) aid station/)?.[1] || 0);
    assert.equal(rows.filter(([name, mile]) => /^finish\b/i.test(name) || mile >= 99.4).length <= 1, true, `${slug}: one finish row`);
    if (n) assert.ok(n < rows.length, `${slug}: promises ${n} stations, the table has ${rows.length} rows with the finish`);
    if (rows.length && stat(s, "Aid stations")) assert.ok(Number(stat(s, "Aid stations")) < rows.length, `${slug} stat`);
  }
});
test("a finish listed just short of the distance, under its own name, is still the finish", () => {
  const s = guide("estimated-100k");
  assert.deepEqual(aidTable(s).map(([n]) => n), ["Mill", "Gap", "Village Finish"], "no second finish row");
  assert.equal(stat(s, "Aid stations"), "2");
  assert.match(s, /at both aid stations/);
});
test("a missing finish row is added, and a 'no aid' checkpoint is not an aid station", () => {
  const s = guide("full-50");
  assert.deepEqual(aidTable(s).at(-1), ["Finish", 50]);
  assert.match(s, /at all 3 aid stations/);
  assert.match(s, /Longest stretch without aid: 20 mi, arriving at Dam/);
});
test("a lap race counts its stations once and its stops on every lap", () => {
  const s = guide("lap-test-100");
  assert.equal(stat(s, "Aid stations"), "2");
  assert.match(s, /at all 7 aid station stops/); // 4 x Far Side + 3 passes of Start/Finish; not the start, not the finish
  assert.equal(aidTable(s).length, 9);
});

test("crew sheet links stay on this site and name the race by its guide address, without a typed copy or utm tags", () => {
  for (const [which, { pages }] of Object.entries(sites)) for (const [f, html] of pages) for (const [, l] of html.matchAll(/<a\b[^>]*href="([^"]*\/crew-sheet\/[^"]*)"/g)) {
    const m = l.match(/^\/races\/crew-sheet\/(?:\?race=([a-z0-9-]+))?$/); assert.ok(m, `${which} ${f}: ${l}`); if (m[1] && !f.startsWith("guides/")) assert.ok(pages.has(`${m[1]}/index.html`), `${f}: ${m[1]} is a guide`);
  }
  assert.match(crewLink(guide("bear-100")), /crew-sheet\/\?race=bear-100">.*arrival time at each aid station/);
  assert.match(crewLink(guide("no-list-100")), /crew-sheet\/\?race=no-list-100">.*type in the aid stations/);
  assert.match(pages.get("bear-100/crew-card/index.html"), /crew-sheet\/\?race=bear-100">Send it to your crew's phones/);
  assert.match(pages.get("first-100-mile-races/index.html"), /href="\/races\/crew-sheet\/">Make a free crew sheet/);
});

// ---------- the other fixture races ----------
test("no aid list: no table, no chart, no promise of a pace chart", () => {
  const s = guide("no-list-100");
  assert.equal(aidTable(s).length, 0);
  assert.doesNotMatch(s, /class="gapchart"|pace chart by email|Email me the pace chart/);
  assert.match(s, /Email me|Send me the race emails/);
  assert.match(s, /We could not confirm the race(&#39;|')s full aid station list/, "a cleaned note never makes a partial list look complete");
  const v = guide("vermont-100");
  assert.doesNotMatch(v, /<th class="n">Gap<\/th>|class="gapchart"/, "partial list: no gaps");
  assert.match(v, /the 2 published checkpoints and the finish/);
});
test("estimated date: said on the guide and hubs, never sent out as a fact", () => {
  const s = guide("estimated-100k");
  assert.match(s, /Expected August 7, 2027 \(date not yet announced\)/);
  assert.doesNotMatch(s, /SportsEvent|counted back from the August 7/);
  assert.match(guide("bear-100"), /"@type":"SportsEvent"/);
  assert.match(pages.get("registration-2027/index.html"), /~August 7, 2027 \(expected\)/);
  assert.match(pages.get("ultramarathons-august-2027/index.html"), /<b>Aug 7<\/b> <small>expected/);
});
test("full race and closed lottery: in the right table on every hub, never offered as open", () => {
  const section = (id) => pages.get("registration-2027/index.html").match(new RegExp(`<h2 id="${id}">[\\s\\S]*?</table>`))?.[0] || "";
  const row = (slug) => ["lottery", "opened", "notyet", "open", "full", "closed"].filter((id) => section(id).includes(`"/races/${slug}/"`)).join();
  assert.deepEqual(["full-50", "vermont-100", "bear-100", "soon-50k", "no-list-100"].map(row), ["full", "closed", "open", "notyet", "notyet"]);
  assert.match(guide("full-50"), /data-status="full"/);
  assert.match(guide("vermont-100"), /data-status="closed"[\s\S]{0,80}The lottery closed Dec 15, 2026/);
  const open = pages.get("100-mile-races-still-open-2027/index.html");
  assert.match(open, /"\/races\/bear-100\/"/); assert.doesNotMatch(open, /"\/races\/vermont-100\/"/);
  assert.doesNotMatch(pages.get("ultramarathons-august-2027/index.html").match(/<h2 id="open">[\s\S]*?<h2/)[0], /full-50|vermont-100/);
});
test("entry that opens later: reminder and a calendar file; no calendar file for the rest", () => {
  assert.match(guide("soon-50k"), /Registration opens January 15, 2027\.[\s\S]*entry-opens\.ics/);
  assert.match(read(out, "soon-50k/entry-opens.ics"), /DTSTART:20270115T150000Z/);
  none([...all].filter((f) => f.endsWith(".ics") && !f.startsWith("soon-50k/")));
});

// ---------- wording ----------
everySite("no research notes, field names or broken values on any page", ({ pages }) => {
  const bad = [];
  for (const [f, s] of pages) {
    const t = words(s), head = [...s.matchAll(/<(?:title>|meta [^>]*content=")([^<"]*)/g)].map((m) => m[1]).join(" ");
    for (const x of [t, head]) {
      if (!f.startsWith("guides/") && !f.startsWith("podcast/") && isSelfTalk(x)) bad.push(`${f}: self-talk`); // hand-written pages may say "I checked"
      for (const m of x.matchAll(/\bundefined\b|\bNaN\b|\[object \w+|\bnull\b|\$\{|\{\{|\bInvalid Date\b|\bTODO\b|\blorem ipsum\b/g)) bad.push(`${f}: ${m[0]} in "${x.slice(Math.max(0, m.index - 40), m.index + 40)}"`);
    }
  }
  for (const { slug } of fixture().races) if (hasFieldName(words(pages.get(`${slug}/index.html`)))) bad.push(`${slug}: ${words(pages.get(`${slug}/index.html`)).match(/.{30}[a-z]_[a-z].{30}/)?.[0]}`);
  none(bad);
});
test("leaked notes are dropped, the facts next to them stay", () => {
  const t = words(guide("no-list-100"));
  assert.match(t, /Date: August 14, 2027 is on the race calendar\./);
  assert.match(t, /name, race date, date status, date details, start time, time limit, distance,?…/);
  assert.doesNotMatch(t, /Your note|I did not|I could not|left empty|Not in any source|2028/);
  assert.match(words(pages.get("registration-2027/index.html")), /The race says entry opens in spring\./);
});
test("text cleaner: good sentences are left alone", () => {
  for (const s of ["Can I get a refund if I cannot run?", "The race did not find a new date.", "Aid at mile 7.5. Cutoff 5:00 p.m. at St. Mary's.", "See race.org/a_b for more.", "Runners who asked for a deferral got one.", "Email race_director@trail.org or follow @trail_race and #trail_run.", "Download entry_form.pdf or see run_signup.com first.",
    "The instructions ask runners to park at the school.", "Use the email you provided for entry.", "A waiver left blank is refused.", "Entries with fields left blank are not accepted.",
    "Use code trail_ten for 10% off.", "Follow bear_hundred on Instagram.", "Our Instagram is bear_hundred.", "", null, undefined]) assert.equal(cleanNote(s), s);
  assert.equal(cleanNote("Race day is Oct 2. I found no start time. Cutoff is 7.5 hours."), "Race day is Oct 2. Cutoff is 7.5 hours.");
  assert.equal(cleanNote("As your prompt asked, here is the date."), "");
  assert.equal(sourceNote("elevation_gain_ft (7,503), lat, lon"), "elevation gain (7,503), start location");
  assert.equal(sourceNote("Aid chart from the 2026 runner guide, with every station, its mile and its cutoff (Saturday and Sunday)"), "Aid chart from the 2026 runner guide, with every station, its mile and its…");
  for (const s of [null, "", "aid_stations left as [] because the chart is an image"]) assert.equal(sourceNote(s), "");
});

test("text cleaner: a dropped sentence goes as a whole, and the sentences around it stay", () => {
  assert.equal(cleanNote("I could not find the cutoff for St. Mary's aid station. Crew may meet at Dam."), "Crew may meet at Dam.");
  assert.equal(cleanNote("I did not find the cutoff at mi. 45.5 vs. Dr. Smith's list. Bring a light."), "Bring a light.");
  assert.equal(cleanNote("Start is on Main St. I could not find parking."), "Start is on Main St.");
  assert.equal(cleanNote("Aid at 45 mi. I found no more."), "Aid at 45 mi.");
  assert.equal(cleanNote("The bus leaves at 5 a.m. from town. I found it late."), "The bus leaves at 5 a.m. from town.");
  assert.equal(cleanNote("Cutoff is 30 hours (I assumed the same limit)."), "Cutoff is 30 hours.");
  assert.equal(cleanNote("See the page start_time."), "See the page start time.");
});
test("text cleaner: a doubt about a fact stays, in the site's words", () => {
  assert.equal(cleanNote("Cutoff is 30 hours (I could not confirm the 2027 number)."), "Cutoff is 30 hours (we could not confirm the 2027 number).");
  assert.equal(cleanNote("Race day is Oct 2. I was not able to verify the start time."), "Race day is Oct 2. We could not confirm the start time.");
});
test("gear: 'I could not find a list' never becomes 'the race has no list'", async () => {
  const f = fixture(), [a, b, c] = f.races;
  a.facts.gear = { none_note: "I could not find a required gear list for 2027." }; b.facts.gear = { required: [] }; c.facts.gear = { none_note: "No required gear in 2027." };
  const r = await build(f), t = (x) => words(read(r.out, `${x.slug}/index.html`));
  assert.match(t(a), /We could not confirm a required gear list/); assert.doesNotMatch(t(a), /does not publish a mandatory gear list|I could not/);
  assert.match(t(b), /does not publish a mandatory gear list/); assert.match(t(c), /No required gear in 2027\./);
});

// ---------- links ----------
const SHOP = new Set(["/returns/", "/products/tech-tee/", "/products/tech-long-sleeve/", "/products/first-100-tee/", "/products/1000-mile-poster/", "/products/first-100-miles-poster/", "/img/first-100-tee-1.jpg", "/img/1000-mile-poster-2.jpg",
  ...["1000-mile-tracker-2027-mountain-trail.pdf", "1000-mile-tracker-2027-mountain-trail.webp", "1000-mile-tracker-2027-mountain-trail-small.webp", ...["500-mile", "1500-mile", "2027-mile", "500-km", "1000-km", "1500-km", "2027-km"].map((g) => `${g}-tracker-2027-mountain-trail.pdf`), "500-mile-tracker-2027-mountain-trail.webp", "2027-mile-tracker-2027-mountain-trail.webp", "100-mile-tracker-mountain-trail.pdf", "100-mile-tracker-mountain-trail.webp"].map((f) => `/img/charts/${f}`)]); // shop pages and pictures outside this repo, read live on Dec 23, 28 and 31 2026
everySite("internal links, images and #anchors all lead somewhere", ({ all, pages, stubs }) => {
  const bad = [], ids = new Map([...pages].map(([f, s]) => [f, new Set([...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
  const pngs = new Set([...all].filter((f) => /^pins\/.*\.svg$/.test(f)).map((f) => f.replace(/svg$/, "png"))); // the workflow turns every pin SVG into a PNG
  for (const [from, s] of [...pages, ...stubs]) {
    const found = [...s.matchAll(/\s(?:href|src|content)="([^"]*)"/g)].map((m) => unesc(m[1]).replace(/^0; url=/, "")), ld = [...s.matchAll(/"(?:url|item)":"([^"]+)"/g)].map((m) => m[1]);
    for (const u of [...found, ...ld]) {
      if (u === "") { if (/href=""/.test(s)) bad.push(`${from}: empty link`); continue; }
      const m = u.match(/^(?:https:\/\/100milesupply\.com)?\/races(\/[^?#]*)?(?:\?[^#]*)?(?:#(.*))?$/) || (u[0] === "#" ? [u, null, u.slice(1)] : null);
      if (!m) { if (u.startsWith("/") && u !== "/favicon.svg" && !SHOP.has(u.split("?")[0])) bad.push(`${from}: ${u} is outside /races`); continue; }
      const p = m[1] == null && u[0] === "#" ? from : m[1] == null ? bad.push(`${from}: ${u} needs a slash at the end`) && null : m[1].slice(1);
      if (p === null) continue;
      const file = p === "" || p.endsWith("/") ? `${p}index.html` : p;
      if (!all.has(file) && !pngs.has(file)) {
        // Hand-written guides, kits and podcast notes may link to a race that is live but not one of the eight made-up ones.
        const hand = from.startsWith("guides/") || from.startsWith("podcast/");
        if (!(hand && LIVE.has(p.replace(/\/$/, "")))) bad.push(`${from}: ${u} (new race? add its slug to tests/fixtures/live-slugs.json)`);
      } else if (m[2] && ids.has(file) && !ids.get(file).has(decodeURIComponent(m[2]))) bad.push(`${from}: no #${m[2]} on ${file}`);
    }
  }
  none(bad);
});
everySite("ids are used once per page", ({ pages }) => {
  const bad = [];
  for (const [f, s] of pages) { const l = [...s.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]); for (const x of l) if (l.indexOf(x) !== l.lastIndexOf(x)) bad.push(`${f}: ${x}`); }
  none(bad);
});

// ---------- head ----------
everySite("each page has one title, one description, one h1 and its own address", ({ pages }) => {
  const bad = [], seen = new Map();
  for (const [f, s] of pages) {
    const head = s.slice(0, s.indexOf("</head>")), one = (re, what) => { const l = [...s.replace(/<svg[\s\S]*?<\/svg>/g, "").matchAll(re)]; /* chart bars have tooltips in <title> too */ if (l.length !== 1 || !l[0][1].trim()) bad.push(`${f}: ${l.length} ${what}`); return unesc(l[0]?.[1] || ""); };
    const title = one(/<title>([^<]*)<\/title>/g, "titles"), desc = one(/<meta name="description" content="([^"]*)">/g, "descriptions"), canon = one(/<link rel="canonical" href="([^"]*)">/g, "canonicals");
    if ((s.match(/<h1[\s>]/g) || []).length !== 1) bad.push(`${f}: h1`);
    if (!head.includes("<title>") || !head.includes('name="description"')) bad.push(`${f}: title or description outside the head`);
    if (desc.length > 160) bad.push(`${f}: description of ${desc.length} characters`);
    if (f !== "404.html" && canon !== `${SITE}/${f.replace(/index\.html$/, "")}`) bad.push(`${f}: canonical ${canon}`);
    if (!s.includes('content="noindex"')) for (const x of [title, `desc ${desc}`]) { if (seen.has(x)) bad.push(`${f} and ${seen.get(x)}: same "${x}"`); seen.set(x, f); }
    for (const m of s.matchAll(/<script type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch (e) { bad.push(`${f}: broken JSON data, ${e.message}`); } }
  }
  none(bad);
});
test("race names with & < and quotes are escaped", () => {
  const s = guide("bare-marathon");
  assert.match(s, /<title>Bare &amp; Bold Marathon/);
  assert.match(s, /Official name: Bare &amp; Bold &quot;Marathon&quot; &lt;2027&gt;/);
  assert.match(s, /Date to be announced/);
});

// ---------- sitemap ----------
everySite("the sitemap lists every page search engines may show, once, and nothing else", ({ out, pages }) => {
  const locs = [...read(out, "sitemap.xml").matchAll(/<loc>([^<]+)<\/loc><lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>/g)].map((m) => m[1]);
  assert.equal(locs.length, new Set(locs).size, "listed twice");
  const want = [...pages].filter(([, s]) => !s.includes('content="noindex"')).map(([f]) => `${SITE}/${f.replace(/index\.html$/, "")}`);
  assert.deepEqual([...locs].sort(), want.sort());
  assert.deepEqual(JSON.parse(read(out, "manifest.json")).urls, locs);
  assert.match(read(out, "robots.txt"), new RegExp(`Sitemap: ${SITE}/sitemap.xml`));
});
everySite("the sitemap names the printable charts of two pages, and a guide's aid station picture only when the guide shows it", ({ out, pages }) => {
  const xml = read(out, "sitemap.xml"), line = (slug) => xml.split("\n").find((l) => l.includes(`<loc>${SITE}/${slug}/</loc>`)) || "";
  for (const [slug, pics] of Object.entries(CHART_PICS)) for (const src of pics) if (pages.has(`${slug}/index.html`)) assert.ok(line(slug).includes(`<image:loc>https://100milesupply.com${src}</image:loc>`), slug);
  for (const [f, s] of pages) assert.equal(s.includes('src="/img/aid/'), line(f.replace("/index.html", "")).includes("/img/aid/"), f);
});
everySite("five pages have a picture of their own, all others the race's or the site's, and Google may show it large", ({ pages }) => {
  const seen = new Set();
  for (const [f, s] of pages) {
    const robots = s.match(/<meta[^>]+name="robots"[^>]*>/gi) || [];
    if (s.includes("<main")) assert.equal(robots.length, 1, `${f}: ${robots.length} robots tags`);
    const own = PICS[f.replace("/index.html", "")], img = s.match(/<meta property="og:image" content="([^"]*)">/g) || [];
    if (own) { seen.add(own); assert.deepEqual(img, [`<meta property="og:image" content="https://100milesupply.com/img/${own}">`], f); assert.ok(s.includes(`<meta name="twitter:image" content="https://100milesupply.com/img/${own}">`), f); assert.equal((s.match(/og:image:width" content="1200"/g) || []).length, 1, f); assert.ok(!s.includes('og:image:height" content="1500"'), f); }
    else assert.ok(!/-share\.(?:jpg|png)">/.test(img.join("")), f);
  }
  assert.equal(seen.size, Object.keys(PICS).length);
});
test("the short addresses keep their noindex", () => { for (const f of ["score/index.html", "time/index.html", "1000/index.html"]) assert.match(read(out, f), /content="noindex">/, f); });
test("private pages stay out of search", () => { for (const f of ["plan/index.html", "unsubscribed/index.html", "404.html"]) assert.match(pages.get(f), /<meta name="robots" content="noindex">/, f); });
everySite("every no-slash address sends the visitor to a real page on the same site", ({ pages, stubs }) => {
  for (const [f, s] of stubs) { const to = s.match(/url=\/races\/([^"]*)"/)[1]; assert.ok(pages.has(`${to}index.html`), `${f} -> ${to}`); }
  for (const f of pages.keys()) if (f.endsWith("/index.html") && f !== "unsubscribed/index.html") assert.ok(stubs.has(f.replace("/index.html", ".html")), `${f} has no no-slash twin`);
});

// ---------- phones and screen readers (the full check in a browser is tests/browser/pages.test.mjs) ----------
everySite("lines of links are marked for bigger taps, wide tables have a name, page scripts are left alone", ({ pages }) => {
  const bad = [];
  for (const [f, s] of pages) {
    if (!f.startsWith("embed/") && !/<p class="taps"><a href="\/races\/">All race guides<\/a>/.test(s)) bad.push(`${f}: footer links`);
    if (/<div (?:class="(?:scroll|tbl|mt)"|style="overflow-x:auto")>/.test(s)) bad.push(`${f}: scrolling table without a name`);
    for (const [, js] of s.matchAll(/<script>([\s\S]*?)<\/script>/g)) try { new Function(js); } catch (e) { bad.push(`${f}: broken script, ${e.message}`); }
  }
  none(bad);
  assert.doesNotMatch(pages.get("legal/index.html"), /class="taps"[^>]*>[^<]*[a-z]{3}/, "a sentence with a link in it is not a line of links");
});

test("search: thin state pages are out, moved addresses point on without a noindex, the UTMB page (test 165) is left alone", () => {
  assert.match(pages.get("state/ut/index.html"), /<meta name="robots" content="noindex">/); // the made-up site has too few races there
  assert.ok(!read(out, "sitemap.xml").includes("/state/ut/"));
  for (const [from, to] of [["foot-care-for-ultras", "blisters-in-a-100-miler"], ["mental-toughness-for-a-100-mile-race", "the-mental-game-in-a-100-miler"]]) {
    const s = read(out, `guides/${from}/index.html`);
    assert.ok(s.includes(`<link rel="canonical" href="https://100milesupply.com/races/guides/${to}/">`), from);
    assert.ok(!s.includes("noindex"), from);
    for (const [f, p] of pages) assert.ok(!p.includes(`/races/guides/${from}/`), `${f} still links to ${from}`);
  }
  const utmb = pages.get("missed-utmb-lottery-2027/index.html"), open = pages.get("100-mile-races-still-open-2027/index.html");
  const rows = (s) => (s.match(/<h2 id="open">[\s\S]*?<\/table>/)[0].match(/<tr><td>/g) || []).length;
  assert.equal(rows(utmb), rows(open), "test 165 runs on the page with its full list");
});
