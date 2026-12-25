// Printable crew card per race at /races/<slug>/crew-card/: one sheet with every stop, an early, a likely and the last safe time to expect the runner, and the cutoff.
// Needs no goal time and no typing, so a crew can print it before the runner has decided anything. The planner makes the sheet for one exact goal.
// Built from the same rows (aidRows), the same maths (assets/pace.js) and the same warnings as the calculator. Only for races with a full station list and a start time.
// Not indexed: it repeats the guide's data. Switch off: on: false.
import "./assets/pace.js";
import { planData, PLANNER_PATH } from "./planner.mjs";
import { crewSheetUrl } from "./toolpages.mjs";
const P = globalThis.RacePace;
export const CREW_CARD = { on: true };
export const cardPath = (slug) => `/${slug}/crew-card/`;

/** The three finishes a card shows, or null when the race has too little on file for an honest card. */
export function cardPlan(r, rows) {
  const D = planData(r, rows), stops = D.aids.filter((a) => a.mile > 0);
  if (!CREW_CARD.on || !D.distance || !D.limit || D.partial || D.past || stops.length < 3 || P.start(D).at == null || /\bwave/i.test(D.start || "")) return null;
  const fade = D.distance >= 40 ? 20 : 10, at = (goal) => P.plan(D, { goal, fade }), full = D.limit * 60, latest = at(full).latest;
  // The slowest finish that still makes every cutoff on file. Under 3/4 of the limit the cutoffs on file can't be right for one steady runner, so no card.
  const last = Math.floor(Math.min(full, latest > 0 ? latest : full)); if (last < full * 0.75) return null;
  const fast = at(full * 0.68), likely = at((full * 0.68 + last) / 2), slow = at(last);
  return { D, fade, fast, likely, slow, goals: [fast, likely, slow].map((p) => p.rows.at(-1).elapsed), notes: P.notes(D, slow, false) };
}

