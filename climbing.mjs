// Where each climbing figure of our 95 to 110 mile races comes from, and the few we put right (Dec 23 2026).
// One number per race: facts.elevation_gain_ft. Every page, the plan maker, the lists and the kit pages take it from there, after climb() below has put it right.
// CLIMB: slug -> { ft, by, url, checked, note }. by: "race" = the race's own page or manual, "entry" = its sign-up page, "listing" = somebody else's list, because we found no figure from the race,
// "unproven" = we could not find it again anywhere (url = where we looked). That list may only get shorter (tests/climbing.test.mjs).
// checked = the day we read it there. A guide whose figure is not in here, or is another one, gets a ::warning:: at every build (climbWarnings).
const R = "race", E = "entry", L = "listing", U = "unproven", D = "2026-12-23";
const row = (ft, by, url, note) => ({ ft, by, url: `https://${url}`, checked: D, ...(note ? { note } : {}) });
export const CLIMB = {
  "angeles-crest-100-mile-endurance-run-ac100": row(20000, E, "ultrasignup.com/register.aspx?did=144835"),
  "arkansas-traveller-100": row(12000, E, "runsignup.com/Race/AR/Perryville/ArkansasTraveller100", "2026 page"),
  "bear-100": row(20363, R, "bear100.com/Content/Data/Bear_100_Runner's_Manual_2026.pdf", "2026 manual. The home page says 20,321 and names no year; we keep the figure of the course that was run last"),
  "bighorn-100": row(20500, R, "bighorntrailrun.com/"),
  "black-hills-100": row(16779, R, "www.blackhills100.com/course-information/"),
  "brink-100": row(22800, R, "siskiyououtback.com/100m"),
  "bryce-canyon-100": row(14002, R, "www.aravaiparunning.com/bryce/"),
  "burning-river-100": row(8000, R, "www.westernreserveracing.com/burning-river-endurance-run-and-relay"),
  "cactus-rose-100-mile": row(10000, R, "www.tejastrails.com/cactus", "about 2,500 ft up and down per lap, 4 laps. UltraRunning's calendar lists 10,341"),
  "canal-corridor-100": row(2000, R, "www.seotrevents.com/canalcorridor"),
  "canyons-100": row(18209, R, "canyons.utmb.world/races/100M", "5,550 m"),
  "cascade-crest-100": row(23000, R, "www.cascadecrest100.com/course-alt-route", "the usual course; the race says another one is very likely in 2027"),
  "crazy-mountain-100": row(23000, R, "crazymountainultra.com/"),
  "cruel-jewel-100": row(33000, R, "dumassevents.com/cruel-jewel-100/"),
  "eastern-states-100": row(20000, R, "estea.org/eastern-states-100"),
  "grindstone-100": row(21000, R, "grindstone.utmb.world/races/100M"),
  "hardrock-100": row(33441, R, "www.hardrock100.com/files/manuals/HR100-2026-Hardrock-Runners-Manual.pdf"),
  "hellbender-100": row(20000, R, "www.hellbender100.com/course"),
  "hennepin-hundred": row(1000, L, "trainerday.com/events/us/the-hennepin-hundred-2026"),
  "high-lonesome-100": row(23500, R, "www.highlonesome100.com/"),
  "hurt-100": row(24500, R, "hurt100.com/book-of-hurt-2027-alternate-course/"),
  "imtuf-100": row(22000, R, "www.imtuf.com/IMTUF100"),
  "indiana-trail-100": row(6000, L, "ultrarunning.com/calendar/event/indiana-trail-100"),
  "javelina-jundred": row(6296, R, "www.aravaiparunning.com/javelina/"),
  "kettle-moraine-100": row(8801, R, "www.kettlemoraine100.com/trail", "the race says about 8,800"),
  "kodiak-100": row(15998, R, "kodiak.utmb.world/races/100M", "the race gives metres"),
  "leadville-100": row(15492, R, "www.leadvilleraceseries.com/run/leadvilletrail100run/", "the traditional course. The 2027 course is not announced; see YEAR for 2026"),
  "lean-horse-100": row(7162, R, "leanhorseultra.com/course-information/"),
  "massanutten-mountain-trails-100-mile-run-mmt-100": row(18200, R, "new.vhtrc.org/races/mmt"),
  "midstate-massive-ultra-trail-100-mile": row(13615, R, "www.newenglandraceevents.com/midstate-ultra-trail-course"),
  "mines-of-spain-100": row(14000, R, "minesofspain100.com/course/"),
  "mogollon-monster-100": row(15900, R, "www.aravaiparunning.com/mogollon-monster/"),
  "mohican-100": row(14118, L, "www.goatmaps.com/races/mohican", "our guide says it is also the total of the race's 2022 pace chart"),
  "mountain-lakes-100": row(11700, R, "gobeyondracing.com/races/mountain-lakes-100/"),
  "oil-creek-100-trail-runs": row(17785, R, "oc100trailruns.org/course/", "the 2026 sign-up page says 17,627"),
  "old-dominion-100": row(14000, R, "www.olddominionrun.com/race.html"),
  "ouray-100": row(41862, R, "www.ouray100.com/"),
  "outlaw-100": row(17500, E, "ultrasignup.com/register.aspx?did=137338"),
  "pinhoti-100": row(14000, L, "ultramarathondatabase.com/races/pinhoti-100"),
  "plain-100-endurance-runs": row(21000, E, "ultrasignup.com/register.aspx?did=145545"),
  "potawatomi-trail-100": row(15000, E, "ultrasignup.com/register.aspx?did=142640", "1,500 ft per 10-mile loop"),
  "rabid-raccoon-100": row(15200, U, "ultrarunning.com/calendar/event/rabid-raccoon-100", "our guide names this page; on the day we read it, it gave no figure"),
  "rio-del-lago-100": row(13458, R, "www.rio100mile.com/", "2026 page"),
  "rocky-raccoon-100": row(6250, R, "www.tejastrails.com/rocky100"),
  "run-rabbit-run-100": row(20391, R, "runrabbitrunsteamboat.com/the-course/"),
  "salt-flats-100": row(5709, U, "saltflatsenduranceruns.com/course", "the course page shows a profile without a total; we found no page that gives this figure"),
  "san-diego-100": row(15600, E, "ultrasignup.com/register.aspx?did=139173"),
  "scout-mountain-ultras-100-mile": row(22000, R, "scoutmountainultras.com/general-info", "its map page measures 21,387"),
  "superior-100": row(17350, R, "www.superiorfalltrailrace.com/100-mile-info/"),
  "tahoe-rim-trail-100": row(18140, R, "trter.com/details/100-mile-event/", "the sign-up page says about 20,000"),
  "tunnel-hill-100": row(1800, R, "www.tunnelhill100.com/race-details.html"),
  "umstead-100": row(8000, R, "umstead100.org/course.html"),
  "ute-100": row(24000, E, "ultrasignup.com/register.aspx?dtid=70551", "the race's 2026 page says 25,000 and, by its map, 23,356"),
  "vermont-100": row(17000, R, "vermont100.com/race-details/"),
  "wasatch-100": row(24000, R, "wasatch100.com/"),
  "western-states-100": row(18090, R, "www.wser.org/course-description/", "2,550 ft in the first climb and 15,540 after it"),
  "zion-100": row(10481, R, "www.aravaiparunning.com/zion/"),
  "zumbro-100": row(13500, R, "www.zumbroendurancerun.com/100-mile-info/"),
};

