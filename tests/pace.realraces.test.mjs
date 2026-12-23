// Twelve real races against sums made outside this code: a script with the real time zone rules and its own slowdown maths (Dec 22 2026, job 843).
// Laps, out and back, point to point, 13 to 253 miles, cutoffs without a day name, no station list, and three races that run through a clock change.
// Station lists are frozen copies: a later change to a race does not belong here. want = [mile, race time, time of day, time to the cutoff].
import { test } from "node:test";
import assert from "node:assert/strict";
import { planData, clockShift } from "../planner.mjs";
import { pace } from "../first50.mjs";
const P = globalThis.RacePace;
const RACES = [
  { slug: "bighorn-100", state: "WY", start: "9:00 AM Friday (Tongue Canyon Road start; bus shuttle available)", date: "2027-06-18", limit: 35, distance: 100, goal: 1980, fade: 20,
    aids: [["Tongue River Trailhead (outbound)", 1.25, null], ["Lower Sheep Creek (outbound)", 3.5, null], ["Upper Sheep Creek (outbound)", 8.5, null], ["Dry Fork Ridge (outbound)", 13.5, "3:00 PM"], ["Kern's Cow Camp (outbound)", 19.5, null], ["Bear Camp (outbound)", 26.5, null], ["Sally's Footbridge", 30, "8:30 PM"], ["Cathedral Rock (outbound)", 33.5, null], ["Spring Marsh (outbound)", 40, null], ["Jaws Trailhead (turnaround)", 48, "4:00 AM"], ["Spring Marsh (inbound)", 56, null], ["Cathedral Rock (inbound)", 62.5, null], ["Sally's Footbridge (inbound)", 66, "10:00 AM"], ["Bear Camp (inbound)", 69.5, null], ["Kern's Cow Camp (inbound)", 76.5, null], ["Dry Fork Ridge (inbound)", 82.5, "3:00 PM"], ["Upper Sheep Creek (inbound)", 87.5, "4:30 PM"], ["Lower Sheep Creek", 92.5, null], ["Tongue River Trailhead (inbound)", 94.8, "6:45 PM"], ["Home Stretch (snacks and drinks)", 98, null], ["Scott Park Finish", 100, "8:00 PM"]],
    want: [[13.5, "3:45", "Fri 12:45 PM", "2:15 ahead"], [48, "14:21", "Fri 11:21 PM", "4:39 ahead"], [66, "20:26", "Sat 5:26 AM", "4:34 ahead"], [94.8, "30:59", "Sat 3:59 PM", "2:46 ahead"], [100, "33:00", "Sat 6:00 PM", "2:00 ahead"]] },
  { slug: "lean-horse-100", state: "SD", start: "12:00 PM Friday (Custer YMCA, 644 Crook Street)", date: "2027-07-30", limit: 32, distance: 100, goal: 1800, fade: 30,
    aids: [["Mountain", 5, null], ["Oreville", 10.6, null], ["Hill City", 15.7, null], ["Red Fern", 23.6, null], ["Mystic", 30.4, null], ["Rochford", 38.2, null], ["Nahant", 44.3, null], ["DMTM Exchange (turnaround)", 50.3, "4:00 AM Saturday"], ["Nahant", 56.3, "5:45 AM"], ["Rochford", 62.4, "7:30 AM"], ["Mystic", 70.1, "10:30 AM"], ["Red Fern", 77, "12:45 PM"], ["Hill City", 84.9, "3:00 PM"], ["Oreville", 90, "4:30 PM"], ["Mountain", 95.6, "6:30 PM"], ["Custer Track (Finish)", 100, "8:00 PM Saturday"]],
    want: [[23.6, "5:40", "Fri 5:40 PM", null], [50.3, "13:08", "Sat 1:08 AM", "2:52 ahead"], [56.3, "14:58", "Sat 2:58 AM", "2:47 ahead"], [77, "21:43", "Sat 9:43 AM", "3:02 ahead"], [100, "30:00", "Sat 6:00 PM", "2:00 ahead"]] },
  { slug: "cactus-rose-100-mile", state: "TX", start: "16:00", date: "2027-10-22", limit: 44, distance: 100, goal: 2400, fade: 10,
    aids: [["YaYa", 4.75, null], ["Nachos", 9.01, null], ["Equestrian", 15.68, null], ["Boyles", 19.99, null], ["Lodge (end of lap 1)", 25.01, null], ["Boyles", 30.03, null], ["Equestrian", 34.34, null], ["Nachos", 41.01, null], ["YaYa", 45.27, null], ["Lodge (end of lap 2)", 50.02, "Sat 2:00 PM"], ["YaYa", 54.77, "Sat 4:05 PM"], ["Nachos", 59.03, "Sat 5:57 PM"], ["Equestrian", 65.7, "Sat 8:53 PM"], ["Boyles", 70.01, "Sat 10:47 PM"], ["Lodge (end of lap 3)", 75.03, "Sun 1:00 AM"], ["Boyles", 80.05, "Sun 3:12 AM"], ["Equestrian", 84.36, "Sun 5:06 AM"], ["Nachos", 91.03, "Sun 8:02 AM"], ["YaYa", 95.29, "Sun 9:54 AM"], ["Finish", 100, "44 h limit"]],
    want: [[25.01, "9:17", "Sat 1:17 AM", null], [50.02, "19:03", "Sat 11:03 AM", "2:57 ahead"], [75.03, "29:18", "Sat 9:18 PM", "3:42 ahead"], [95.29, "37:57", "Sun 5:57 AM", "3:57 ahead"], [100, "40:00", "Sun 8:00 AM", "4:00 ahead"]] },
  { slug: "speedgoat-50k", state: "UT", start: "06:30", date: "2027-07-24", limit: 13, distance: 31.1, goal: 690, fade: 10,
    aids: [["Water Only 1", 4.3, null], ["Hidden Peak 1", 9.6, "10:10 AM"], ["AF Canyon (hydration station)", 15.3, null], ["Water Pipe (water only)", 18.6, null], ["Mineral Basin", 20.1, "1:45 PM"], ["Tunnel", 22.9, "3:20 PM"], ["Hidden Peak 2", 25.6, "5:15 PM"], ["Water Only 2", 30.9, null], ["Finish", 31.1, "13 h limit"]],
    want: [[4.3, "1:28", "Sat 7:58 AM", null], [9.6, "3:19", "Sat 9:49 AM", "0:21 ahead"], [20.1, "7:11", "Sat 1:41 PM", "0:04 ahead"], [25.6, "9:18", "Sat 3:48 PM", "1:27 ahead"], [31.1, "11:30", "Sat 6:00 PM", "1:30 ahead"]] },
  { slug: "pikes-peak-ascent", state: "CO", start: "7:00 AM (rolling wave start)", date: "2027-09-18", limit: 6.5, distance: 13.32, goal: 345, fade: 20,
    aids: [["Top of the W's", 3.1, null], ["No Name Creek", 4.3, "1:40:00 elapsed"], ["Bob's Road (self-serve water)", 5.3, null], ["Barr Camp", 7.6, "3:00:00 elapsed"], ["A-Frame", 10.2, "4:30:00 elapsed"], ["Summit (finish)", 13.3, "6:30:00 elapsed"]],
    want: [[3.1, "1:09", "Sat 8:09 AM", null], [4.3, "1:38", "Sat 8:38 AM", "0:02 ahead"], [7.6, "3:02", "Sat 10:02 AM", "misses by 0:02"], [10.2, "4:13", "Sat 11:13 AM", "0:17 ahead"], [13.3, "5:45", "Sat 12:45 PM", "0:45 ahead"]] },
  { slug: "cocodona-250", state: "AZ", start: "5:00 am", date: "2027-05-02", limit: 125, distance: 253.5, goal: 6600, fade: 20,
    aids: [["Cottonwood Creek", 7.4, "Sun 9:50 AM"], ["Water station 1", 10.4, null], ["Water station 2", 24.6, null], ["Lane Mountain", 32.5, "Sun 10:45 PM"], ["Crown King", 36.6, "Sun 11:55 PM"], ["Arrastra Creek", 51, "Mon 7:00 AM"], ["Kamp Kipa", 60.8, "Mon 2:00 PM"], ["Camp Wamatochick", 67.4, "Mon 4:45 PM"], ["Whiskey Row", 75.6, "Mon 10:00 PM"], ["Watson Lake", 82.8, "Tue 3:30 AM"], ["Fain Ranch", 96.5, "Tue 6:00 AM"], ["Mingus Mountain", 107.2, "Tue 1:00 PM"], ["Jerome", 124.2, "Tue 8:30 PM"], ["Dead Horse", 132.9, "Wed 12:00 AM"], ["Deer Pass", 146.9, "Wed 4:45 AM"], ["Water station 3", 153.6, null], ["Sedona Posse Grounds", 159.1, "Wed 12:00 PM"], ["Water station 4", 170.4, null], ["Schnebly Hill", 175.7, "Wed 9:00 PM"], ["Munds Park", 190.1, "Thu 2:45 AM"], ["Kelly Canyon", 202.8, "Thu 8:00 AM"], ["Fort Tuthill", 211.1, "Thu 12:45 PM"], ["Walnut Canyon", 227.2, "Thu 7:45 PM"], ["Wildcat Hill", 234.2, "Thu 10:45 PM"], ["Trinity Heights", 250, "Fri 8:15 AM"], ["Finish", 253.5, "125 h limit"]],
    want: [[7.4, "2:39", "Sun 7:39 AM", "2:11 ahead"], [75.6, "28:37", "Mon 9:37 AM", "12:23 ahead"], [132.9, "52:41", "Tue 9:41 AM", "14:19 ahead"], [190.1, "78:44", "Wed 11:44 AM", "15:01 ahead"], [253.5, "110:00", "Thu 7:00 PM", "15:00 ahead"]] },
  { slug: "moab-240", state: "UT", start: "Friday, October 8, 2027 at 6:00 a.m.", date: "2027-10-08", limit: 112, distance: 241.8, goal: 6000, fade: 30,
    aids: [["Hidden Valley", 8.3, null], ["Amasa Back", 16.8, "Fri 1:00 PM"], ["Base Camp", 29.1, "Fri 6:30 PM"], ["The Oasis", 53.5, "Sat 4:30 AM"], ["Indian Creek (sleep)", 67.8, "Sat 10:30 AM"], ["The Island", 81.6, "Sat 4:30 PM"], ["Bridger Jack (sleep)", 96.5, "Sat 11:59 PM"], ["Shay Mountain (sleep)", 114.2, "Sun 9:00 AM"], ["Monticello Lake", 126.4, "Sun 3:00 PM"], ["Dry Valley", 143.8, "Sun 10:30 PM"], ["The Needles", 157.7, "Mon 5:00 AM"], ["Road 46 (sleep)", 171.1, "Mon 10:30 AM"], ["Pole Canyon", 188.4, "Mon 6:30 PM"], ["Geyser Pass (sleep)", 202.7, "Tue 3:30 AM"], ["Porcupine Rim", 223.6, "Tue 1:30 PM"], ["Finish (Moab)", 241.8, "Tue 10:00 PM"]],
    want: [[16.8, "5:16", "Fri 11:16 AM", "1:44 ahead"], [96.5, "33:39", "Sat 3:39 PM", "8:20 ahead"], [143.8, "53:11", "Sun 11:11 AM", "11:19 ahead"], [202.7, "80:18", "Mon 2:18 PM", "13:12 ahead"], [241.8, "100:00", "Tue 10:00 AM", "12:00 ahead"]] },
  { slug: "javelina-jundred", state: "AZ", start: "6:00 AM (Wave 1, sub-24hr); 6:30 AM (Wave 2)", date: "2027-10-30", limit: 30, distance: 100, goal: 1620, fade: 20,
    aids: [["Coyote Camp (loop 1)", 3.9, null], ["Jackass Junction (loop 1)", 10.3, null], ["Rattlesnake Ranch (loop 1)", 15.4, null], ["Javelina Jeadquarters (end of loop 1)", 22.3, null], ["Javelina Jeadquarters (end of loop 4; must start loop 5)", 80.65, "6:00 AM Sunday for Wave 1 (6:30 AM for Wave 2)"], ["Javelina Jeadquarters (Finish)", 100.1, "12:00 PM Sunday for Wave 1 (30 hours from wave start)"]],
    want: [[3.9, "0:52", "Sat 6:52 AM", null], [22.3, "5:10", "Sat 11:10 AM", null], [80.65, "20:59", "Sun 2:59 AM", "3:01 ahead"], [100.1, "27:00", "Sun 9:00 AM", "3:00 ahead"]] },
  { slug: "run-rabbit-run-100", state: "CO", start: "Friday 9:00 AM (Tortoises; men over 60 and women over 50 may start at 7:00 AM). Hares start at 1:00 PM.", date: "2027-09-17", limit: 36, distance: 100, goal: 2040, fade: 20,
    aids: [["Mt. Werner", 5.3, "Fri 3:30 PM"], ["Fish Creek Falls", 17.6, "Fri 6:00 PM"], ["Long Lake", 24.2, null], ["Summit Lake", 30, null], ["Dry Lake", 44.4, null], ["Olympian Hall", 50.6, null], ["Olympian Hall (2nd visit)", 63.3, "Sat 7:45 AM"], ["Dry Lake (2nd visit)", 69.5, "Sat 10:00 AM"], ["Summit Lake (2nd visit)", 80.3, "Sat 3:00 PM"], ["Long Lake (2nd visit)", 88.9, "Sat 5:30 PM"], ["Mt. Werner (2nd visit)", 95.3, "Sat 7:45 PM"], ["Finish (Steamboat Resort base)", 101.7, "Sat 9:00 PM"]],
    want: [[5.3, "1:28", "Fri 10:28 AM", "5:02 ahead"], [50.6, "15:22", "Sat 12:22 AM", null], [63.3, "19:43", "Sat 4:43 AM", "3:02 ahead"], [95.3, "31:30", "Sat 4:30 PM", "3:15 ahead"], [101.7, "34:00", "Sat 7:00 PM", "2:00 ahead"]] },
  { slug: "pinhoti-100", state: "AL", start: "6:00 AM CST (Pine Glen Campground)", date: "2027-11-06", limit: 32, distance: 100.38, goal: 1800, fade: 20,
    aids: [["High Rock", 7, null], ["Shoal Creek", 13.8, null], ["Aid 3", 18.8, null], ["Hwy 431", 23.24, null], ["Morgan Lake (drop bag)", 28.25, null], ["CC Road", 36.24, null], ["Lake Cheaha (drop bag)", 43.52, null], ["Silent Trail (water only)", 45.92, null], ["Hubbard Creek", 52.74, null], ["Adams Gap (drop bag)", 57.14, null], ["Clairmont Gap", 62.14, null], ["Chandler (water only)", 67.29, null], ["Porter's Gap (drop bag)", 70.63, null], ["Pinnacle", 76.38, null], ["Wormy's Pulpit", 81.38, null], ["Bulls Gap (drop bag)", 87.98, null], ["Watershed", 95.88, null], ["Finish", 100.38, "32 h limit"]],
    want: [[52.74, "14:24", "Sat 8:24 PM", null], [67.29, "18:54", "Sun 12:54 AM", null], [76.38, "21:50", "Sun 2:50 AM", null], [87.98, "25:42", "Sun 6:42 AM", null], [100.38, "30:00", "Sun 11:00 AM", "2:00 ahead"]] },
  { slug: "pistol-ultra-100", state: "TN", start: "Saturday 8:00 AM", date: "2027-03-13", limit: 32, distance: 100, goal: 1800, fade: 20,
    aids: [],
    want: [[50, "13:38", "Sat 9:38 PM", null], [60, "16:41", "Sun 12:41 AM", null], [70, "19:51", "Sun 4:51 AM", null], [90, "26:31", "Sun 11:31 AM", null], [100, "30:00", "Sun 3:00 PM", "2:00 ahead"]] },
  { slug: "rio-del-lago-100", state: "CA", start: "5:00 AM (2026 edition)", date: "2027-11-06", limit: 30, distance: 100, goal: 1680, fade: 20,
    aids: [["Willow Creek", 9.3, null], ["Black Miners Bar", 17.2, null], ["Beals Point (crew, drop bags)", 21.7, "Sat 11:30 AM"], ["Granite Beach (crew)", 25.4, null], ["Horseshoe Bar", 32.2, null], ["Rattlesnake Bar (crew, drop bags)", 34.8, "Sat 3:50 PM"], ["Cardiac (water only)", 41, null], ["Overlook (crew, drop bags, pacers)", 44, "Sat 6:40 PM"], ["No Hands Bridge", 48, "Sat 7:50 PM"], ["Auburn Lake Trails (drop bags)", 58.6, "Sat 10:55 PM"], ["Cool Fire Station (crew, pacers)", 67.8, "Sun 1:45 AM"], ["No Hands Bridge", 73.7, null], ["Overlook (crew, drop bags, pacers)", 77.7, "Sun 4:20 AM"], ["Cardiac (water only)", 80.7, null], ["Rattlesnake Bar (crew, drop bags, pacers)", 86.9, "Sun 7:05 AM"], ["Horseshoe Bar", 89.5, null], ["Granite Beach", 96.3, null], ["Finish, Beals Point", 100, "Sun 11:00 AM"]],
    want: [[21.7, "5:13", "Sat 10:13 AM", "1:17 ahead"], [67.8, "17:52", "Sat 10:52 PM", "2:53 ahead"], [77.7, "20:52", "Sun 1:52 AM", "2:28 ahead"], [86.9, "23:45", "Sun 3:45 AM", "2:20 ahead"], [100, "28:00", "Sun 8:00 AM", "2:00 ahead"]] },
];
/** The race as the site stores it, through the same planData() the pages use. */
const data = (c) => { const aids = c.aids.map(([name, mile, cutoff]) => ({ name, mile, cutoff }));
  return planData({ state: c.state, country: "USA", edition_date: c.date, distance_mi: c.distance, facts: { distance_mi: c.distance, start_time: c.start, time_limit_hours: c.limit, sources: [] } }, aids); };