export function crewCard(r, rows, h) {
  const c = cardPlan(r, rows); if (!c) return null;
  const { BASE, ORIGIN, esc, page, shortName, fmtDate } = h, f = r.facts, name = shortName(r), { D } = c, path = `${BASE}${cardPath(r.slug)}`, year = D.year && D.year === D.raceYear ? "" : D.year ? `Station list: ${D.year} race` : "Station list: year not stated";
  const crew = [f.crew_pacer_note, f.crew, f.pacers].filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim()), tight = c.slow.rows.length > 14;
  const day = (t) => t.replace(/^(\w{3}) /, "<small>$1</small> ");
  let prev = 0;
  const lines = c.fast.rows.map((a, i) => { const gap = Math.round((a.mile - prev) * 10) / 10; prev = a.mile; const cut = a.cutoff && !/h limit$/i.test(a.cutoff) ? a.cutoff : i === c.fast.rows.length - 1 ? `${D.limit} h limit` : "";
    return `<tr><th scope="row">${esc(a.name)} <small>mile ${a.mile} (+${gap})</small></th><td class="t">${day(a.clock)}</td><td class="t"><b>${day(c.likely.rows[i].clock)}</b></td><td class="t">${day(c.slow.rows[i].clock)}</td><td>${cut ? esc(cut) : '<span aria-label="no cutoff on file">-</span>'}</td><td class="w"></td><td class="w"></td><td class="w wide"></td></tr>`; }).join("\n");
  const body = `<style>.cc table{width:100%}.cc th small,.cc td small{color:var(--muted);font-weight:400;font-size:12px;text-transform:none;letter-spacing:0}.cc th small{display:block}.cc th[scope=row]{color:var(--text);text-transform:none;letter-spacing:0;font-size:14px}.cc td.t{white-space:nowrap}.cc .w{display:none}.cc .boxes{display:none}@media (max-width:560px){.cc td,.cc th{padding:8px 6px;font-size:13px}}
@media print{@page{size:letter;margin:.4in}.cc h1{font-size:15pt;margin:0}.cc p{margin:2px 0;font-size:9pt}.cc .note{font-size:8pt}.cc table{font-size:${tight ? "7.5pt" : "9pt"};line-height:1.15;border-collapse:collapse}.cc td,.cc th{padding:${tight ? "1px 4px" : "3px 5px"}!important;border:1px solid #888!important;color:#000!important}.cc th[scope=row]{font-size:${tight ? "7.5pt" : "9pt"};color:#000}.cc th small,.cc td small{color:#333;font-size:7pt}.cc th small{display:${tight ? "inline" : "block"}}.cc .w{display:table-cell;min-width:.45in}.cc .wide{width:24%}.cc tr{break-inside:avoid}.cc .boxes{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px 14px;margin:6px 0;font-size:9pt}.cc .boxes span{border-bottom:1px solid #000;padding-bottom:12px}.cc ul{margin:2px 0;padding-left:14px;font-size:8pt}}</style>
<div class="cc"><section class="hero"><div class="kicker noprint"><a href="${BASE}/${esc(r.slug)}/" style="color:inherit;text-decoration:none">${esc(name)} guide</a> · Free, no email</div>
<h1>${esc(name)} crew card</h1>
<p><b>${r.date_estimated ? "Expected " : ""}${esc(fmtDate(r.edition_date))}</b> · Start ${esc(P.clock(c.slow.start, c.slow.dow))} · ${D.distance} miles · ${D.limit}-hour limit${year ? ` · ${year}` : ""}</p>
<p class="noprint">When to be at each stop, whatever pace your runner ends up at. Print it and keep it in the car.</p></section>
<p class="noprint" style="display:flex;flex-wrap:wrap;gap:12px"><button class="btn" type="button" onclick="window.print()">Print the crew card</button> <a class="btn ghost" href="${BASE}${PLANNER_PATH}?race=${esc(r.slug)}">Make one for an exact goal time</a>${crewSheetUrl(r) ? ` <a class="btn ghost" href="${esc(crewSheetUrl(r))}">Send it to your crew's phones</a>` : ""}</p>
<div class="boxes"><span>Runner / bib:</span><span>Runner's phone:</span><span>Crew phone:</span></div>
<div class="scroll" role="group" aria-label="Times at each stop, scrolls sideways" tabindex="0"><table><thead><tr><th scope="col">Stop</th><th scope="col">Early</th><th scope="col">Likely</th><th scope="col">Last safe</th><th scope="col">Cutoff</th><th scope="col" class="w">In</th><th scope="col" class="w">Out</th><th scope="col" class="w wide">Crew allowed? Bring</th></tr></thead><tbody>
${lines}
</tbody></table></div>
<p class="note"><b>Early</b> fits a finish in ${P.dur(c.goals[0])}, <b>likely</b> ${P.dur(c.goals[1])}, <b>last safe</b> ${P.dur(c.goals[2])}, the slowest that still makes every cutoff we have. All three slow down: the second half takes ${c.fade}% longer. Times go by distance only, so climbs, heat and long stops will move them, and a faster runner comes sooner than "early". Some races count the time you leave a stop, not the time you arrive.</p>
${crew.length ? `<p><b>Crew and pacers:</b> ${crew.map(esc).join(" ")}</p>` : `<p><b>Crew and pacers:</b> we have no list of where crew is allowed. Ask the race, then write yes or no at each stop.</p>`}
<ul class="note">${c.notes.map((n) => `<li>${esc(n)}</li>`).join("")}<li>Ask at every stop: when did you last eat, last drink, last pee? Confused, can't keep fluid down, or no pee for many hours: get the medical team.</li><li>The official runner guide always wins. Made free at 100milesupply.com/races</li></ul></div>`;
  return page({ title: `${name} Crew Card to Print: Times and Cutoffs`, description: `When to expect your runner at each ${name} aid station, with cutoffs. One printable page, free.`, path, body, noindex: true, plan: false, smart: true });
}
