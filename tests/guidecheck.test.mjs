// guidecheck.mjs: each case is a mistake found in a published guide on Dec 23 2026, next to the corrected wording that must pass.
import { test } from "node:test";
import assert from "node:assert/strict";
import { GUIDE_RULES, guideProblems, guideWarnings, writerCopy } from "../guidecheck.mjs";
import { build } from "./helpers.mjs";
import { fixture } from "./fixtures/export.mjs";

const A = { answer: "No.", source_url: "https://race.org/rules" };
const rules = () => Object.fromEntries(Object.keys(GUIDE_RULES).map((k) => [k, { ...A }]));
const race = (facts = {}, content = {}, edition_date = "2027-03-06") => ({ slug: "x", edition_date, facts: { rules: rules(), ...facts }, content });
const kinds = (r, o) => guideProblems(r, o).map((p) => p.kind);

test("a guide that looked for everything passes, also when it found nothing", () => {
  assert.deepEqual(kinds(race()), []);
  assert.deepEqual(kinds(race({ rules: { ...rules(), refund: { answer: null, source_url: "https://race.org/" } } })), []);
});
test("a new guide that never looked for a rule is stopped", () => {
  for (const bad of [undefined, null, {}, { answer: null }, { answer: "", source_url: "https://race.org/" }, { answer: "No refunds" }])
    for (const k of Object.keys(GUIDE_RULES)) assert.deepEqual(guideProblems(race({ rules: { ...rules(), [k]: bad } })).map((p) => p.text.split(":")[0]), [k]);
});
test("an older guide without the list is judged by its text, and training tips do not count as a rule", () => {
  const r = race({ rules: undefined, gear: { required: [] }, drop_bags: "Not listed yet." }, { training_focus: [{ detail: "Hike with poles." }], faq: [{ q: "Refund?", a: "We have not found the refund rules." }, { q: "Crew?", a: "Crew at mile 20. No pacers. Music is fine." }] });
  assert.deepEqual(guideProblems(r).map((p) => p.text.split(":")[0]), ["poles"]);
});
test("Way Too Cool: cutoffs from the 2025 chart shown as 2027", () => {
  const f = { rules: undefined, aid_stations: [{ mile: 8, cutoff: "Sat 10:15 AM" }], sources: [{ url: "https://w.com/Charts-50K-2025.pdf", fields: "aid miles and absolute cutoffs" }, { url: "https://w.com/", fields: "Mar 6 2027 date" }] };
  const year = (r) => kinds(r).filter((k) => k !== "silent");
  assert.deepEqual(year(race(f, { faq: [{ q: "Cutoffs?", a: "Leave mile 8 by 10:15 AM." }] })), ["year"]);
  assert.deepEqual(year(race(f, { faq: [{ q: "Cutoffs?", a: "On the 2025 chart you leave mile 8 by 10:15 AM." }] })), []);
  assert.deepEqual(year(race({ ...f, sources: [{ url: "https://w.com/info", fields: "aid chart, cutoffs, read December 2026" }] })), [], "the day we read a page is not the chart's year");
  assert.deepEqual(kinds(race({ years: { start_time: 2026, cutoffs: 2027 } }, { intro: "It starts at 4:00 AM." })), ["year"], "Leadville and Javelina: a 2026 start");
  assert.deepEqual(kinds(race({ years: { start_time: 2026 } }, { intro: "The 2026 race started at 4:00 AM." })), []);
});
test("Sean O'Brien: 'moved instead of being pulled' next to pull times", () => {
  const aid_stations = [{ mile: 22.3, cutoff: "11:15 AM moved to 50M; pulled at 12:00 PM" }];
  assert.deepEqual(kinds(race({ aid_stations, years: {} }, { faq: [{ q: "?", a: "Runners are moved to the 50 Miler instead of being pulled." }] })), ["pulled"]);
  assert.deepEqual(kinds(race({ aid_stations, years: {} }, { faq: [{ q: "?", a: "First you are moved to the 50 Miler, later you are pulled." }] })), []);
});
test("Pikes Peak and Lake Sonoma: training with poles for a race that bans them", () => {
  const ban = { notable: ["No pacers, trekking poles or dogs on the course"] };
  assert.deepEqual(kinds(race(ban, { training_focus: [{ detail: "Practice with poles if you plan to use them." }] })), ["poles"]);
  assert.deepEqual(kinds(race(ban, { training_focus: [{ detail: "Hike the climbs without poles." }] })), []);
  assert.deepEqual(kinds(race({ notable: ["There are no footwear rules, and poles are allowed."] }, { training_focus: [{ detail: "Hike with poles." }] })), []);
  assert.deepEqual(kinds(race({ notable: ["Poles are not allowed for the first 2 miles."] }, { training_focus: [{ detail: "Hike with poles." }] })), []);
});
test("Georgia Death Race: called a Western States qualifier, and it is not on the list", () => {
  const says = (a) => race({}, { faq: [{ q: "Is it a Western States qualifier?", a }] });
  const old = "Yes. It is on the Western States qualifier list. A finish in 25 hours counts here but not as a Western States qualifier.";
  assert.deepEqual(kinds(says(old), { qualifies: false }), ["qualifier"]);
  assert.deepEqual(kinds(says(old), { qualifies: true }), []);
  assert.deepEqual(kinds(says("Not for 2027. The race was not on the list for the 2028 Western States lottery."), { qualifies: false }), []);
  assert.deepEqual(kinds(says(old)), ["qualifier"], "the writer has no table, so it must name the lottery year");
  assert.deepEqual(kinds(says("Yes. It counts for the 2028 Western States lottery.")), []);
});
test("the writer's copy runs on its own, and says the same", () => {
  const copy = new Function(`${writerCopy()}; return { GUIDE_RULES, guideProblems };`)();
  const r = race({ rules: { ...rules(), refund: undefined } });
  assert.deepEqual(copy.guideProblems(r), guideProblems(r));
  assert.deepEqual(copy.guideProblems({}), guideProblems({}));
});
test("the build warns and still publishes", async () => {
  const f = fixture(), r = f.races[0]; r.content.faq = [{ q: "Is it a Western States qualifier?", a: "Yes, it is a Western States qualifier." }]; r.slug = "made-up-100";
  const b = await build(f);
  assert.equal(b.code, 0);
  assert.match(b.log, /::warning::Guide check\. made-up-100: called a Western States qualifier/);
  assert.match(b.log, /::warning::Guide check\. Guides that do not say, of \d+: /);
  assert.deepEqual(guideWarnings([], () => false), []);
});

test("a guide that tells the reader about the doubt is not warned about again", () => {
  const r = (a) => ({ slug: "x-100", edition_date: "2027-07-10", facts: {}, content: { faq: [{ q: "Is it a Western States qualifier?", a }] } });
  const w = (a) => guideWarnings([r(a)], () => false).filter((l) => /official list$/.test(l));
  assert.equal(w("Yes. It is a Western States qualifier.").length, 1);
  assert.equal(w("The race says it is a Western States qualifier. We could not find it on the official list on December 23, 2026.").length, 0);
  assert.equal(w("The race says yes, it is a Western States qualifier, and we have not been able to confirm the 2027 race on that list.").length, 0);
});
