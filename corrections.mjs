// Entry dates put right without the database (Dec 23 2026). Two short lists for the entry pages, both read from the race's own page or its sign-up page; checked = the day of the copy we read.
// FIXES: one note of facts.registration, old and new. It is used only while the database still has exactly the old note. Once the database has
// anything else, the database wins, and the build log says that the line here can go.
// MORE: ultras we have no guide for, whose 2027 entry opens in the next weeks. A race leaves the page by itself when its last day has passed.
// A fix may carry `text`: sentences of facts.entry or the questions that say the same thing, old and new. All or nothing.
import { swap } from "./climbing.mjs";
export const FIXES = [
  { slug: "leadville-100", checked: "2026-12-25",
    was: "Other routes: qualifier coins, camps, charity.",
    now: "Other routes: qualifier coins, charity and coaching entries. Run Camp + Entry is sold out, with a waitlist.",
    text: [
      ["facts", "entry", "Other routes are Leadville Race Series qualifier coins, Run Camp + Entry packages, charity entries and coaching packages with entry.", "Other routes are Leadville Race Series qualifier coins, charity entries and coaching packages with entry. Run Camp + Entry is sold out, with a waitlist (seen Dec 25, 2026)."],
      ["content", "faq", "Other routes are Leadville Race Series qualifier coins, Run Camp + Entry packages, charity entries and coaching packages with entry.", "Other routes are Leadville Race Series qualifier coins, charity entries and coaching packages with entry. Run Camp + Entry is sold out, with a waitlist (seen Dec 25, 2026)."],
      ["content", "faq", "qualifier coins, camp packages and charity entries are the other ways in.", "qualifier coins, charity entries and coaching packages are the other ways in."],
    ] },
  { slug: "mohican-100", checked: "2026-12-23",
    was: "Open on RunReg, no lottery (opening date not published). 100-mile $260 until early January 2027, then $280, then $310 after May 10. Closes June 3, 2027 at 9 PM ET.",
    now: "Open on RunReg, no lottery. The race page has the 100-mile at $260 before January 1, 2027, then $280, and $310 after May 10. Closes June 3, 2027 at 9 PM ET." },
  { slug: "kettle-moraine-100", checked: "2026-12-23",
    was: "Public lottery signup Dec 10-30, 2026; draw Jan 1, 2027 at 11 AM CT. 2026 volunteers got priority Dec 1-9.",
    now: "Public lottery signup Dec 10-30, 2026; draw Jan 1, 2027 at 11 AM CT. If you are drawn you have 24 hours to decline the spot. 2026 volunteers got priority Dec 1-9." },
  { slug: "badwater-135", checked: "2026-12-23",
    was: "Invitational application Jan 2-20, 2027 (5 PM Pacific); must meet qualifying standards; field announced Feb 7, 2027.",
    now: "By invitation. The application opens Jan 2, 2027 at 9:00 AM PT, after a live video on the race's Substack, and closes Jan 20 at 5:00 PM PT. You must meet a qualifying standard. The schedule has the field announced Feb 7 at 8:00 AM PT; another part of the page says Feb 6." },
  { slug: "moab-240", checked: "2026-12-23",
    was: "Lottery opens Dec 27, 2026 at 8:00 AM MST and closes Jan 10, 2027 at 11:59 PM MST; drawing Jan 12, 2027.",
    now: "Lottery opens Dec 27, 2026 at 8:00 AM MST and closes Jan 10, 2027 at 11:59 PM MST; drawing Jan 12, 2027 at 10:00 AM MST. From Feb 1 anyone can join the waitlist." },
  { slug: "mount-hood-50", checked: "2026-12-23",
    was: "Opens Jan 9, 2027 on UltraSignup, not a lottery. $165 Jan 9-22, $180 to Mar 19, then $190.",
    now: "Opens Jan 9, 2027 at 7:00 AM on UltraSignup (the page gives no time zone), not a lottery. $165 Jan 9-22, $180 to Mar 19, then $190." },
  { slug: "mogollon-monster-100", checked: "2026-12-23",
    was: "RaceGoat lists $395, rising Jan 15, 2027.",
    now: "RaceGoat lists $395 plus fees, and $425 from Jan 15, 2027." },
  { slug: "lean-horse-100", checked: "2026-12-23",
    was: "$375 until Jan 10, then $400, then $425 from July 1.",
    now: "$375 through Jan 9, 2027, $400 from Jan 10 and $425 from July 1." },
  { slug: "gorge-waterfalls-100k", checked: "2026-12-23", source_url: "https://ultrasignup.com/register.aspx?eid=2728",
    was: "100K sold out on UltraSignup; free waitlist.",
    now: "The 100K and 50K are sold out on UltraSignup, each with a free waitlist. The race's own page still says registration is open, but on Dec 23, 2026 only the 30K had spots left." },
];

