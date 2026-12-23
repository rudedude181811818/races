// Two of our own pages must not say different things about one race. Three tools keep hand-copied lists: the 100-mile pace calculator
// (assets/tool-race-data.js), and the finish-rate page with its download (tools/). The guides come from the database, so a correction there
// leaves the copies behind: Vermont's calculator showed cutoffs up to 15 minutes later than the guide, and Rio del Lago's showed
// cutoffs the race does not have. Each build compares them and prints a ::warning:: per difference. It never stops a build.
import "./assets/pace.js";
import { planData } from "./planner.mjs";
import { toolFile } from "./toolpages.mjs";
import { readFileSync } from "node:fs";
const P = globalThis.RacePace;

/** The calculator's races by guide address, both read from the files the page itself uses. */
export function toolRaces() {
  const src = readFileSync(new URL("./assets/tool-race-data.js", import.meta.url), "utf8"), page = toolFile("100-mile-pace-calculator.html");
  const list = new Function(`${src}\nreturn RACES;`)(), map = new Function(`return ${page.match(/var SLUG=(\{[^}]*\})/)[1]}`)();
  return Object.fromEntries(Object.entries(map).filter(([k]) => list[k]).map(([k, slug]) => [slug, list[k]]));
}
/** Finish-rate rows by guide address: the address stands in the page, the numbers in the download, matched by name. */
export function finishRows() {
  const page = toolFile("100-mile-race-finish-rates.html"), out = {};
  const slugs = new Map([...page.matchAll(/<li class="fr">[\s\S]*?<h3>([^<]*)[\s\S]*?<\/li>/g)].map((m) => [m[1].trim(), { slug: m[0].match(/href="\/races\/([a-z0-9-]+)\/"/)?.[1], text: m[0] }]));
  for (const line of toolFile("100-mile-finish-rates-2026.csv").trim().split("\n").slice(1)) {
    const [name, , , , , , climb, hours] = line.split(","), hit = slugs.get(name);
    if (hit?.slug) out[hit.slug] = { climb: Number(climb) || null, hours: Number(hours) || null, onPage: Number(hit.text.match(/([\d,]+) ft of climbing/)?.[1].replace(/,/g, "")) || null };
  }
  return out;
}

const toolMinutes = (c) => { const m = String(c || "").match(/^(\d) (\d\d):(\d\d)$/); return m ? +m[1] * 1440 + +m[2] * 60 + +m[3] : null; };
export function clashes(races, rowsOf, tools = toolRaces(), finish = finishRows()) {
  const out = [];
  for (const r of races) {
    const t = tools[r.slug], fr = finish[r.slug], f = r.facts || {}, say = (s) => out.push(`${r.slug}: ${s}`);
    if (fr && f.elevation_gain_ft) for (const [where, n] of [["finish-rate download", fr.climb], ["finish-rate page", fr.onPage]]) if (n && n !== Number(f.elevation_gain_ft)) say(`${where} says ${n} ft of climbing, the guide ${f.elevation_gain_ft}`);
    if (!t) continue;
    if (r.edition_date && t.s.slice(0, 10) !== r.edition_date) say(`pace calculator starts ${t.s.slice(0, 10)}, the guide says ${r.edition_date}`);
    if (f.time_limit_hours && t.l !== Number(f.time_limit_hours)) say(`pace calculator limit ${t.l} h, the guide ${f.time_limit_hours} h`);
    const begin = +t.s.slice(11, 13) * 60 + +t.s.slice(14, 16), D = planData(r, rowsOf(r));
    if (!D.aids.length) continue;
    const seen = P.plan(D, { goal: 600, fade: 0, start: begin }).rows;
    for (const [name, mile, cut] of t.a) {
      const near = seen.filter((x) => Math.abs(x.mile - mile) <= 0.6).sort((a, b) => Math.abs(a.mile - mile) - Math.abs(b.mile - mile))[0];
      if (!near) continue;
      const mine = toolMinutes(cut), guide = near.by == null ? null : Math.round(near.by + begin);
      if (mine !== guide && !/default/i.test(near.cutoff || "")) say(`pace calculator cutoff at ${name} (mile ${mile}) is ${cut || "none"}, the guide has ${near.cutoff || "none"}`);
    }
  }
  return out;
}