/** A year that was run on another course. The finish rates of that year stand next to this climb, not next to the guide's. */
export const YEAR = { "leadville-100": { 2026: 13357 } };

// The figures we put right: the old one, and the sentences that repeat it. Used only while the export still has the old text; the same changes stand in
// RACE-CORRECTIONS/all.sql for the database. Once that ran, the build log says that the line here can go.
export const CLIMB_FIXES = [
  { slug: "cactus-rose-100-mile", was: 10341, text: [
    ["course_summary", "and the UltraRunning calendar lists 10,341 feet of elevation gain for the 100-mile.", "so about 10,000 feet for the 100-mile."],
    ["key_challenges", "The listed gain of 10,341 feet works out to about 103 feet per mile across the 100-mile course.", "Four laps add up to about 10,000 feet, or about 100 feet per mile."],
    ["training_focus", "The course averages about 103 feet of gain per mile.", "The course averages about 100 feet of gain per mile."],
  ] },
  { slug: "leadville-100", text: [
    ["course_summary", "and the 15,492 ft figure here is for the traditional course.", "and the 15,492 ft figure here is for the traditional course. The 2026 course had 13,357 ft."],
  ] },
];

export const swap = (v, was, now) => {
  let n = 0;
  if (JSON.stringify(v ?? null).includes(JSON.stringify(now).slice(1, -1))) return null; // already right, also when the new text holds the old one
  const go = (x) => typeof x === "string" ? x.split(was).map((p, i) => (i && n++, p)).join(now) : Array.isArray(x) ? x.map(go) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, go(y)])) : x;
  const out = go(v);
  return n === 1 ? out : null;
};
/** The race with its climbing figure and the sentences about it put right. All or nothing: when one old text is gone, the database wins and say() gets one line. */
export function climb(r, say = () => {}, fixes = CLIMB_FIXES) {
  const x = fixes.find((f) => f.slug === r.slug);
  if (!x) return r;
  const gone = () => { say(`The climbing fix for ${x.slug} in climbing.mjs is not used: the database has another text now. Take the line out.`); return r; };
  if (x.was && Number(r.facts?.elevation_gain_ft) !== x.was) return gone();
  const content = { ...r.content };
  for (const [key, was, now] of x.text) { const v = swap(content[key], was, now); if (v == null) return gone(); content[key] = v; }
  return { ...r, content, facts: x.was ? { ...r.facts, elevation_gain_ft: CLIMB[x.slug].ft } : r.facts };
}

/** Feet of climbing per mile, worked out from the one figure, so it can never belong to an older one. */
export const perMile = (f) => { const ft = Number(f?.elevation_gain_ft), mi = Number(f?.distance_mi); return ft > 0 && mi > 0 ? Math.round(ft / mi) : null; };

/** One line for each 95 to 110 mile race whose climbing figure has no source here, or is not the one we read there. */
export function climbWarnings(races, list = CLIMB) {
  const out = [];
  for (const r of races) {
    const ft = Number(r.facts?.elevation_gain_ft) || null, mi = Number(r.facts?.distance_mi || r.distance_mi || 0), c = list[r.slug];
    if (mi < 95 || mi > 110 || (!ft && !c)) continue;
    if (!c) out.push(`${r.slug}: ${ft} ft of climbing has no source in climbing.mjs`);
    else if (c.ft !== ft) out.push(`${r.slug}: the guide says ${ft || "no"} ft of climbing, climbing.mjs read ${c.ft} at ${c.url}`);
  }
  return out;
}
