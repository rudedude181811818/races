// The answers a runner came for, at the top of every guide: race day, start, time limit and entry, then links straight to the cutoffs,
// entry rules, crew and pacers and gear. On a phone the race day was below the first screen and the pacer rules about 20 screens down.
// Nothing is guessed here: a start or a limit we do not have reads "Not published yet".
import { entryStatus, isDay, DAY } from "./entrystatus.mjs";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const NOT_YET = "Not published yet";
const longDay = (iso, week = true) => { const [y, m, d] = iso.split("-").map(Number); return `${week ? `${DAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()]}, ` : ""}${MON[m - 1]} ${d}, ${y}`; };

export const dayText = (r) => !isDay(r.edition_date) ? { main: NOT_YET } : r.date_estimated ? { main: NOT_YET, more: `Expected around ${longDay(r.edition_date, false)}` } : { main: longDay(r.edition_date) };

/** The first clock time in the free-text start. A time that only an earlier year's schedule gives says so; waves are named, not hidden. */
export function startText(r) {
  const s = String(r.facts?.start_time || "").replace(/\b20\d\d-\d\d-\d\d\b/g, ""), m = s.match(/\b(\d{1,2}):([0-5]\d)(?!:?\d)\s*([ap])?/i);
  if (!m || +m[1] > 23) return { main: NOT_YET };
  let h = +m[1]; const ap = (m[3] || "").toLowerCase();
  if (ap) h = (h % 12) + (ap === "p" ? 12 : 0);
  const main = `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`, edition = Number(String(r.edition_date || "").slice(0, 4));
  const old = edition ? [...new Set((s.match(/\b20\d\d\b/g) || []).map(Number))].filter((y) => y < edition).sort().pop() : 0;
  if (old) return { main: NOT_YET, more: `${old}: ${main}` };
  const times = new Set((s.match(/\b\d{1,2}:[0-5]\d/g) || []));
  return times.size > 1 && /wave|corral|early start|hares|elite/i.test(s) ? { main, more: "More than one start, see below" } : { main };
}

export function limitText(r) {
  const h = Number(r.facts?.time_limit_hours);
  if (!(h > 0)) return { main: NOT_YET };
  const min = Math.round(h * 60), rest = min % 60;
  return { main: rest ? `${Math.floor(min / 60)} h ${rest} min` : `${min / 60} hours` };
}

/** Dates and rules that end a runner's race or cost the entry fee: facts.must_do = [{ by: "2027-06-21" | null, text, source_url }]. A date that has passed drops out by itself.
 *  after: "2027-01-17" = shown only once that day has passed: the next step of a refund rule ("50% until March 3"), which the line before it still tells until then. */
export function mustDo(r, day = DAY) {
  const list = Array.isArray(r.facts?.must_do) ? r.facts.must_do : [];
  return list.filter((x) => x && typeof x.text === "string" && x.text.trim() && /^https:\/\//.test(x.source_url || "") && (x.by == null || (isDay(x.by) && x.by >= day)) && (x.after == null || (isDay(x.after) && x.after < day)))
    .sort((a, b) => String(a.by || "9999").localeCompare(String(b.by || "9999")));
}
export function mustDoBlock(r, { esc }) {
  const list = mustDo(r);
  if (!list.length) return "";
  return `<h2 id="must-do">Don't lose your place</h2>
<ul class="must">${list.map((x) => `<li>${x.by ? `<b>By ${esc(longDay(x.by))}:</b> ` : ""}${esc(x.text.trim())} <a href="${esc(x.source_url)}" rel="nofollow noopener" target="_blank">Race page</a></li>`).join("")}</ul>`;
}

const CREW = /\b(?:crews?|pacers?)\b/i;
/** Crew and pacer questions get their own section by the cutoffs; the other questions stay in the FAQ. */
export const splitCrew = (faq) => ({ crew: faq.filter((q) => CREW.test(q.q)), rest: faq.filter((q) => !CREW.test(q.q)) });
export const crewBlock = (crew, { esc }) => crew.length ? `<h2 id="crew">Crew and pacers</h2>
${crew.map((q) => `<h3>${esc(q.q)}</h3><p>${esc(q.a)}</p>`).join("\n")}` : "";

/** has: which sections this page really has, so no link leads nowhere. */
export function answersBlock(r, { esc }, has) {
  const es = entryStatus(r);
  const cells = [["Race day", dayText(r)], ["Start", startText(r)], ["Time limit", limitText(r)], ["Entry", { main: es.text }]];
  const links = [["week-answers", "Race week"], ["must-do", "Don't lose your place"], ["cutoffs", "Cutoffs"], ["entry", "How to get in"], ["crew", "Crew and pacers"], ["gear", "Required gear"]].filter(([id]) => has[id]);
  return `<div class="key">${cells.map(([k, v]) => `<div><small>${k}</small><b>${esc(v.main)}</b>${v.more ? `<i>${esc(v.more)}</i>` : ""}</div>`).join("")}</div>
${links.length ? `<p class="jump noprint">${links.map(([id, t]) => `<a href="#${id}">${t}</a>`).join("")}</p>` : ""}`;
}
export const ANSWERS_CSS = `
/* The answers first (answers.mjs): race day, start, limit, entry, then links into the page. */
.key{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden;margin:0 0 8px;max-width:760px}
.key div{background:var(--panel);padding:9px 12px}.key small{display:block;color:var(--muted);font-size:12px}.key b{display:block;font-size:16px;line-height:1.3}.key i{display:block;font-style:normal;color:var(--muted);font-size:12px;line-height:1.35}
.jump{display:flex;flex-wrap:wrap;gap:0 18px;margin:0 0 10px;font-size:14px}.jump a{display:inline-flex;align-items:center;min-height:40px;font-weight:700}.must li{margin:0 0 8px}
@media (max-width:560px){.key{grid-template-columns:1fr 1fr}.hero>.key,.hero>.jump{order:-2}.hero>.jump{margin-bottom:6px}}
`;