export const MORE = [
  { name: "Hood Hundred", distance: "100 miles", place: "Mt. Hood, OR", date: "2027-09-11", opens: "2026-12-31", lottery: false, checked: "2026-12-23",
    note: "Opens Thursday, Dec 31, 2026 at 6:00 AM on UltraSignup (the page gives no time zone). $395 through Jan 7, $425 through Jan 31, then $445, plus fees. A Western States qualifier. The race moved from July to September 11-12.", url: "https://ultrasignup.com/register.aspx?dtid=69722" },
  { name: "Superior Spring Trail Race", distance: "50K", place: "Lutsen, MN", date: "2027-05-22", opens: "2027-01-01", closes: "2027-01-15", lottery: true, checked: "2026-12-20",
    note: "Lottery on UltraSignup from Jan 1, 2027 at 9:00 AM CST to Jan 15 at 11:59 PM CST. The drawing comes after that.", url: "https://ultrasignup.com/register.aspx?did=147681" },
  { name: "Wy'east Trailfest", distance: "50 miles and 50K", place: "Mt. Hood, OR", date: "2027-07-24", opens: "2027-01-01", lottery: false, checked: "2026-12-23",
    note: "Opens Friday, Jan 1, 2027 at 12:00 AM on UltraSignup.", url: "https://ultrasignup.com/register.aspx?did=143042" },
  { name: "89 Bears 100", distance: "100 miles", place: "Auburn, ME", date: "2027-10-09", opens: "2027-01-01", lottery: false, checked: "2026-12-23",
    note: "Opens Friday, Jan 1, 2027 at 12:00 AM on UltraSignup.", url: "https://ultrasignup.com/register.aspx?dtid=69833" },
  { name: "Forget the PR Mohican 50K", distance: "50K", place: "Loudonville, OH", date: "2027-04-17", opens: "2027-01-01", lottery: false, checked: "2026-12-23",
    note: "Opens Friday, Jan 1, 2027 at 12:00 AM on UltraSignup. $100 in the first week, then $125.", url: "https://ultrasignup.com/register.aspx?did=148047" },
  { name: "Telluride Mountain Run", distance: "65 and 40 miles", place: "Telluride, CO", date: "2027-08-28", opens: "2027-02-01", lottery: false, checked: "2026-12-23",
    note: "Opens Monday, Feb 1, 2027 at 6:00 AM on UltraSignup. The page gives no time zone.", url: "https://ultrasignup.com/register.aspx?did=144144" },
];

/** Tools that moved here from 100mile.ai-systems.cc and are still named by their old address in the FAQ of some guides (Dec 25 2026). Empty this list when the database names the new ones. */
export const MOVED = [["100mile.ai-systems.cc/crew-sheet/", "100milesupply.com/races/crew-sheet/"], ["100mile.ai-systems.cc/2027-100-mile-race-lottery-dates", "100milesupply.com/races/registration-2027/"]];
export const movedAddresses = (r) => ({ ...r, content: MOVED.reduce((c, [was, now]) => JSON.parse(JSON.stringify(c ?? null).replaceAll(was, now)), r.content) });

const count = (s, part) => s.split(part).length - 1;

/** The race with its entry note put right, or the race itself when there is no fix or the database has moved on. say() gets one line for a fix that can go. */
export function correct(r, say = () => {}, fixes = FIXES) {
  const x = fixes.find((f) => f.slug === r.slug), reg = r.facts?.registration;
  if (!x) return r;
  const note = String(reg?.note || "");
  const gone = () => { say(`The fix for ${x.slug} in corrections.mjs is not used: the database has another entry note now. Take the line out.`); return r; };
  if (count(note, x.was) !== 1) return gone();
  const side = { facts: { ...r.facts }, content: { ...r.content } };
  for (const [part, key, was, now] of x.text || []) { const v = swap(side[part][key], was, now); if (v == null) return gone(); side[part][key] = v; }
  return { ...r, ...(x.text ? { content: side.content } : {}), facts: { ...side.facts, registration: { ...reg, note: note.replace(x.was, () => x.now), checked: reg.checked > x.checked ? reg.checked : x.checked, ...(x.source_url ? { source_url: x.source_url } : {}) } } };
}

/** Races without a guide whose entry has not opened yet, or whose lottery is still running, on a day. The first to open comes first. */
export const moreOpenings = (day, have = [], list = MORE) => list.filter((m) => (m.closes || m.opens) >= day && !have.includes(m.name)).sort((a, b) => a.opens.localeCompare(b.opens));
