// Eight made-up races in the shape of the live export. Slugs are real where a page builder has a rule for that slug
// (qualifier lists, crew sheets); every number, date and address in here is invented. Clock for all tests: BUILD_TIME below.
export const BUILD_TIME = "2026-12-22T18:00:00Z";
export const INDEXNOW_KEY = "0123456789abcdef0123456789abcdef";

const content = (title, more = {}) => ({
  title: `${title} Training Plan`, meta_description: `${title}: made-up course facts, cutoffs and a pace calculator for the ${title} test guide.`,
  intro: `${title} is a made-up race for tests.`, course_summary: "One big climb, then rolling trail back to town.",
  key_challenges: [{ title: "The climb", detail: "It comes early." }], training_focus: [{ title: "Hills", detail: "Hike them once a week." }],
  preview: { note: "Easy start.", weeks: [{ label: "Week 1", focus: "Base", days: ["Mon: rest", "Tue: 5 mi"] }] },
  race_day: ["Start slow."], faq: [{ q: `When is ${title}?`, a: "See the date above." }], stats: {}, pin_title: title, pin_description: title, ...more,
});
const weather = { avg_high_f: 78, avg_low_f: 49, hottest_f: 91, coldest_f: 38, rain_day_pct: 22, years: "2016-2025", days: 70 };
const race = (slug, name, o) => ({
  slug, name, city: "Testville", state: "UT", lat: 41.9, lon: -111.8, website: `https://${slug}.example/`, distance_mi: o.facts.distance_mi, weather,
  published_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-20T00:00:00Z", date_estimated: false, ...o,
  content: content(name, o.content), facts: { official_name: name, official_website: `https://${slug}.example/`, start_time: "6:00 AM MDT, Saturday", sources: [{ url: `https://${slug}.example/info`, fields: "race date and start time" }], ...o.facts },
});
const reg = (o) => ({ type: "first-come", status: "open", checked: "2026-12-18", source_url: "https://entry.example/", note: "Enter on the race website.", ...o });
const aid = (...rows) => rows.map(([name, mile, cutoff = null]) => ({ name, mile, cutoff }));

