// "Not in?" line on guides whose race is full, closed or drawn by lottery: up to three races of the same distance class
// that a runner can still enter, nearest first (job 1051). Facts only: the same entry status every other page shows.
import { entryStatus, regType, shortDay, DAY } from "./entrystatus.mjs";

const PICKS = 3, MIN_PICKS = 2, MIN_DAYS = 28; // a race under four weeks away is no plan B
const LEAD = {
  full: "This race is full. Similar races still open:",
  closed: "Entry is closed. Similar races still open:",
  lottery: "Plan B if you aren't drawn. Similar races still open:",
};

const needsQualifier = (r) => /qualif/i.test(r.facts?.registration?.type || "");

/** The races to offer, in the order given: same class, confirmed date far enough ahead, first-come entry open at our last check. */
export function backupPicks(r, ranked, distGroup, day = DAY) {
  if (!LEAD[regType(r, day)] || entryStatus(r, day).key === "done") return [];
  const from = new Date(Date.parse(day) + MIN_DAYS * 864e5).toISOString().slice(0, 10), group = distGroup(r).slug;
  const picks = ranked.filter((x) => x.slug !== r.slug && distGroup(x).slug === group && x.edition_date >= from && !x.date_estimated && regType(x, day) === "open").slice(0, PICKS);
  return picks.length >= MIN_PICKS ? picks : [];
}

export function backupLine(r, ranked, { BASE, esc, distGroup, shortName }) {
  const picks = backupPicks(r, ranked, distGroup);
  if (!picks.length) return "";
  const links = picks.map((x) => `<a href="${BASE}/${x.slug}/">${esc(shortName(x))}</a> (${esc([shortDay(x.edition_date), x.state, needsQualifier(x) && "you need a qualifying race"].filter(Boolean).join(", "))})`).join(" · ");
  return `<p class="note noprint" id="plan-b"><b>${esc(LEAD[regType(r)])}</b> ${links}. Open when we last checked, so confirm on the race's own page.</p>`;
}
