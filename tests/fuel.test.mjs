// Fueling numbers and safety: one set of numbers (fuel.mjs), and no text of ours that tells a runner to drink past thirst or take ibuprofen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FUEL, fillFuel } from "../fuel.mjs";
import { loadGuides } from "../guides.mjs";
import "../assets/firstweek.js";
import "../assets/planmaker.js";
const at = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const span = (s) => s.match(/\d+/g).map(Number);
const guides = loadGuides(), SRC = guides.find((g) => g.slug === "where-our-fueling-numbers-come-from");

test("the numbers are the ones the app uses, and ounces match millilitres", () => {
  assert.deepEqual([FUEL.carbs, FUEL.sodium, FUEL.sodium_hot, FUEL.fluid_hot], ["30 to 50 grams", "200 to 500 mg", "300 to 600 mg", "500 to 800 ml"]);
  for (const k of ["fluid", "fluid_hot"]) assert.deepEqual(span(FUEL[k]).map((n) => Math.round(n / 29.5735)), span(FUEL[`${k}_oz`]), k);
});

test("names are filled in everywhere, and an unknown one stops the build", () => {
  for (const g of guides) assert.ok(!/\{\{|\}\}/.test(g.md + g.description), g.slug);
  assert.throws(() => fillFuel("{{carb}}", "x.md"), /x\.md: \{\{carb\}\}/);
  assert.throws(() => fillFuel("{{toString}}"), /not in fuel/);
  for (const k of ["carbs", "sodium", "sodium_hot", "fluid", "fluid_hot", "fluid_hot_oz"]) assert.ok(SRC.md.includes(FUEL[k]), `sources page: ${k}`);
});

test("the plan maker and the free week give the same calories as the guides", () => {
  const said = [...`${at("assets/planmaker.js")}${at("assets/firstweek.js")}`.matchAll(/(\d+ to \d+) calories an hour/g)].map((m) => m[1]);
  assert.ok(said.length >= 3); for (const s of said) assert.equal(s, FUEL.calories_start);
});

// Sentences that push fluid. "Do not force fluid on a schedule" is fine, so a sentence that forbids it is let through.
const PUSH = /\b(?:drink|drinking|sip|sipping|hydrate)\b[^.]{0,30}\b(?:(?:to|on) a schedule|by the clock|(?<!how )often|before you(?:'re| are) thirsty|even (?:when|if)[^.]{0,20}not[^.]{0,8}thirsty|without waiting for thirst|as much as (?:you can|possible))|\bstay ahead of (?:your )?thirst|\bdrink more on hot days/i;
const OK = [/\b(?:do not|don't|never)\b[^.]*$/i, /\bnot (?:by|on|to) (?:a |the )?(?:clock|schedule)$/i]; // forbidden just before the words, or "not by the clock"
const pushes = (t) => String(t).split(/(?<=[.!?])\s+|\n/).filter((s) => { const m = PUSH.exec(s); return m && !OK.some((re) => re.test(s.slice(0, m.index + m[0].length))); });
test("the check itself catches the sentences we removed", () => {
  for (const s of ["Eat on schedule, drink without waiting for thirst, and take the hot broth.", "you feel less thirsty, so keep sipping on a schedule anyway.", "Practice drinking to a schedule during these runs, not only when thirsty.", "Start short, drink often, and stop if you feel dizzy."]) assert.equal(pushes(s).length, 1, s);
  for (const s of ["Do not force fluid on a schedule.", "Do not sip on a schedule.", "drink when you are thirsty, not by the clock."]) assert.equal(pushes(s).length, 0, s);
});
test("no guide, plan text or newsletter line pushes a runner to drink past thirst", () => {
  const bad = [], told = "it tells athletes to drink even when they are not thirsty. Newer guidelines"; // older advice, named and then turned down
  for (const g of guides) for (const s of pushes(g.md.replace(told, ""))) bad.push(`${g.slug}: ${s}`);
  for (const f of ["newsletter/longrun-bank.sql", "assets/planmaker.js", "assets/firstweek.js", "assets/planoffer.js"]) for (const s of pushes(at(f).replace(/<[^>]+>/g, "\n"))) bad.push(`${f}: ${s.slice(0, 200)}`);
  assert.deepEqual(bad, []);
});
test("every guide that names ibuprofen says to leave it out of the race, or to ask a doctor", () => {
  const NAMES = /ibuprofen|NSAID/i, WARN = /\b(?:skip|avoid|no|not|don't|leave|careful|caution)\b/i, named = guides.filter((g) => NAMES.test(g.md));
  assert.ok(named.length >= 8);
  for (const g of named) assert.ok(g.md.split("\n").some((p) => NAMES.test(p) && WARN.test(p) && !/^\d+\. |^- \w+ [A-Z]{1,3}, /.test(p)), g.slug);
});