/** Fresh copy every time, so one test cannot change another's races. */
export function fixture() {
  const races = [
    // 1. A normal race: full aid list, confirmed date, open entry. The stored station count wrongly includes the finish row.
    race("bear-100", "Bear 100", { edition_date: "2027-08-20",
      content: { stats: { aid_count: 5, gain_per_mile_ft: 210, longest_gap: { miles: 30, from: "Ridge" } } },
      facts: { distance_mi: 100, distance_label: "100 miles", elevation_gain_ft: 21000, time_limit_hours: 36, course_type: "point-to-point", entry: "Open registration.", registration: reg(),
        aid_stations: aid(["Creek", 15, "Sat 11:00 AM"], ["Ridge", 45], ["Saddle checkpoint", 62], ["Lake", 75, "Sun 9:00 AM"], ["Finish", 100, "Sun 6:00 PM"]) } }),
    // 2. A lap race: 4 laps, 2 stations, every pass listed, start row at mile 0, start/finish passed on each lap.
    race("lap-test-100", "Lap Test 100", { state: "TX", city: "Loopton", lat: 29.7, lon: -99.1, edition_date: "2027-08-28",
      content: { stats: { aid_count: 2 } },
      facts: { distance_mi: 100, distance_label: "100 miles", time_limit_hours: 32, course_type: "multi-loop", registration: reg({ closes: "2027-08-01" }),
        aid_stations: aid(["Start", 0], ["Far Side (lap 1)", 12.5], ["Start/Finish (lap 1)", 25], ["Far Side (lap 2)", 37.5], ["Start/Finish (lap 2)", 50], ["Far Side (lap 3)", 62.5], ["Start/Finish (lap 3)", 75], ["Far Side (lap 4)", 87.5], ["Finish", 100]) } }),
    // 3. No aid list published at all, and the research notes for it leaked field names and notes-to-self.
    race("no-list-100", "No List 100", { state: "TX", city: "Drytown", lat: 30.1, lon: -98.2, edition_date: "2027-08-14",
      content: { stats: { aid_count: null } },
      facts: { distance_mi: 100.5, distance_label: "100.5 miles", time_limit_hours: 30, course_type: "loop", registration: reg({ status: "not_announced", note: "I could not find an opening date. The race says entry opens in spring." }),
        aid_list_note: "I did not find a full list; aid_stations left empty.", date_note: "August 14, 2027 is on the race calendar. Your note said 2026. I did not find a 2028 date.",
        sources: [{ url: "https://no-list-100.example/a", fields: "official_name, edition_date, date_status, date_note, start_time, time_limit_hours, distance_mi, elevation_gain_ft" },
          { url: "https://no-list-100.example/b_c", fields: "Not in any source: low_point_ft, finish_rate_pct" }] } }),
    // 4. The race has not announced its date; its finish is listed just short of the full distance, under a name of its own.
    race("estimated-100k", "Estimated 100", { state: "TN", city: "Hillton", lat: 35.6, lon: -84.2, edition_date: "2027-08-07", date_estimated: true,
      content: { stats: { aid_count: 3 } },
      facts: { distance_mi: 100, distance_label: "100 miles", time_limit_hours: 30, course_type: "point-to-point", start_time: "5:00 AM", registration: reg({ status: "not_announced", type: "first-come" }),
        aid_stations: aid(["Mill", 30], ["Gap", 60], ["Village Finish", 99.4]) } }),
    // 5. A full race with a "no aid" checkpoint and a "The" name.
    race("full-50", "The Full 50", { state: "OR", city: "Pinewood", lat: 44.1, lon: -121.6, edition_date: "2027-08-21",
      content: { stats: { aid_count: 3 } },
      facts: { distance_mi: 50, distance_label: "50 miles", elevation_gain_ft: 7000, time_limit_hours: 13, course_type: "out-and-back", registration: reg({ status: "sold_out", note: "The 2027 field is full. There is a waitlist." }),
        aid_stations: aid(["Bridge", 10], ["Lookout (no aid)", 20], ["Dam", 30], ["Bridge again", 40]) } }),
    // 6. A lottery whose window has closed, still stored as "open".
    race("vermont-100", "Vermont 100", { state: "VT", city: "West Hill", lat: 43.5, lon: -72.5, edition_date: "2027-08-15",
      facts: { distance_mi: 100, distance_label: "100 miles", time_limit_hours: 30, registration: reg({ type: "lottery", status: "open", opens: "2026-12-01", closes: "2026-12-15", note: "Enter the lottery by December 15." }),
        aid_list_note: "Drop bag stops only.", aid_stations: aid(["Barn", 21], ["Camp", 47]) } }),
    // 7. A 50K with a confirmed date and entry that opens later (reminder box, calendar file, dated plan).
    race("soon-50k", "Soon 50K", { state: "UT", edition_date: "2027-08-29",
      facts: { distance_mi: 31.4, distance_label: "50K", time_limit_hours: 9, course_type: "loop", registration: reg({ status: "not_open", opens: "2027-01-15", note: "Entry opens Jan 15 at 8:00 AM MT." }),
        aid_stations: aid(["Spring", 8], ["Spring again", 22], ["Finish (Town Hall)", 31.4]) } }),
    // 8. A marathon with almost nothing on file: no registration, weather, start time or sources. Characters that must be escaped.
    race("bare-marathon", "Bare & Bold Marathon", { state: "OR", city: null, lat: null, lon: null, edition_date: null, weather: null,
      facts: { distance_mi: 26.2, start_time: null, sources: null, official_name: `Bare & Bold "Marathon" <2027>` } }),
  ];
  return { races, offers: {}, indexnow_key: INDEXNOW_KEY };
}

// The same races copied under more names, so the hub pages that need a minimum number of races are built too.
const COPIES = { "bear-100": ["western-states-100", "hardrock-100", "wasatch-100", "cascade-crest-100", "imtuf-100"], "vermont-100": ["leadville-100"], "estimated-100k": ["superior-100"], "soon-50k": ["copy-a-50k", "copy-b-50k"], "full-50": ["copy-50"] };
export function crowd() {
  const f = fixture();
  for (const [from, slugs] of Object.entries(COPIES)) for (const slug of slugs) {
    const r = structuredClone(f.races.find((x) => x.slug === from)), name = slug.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
    f.races.push({ ...r, slug, name, content: { ...r.content, title: `${name} Training Plan`, meta_description: `${name} made-up test guide.` }, facts: { ...r.facts, official_name: name } });
  }
  // Finish rates: one race on the finish-rate page with its real 2026 starters, one with an entry cap as field size.
  Object.assign(f.races.find((x) => x.slug === "western-states-100").facts, { finish_rate_pct: 87, field_size: 370 });
  Object.assign(f.races.find((x) => x.slug === "cascade-crest-100").facts, { finish_rate_pct: 70, field_size: 180 });
  return f;
}
