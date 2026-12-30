// Race week answers on six guides (job 1194, Dec 24 2026): pickup, drop bags, parking, crew, tracking and the last day to give up a place, near the top of the guide.
// Every line is from the race's own page or its sign-up page; read = the day of the copy we read. What the race has not said goes in `open`, never guessed.
// A line with `until` leaves after that day, and the whole block leaves two days after the start. Look again on `look` (queue jobs of the same day).
import { DAY, isDay } from "./entrystatus.mjs";

const HURT = "https://hurt100.com/book-of-hurt-2027-alternate-course/";
const SOB_GUIDE = "https://khraces.com/wp-content/uploads/2026/12/2027-SEAN-OBRIEN-100K-50-MILE-ATHLETE-GUIDE-updated.pdf", SOB_PAGE = "https://www.khraces.com/series/sean-obrien-trail-runs", SOB_ENTRY = "https://ultrasignup.com/register.aspx?did=137739";
const ROCKY = "https://www.tejastrails.com/rocky100", TEJAS = "https://www.tejastrails.com/policies";
const OUTLAW = "https://ultrasignup.com/register.aspx?dtid=66014";
const BLACK = "https://www.aravaiparunning.com/blackcanyon/", BLACK_ENTRY = "https://ultrasignup.com/register.aspx?did=137436";
const LOVIT_ENTRY = "https://ultrasignup.com/register.aspx?dtid=65744", LOVIT = (p) => `https://www.runlovit.com/${p}`;
const D30 = "2026-12-30", D24 = "2026-12-24", D23 = "2026-12-23", D8 = "2026-12-08";
const row = (label, text, url, read = D24, until = null) => ({ label, text, url, read, until });

