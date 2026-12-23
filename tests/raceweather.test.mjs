import { test } from "node:test";
import assert from "node:assert/strict";
import { raceWeather } from "../raceweather.mjs";
import { planRace } from "../planoffer.mjs";
import { fixture } from "./fixtures/export.mjs";
import { build, read } from "./helpers.mjs";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const says = { text: "The race says it can reach 110 F & more.", hot: true, checked: "Dec 23, 2026", source_url: "https://race.example/weather" };

test("the race's own words are printed with their source, only when both are there", () => {
  const h = raceWeather({ slug: "x-100", facts: { race_weather: says } }, { esc });
  assert.match(h, /What the race says/); assert.match(h, /110 F &amp; more/); assert.match(h, /href="https:\/\/race\.example\/weather"/); assert.match(h, /checked Dec 23, 2026/);
  assert.doesNotMatch(h, /<table/);
  for (const f of [{}, { race_weather: { ...says, text: "" } }, { race_weather: { ...says, source_url: "javascript:x" } }]) assert.equal(raceWeather({ slug: "x-100", facts: f }, { esc }), "");
});

test("only Western States gets the year table", () => {
  const h = raceWeather({ slug: "western-states-100", facts: { race_weather: says } }, { esc });
  assert.equal((h.match(/<tr><td>/g) || []).length, 16); assert.match(h, /<td>2013<\/td><td>102°F<\/td><td>72%<\/td>/);
});

test("a race that says it is hot gets a hot plan, even with a cool start town", () => {
  const r = { name: "X", distance_mi: 100, facts: {}, weather: { avg_high_f: 70, hottest_f: 85 }, content: {} };
  assert.equal(planRace(r).hot, undefined);
  assert.equal(planRace({ ...r, facts: { race_weather: { hot: false } } }).hot, undefined);
  assert.equal(planRace({ ...r, facts: { race_weather: says } }).hot, 1);
});

test("on a built guide it stands under the start-town numbers, and other guides stay as they were", async () => {
  const x = fixture(); x.races[0].facts.race_weather = says;
  const { code, log, out } = await build(x); assert.equal(code, 0, log);
  const h = read(out, "bear-100/index.html"), at = (s) => h.indexOf(s);
  assert.ok(at("Race-day weather history") > 0 && at("Race-day weather history") < at('id="race-weather"') && at('id="race-weather"') < at("What makes this race hard"));
  assert.doesNotMatch(read(out, `${x.races[1].slug}/index.html`), /id="race-weather"/);
});
