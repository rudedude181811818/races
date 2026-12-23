// The printable crew card (crewcard.mjs): only for races with enough on file, times in order, "last safe" never past a cutoff. Made-up races, no requests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cardPlan } from "../crewcard.mjs";
import { build, read, words } from "./helpers.mjs";
import { crowd } from "./fixtures/export.mjs";
const R = (o = {}) => ({ slug: "x", edition_date: "2027-08-21", facts: { distance_mi: 100, time_limit_hours: 36, start_time: "6:00 AM, Saturday", ...o } });
const rows = [["Creek", 15, "Sat 11:00 AM"], ["Ridge", 45], ["Lake", 75, "Sun 9:00 AM"], ["Finish", 100, "Sun 6:00 PM"]].map(([name, mile, cutoff = null]) => ({ name, mile, cutoff }));
test("early, likely and last safe come in that order, and last safe makes every cutoff", () => {
  const c = cardPlan(R(), rows); assert.ok(c);
  c.fast.rows.forEach((a, i) => { assert.ok(a.elapsed < c.likely.rows[i].elapsed && c.likely.rows[i].elapsed < c.slow.rows[i].elapsed); const l = c.slow.rows[i]; if (l.ahead != null) assert.ok(l.ahead > -1, `${l.name} ${l.ahead}`); });
});
test("no card without a start time, a limit, enough stops, a full list, or with cutoffs that can't be right", () => {
  for (const o of [{ start_time: null }, { time_limit_hours: null }, { aid_list_note: "Drop bag stops only." }, { start_time: "Waves from 6:00 AM" }]) assert.equal(cardPlan(R(o), rows), null, JSON.stringify(o));
  assert.equal(cardPlan(R(), rows.slice(2)), null); assert.equal(cardPlan(R(), [{ ...rows[0] }, { ...rows[1], cutoff: "Sat 12:30 PM" }, rows[2], rows[3]]), null);
});
test("built site: one card page per fitting race, linked from its guide, not indexed; the limit stands only at the finish of a lap race", async () => {
  const s = await build(crowd()); assert.equal(s.code, 0, s.log);
  const card = read(s.out, "bear-100/crew-card/index.html"); assert.match(card, /noindex/); assert.match(words(card), /Lake mile 75 \(\+13\)/); assert.match(words(card), /Sun 9:00 AM/); assert.match(read(s.out, "bear-100/index.html"), /bear-100\/crew-card\//);
  assert.doesNotMatch(read(s.out, "sitemap.xml"), /crew-card/); assert.match(read(s.out, "vermont-100/crew-card/index.html"), /http-equiv="refresh" content="0; url=[^"]*\/vermont-100\/"/); assert.doesNotMatch(read(s.out, "vermont-100/index.html"), /crew-card/);
  assert.equal(words(read(s.out, "lap-test-100/crew-card/index.html")).split("32 h limit").length, 2);
});