export const WEEK = {
  "hurt-100": { day: "2027-01-16", look: "2027-01-08", rows: [
    row("Briefing", "Friday, January 15 at 10:00 AM, Keehi Lagoon Memorial Park. It is mandatory, and you get your runner bag there.", HURT),
    row("Bib and tracker", "Saturday, 4:45 to 5:45 AM at Makiki, before the 6:00 AM start.", HURT),
    row("Drop bags", "Bring them to Makiki on Saturday from 4:45 AM, no bigger than 12 by 12 by 18 inches. Collect them by 6:15 PM Sunday at the Halau Ku Mana School lot.", HURT),
    row("Parking", "Each runner gets one pass for one vehicle at Halau Ku Mana School. No runner or crew vehicles above the green gate at Makiki.", HURT),
    row("Crew", "Makiki, and Manoa from 10:00 AM Saturday. Never Nuuanu: if your crew or pacer shows up there, you can be disqualified.", HURT),
    row("If you can't start", "Tell the race's Director of Race Admission. A no-show who says nothing is banned for three years. The last day for any refund was November 17, 2026.", HURT),
    row("If you stop", "Tell a race official. If you leave without a word, a search can be started and you may be charged for it.", HURT),
  ], open: ["The live tracking and timing links. The handbook says they come before the event."] },
  "sean-obrien-100k": { day: "2027-01-30", look: "2027-01-22", rows: [
    row("Bib pickup", "Friday, January 29, 3:00 to 6:00 PM at Fleet Feet Agoura Hills, 30125 Agoura Rd. Optional but recommended. You can also get your bib at the start on race morning.", SOB_PAGE),
    row("Start", "5:30 AM Saturday at Malibu Creek State Park, 1925 Las Virgenes Road, Calabasas.", SOB_GUIDE),
    row("Parking", "$15, cash only, exact change. An annual State Parks pass also works. Don't arrive before 4:15 AM.", SOB_GUIDE),
    row("Drop bags", "In by 5:00 AM for the 100K, with your bib number on the outside.", SOB_GUIDE),
    row("Crew and pacers", "Only at the Bulldog turnaround (mile 47.5). They pay to park and hike a quarter mile. Spectators only at the start and finish.", SOB_GUIDE),
    row("Two kinds of cutoff", "At Bonsall #1, Zuma Edison #2 and Kanan Road #2 you are first moved to the 50 Miler (11:15 AM, 3:00 PM, 3:45 PM), then pulled (12:00 PM, 3:45 PM, 4:30 PM).", SOB_GUIDE),
    row("Entry", "Every distance is sold out. The free waitlist is on UltraSignup, where registration closes January 10 at 6:00 PM.", SOB_ENTRY, D30, "2027-01-10"),
  ], open: ["Live tracking, refunds, and when drop bags come back. The 2027 athlete guide and the race page say nothing about them, so ask the race."] },
  "rocky-raccoon-100": { day: "2027-02-06", look: "2027-01-29", rows: [
    row("Packet pickup", "Friday, 3:00 to 7:00 PM, or Saturday from 5:00 AM, at Raven Lodge in Huntsville State Park. You get your timing chip on race morning only.", ROCKY),
    row("Start", "6:00 AM Saturday. The start line closes at 6:30 AM.", ROCKY),
    row("Drop bags", "For the race to deliver them to Gate and Dam Nation, leave them on Friday between 3:00 and 7:00 PM. They come back to the lodge by 2:00 PM Sunday, not earlier.", ROCKY),
    row("Park gate and parking", "Show your registration confirmation email. The race pays runners' day use fees. Parking is very limited, and the park tickets or tows cars outside marked spots.", ROCKY),
    row("Crew", "They can set up around the lodge. To reach the aid stations they need a mountain bike or good shoes.", ROCKY),
    row("Headphones", "Only bone conduction ones, or ones with a transparency mode.", TEJAS, D23),
    row("If you can't start", "No refunds. While the 100 has a waitlist, you can email to give up your place for a credit of 75% of the fee, less extra fees. The race doesn't guarantee it.", TEJAS, D23),
    row("If you stop", "Hand in your timing chip.", ROCKY),
  ], open: ["The live results link. The race page has a button that works on race day."] },
  "outlaw-100": { day: "2027-02-12", look: "2027-02-04", rows: [
    row("Packet pickup", "Thursday, February 11, 5:00 to 8:00 PM at Twin Mountain Offroad Park. The page lists no pickup on Friday morning.", OUTLAW),
    row("Start", "8:00 AM Friday at Twin Mountains.", OUTLAW),
    row("Drop bags", "Put them on the tarps at the start/finish, with your name, race number, distance and the station. They go out early on race day. Collect them yourself, or they are thrown out or donated.", OUTLAW),
    row("Crew and pacers", "Crew only at the start/finish. A pacer can join after 50 miles or when it gets dark.", OUTLAW),
    row("Last day for credit", "January 13 for 75% race credit (30 days before). After that there is none, and there are no cash refunds, deferrals or bib transfers.", OUTLAW, D24, "2027-01-13"),
    row("Changing distance", "You can do it yourself until Wednesday, February 10. Once your race has begun, you can't.", OUTLAW, D24, "2027-02-10"),
    row("If you stop", "Tell the nearest aid station or the staff at the start/finish right away. If you accept a ride, you are out.", OUTLAW),
  ], open: ["Live tracking, crew parking, and the number and places of the aid stations. The entry page says nothing about them, and we could not read outlaw100.com."] },
  "black-canyon-100k": { day: "2027-02-13", look: "2027-02-04", rows: [
    row("Bib pickup", "Thursday, February 11, noon to 5:00 PM at Aravaipa HQ, or Friday, 10:00 AM to 6:00 PM at Chilleen's on 17. None on race day.", BLACK),
    row("Start", "Mayer High School, in waves at 7:00, 7:30 and 8:00 AM Saturday. No parking there: crews may only drop runners off.", BLACK),
    row("Drop bags", "Bring them to the expo on Friday or to the start line.", BLACK),
    row("Crew", "Bumble Bee Ranch, Deep Canyon Ranch and Table Mesa. One pacer at a time, from Deep Canyon Ranch.", BLACK),
    row("Finish", "No parking there. Free shuttles run from the Anthem Outlets from 1:00 PM Saturday. No shuttle goes back to Mayer High School.", BLACK),
    row("Live tracking", "At live.aravaiparunning.com, says the race page.", BLACK),
    row("Last day for credit", "January 14 to withdraw in writing for a 75% race credit (30 days before). No cash refunds or transfers.", BLACK, D24, "2027-01-14"),
    row("Entry", "The 100K is sold out, with a free waitlist. UltraSignup closes it February 1; the race page says February 6. Go by the earlier date.", BLACK_ENTRY, D23, "2027-02-01"),
    row("If you stop", "Do it at an aid station and tell the aid station captain.", BLACK),
  ], open: ["A time for drop bags at the start line, and a headphone rule. The race page gives neither."] },
  "lovit-100": { day: "2027-02-27", look: "2027-02-18", rows: [
    row("Packet pickup", "Friday, February 26, 2:00 to 7:00 PM, or Saturday, 5:00 to 5:45 AM, at the East Cove Building.", LOVIT_ENTRY),
    row("Race meeting", "5:45 AM Saturday at the East Cove Building, then the start at 6:00 AM. The race's schedule calls it mandatory.", LOVIT("schedule-1")),
    row("Drop bags", "Start/finish, Crystal Springs Pavilion, Avery and Tompkins Bend. Write your name, race number and the station on each. You collect them at the start/finish.", LOVIT_ENTRY),
    row("Crew", "They can meet you at Charlton, Crystal Springs, Brady Mountain Road, Avery, Joplin, Tompkins Bend and ADA. The page shows no year.", LOVIT("course-map"), D8),
    row("Refund", "50% back until January 15, less card fees. From January 16 none is guaranteed. The page shows no year.", LOVIT("cancellation-policy"), D24, "2027-01-15"),
  ], open: ["The 2027 live tracking link. The race's page names a system called PacePoint, but its link is still marked 2026.", "A time to hand in drop bags, and where crews park."] },
};

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MON[m - 1]} ${d}, ${y}`; };
const plus = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** The lines to show on a day, or null: no list, the race is over, or the race day has moved (then every date here is in doubt). */
export function raceWeek(r, day = DAY, list = WEEK) {
  const w = Object.hasOwn(list, r.slug) ? list[r.slug] : null;
  if (!w || r.date_estimated || r.edition_date !== w.day || day >= plus(w.day, 2)) return null;
  return { ...w, rows: w.rows.filter((x) => !x.until || (isDay(x.until) && x.until >= day)) };
}
export function raceWeekBlock(r, { esc, name }, day = DAY, list = WEEK) {
  const w = raceWeek(r, day, list);
  if (!w) return "";
  return `<h2 id="week-answers">Race week at ${esc(name)}</h2>
