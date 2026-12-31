// What people ask Google about two lotteries and the guides did not answer (Search Console, Nov 25 to Dec 21 2026):
// the chance per ticket count for Western States, and how High Lonesome counts tickets and moves its wait list.
// Every number is from the race's own page, or worked out from it here; tests/lotteryodds.test.mjs checks the sum.

/** Final 2027 entrant list, read Dec 23 2026. tickets -> runners. */
export const WS27 = {
  source: "https://www.wser.org/lottery2027.html", stats: "https://www.wser.org/2026/12/02/2027-lottery-statistics/", entrants: 11618, tickets: 118618, drawn: 259,
  list: [[1, 4248], [2, 2555], [4, 1699], [8, 1262], [16, 823], [32, 525], [64, 269], [128, 153], [256, 68], [512, 16]],
};
/**
 * Chance in percent to be among `drawn` names when a runner drawn once is out: 1 - e^(-tickets * k), with k chosen so that all chances
 * together add up to the places. A run of pretend draws gave the same numbers within 0.3 points, and for the 2025 draw the method gives the
 * race's own published chances within 0.4 points (WS25 below). Places: 256 from the hat and 3 from the people in the hall; the race counts all 259 too.
 */
export function chances({ list, drawn }) {
  const chance = (t, k) => 1 - Math.exp(-t * k);
  let lo = 0, hi = 1;
  for (let i = 0; i < 80; i++) { const k = (lo + hi) / 2; if (list.reduce((s, [t, n]) => s + n * chance(t, k), 0) < drawn) lo = k; else hi = k; }
  return list.map(([t, n]) => ({ tickets: t, years: Math.log2(t) + 1, runners: n, pct: chance(t, lo) * 100 }));
}
/** The 2025 draw, for the test only: applicants per ticket count and the chances in percent the race printed on wser.org/lottery/ (read Dec 23 2026). */
export const WS25 = { drawn: 260, list: [[1, 4122], [2, 2461], [4, 1472], [8, 870], [16, 441], [32, 319], [64, 202], [128, 84], [256, 21], [512, 1]],
  published: [0.4, 0.8, 1.7, 3.3, 6.6, 12.7, 23.8, 42, 66.4, 88.8] };
export const pctText = (p) => p < 1 ? `${p.toFixed(1)}%` : `${Math.round(p)}%`;
const n0 = (n) => n.toLocaleString("en-US");
const link = (url, text) => `<a href="${url}" rel="nofollow noopener" target="_blank">${text}</a>`;

const HL = "https://www.highlonesome100.com/registration";
/** High Lonesome's rule: 2^(N + K + 1) + 2 ln(V + T + 1). With no finish and no volunteer points only N, the missed draws, counts. */
export const hlTickets = (missed) => 2 ** (missed + 1);