const row = (p, mile) => p.rows.findLast((r) => r.mile === mile) || p.rows.at(-1);

let sums = 0;
for (const c of RACES) test(`${c.slug}: race times, times of day and cutoffs`, () => {
  const p = P.plan(data(c), { goal: c.goal, fade: c.fade });
  for (const [mile, elapsed, clock, left] of c.want) {
    const r = row(p, mile), got = [P.dur(r.elapsed), r.clock, P.ahead(r)?.text ?? null];
    assert.deepEqual(got, [elapsed, clock, left], `mile ${mile}`); sums += left == null ? 2 : 3;
  }
});
test("that was more than 60 sums", () => assert.ok(sums >= 60, String(sums)));

const at = (state, date, start, hours, more) => clockShift({ state, edition_date: date, ...more }, start * 60, hours);
test("clock change: only races that run through 2:00 AM on the day, in states that change", () => {
  assert.deepEqual(at("AL", "2027-11-06", 6, 32), { at: 1560, by: -60 }); assert.deepEqual(at("TN", "2027-03-13", 8, 32), { at: 1560, by: 60 });
  assert.deepEqual(at("UT", "2028-11-03", 6, 100), { at: 2 * 1440 + 120, by: -60 }, "a 200-miler from Friday"); assert.deepEqual(at("UT", "2026-10-31", 6, 30), { at: 1560, by: -60 });
  assert.equal(at("AL", "2027-11-06", 6, 12), null, "over before the night"); assert.equal(at("AL", "2027-11-07", 6, 12), null, "starts after the change"); assert.equal(at("AL", "2027-11-13", 6, 32), null, "a week later");
  assert.equal(at("AZ", "2027-11-06", 6, 32), null); assert.equal(at("HI", "2027-03-13", 6, 36), null); assert.equal(at("", "2027-11-06", 6, 32), null); assert.equal(at("ON", "2027-11-06", 6, 32, { country: "Canada" }), null);
  assert.equal(at("AL", null, 6, 32), null);
});
const change = (by, more) => ({ distance: 100, start: "6:00 AM Saturday", date: "2027-11-06", limit: 30, year: 2027, raceYear: 2027, shift: { at: 1560, by }, aids: [{ name: "A", mile: 50, cutoff: "Sat 9:00 PM" }, { name: "B", mile: 80, cutoff: "Sun 8:00 AM" }, { name: "Finish", mile: 100, cutoff: null }], ...more });
test("clock change: the time to a cutoff is never too long, and the page says so", () => {
  const left = (D, o) => P.plan(D, { goal: 1500, fade: 0, ...o }).rows.map((r) => P.ahead(r)?.text), said = (D) => P.notes(D, P.plan(D, { goal: 1500, fade: 0 }), true).join("\n");
  assert.deepEqual(left(change(-60)), ["2:30 ahead", "6:00 ahead", "5:00 ahead"]); assert.deepEqual(left(change(60)), ["2:30 ahead", "5:00 ahead", "5:00 ahead"]);
  assert.equal(P.plan(change(-60), { goal: 1500, fade: 0 }).rows[2].clock, "Sun 6:00 AM"); assert.equal(P.plan(change(60), { goal: 1500, fade: 0 }).rows[2].clock, "Sun 8:00 AM");
  assert.match(said(change(-60)), /clocks go back an hour at 2:00 AM on Sunday, during this race\. .*We do not count on it\./); assert.match(said(change(60)), /clocks go forward .*We count one hour less\./);
  assert.match(said(change(-60, { est: 1 })), /if the race is on the expected date/); assert.match(said(change(-60, { aids: [] })), /The time limit counts race hours/);
  assert.doesNotMatch(said(change(0, { shift: undefined })), /clocks/);
  assert.equal(P.plan(change(-60), { goal: 300, fade: 0, start: 27 * 60 }).rows[2].clock, "Sun 8:00 AM", "a start after the change is on the new time");
});
test("a water stop just before the line is not the finish", () => {
  assert.equal(P.atLine({ name: "Water Only 2", mile: 30.9 }, 31.1), false); assert.equal(P.atLine({ name: "Scott Park", mile: 99.8 }, 100), true); assert.equal(P.atLine({ name: "Water and finish", mile: 100 }, 100), true);
});
test("pace a mile is cut to the second, never 12:60", () => {
  assert.deepEqual([12.995, 15.6, 14.0, 16.9999, 11.999].map(pace), ["12:59", "15:36", "14:00", "16:59", "11:59"]);
});