<ul class="rw">${w.rows.map((x) => `<li><b>${esc(x.label)}:</b> ${esc(x.text)} <small><a href="${esc(x.url)}" rel="nofollow noopener" target="_blank">${/ultrasignup\.com/.test(x.url) ? "Sign-up page" : "Race's page"}</a>, read ${esc(short(x.read))}</small></li>`).join("")}</ul>
${w.open.length ? `<p class="note"><b>Not published on the pages we read:</b> ${w.open.map(esc).join(" ")}</p>` : ""}`;
}
export const RACE_WEEK_CSS = `
/* Race week answers (raceweek.mjs) */
.rw{max-width:760px;padding-left:20px}.rw li{margin:0 0 10px}.rw small{color:var(--muted)}
`;

// Sentences on the same guides that say something else than the lines above. Used only while the database still has exactly the old words; then the log says the line can go.
const SOB_OLD = "Runners who miss the early 100K cutoffs at Bonsall, Zuma Edison, Kanan Road or Corral Canyon are moved to the 50 Miler instead of being pulled.";
const SOB_NEW = "At Bonsall #1, Zuma Edison #2 and Kanan Road #2 there are two times. After the first you are moved to the 50 Miler. After the second you are pulled from the race: 12:00 PM, 3:45 PM and 4:30 PM.";
export const TEXTS = [
  { slug: "sean-obrien-100k", was: SOB_OLD, now: SOB_NEW },
  { slug: "sean-obrien-100k", was: "Runners who miss some early 100K cutoffs are moved to the 50 Miler instead of being pulled.", now: "Before some of those times there is an earlier one, when you are moved to the 50 Miler: 11:15 AM at Bonsall #1, 3:00 PM at Zuma Edison #2, 3:45 PM at Kanan Road #2 and 5:15 PM at Corral Canyon #2." },
  { slug: "sean-obrien-100k", was: "Moved to the 50 Miler, not pulled", now: "Moved to the 50 Miler, then pulled" },
  { slug: "black-canyon-100k", was: "Registration closes Saturday, February 6, 2027 at 11:59 PM MT.", now: "UltraSignup closes registration on Monday, February 1, 2027 at 11:59 PM; the race page says Saturday, February 6. Go by the earlier date." },
  { slug: "black-canyon-100k", was: "Registration closes February 6.", now: "UltraSignup closes registration February 1; the race page says February 6." },
  { slug: "black-canyon-100k", was: "registration closes Feb 6, 2027.", now: "UltraSignup closes registration Feb 1, 2027 (the race page says Feb 6)." },
  { slug: "black-canyon-100k", was: "and registration closing Saturday, February 6 at 11:59 PM MT.", now: "and registration closing Saturday, February 6 at 11:59 PM MT. UltraSignup shows Monday, February 1 instead, so go by the earlier date." },
];
/** The race with those sentences put right in facts and content; the export itself is left alone. */
export function agreeTexts(r, say = () => {}, texts = TEXTS) {
  let out = r;
  for (const t of texts.filter((x) => x.slug === r.slug)) {
    let n = 0;
    const walk = (v) => typeof v === "string" ? (v.includes(t.now) || !v.includes(t.was) ? v : (n++, v.replaceAll(t.was, () => t.now)))
      : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
    const next = { ...out, facts: walk(out.facts), content: walk(out.content) };
    if (n) out = next; else say(`A text for ${t.slug} in raceweek.mjs is not used ("${t.was.slice(0, 40)}..."): the database has other words now. Take the line out.`);
  }
  return out;
}
