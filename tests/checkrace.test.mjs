import test from "node:test";
import assert from "node:assert/strict";
import { build, read, words } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";
import { FOUND, WORDS, READ, asks, isRead, checkRaceNote } from "../checkrace.mjs";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const race = (o = {}) => ({ slug: "nobody-read-this-50", website: "https://race.example/", facts: {}, content: {}, ...o });
const must = (n) => Array.from({ length: n }, () => ({ by: null, text: "x", source_url: "https://race.example/" }));

test("the note names exactly the kinds we get wrong a third of the time or more", () => {
  assert.deepEqual(asks(), ["refund", "gear", "forms", "qualifier"]);
  for (const k of asks()) assert.ok(WORDS[k], k);
  for (const [k, [n, bad]] of Object.entries(FOUND)) assert.ok(n > 0 && bad >= 0 && bad <= n, k);
  assert.deepEqual(asks({ a: [3, 1], b: [100, 33] }), ["a"]);
});
test("qualifiers are only named where the guide talks about one", () => {
  assert.doesNotMatch(checkRaceNote(race(), { esc }), /qualifier/);
  assert.match(checkRaceNote(race({ content: { faq: [{ q: "Is it a Western States qualifier?", a: "Yes." }] } }), { esc }), /check-in times, and whether a finish counts as a qualifier\./);
});
test("a guide on the list keeps the note until its corrections are live", () => {
  const slug = "tunnel-hill-100", n = READ[slug];
  assert.ok(n > 1);
  assert.equal(isRead(race({ slug })), false);
  assert.equal(isRead(race({ slug, facts: { must_do: must(n - 1) } })), false);
  assert.equal(isRead(race({ slug, facts: { must_do: must(n) } })), true);
  assert.equal(checkRaceNote(race({ slug, facts: { must_do: must(n) } }), { esc }), "");
  assert.equal(isRead(race({ facts: { must_do: must(9) } })), false); // a list alone is not a second reading
  assert.equal(isRead(race({ slug: "constructor" })), false);
  assert.ok(Object.values(READ).every((x) => Number.isInteger(x) && x > 0));
});
test("a guide from the newer writer has no note once it looked for all three", () => {
  const a = { answer: null, source_url: "https://race.example/rules" };
  assert.equal(isRead(race({ facts: { rules: { refund: a, gear: a, forms: a } } })), true);
  assert.equal(isRead(race({ facts: { rules: { refund: a, gear: a } } })), false);
  assert.equal(isRead(race({ facts: { rules: { refund: a, gear: a, forms: { answer: null } } } })), false);
});
test("no web address, no note; odd characters are safe", () => {
  assert.equal(checkRaceNote(race({ website: "" }), { esc }), "");
  assert.equal(checkRaceNote(race({ website: "javascript:alert(1)" }), { esc }), "");
  assert.match(checkRaceNote(race({ website: 'https://race.example/?a=1&b="2"' }), { esc }), /href="https:\/\/race\.example\/\?a=1&amp;b=&quot;2&quot;"/);
});
test("the built guides: one note each, after the sign-up box and before the course", async () => {
  const x = fixture(), { code, log, out } = await build(x);
  assert.equal(code, 0, log);
  for (const r of x.races) {
    const html = read(out, `${r.slug}/index.html`), i = html.indexOf('id="check-race"');
    assert.equal(html.split('id="check-race"').length, isRead(r) ? 1 : 2, r.slug);
    if (!isRead(r)) assert.ok(i > html.indexOf('class="capture') && i < html.indexOf("<h2>The course</h2>"), r.slug);
  }
  assert.match(words(read(out, "bear-100/index.html")), /Check these with the race: refund and deferral rules, required and banned gear, and forms and check-in times\. This guide may be incomplete or out of date on these\./);
  assert.ok(!read(out, "index.html").includes('id="check-race"'));
});
