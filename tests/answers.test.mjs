import test from "node:test";
import assert from "node:assert/strict";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";
import { startText, limitText, dayText, mustDo, splitCrew } from "../answers.mjs";
import { readFileSync } from "node:fs";
import { clashes, crewRaces, toolRaces, finishRows, toolSlugs, readList, outsideClashes, emailClash, dateClashes } from "../agree.mjs";

const race = (facts, o = {}) => ({ slug: "x", edition_date: "2027-07-09", facts, ...o });
test("a start time only an earlier year published is not shown as this year's", () => {
  assert.deepEqual(startText(race({ start_time: "5:00 AM Saturday (2026 edition)" })), { main: "Not published yet", more: "2026: 5:00 AM" });
  assert.deepEqual(startText(race({ start_time: null })), { main: "Not published yet" });
  assert.deepEqual(startText(race({ start_time: "6:00 a.m. (Friday, July 9, 2027)" })), { main: "6:00 AM" });
  assert.deepEqual(startText(race({ start_time: "2027-08-13 12:00 p.m. (Sno-Park)" })), { main: "12:00 PM" });
  assert.deepEqual(startText(race({ start_time: "16:00" })), { main: "4:00 PM" });
  assert.equal(startText(race({ start_time: "Monday, July 19, 2027 in three waves: 8:00 PM, 9:00 PM and 10:00 PM" })).main, "8:00 PM");
  assert.match(startText(race({ start_time: "7:00 AM (wave 1), 7:30 AM (wave 2)" })).more, /More than one/);
});
test("limits and days: never a guess", () => {
  assert.equal(limitText(race({ time_limit_hours: 38.67 })).main, "38 h 40 min");
  assert.equal(limitText(race({})).main, "Not published yet");
  assert.deepEqual(dayText(race({}, { date_estimated: true })), { main: "Not published yet", more: "Expected around Jul 9, 2027" });
  assert.equal(dayText(race({})).main, "Fri, Jul 9, 2027");
});
test("must-do dates: passed ones go, ones without a source never show, soonest first", () => {
  const r = race({ must_do: [{ by: null, text: "No refunds.", source_url: "https://a.example/" }, { by: "2027-06-21", text: "Form.", source_url: "https://a.example/" },
    { by: "2026-12-01", text: "Old.", source_url: "https://a.example/" }, { by: "2027-05-01", text: "No source." }] });
  assert.deepEqual(mustDo(r, "2026-12-23").map((x) => x.text), ["Form.", "No refunds."]);
  assert.deepEqual(mustDo(r, "2027-06-21").map((x) => x.text), ["Form.", "No refunds."]);
  assert.deepEqual(mustDo(r, "2027-06-22").map((x) => x.text), ["No refunds."]);
  const step = race({ must_do: [{ by: "2027-01-17", text: "75%.", source_url: "https://a.example/" }, { after: "2027-01-17", by: "2027-03-03", text: "50%.", source_url: "https://a.example/" }] });
  assert.deepEqual(["2027-01-17", "2027-01-18", "2027-03-04"].map((d) => mustDo(step, d).map((x) => x.text)), [["75%."], ["50%."], []], "the next refund step takes over when the first has passed");
  assert.deepEqual(mustDo(race({ must_do: "text" })), []);
});
test("the built guide: answers stand before the sign-up box, every jump link lands, nothing is said twice", async () => {
  const x = fixture(), bear = x.races.find((r) => r.slug === "bear-100");
  bear.content.faq.push({ q: "Where can crew and pacers meet me?", a: "At Ridge & Lake only." });
  bear.facts.must_do = [{ by: "2027-06-21", text: "Send the <service> form.", source_url: "https://bear-100.example/form" }];
  const { code, log, out } = await build(x);
  assert.equal(code, 0, log);
  for (const r of x.races) {
    const html = read(out, `${r.slug}/index.html`);
    assert.ok(html.indexOf('class="key"') > 0 && html.indexOf('class="key"') < html.indexOf('class="capture'), r.slug);
    for (const [, id] of (html.match(/<p class="jump[\s\S]*?<\/p>/)?.[0] || "").matchAll(/href="#([^"]+)"/g)) assert.equal(html.split(`id="${id}"`).length, 2, `${r.slug} #${id}`);
  }
  const html = read(out, "bear-100/index.html"), text = words(html);
  assert.match(text, /Race day Fri, Aug 20, 2027 Start 6:00 AM Time limit 36 hours Entry Open now/);
  assert.match(text, /By Mon, Jun 21, 2027: Send the <service> form\./);
  assert.equal(html.replace(/<script[\s\S]*?<\/script>/g, "").split("At Ridge &amp; Lake only.").length, 2); // in its section, not in the FAQ as well
  assert.ok(html.includes('"At Ridge & Lake only."')); // still in the search data
  assert.match(words(read(out, "estimated-100k/index.html")), /Race day Not published yet Expected around/);
  assert.ok(!read(out, "full-50/index.html").includes('href="#crew"'));
});
test("crew questions are split off, the rest keeps its order", () => {
  const { crew, rest } = splitCrew([{ q: "When?" }, { q: "Can I have a pacer?" }, { q: "How much?" }]);
  assert.deepEqual([crew.length, ...rest.map((q) => q.q)], [1, "When?", "How much?"]);
});
test("the tool copies are compared with the guide", () => {
  const aids = (cut) => [{ name: "Camp 10 Bear", mile: 69.2, cutoff: cut }, { name: "Rest", mile: 80, cutoff: null }, { name: "Finish", mile: 100, cutoff: "Sun 10:00 AM" }];
  const r = (cut) => ({ slug: "vermont-100", edition_date: "2027-07-17", state: "VT", facts: { distance_mi: 100, time_limit_hours: 30, start_time: "4:00 AM Saturday", elevation_gain_ft: 17000 } , aids: aids(cut) });
  const tool = { "vermont-100": { s: "2027-07-17T04:00", l: 30, d: 100, a: [["Camp 10 Bear (2nd)", 69.4, "1 01:00"]] } }, go = (cut) => clashes([r(cut)], (x) => x.aids, tool, {});
  assert.equal(go("Sun 12:45 AM").length, 1);
  assert.equal(go("Sun 1:00 AM").length, 0);
  assert.equal(go(null).length, 1);
  assert.match(clashes([r("Sun 1:00 AM")], (x) => x.aids, {}, { "vermont-100": { climb: 17500, onPage: 17000 } })[0], /17500/);
  assert.ok(Object.keys(toolRaces()).length >= 20 && Object.keys(finishRows()).length >= 9);
  for (const [slug, x] of Object.entries(finishRows())) assert.equal(x.climb, x.onPage, slug);
});

const guide = (o = {}) => ({ slug: "vermont-100", edition_date: "2027-07-17", state: "VT", facts: { distance_mi: 100, time_limit_hours: 30, start_time: "4:00 AM Saturday, July 17, 2027", ...o.facts }, content: o.content || {}, aids: [{ name: "Camp 10 Bear", mile: 69.2, cutoff: "Sun 12:45 AM" }, { name: "Finish", mile: 100, cutoff: "Sun 10:00 AM" }] });
const crewJs = (cut, extra = "") => `// Crew sheet maker. {"not":"data"}\nvar RACES={ver:{n:"Vermont 100",d:100,s:"2027-07-17T04:00",lim:30,src:"https://a.example/x:y",chk:"Start: {ok}", // note: {\n a:[["Camp 10 Bear (2nd)",69.4,"${cut}",1,null,0],]},${extra}};\nvar after={x:1};`;
const from = (body, status = 200) => async () => new Response(body, { status });
test("the crew sheet's race list is read without running it, and compared with the guide", async () => {
  const list = readList(crewJs("1 01:00"));
  assert.deepEqual([list.ver.l, list.ver.a[0][1], list.ver.chk], [30, 69.4, "Start: {ok}"]);
  const go = (get) => outsideClashes([guide()], (x) => x.aids, get);
  const off = await go(from(crewJs("1 01:00")));
  assert.equal(off.length, 2); // one for each copy
  assert.match(off[0], /crew sheet \(crew\.js\) cutoff at Camp 10 Bear \(2nd\).*1 01:00.*12:45 AM/);
  assert.deepEqual(await go(from(crewJs("1 00:45"))), []);
  assert.match((await go(from(crewJs("1 00:45").replace("2027-07-17", "2027-07-24"))))[0], /starts 2027-07-24, the guide says 2027-07-17/);
  // Not comparable is never silent: page gone, another file, a new way of writing times, a race without a guide address.
  for (const get of [from("gone", 404), from("<html>"), from(crewJs("Sun 1am")), async () => { throw new Error("no network"); }]) { const r = await go(get); assert.equal(r.length, 2); assert.ok(r.every((x) => /not compared/.test(x))); }
  assert.match((await go(from(crewJs("1 00:45", `zzz:{n:"New",d:50,s:"2027-01-01T05:00",lim:10,a:[]}`))))[0], /no guide address known for zzz/);
});
test("the crew sheet's own races all have a guide address and a readable list", () => {
  const list = crewRaces(); assert.equal(Object.keys(list).length, 11); assert.ok(list["western-states-100"].a.length > 15 && list["waldo-100k"].l === 18); assert.ok(!("undefined" in list));
});
test("the calculator's own file reads the same both ways", () => {
  const read = readList(readFileSync(new URL("../assets/tool-race-data.js", import.meta.url), "utf8")), slugs = toolSlugs(), run = toolRaces();
  for (const [k, slug] of Object.entries(slugs)) if (run[slug]) assert.deepEqual(read[k].a, run[slug].a, k);
});
test("the pace chart email runs the same pace.js as the guides", () => {
  assert.deepEqual(emailClash(), [], "assets/pace.js changed: copy it into races-mail, deploy that, then update MAIL_PACE in agree.mjs");
  assert.equal(emailClash("other").length, 1);
});
test("a guide's sentences are compared with the days the calendar and reminders use", () => {
  const go = (facts, faq = []) => dateClashes([guide({ facts, content: { faq } })]), registration = { closes: "2027-02-01" };
  assert.match(go({ registration, entry: "Registration closes Saturday, February 6, 2027 at 11:59 PM MT." })[0], /2027-02-06.*2027-02-01/);
  assert.equal(go({ registration }, [{ q: "?", a: "Registration closes Feb 6." }]).length, 1);
  assert.deepEqual(go({ registration, entry: "Registration closes February 1. Pacer registration closes July 29, 2027. The lottery is closed: applications ran Dec 2." }), []);
  assert.deepEqual(go({ registration, entry: "UltraSignup says February 1; the race says registration closes February 6." }), []);
  assert.match(go({ start_time: "4:00 AM, July 18, 2027" })[0], /2027-07-18.*2027-07-17/);
  assert.match(go({ edition_date: "2027-07-10" })[0], /2027-07-10/);
  assert.deepEqual(go({ start_time: "4:00 AM (July 18, 2026 schedule)" }), []);
});
