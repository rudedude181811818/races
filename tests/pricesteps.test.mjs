// Prices that go up on a day the race named (pricesteps.mjs): old before the day, new from the day on, and the database wins.
import { test } from "node:test";
import assert from "node:assert/strict";
import { STEPS, priceStep } from "../pricesteps.mjs";
import { isDay } from "../entrystatus.mjs";
import { stepCheck } from "../stepcheck.mjs";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";

const at = (r, place) => place.split(".").reduce((o, k) => o?.[k], r);
/** A made-up race that holds every old line of one step. */
const holder = (slug, lines) => {
  const r = { slug, facts: { registration: {} }, content: {} };
  for (const [place, was] of lines) {
    const [side, key, sub] = place.split(".");
    if (sub) r[side][key][sub] = `${r[side][key][sub] || "Before."} ${was} After.`;
    else if (key === "faq") (r[side].faq ||= []).push({ q: "?", a: `Before. ${was} After.` });
    else r[side][key] = `${r[side][key] || "Before."} ${was} After.`;
  }
  return r;
};

test("every line changes on its day, not a day earlier, and only once", () => {
  for (const s of STEPS) {
    assert.ok(isDay(s.from));
    const eve = new Date(Date.parse(s.from) - 864e5).toISOString().slice(0, 10);
    for (const [slug, lines] of Object.entries(s.races)) {
      const r = holder(slug, lines), before = JSON.stringify(r);
      assert.equal(priceStep(r, eve), r, slug);
      const a = priceStep(r, s.from);
      for (const [place, was, now] of lines) {
        const t = JSON.stringify(at(a, place.split(".").slice(0, 3).join(".")));
        assert.ok(t.includes(JSON.stringify(now).slice(1, -1)), `${slug} ${place}: new text`);
        assert.ok(!t.includes(JSON.stringify(was).slice(1, -1)), `${slug} ${place}: old text`);
      }
      assert.equal(JSON.stringify(r), before, "the export itself is left alone");
      assert.equal(priceStep(a, s.from), a, `${slug}: a second run changes nothing`);
    }
  }
});

test("a new line never sounds like the old price is still to be had", () => {
  for (const s of STEPS) for (const [slug, lines] of Object.entries(s.races)) for (const [, was, now] of lines) {
    assert.notEqual(was, now);
    assert.doesNotMatch(now, /(through|until|after) Dec(ember)? 31|from Jan(uary)? 1\b/, slug);
    for (const p of now.match(/\$[\d,.]*\d/g) || []) assert.ok(was.includes(p) || lines.some(([, w]) => w.includes(p)), `${slug}: ${p} was not in our text before`);
  }
});

test("when the database has something newer, its text stays", () => {
  const r = { slug: "outlaw-100", facts: { entry: "Sold out.", registration: { note: "Full." } }, content: { faq: [] } };
  assert.equal(priceStep(r, "2027-01-05"), r);
  assert.equal(priceStep({ slug: "outlaw-100" }, "2027-01-05").slug, "outlaw-100");
});

test("a built guide shows the new price from the first day on", async () => {
  const data = fixture(), race = data.races[0], slug = "outlaw-100", lines = STEPS[0].races[slug];
  const own = { ...race, slug, facts: { ...race.facts, entry: `Open entry on UltraSignup. ${lines.find((l) => l[0] === "facts.entry")[1]}` } };
  const all = { ...data, races: [...data.races, own] };
  const [eve, day] = await Promise.all(["2027-01-01T07:30:00Z", "2027-01-01T08:30:00Z"].map((BUILD_TIME) => build(all, { env: { BUILD_TIME } })));
  assert.equal(eve.code, 0, eve.log); assert.equal(day.code, 0, day.log);
  assert.match(words(read(eve.out, `${slug}/index.html`)), /through December 31, 2026, then \$330/);
  const w = words(read(day.out, `${slug}/index.html`));
  assert.match(w, /The 100 Mile is \$330 \(\$386\.58 with taxes and fees\)/); assert.doesNotMatch(w, /December 31, 2026/);
});

test("the look ahead finds a step without its text and a day that is still called ahead", () => {
  const r = { slug: "a", facts: { entry: "Entry closes March 3, 2027." }, content: { intro: "Entry is open." } };
  const step = (was) => [{ from: "2027-03-04", races: { a: [["facts.entry", was, "Entry closed on March 3, 2027."]] } }];
  assert.deepEqual(stepCheck([r], "2027-03-01", "2027-03-10", step("Entry closes March 3, 2027.")), { unused: [], ahead: [] });
  const bad = stepCheck([r], "2027-03-01", "2027-03-10", step("Entry closes March 9."));
  assert.equal(bad.unused.length, 1);
  assert.match(bad.ahead[0], /^2027-03-04 a facts\.entry: .*closes March 3, 2027/);
});
