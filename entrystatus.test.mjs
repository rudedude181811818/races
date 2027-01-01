// node entrystatus.test.mjs : fake-clock checks of the entry status (job 840). Same rules on every page, no network.
import assert from "node:assert";
import { entryStatus, regType, normStatus, dayOf } from "./entrystatus.mjs";
const race = (registration, more = {}) => ({ slug: "x", edition_date: "2027-08-01", facts: { registration: { source_url: "https://race.example", checked: "2026-12-22", type: "first-come", ...registration } }, ...more });
const key = (r, d) => entryStatus(r, d).key;
const days = ["2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05"];
const over = (r) => days.map((d) => key(r, d)).join(" ");

// Old words all map to the five
for (const [w, k] of Object.entries({ open: "open", upcoming: "not_open", not_open: "not_open", closed: "closed", full: "full", sold_out: "full", not_announced: "not_open", unknown: "not_open" })) assert.equal(normStatus({ status: w, opens: "2027-01-01" }), k, w);
for (const w of ["upcoming", "not_open", "not_announced", "unknown", "", "nonsense"]) assert.equal(normStatus({ status: w }), "not_announced", w);

// First come, opens Jan 1 (Javelina, San Diego 100): "opens" through the day itself, then "opened, check the race page", never "open"
const jan1 = race({ status: "not_open", opens: "2027-01-01" });
assert.equal(over(jan1), "not_open not_open opened opened opened opened");
assert.match(entryStatus(jan1, "2027-01-02").long, /^Entry opened on Jan 1, 2027.*Check the race page/);
assert.equal(regType(jan1, "2027-01-02"), "opened");
// On the day itself the page says so, with the date behind it
assert.equal(entryStatus(jan1, "2027-01-01").text, "Opens today, Jan 1"); assert.equal(entryStatus(jan1, "2026-12-31").text, "Opens Jan 1");
assert.equal(entryStatus(jan1, "2027-01-01").long, "Entry opens today, Jan 1, 2027.");
assert.equal(entryStatus(race({ type: "lottery", status: "not_open", opens: "2027-01-01", closes: "2027-01-08" }), "2027-01-01").text, "Lottery opens today, Jan 1");
// Opens Jan 3 (Twisted Branch)
assert.equal(over(race({ status: "upcoming", opens: "2027-01-03" })), "not_open not_open not_open not_open opened opened");
// Lottery Jan 1-8 (Vermont 100) and Dec 6-Jan 4 (Cascade Crest)
const vt = race({ type: "lottery", status: "upcoming", opens: "2027-01-01", closes: "2027-01-08" });
assert.equal(over(vt), "not_open not_open opened opened opened opened");
assert.equal(key(vt, "2027-01-08"), "opened"); assert.equal(key(vt, "2027-01-09"), "closed");
assert.equal(regType(vt, "2027-01-05"), "lottery"); assert.equal(regType(vt, "2027-01-09"), "closed");
assert.equal(over(race({ type: "lottery", status: "open", opens: "2026-12-06", closes: "2027-01-04" })), "open open open open open closed");
// Lottery that closed Dec 30 (Kettle Moraine); sold-out race whose waitlist closes Jan 3 (Sean O'Brien)
assert.equal(over(race({ type: "lottery", status: "open", opens: "2026-12-10", closes: "2026-12-30" })), "closed closed closed closed closed closed");
assert.equal(over(race({ status: "sold_out", closes: "2027-01-03" })), "full full full full closed closed");
// No dates: nothing moves. No source: never open or full.
assert.equal(over(race({ status: "open" })), "open open open open open open");
for (const status of ["open", "full"]) assert.equal(key(race({ status, source_url: "" }), "2027-01-01"), "not_announced");
// Already run
assert.equal(key(race({ status: "open" }, { edition_date: "2027-01-02" }), "2027-01-02"), "open");
assert.equal(key(race({ status: "open" }, { edition_date: "2027-01-02" }), "2027-01-03"), "done");
// A day more than six months ahead carries its year, so "Open until Nov 11" is not read as already passed; near days stay short
const until = (closes, d) => entryStatus(race({ status: "open", closes }, { edition_date: "2027-12-01" }), d).text;
assert.equal(until("2027-11-11", "2026-12-23"), "Open until Nov 11, 2027");
assert.equal(until("2027-11-11", "2027-06-01"), "Open until Nov 11");
assert.equal(until("2027-05-01", "2026-12-23"), "Open until May 1");
// Evening in the US is still that day: 11:30 PM in Chicago on Dec 30 is Dec 31 in UTC
assert.equal(dayOf("2026-12-31T05:30:00Z"), "2026-12-30");
assert.equal(dayOf("2027-01-01T08:30:00Z"), "2027-01-01");
console.log("entry status: all checks pass");
