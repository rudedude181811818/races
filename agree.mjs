// Two of our own pages must not say different things about one race. Four tools keep hand-copied lists: the 100-mile pace calculator
// (assets/tool-race-data.js), the crew sheet (assets/tool-crew.js, 11 races with checked crew rules), and the finish-rate page with its download (tools/). The guides come from the database, so a correction there
// leaves the copies behind: Vermont's calculator showed cutoffs up to 15 minutes later than the guide, and Rio del Lago's showed
// cutoffs the race does not have. Each build compares them and prints a ::warning:: per difference. It never stops a build.
// Three more places are compared too: the old crew sheet maker (crews and emails still open it) and the calculator for race sites, which live on 100mile.ai-systems.cc (outsideClashes),
// the pace chart email, which runs on a copy of assets/pace.js (emailClash), and the guide's own texts against its own date fields (dateClashes).
import "./assets/pace.js";
import { planData } from "./planner.mjs";
import { toolFile } from "./toolpages.mjs";
import { YEAR } from "./climbing.mjs";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const P = globalThis.RacePace;

/** The calculator's races by guide address, both read from the files the page itself uses. */
export const toolSlugs = () => new Function(`return ${toolFile("100-mile-pace-calculator.html").match(/var SLUG=(\{[^}]*\})/)[1]}`)();
export function toolRaces() {
  const src = readFileSync(new URL("./assets/tool-race-data.js", import.meta.url), "utf8");
  const list = new Function(`${src}\nreturn RACES;`)(), map = toolSlugs();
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
export function clashes(races, rowsOf, tools = toolRaces(), finish = finishRows(), name = "pace calculator") {
  const out = [];
  for (const r of races) {
    const t = tools[r.slug], fr = finish[r.slug], f = r.facts || {}, say = (s) => out.push(`${r.slug}: ${s}`);
    const ran = YEAR[r.slug]?.[2026] || Number(f.elevation_gain_ft); // the finish rates are from 2026: a race on another course that year keeps that climb there
    if (fr && ran) for (const [where, n] of [["finish-rate download", fr.climb], ["finish-rate page", fr.onPage]]) if (n && n !== ran) say(`${where} says ${n} ft of climbing, ${YEAR[r.slug] ? "the 2026 course had" : "the guide"} ${ran}`);
    if (!t) continue;
    if (r.edition_date && t.s.slice(0, 10) !== r.edition_date) say(`${name} starts ${t.s.slice(0, 10)}, the guide says ${r.edition_date}`);
    if (f.time_limit_hours && t.l !== Number(f.time_limit_hours)) say(`${name} limit ${t.l} h, the guide ${f.time_limit_hours} h`);
    const begin = +t.s.slice(11, 13) * 60 + +t.s.slice(14, 16), D = planData(r, rowsOf(r));
    if (!D.aids.length) continue;
    const seen = P.plan(D, { goal: 600, fade: 0, start: begin }).rows;
    for (const [stop, mile, cut] of t.a) {
      const near = seen.filter((x) => Math.abs(x.mile - mile) <= 0.6).sort((a, b) => Math.abs(a.mile - mile) - Math.abs(b.mile - mile))[0];
      if (!near) continue;
      const mine = toolMinutes(cut), guide = near.by == null ? null : Math.round(near.by + begin);
      if (mine !== guide && !/default/i.test(near.cutoff || "")) say(`${name} cutoff at ${stop} (mile ${mile}) is ${cut || "none"}, the guide has ${near.cutoff || "none"}`);
    }
  }
  return out;
}

/** The crew sheet's own races (the ones with checked crew rules) by guide address, read from the file the page uses. */
export function crewRaces() {
  const src = readFileSync(new URL("./assets/tool-crew.js", import.meta.url), "utf8"), slug = new Function(`return ${src.match(/var CREW_SLUG=(\{[^}]*\})/)[1]}`)();
  return Object.fromEntries(Object.entries(readList(src)).map(([k, v]) => [slug[k], v]));
}
/** The copies on 100mile.ai-systems.cc. The crew sheet email holds no race times itself: it links to a sheet that takes them from crew.js. */
export const COPIES = [["crew sheet (crew.js)", "https://100mile.ai-systems.cc/crew.js"], ["calculator for race sites (race-data.js)", "https://100mile.ai-systems.cc/race-data.js"]];
/** Races these lists have and the 100-mile calculator does not. */
const SHORTER = { wal: "waldo-100k", cay: "cayuga-trails-50", gdr: "georgia-death-race" };
/** Reads the RACES lists out of such a file as plain data. The file is never run: it comes from another site, and the build can write to this one. */
export function readList(src) {
  const out = {};
  for (const m of src.matchAll(/\bRACES\s*(?:=|,)\s*(?=\{)/g)) {
    const from = m.index + m[0].length, parts = /"(?:[^"\\]|\\.)*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*|[{}]|([A-Za-z_$][\w$]*)(?=\s*:)|,(?=\s*[}\]])/g;
    let depth = 0, json = "", at = from;
    parts.lastIndex = from;
    for (let p; (p = parts.exec(src)); ) {
      json += src.slice(at, p.index) + (p[1] ? `"${p[1]}"` : p[0] === "," || p[0].startsWith("/") ? "" : p[0]);
      at = parts.lastIndex;
      if (p[0] === "{") depth++;
      if (p[0] === "}" && !--depth) break;
    }
    Object.assign(out, JSON.parse(json));
  }
  for (const [k, v] of Object.entries(out)) {
    v.l ??= v.lim;
    if (!/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(v.s) || !Array.isArray(v.a) || !(v.l > 0) || !v.a.every((x) => typeof x[1] === "number" && (!x[2] || toolMinutes(x[2]) != null))) throw new Error(`race ${k} is written in a way this check does not know`);
  }
  if (!Object.keys(out).length) throw new Error("no races in it");
  return out;
}
/** A copy that cannot be read is said out loud, so silence always means "compared and the same". */
export async function outsideClashes(races, rowsOf, get = (url) => fetch(url, { signal: AbortSignal.timeout(15000) })) {
  const slugOf = { ...toolSlugs(), ...SHORTER }, out = [];
  for (const [name, url] of COPIES) {
    try {
      const res = await get(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list = readList(await res.text()), known = Object.entries(list).filter(([k]) => slugOf[k]);
      out.push(...clashes(races, rowsOf, Object.fromEntries(known.map(([k, v]) => [slugOf[k], v])), {}, name));
      const lost = Object.keys(list).filter((k) => !slugOf[k]);
      if (lost.length) out.push(`${name}: not compared, no guide address known for ${lost.join(", ")}`);
    } catch (e) { out.push(`${name}: not compared, ${e.message}`); }
  }
  return out;
}

/** The pace chart email (edge function races-mail) reads race days and cutoffs from the same table as the guide, but does its sums with its own copy
 *  of assets/pace.js. MAIL_PACE is the fingerprint of the copy it runs. After a change: copy the file into races-mail, deploy it, then put the new one here. */
export const MAIL_PACE = "90c0a5d05139bbabdabcb6ad668c73ac907c73d6f39dc342360060f197353787";
export const paceSha = () => createHash("sha256").update(readFileSync(new URL("./assets/pace.js", import.meta.url))).digest("hex");
export const emailClash = (now = paceSha()) => now === MAIL_PACE ? [] : [`pace chart email: it still runs an older assets/pace.js than the guides (see MAIL_PACE in agree.mjs), so arrival times and cutoffs can differ`];

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const DAY_TEXT = "(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,? )?((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*)\\.? (\\d{1,2})\\b(?:,? (20\\d\\d))?";
const isoOf = ([mon, day, year], fallback) => `${year || fallback}-${String(MONTHS.indexOf(mon.slice(0, 3).toLowerCase()) + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
/** One guide against itself: the closing day and race day in its sentences against the fields that feed the calendar, the reminders and the emails. */
export function dateClashes(races) {
  const out = new Set();
  for (const r of races) {
    const f = r.facts || {}, faq = Array.isArray(r.content?.faq) ? r.content.faq : [], closes = f.registration?.closes, say = (s) => out.add(`${r.slug}: ${s}`);
    if (f.edition_date && r.edition_date && f.edition_date !== r.edition_date) say(`race day is ${f.edition_date} in the facts, ${r.edition_date} on the guide`);
    const started = String(f.start_time || "").match(new RegExp(DAY_TEXT));
    if (started && r.edition_date && started[3] === r.edition_date.slice(0, 4) && isoOf(started.slice(1)) !== r.edition_date) say(`the start time names ${isoOf(started.slice(1))}, race day is ${r.edition_date}`);
    if (!closes) continue;
    const texts = [f.entry, f.registration.note, f.date_note, ...faq.map((q) => q?.a), ...(Array.isArray(f.must_do) ? f.must_do.map((x) => x?.text) : [])];
    // A text that also names the calendar's day explains the difference itself ("UltraSignup says March 3, the race March 4").
    const explains = (t) => [...String(t || "").matchAll(new RegExp(DAY_TEXT, "g"))].some((m) => isoOf(m.slice(1), closes.slice(0, 4)) === closes);
    for (const t of texts.filter((x) => !explains(x))) for (const m of String(t || "").matchAll(new RegExp(`(\\bpacer |\\bcrew )?\\b(?:registration|entry|lottery|applications?)\\b[^.;:\\d]{0,40}?\\bclos(?:es|ing)\\b[^.;:\\d]{0,20}?${DAY_TEXT}`, "gi"))) {
      const said = isoOf(m.slice(2), closes.slice(0, 4));
      if (!m[1] && said !== closes) say(`a text says entry closes ${said}, the calendar and reminders use ${closes}`);
    }
  }
  return [...out];
}