const BLOCKS = {
  "western-states-100": () => `<h3 id="odds">What are the odds in the Western States lottery?</h3>
<p>For 2027, ${n0(WS27.entrants)} runners held ${n0(WS27.tickets)} tickets for ${WS27.drawn} places. One ticket gave about a 1 in ${Math.round(100 / chances(WS27)[0].pct / 10) * 10} chance. Tickets double with each year you enter and miss, so the chance roughly doubles too, until it levels off near the top.</p>
<div class="scroll"><table><thead><tr><th class="n">Years entered</th><th class="n">Tickets</th><th class="n">Runners</th><th class="n">Chance in the draw</th></tr></thead><tbody>
${chances(WS27).map((c) => `<tr><td class="n">${c.years}</td><td class="n">${c.tickets}</td><td class="n">${n0(c.runners)}</td><td class="n">about ${pctText(c.pct)}</td></tr>`).join("")}
</tbody></table></div>
<p class="note">Runners and tickets: ${link(WS27.source, "the race's 2027 entrant list")}. The chances are our own estimate from that list, not the race's figures. The race printed ${link(WS27.stats, "its own table before the draw")}. We count all ${WS27.drawn} places as drawn by tickets, though the last three were kept for runners in the hall. The wait list and automatic entries are left out. Next year's odds depend on who enters.</p>`,
  "high-lonesome-100": () => `<h3 id="odds">How do High Lonesome lottery tickets and the wait list work?</h3>
<p>Each miss doubles your tickets. With no earlier finish and no volunteer points you have ${hlTickets(0)} tickets the first time, ${hlTickets(1)} after one miss, ${hlTickets(2)} after two and ${hlTickets(3)} after three. Finishes, volunteering at the race's events and extra trail work add more. Tickets start over when you get in, when you are offered a wait list place, or when you don't apply for three years.</p>
<p>Not drawn for 2027? Each of the two pools has a wait list of 125 runners. The race says about 20% of each pool drops out, mostly in June and July. An offer lasts 48 hours, and less than 24 hours in race week. Taking or refusing it resets your tickets; leaving the wait list before an offer does not.</p>
<p class="note">Source: ${link(HL, "the race's registration page")}, read December 23, 2026. The race did not publish how many people applied there, so we give no odds.</p>`,
  // Read Dec 25 2026. Written so it is true before and after results day. `guide` links a qualifier only when we have its page.
  "leadville-100": (guide) => `<h3 id="odds">Leadville 100 lottery results: what happens on January 6, 2027?</h3>
<p><b>If you are drawn:</b> the race emails you and charges your card the entry fee plus a processing fee by itself. If the card is declined, you get an email with a link and one week to pay, or you lose the spot. So check your spam folder and that your card still works. The fee is not refunded and the spot can't go to someone else. If you can't run, you can defer once, to 2028, by 11:00 AM on August 20, 2027. Your 2027 fee does not carry over: you pay the full 2028 fee.</p>
<p><b>If you are not drawn, these ways in are left:</b></p>
<ul><li><b>Win a qualifier coin.</b> Entry to the qualifiers opens January 7, 2027 at 10:00 AM Mountain, first come, first served: the ${guide("leadville-trail-marathon", "Leadville Trail Marathon")} (June 26), the ${guide("silver-rush-50", "Silver Rush 50 Run")} (July 10) and the Austin Rattler Run. Life Time members can sign up for the two Leadville races a week earlier, from December 31, 2026. Each has at least 35 coins. Some go to the fastest, the rest are drawn among everyone who finishes the longest distance in time. You must be at the awards ceremony, claim the coin there and then pay for the 100.</li>
<li><b>Run for a charity partner</b> or <b>buy a coaching package with entry.</b> Both skip the lottery. Ask how many places are left before you pay.</li>
<li><b>Run Camp + Entry</b> ($2,200) is sold out for 2027, with a waitlist. The camp without entry opens January 7.</li></ul>
<p class="note">Sources, read December 25, 2026: ${link("https://www.leadvilleraceseries.com/lottery-qualification/", "lottery and qualification")}, ${link("https://www.leadvilleraceseries.com/deferral-policies/", "deferrals")} and ${link("https://www.leadvilleraceseries.com/run/100-run-camp/", "Run Camp")}. We found no published number of applicants, so we give no odds.</p>`,
};
/** link(slug, name): a link to our guide, or just the name when there is no such guide. */
export const oddsBlock = (r, guide = (slug, name) => name) => BLOCKS[r.slug]?.(guide) || "";

/** Search descriptions for guides that people see in Google and don't open. The race's numbers come from its facts, never from here. */
const DESC = {
  "western-states-100": (f) => f.elevation_gain_ft && f.time_limit_hours ? `How to get into Western States 100: lottery odds by ticket count and qualifiers. Plus every cutoff, ${n0(f.elevation_gain_ft)} ft of climb and the ${f.time_limit_hours}-hour limit.` : "",
  "high-lonesome-100": (f) => f.elevation_gain_ft && f.time_limit_hours ? `High Lonesome 100: how lottery tickets and the wait list work, all aid stations and cutoffs, ${n0(f.elevation_gain_ft)} ft of climb and a ${f.time_limit_hours}-hour limit.` : "",
  "leadville-100": (f) => f.elevation_gain_ft && f.time_limit_hours ? `Leadville 100 lottery: results day, what happens if you are drawn and which ways in are left. Plus ${n0(f.elevation_gain_ft)} ft of climb and the ${f.time_limit_hours}-hour limit.` : "",
  "wasatch-100": (f) => f.elevation_gain_ft && f.time_limit_hours && (f.aid_stations || []).length ? `Wasatch 100: how the entry lottery works, every aid station and cutoff, crew and pacer points, ${n0(f.elevation_gain_ft)} ft of climb and the ${f.time_limit_hours}-hour limit.` : "",
  "gorge-waterfalls-100k": (f) => f.elevation_gain_ft && f.time_limit_hours && (f.aid_stations || []).length ? `Gorge Waterfalls 100K: aid stations and cutoffs by mile, where crew can meet you, the no-pacer rule, ${n0(f.elevation_gain_ft)} ft of climb and a ${f.time_limit_hours}-hour limit.` : "",
  "zion-100": (f) => f.elevation_gain_ft && f.time_limit_hours && f.entry && (f.aid_stations || []).length ? `Zion Ultras 100 Mile: every aid station by mile, where crew and pacers can meet you, what entry costs, ${n0(f.elevation_gain_ft)} ft of climb and the ${f.time_limit_hours}-hour limit.` : "",
  "brink-100": (f) => f.elevation_gain_ft && f.time_limit_hours && f.distance_mi && (f.aid_stations || []).length ? `The Brink 100, Ashland, Oregon: ${f.distance_mi} miles to Mt. Ashland Lodge, ${n0(f.elevation_gain_ft)} ft of climb. Every cutoff, the tightest stretch, crew stops and entry cost.` : "",
};
export const searchDesc = (r) => DESC[r.slug]?.(r.facts || {}) || "";
