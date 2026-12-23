// Fueling numbers and safety: one set of numbers (fuel.mjs), and no text of ours that tells a runner to drink past thirst or take ibuprofen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FUEL, fillFuel } from "../fuel.mjs";
import { loadGuides } from "../guides.mjs";
import "../assets/firstweek.js";
import "../assets/planmaker.js";
import "../assets/planview.js";
const at = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const span = (s) => s.match(/\d+/g).map(Number);
const guides = loadGuides(), SRC = guides.find((g) => g.slug === "where-our-fueling-numbers-come-from");

test("the numbers are the ones the app uses, and there is none for drinking", () => {
  assert.deepEqual([FUEL.carbs, FUEL.sodium, FUEL.sodium_hot], ["30 to 50 grams", "200 to 500 mg", "300 to 600 mg"]);
  assert.ok(!Object.keys(FUEL).some((k) => /fluid|water|drink/.test(k)));
});

test("names are filled in everywhere, and an unknown one stops the build", () => {
  for (const g of guides) assert.ok(!/\{\{|\}\}/.test(g.md + g.description), g.slug);
  assert.throws(() => fillFuel("{{carb}}", "x.md"), /x\.md: \{\{carb\}\}/);
  assert.throws(() => fillFuel("{{toString}}"), /not in fuel/);
  for (const k of ["carbs", "sodium", "sodium_hot"]) assert.ok(SRC.md.includes(FUEL[k]), `sources page: ${k}`);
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
// Thirst decides, so no text names an amount to drink per hour, not for filling bottles either (Dec 23 2026).
const { AMOUNT, noAmount } = globalThis.PlanView;
test("no guide, plan text or newsletter line names an amount to drink per hour", () => {
  for (const s of ["Fill bottles for 450-750 ml (15-25 oz) per hour", "about 500 to 800 ml an hour", "20 ounces an hour", "0.6 liters an hour", "two bottles every hour", "Per hour: 500 ml"]) assert.match(s, AMOUNT);
  for (const s of ["30 to 50 grams of carbs an hour", "50 ounces on loop 1", "an 8 hour gap", "500 to 700 mg of sodium in each liter"]) assert.doesNotMatch(s, AMOUNT);
  // The 100-mile fuel guide quotes a paper on sodium per liter in one sentence; it is no amount to drink. The shift guide quotes work rules (NIOSH) and then says a run is different.
  const ok = [/suggests drinks containing roughly 500 to 700 mg of sodium per liter/, /^NIOSH tells people doing moderate work/], bad = [];
  const look = (where, text) => { for (const s of text.split(/(?<=[.!?])\s+|\n/)) if (AMOUNT.test(s) && !ok.some((re) => re.test(s))) bad.push(`${where}: ${s.slice(0, 200)}`); };
  for (const g of guides) look(g.slug, `${g.description}\n${g.md}`);
  for (const f of ["newsletter/longrun-bank.sql", "assets/planmaker.js", "assets/firstweek.js", "assets/planoffer.js"]) look(f, at(f).replace(/<[^>]+>/g, "\n"));
  assert.deepEqual(bad, []);
});
test("a kit written with an amount shows none, and keeps the rest of its lines", () => {
  const FILL = "Fill your bottles at each aid station and carry enough to reach the next one.";
  assert.deepEqual(noAmount(["Aim for 30-50 g of carbohydrate per hour.", "Sodium 200-500 mg per hour in the cold early hours, rising to 300-600 mg per hour.", "Fill bottles for 450-750 ml (15-25 oz) per hour; on hot days, 500-800 ml (17-27 oz) per hour.", "Thirst decides how much you drink; do not drink on a timer."]),
    ["Aim for 30-50 g of carbohydrate per hour.", "Sodium 200-500 mg per hour in the cold early hours, rising to 300-600 mg per hour.", FILL, "Thirst decides how much you drink; do not drink on a timer."]);
  assert.deepEqual(noAmount(["Fill bottles for 450-750 ml (15-25 oz) an hour. Thirst decides how much of it you drink."]), [`${FILL} Thirst decides how much of it you drink.`]);
  assert.deepEqual(noAmount(["Carbs 30-50 g an hour; about 0.5 liters an hour.", "On hot days drink 800 ml every hour."]), [`Carbs 30-50 g an hour; ${FILL}`]); assert.deepEqual(noAmount(undefined), []);
});
test("a line that says what to eat and what to drink keeps the food; a warning about a dry stretch stays", () => {
  const FILL = "Fill your bottles at each aid station and carry enough to reach the next one.";
  for (const [line, want] of [["Aim for 30-50 g of carbs, 450-750 ml of fluid and 200-500 mg of sodium per hour.", `Aim for 30-50 g of carbs and 200-500 mg of sodium per hour. ${FILL}`], ["30-50 g of carbs and 500 ml per hour.", `30-50 g of carbs per hour. ${FILL}`],
    ["Per hour: 500 ml of water, 30-50 g carbs, 200-500 mg sodium.", `Per hour: 30-50 g carbs, 200-500 mg sodium. ${FILL}`], ["Drink 500 ml of water and eat 30-50 g of carbs per hour.", `Eat 30-50 g of carbs per hour. ${FILL}`], ["Take 200 mg caffeine before the start and drink 500 ml per hour.", `Take 200 mg caffeine before the start. ${FILL}`], ["Eat 60 g of carbs at breakfast, then 500 ml per hour.", `Eat 60 g of carbs at breakfast. ${FILL}`], ["450-750 ml (15-25 oz) an hour with 30-50 g of carbs an hour.", `30-50 g of carbs an hour. ${FILL}`]]) assert.deepEqual(noAmount([line]), [want]);
  for (const line of ["Carry 3 bottles out of Twin Lakes: the climb takes more than an hour.", "Swap bottles and check he is eating every hour."]) assert.deepEqual(noAmount([line]), [line]);
});
test("every guide that names ibuprofen says to leave it out of the race, or to ask a doctor", () => {
  const NAMES = /ibuprofen|NSAID/i, WARN = /\b(?:skip|avoid|no|not|don't|leave|careful|caution)\b/i, named = guides.filter((g) => NAMES.test(g.md));
  assert.ok(named.length >= 8);
  for (const g of named) assert.ok(g.md.split("\n").some((p) => NAMES.test(p) && WARN.test(p) && !/^\d+\. |^- \w+ [A-Z]{1,3}, /.test(p)), g.slug);
});
test("the page's last look at a kit: no cup, bottle or liter to drink by the stop or the half hour, and what to carry stays", () => {
  const { kit } = globalThis.PlanView, one = (line, part = "fueling") => kit({ [part]: [line] })[part][0];
  for (const [line, want, part] of [["Eat 100-200 calories every 30 minutes, washed down with a cup of water.", "Eat 100-200 calories every 30 minutes."], ["Drink 500 ml before each climb.", "Drink when you are thirsty."], ["Hand over a full 500 ml bottle at every stop.", "Have the bottles full at every stop; thirst decides how much the runner drinks.", "crew"],
    ["Hydration vest or handhelds sized for 450-800 ml per hour, with room for sodium.", "Hydration vest or handhelds, big enough to reach the next aid station.", "gear"]]) assert.equal(one(line, part), want);
  for (const line of ["Carry 2 liters from Twin Lakes; no water until mile 50.", "Drink to thirst and carry 2 bottles over Hope Pass.", "Offer a cup of broth at night.", "Pack a full 500 ml bottle in the Table Mesa bag.", "Thirst decides how much you drink; do not drink on a timer."]) assert.equal(one(line), line);
  // Word for word what races-engine v40 leaves of a real kit (test order 6, Javelina).
  assert.equal(one("Fill your bottles at each aid station and carry enough to reach the next one. Hot days 500-800 ml (17-27 oz). Thirst decides how much you drink."), "Fill your bottles at each aid station and carry enough to reach the next one. Thirst decides how much you drink.");
  assert.equal(one("Fill your bottles at each aid station and carry enough to reach the next one.", "gear"), "A vest, belt or bottles that hold enough to reach the next aid station."); assert.equal(one("Hot days: 300-600 mg of sodium per hour."), "Hot days: 300-600 mg of sodium per hour.");
  assert.deepEqual(kit(undefined), {}); assert.equal(kit({ night: "text" }).night, "text");
});
