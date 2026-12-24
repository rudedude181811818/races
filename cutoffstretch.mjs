// "How hard is it to make the cutoffs?" near the top of a guide people reach by searching the race's name (job 1165, Dec 24 2026).
// Every number is worked out from the race's own aid station table, start and time limit; without them the block stays away.
// The sums (start, day of a cutoff) are assets/pace.js, the same as the pace calculator further down the page. To take it off: empty ON.
import { planData } from "./planner.mjs";
const P = globalThis.RacePace;
export const ON = ["brink-100"];

/** Stretches between two cutoffs the race publishes: miles, minutes and the pace they leave, stops included. null when one cannot be placed. */
export function stretches(r, rows) {
  const D = planData(r, rows);
  if (!D.limit || D.partial || D.est || !D.aids.length) return null;
  const p = P.plan(D, { goal: D.limit * 60, fade: 0 }), list = [];
  if (p.start == null || p.unread) return null;
  let from = { name: "the start", mile: 0, min: 0 };
  for (const a of p.rows) {
    if (a.by == null) continue;
    if (a.by <= from.min || a.mile <= from.mile) return null;
    const to = { name: a.name.replace(/\s*\([^)]*\)/g, "").replace(/^Finish\b.*/, "the finish"), mile: a.mile, min: a.by, cutoff: a.cutoff };
    list.push({ from, to, miles: Math.round((to.mile - from.mile) * 10) / 10, pace: (to.min - from.min) / (to.mile - from.mile) });
    from = to;
  }
  return list.length > 2 ? list : null;
}
const pace = (m) => { const s = Math.floor(m * 60 + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export function stretchBlock(r, rows, { esc, name }) {
  const l = ON.includes(r.slug) ? stretches(r, rows) : null;
  if (!l) return "";
  const hard = l.reduce((a, b) => (b.pace < a.pace ? b : a)), last = l[l.length - 1], whole = last.to.min / last.to.mile;
  return `<h2 id="cutoff-pace">How tight are the ${esc(name)} cutoffs?</h2>
<p>The time limit leaves ${pace(whole)} a mile over the whole course, stops included. The tightest stretch is from ${esc(hard.from.name)} to ${esc(hard.to.name)}: ${hard.miles} miles at ${pace(hard.pace)} a mile between its two cutoffs. Reach ${esc(hard.from.name)} early and that stretch gets easier.</p>
<div class="scroll"><table><thead><tr><th>Stretch</th><th class="n">Miles</th><th>Cutoff at its end</th><th class="n">Time per mile</th></tr></thead><tbody>
${l.map((s) => `<tr><td>${esc(s.from.name.replace(/^the s/, "S"))} to ${esc(s.to.name)}</td><td class="n">${s.miles}</td><td>${esc(s.to.cutoff)}</td><td class="n">${pace(s.pace)}</td></tr>`).join("")}
</tbody></table></div>
<p class="note">Our sums from the race's published table, stops included. They say nothing about the climbs in a stretch. <a href="#cutoffs">All aid stations</a> · <a href="#pacing">Try your own goal time</a></p>`;
}
