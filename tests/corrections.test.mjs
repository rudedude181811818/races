// The two lists in corrections.mjs: a fix is used only on the exact old note, and a race without a guide leaves the page by itself.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIXES, MORE, correct, moreOpenings } from "../corrections.mjs";
import { openTime } from "../entrycal.mjs";
import { isDay } from "../entrystatus.mjs";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";

const race = (slug, note, more = {}) => ({ slug, facts: { registration: { note, status: "open", checked: "2026-12-17", source_url: "https://x.example/", ...more } } });

test("a fix changes the old note only, and a second run changes nothing", () => {
  for (const f of FIXES) {
    const said = [], r = race(f.slug, `Before. ${f.was} After.`);
    for (const [part, key, was] of f.text || []) r[part] = { ...r[part], [key]: [...(r[part]?.[key] || []), was] };
    const a = correct(r, (l) => said.push(l));
    assert.equal(a.facts.registration.note, `Before. ${f.now} After.`);
    assert.equal(a.facts.registration.checked, f.checked);
    assert.equal(a.facts.registration.source_url, f.source_url || "https://x.example/");
    assert.equal(r.facts.registration.note, `Before. ${f.was} After.`, "the export itself is left alone");
    assert.deepEqual(said, []);
    assert.equal(correct(a, (l) => said.push(l)), a); assert.equal(said.length, 1);
  }
});

test("when the database has something newer, the database wins and the log says so", () => {
  const said = [], r = race("mohican-100", "Sold out.", { checked: "2027-01-03" });
  assert.equal(correct(r, (l) => said.push(l)), r); assert.match(said[0], /mohican-100.*Take the line out/);
  assert.equal(correct(race("other-50", "Open."), () => assert.fail("no fix, no word")).facts.registration.note, "Open.");
  assert.equal(correct({ slug: "mohican-100", facts: {} }).slug, "mohican-100");
  assert.equal(correct(race("mohican-100", FIXES.find((f) => f.slug === "mohican-100").was, { checked: "2027-01-03" })).facts.registration.checked, "2027-01-03", "a later check stays");
});

test("each fix is one of a kind and says something new", () => {
  assert.equal(new Set(FIXES.map((f) => f.slug)).size, FIXES.length);
  for (const f of FIXES) { assert.notEqual(f.was, f.now); assert.ok(isDay(f.checked)); }
});

test("the calendar file reads the opening time of a corrected note, and invents no time zone", () => {
  const t = (slug, opens) => openTime({ note: FIXES.find((f) => f.slug === slug).now, opens }, "OR");
  assert.deepEqual(t("badwater-135", "2027-01-02"), { h: 9, m: 0, zone: "America/Los_Angeles" });
  assert.deepEqual(t("moab-240", "2026-12-27"), { h: 8, m: 0, zone: "America/Denver" });
  assert.equal(t("mount-hood-50", "2027-01-09"), null);
});

test("races without a guide: real days, https links, gone after their last day or when we have a guide", () => {
  for (const m of MORE) { assert.ok([m.date, m.opens, m.checked].every(isDay) && (!m.closes || isDay(m.closes)), m.name); assert.ok(m.opens < m.date); assert.match(m.url, /^https:\/\//); }
  const names = (day, have) => moreOpenings(day, have).map((m) => m.name);
  assert.equal(names("2026-12-23")[0], "Hood Hundred"); assert.equal(names("2026-12-23").length, MORE.length);
  assert.ok(!names("2027-01-01").includes("Hood Hundred"));
  assert.ok(names("2027-01-15").includes("Superior Spring Trail Race"), "the lottery is open until tonight");
  assert.ok(!names("2027-01-16").includes("Superior Spring Trail Race"));
  assert.deepEqual(names("2027-02-02"), []);
  assert.ok(!names("2026-12-23", ["Hood Hundred"]).includes("Hood Hundred"));
});

test("the registration page shows them, and drops the part when the days have passed", async () => {
  const [now, later] = await Promise.all([build(fixture(), { env: { BUILD_TIME: "2026-12-24T18:00:00Z" } }), build(fixture(), { env: { BUILD_TIME: "2027-02-02T18:00:00Z" } })]);
  assert.equal(now.code, 0, now.log); assert.equal(later.code, 0, later.log);
  const a = read(now.out, "registration-2027/index.html"), b = read(later.out, "registration-2027/index.html");
  assert.match(a, /<h2 id="more">/); assert.match(a, /href="#more"/); assert.match(words(a), /Hood Hundred 100 miles · Mt\. Hood, OR September 11, 2027 Opens December 31, 2026/);
  assert.doesNotMatch(b, /id="more"|#more/);
});

test("Leadville: the sold-out camp leaves the entry line and both questions, all or nothing", () => {
  const x = FIXES.find((f) => f.slug === "leadville-100"), sent = x.text[0][2];
  const r = (faq2) => ({ slug: "leadville-100", facts: { entry: `Free lottery. ${sent} Athletes must be 18.`, registration: { note: `Lottery closed. ${x.was}`, checked: "2026-12-22" } },
    content: { intro: "Hi.", faq: [{ q: "How do I enter?", a: `Closed. ${sent}` }, { q: "Fee?", a: faq2 }] } });
  const good = correct(r(`$495; ${x.text[2][2]}`)), said = [];
  assert.match(good.facts.registration.note, /sold out, with a waitlist/); assert.equal(good.facts.registration.checked, "2026-12-25");
  assert.match(good.facts.entry, /sold out/); assert.match(good.content.faq[0].a, /sold out/); assert.doesNotMatch(JSON.stringify(good), /camp packages|Run Camp \+ Entry packages/); assert.equal(good.content.intro, "Hi.");
  const other = r("New words."); assert.equal(correct(other, (l) => said.push(l)), other); assert.equal(said.length, 1);
});
