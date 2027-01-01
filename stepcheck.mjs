// Look ahead at the dated sentences of every guide: node stepcheck.mjs races.json 2027-04-01 2027-06-30
// races.json = a list of {slug, facts, content} of all published races (select them from the database). Nothing is changed.
// Prints 1) steps of pricesteps.mjs whose old text is not there exactly once on their day, 2) sentences that still name a passed day as
// ahead ("closes", "opens", "until", "by" ...). Read 2) by eye: "closed on", "was set to open on" and source lists are fine. The entry note of a passed window is led by entrystatus.mjs.
import { readFileSync } from "node:fs";
import { STEPS, priceStep } from "./pricesteps.mjs";
import { correct, movedAddresses } from "./corrections.mjs";

const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const AHEAD = /\b(through|until|till|before|closes?(?: on)?|opens?(?: on)?|ends?|by|to|and|rising(?: to \S+)?(?: on| after)?)\s+(?:\w+day,? )?(Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{1,2})(?!\d)(?:,? (20\d\d))?/g;
const next = (d, n = 1) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

export function stepCheck(races, from, to, steps = STEPS) {
  const base = races.map((r) => correct(movedAddresses(r), () => {})), unused = [], ahead = [], seen = new Set();
  for (const s of steps) for (const [slug, lines] of Object.entries(s.races)) {
    const r = base.find((x) => x.slug === slug), eve = r && priceStep(r, next(s.from, -1), steps);
    for (const [place, was] of lines) {
      const [side, key, sub] = place.split("."), text = JSON.stringify((sub ? eve?.[side]?.[key]?.[sub] : eve?.[side]?.[key]) ?? "");
      if (text.split(JSON.stringify(was).slice(1, -1)).length !== 2) unused.push(`${s.from} ${slug} ${place}: ${was}`);
    }
  }
  for (let day = from; day <= to; day = next(day)) for (const r0 of base) {
    const r = priceStep(r0, day, steps);
    const walk = (x, place) => {
      if (x && typeof x === "object") return Object.entries(x).forEach(([k, v]) => k === "sources" || walk(v, `${place}.${k}`));
      if (typeof x === "string") for (const m of x.matchAll(AHEAD)) {
        const year = m[4] || from.slice(0, 4), on = `${year}-${String(MON.indexOf(m[2].slice(0, 3).toLowerCase()) + 1).padStart(2, "0")}-${m[3].padStart(2, "0")}`;
        const id = `${r.slug} ${place} ${m[0]}`;
        if (on >= day || on < next(from, -1) || seen.has(id)) continue;
        seen.add(id); ahead.push(`${day} ${r.slug} ${place}: ...${x.slice(Math.max(0, m.index - 80), m.index + m[0].length + 40)}...`);
      }
    };
    walk(r.content, "content"); walk(r.facts, "facts");
  }
  return { unused, ahead };
}

if (process.argv[1]?.endsWith("stepcheck.mjs")) {
  const [file, from, to] = process.argv.slice(2), out = stepCheck(JSON.parse(readFileSync(file, "utf8")), from, to);
  console.log(`Steps without their old text: ${out.unused.length}\n${out.unused.join("\n")}\n\nStill ahead after its day: ${out.ahead.length}\n${out.ahead.join("\n")}`);
}
