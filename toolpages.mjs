// Three runner tools at /races/<slug>/ (Dec 2026, moved from 100mile.ai-systems.cc): 100-mile pace calculator, 2027 training start
// dates, and how many people finish a 100. Each is tools/<slug>.html: front matter, its own styles and search data, then the page
// after "<!-- body -->" and its scripts after "<!-- scripts -->". Header, footer, plan box and counter come from build.mjs.
// The race list and table of the start-date tool are filled in from the export ({{races}}, {{rows}}), so a moved race day moves here too.
import { readFileSync } from "node:fs";
import { APP_LINE, navApp, PHONES, SMART_BAR } from "./appline.mjs";
import { gelAsk } from "./gelask.mjs";

export const PACE_TOOL_PATH = "/100-mile-pace-calculator/", START_TOOL_PATH = "/when-to-start-training-for-a-100-miler/", FINISH_RATES_PATH = "/100-mile-race-finish-rates/";
/** Address and link text, for the hub and the guides page. */
export const TOOLS = [[PACE_TOOL_PATH, "100-mile pace calculator"], [START_TOOL_PATH, "When to start training for a 100"], [FINISH_RATES_PATH, "How many people finish a 100?"]];
export const SCORE_URL = "/races/how-far-can-i-run/", SCORE_TEXT = "How far could you run today?";
// Four more tools moved here on Dec 24 2026 (job 1238), the crew sheet on Dec 25 (job 1250); the finish time calculator was made for this site the same day (job 1261), and so were the comparison of training apps (job 1266) the lottery results days (job 1276) and the beginner plan to a half marathon (job 1278). They are finished pages (tools/static/<slug>.html, with their own header and footer) and go out as they are:
// only the date behind ?v= is new at each build, and a link to a page that is not in this build becomes plain text. The switches of appline.mjs work here too.
export const PLAN50K_PATH = "/50k-training-plan/", JAN_PATH = "/100-miles-in-january/", MONTH_PATH = "/100-miles-in-a-month/", YEAR_PATH = "/1000-miles-in-a-year/", SHIFT_PATH = "/shift-work-running-plan/", CREW_PATH = "/crew-sheet/", PRINT_PATH = "/course-print/", FINISH_TOOL_PATH = "/finish-time-calculator/", APPS_PATH = "/ultramarathon-training-apps/", DRAWS_PATH = "/ultra-lottery-results-2027/", HALF_PATH = "/couch-to-half-marathon/";
/** A race's own crew sheet, or "" when the sheet can't list it: it takes races of 30 miles and up with a race day (catalogue() in assets/tool-crew.js). */
export const crewSheetUrl = (r) => r.edition_date && Number(r.facts?.distance_mi || r.distance_mi) >= 30 ? `/races${CREW_PATH}?race=${r.slug}` : "";
/** "What should I aim for?" next to a goal box. The calculator takes its races from the open data file (assets/tool-finish.js) and stops at 135 miles, so only a race in that file is named in the link. */
export const FINISH_MAX_MI = 135, FINISH_TEXT = "Work it out from a race you've run";
export const finishToolLine = (slug = "") => `Not sure what to aim for? <a href="/races${FINISH_TOOL_PATH}${slug ? `?race=${slug}` : ""}">${FINISH_TEXT}</a>`;
export const STATIC_TOOLS = [[FINISH_TOOL_PATH, "Finish time calculator: what can you expect?"], [APPS_PATH, "Training apps compared: which go to 100 miles?"], [HALF_PATH, "Couch to half marathon: free walk/run plan"], [PLAN50K_PATH, "12-week 50K training plan"], [JAN_PATH, "100 miles in January: plan and printable tracker"], [MONTH_PATH, "100 miles in a month: start any day"], [YEAR_PATH, "1,000 miles in 2027: weekly plan and tracker"], [DRAWS_PATH, "Lottery results 2027: every draw day"], [SHIFT_PATH, "Running plan around your shifts"], [CREW_PATH, "Crew sheet maker"], [PRINT_PATH, "Course print from your watch file"], [SCORE_URL.slice("/races".length), SCORE_TEXT]];
/** The gel question stands where a page says <!-- gel-ask:name -->. */
const gelMarks = (html, version) => html.replace(/<!-- gel-ask:([a-z0-9-]+) -->\n?/g, (_, src) => gelAsk(src, { version }));
export const staticToolPages = (h) => STATIC_TOOLS.map(([path]) => ({ path, html: toolFile(`static${path.slice(0, -1)}.html`)
  .replace(/(\/races\/assets\/[\w.-]+\?v=)[\d-]+/g, `$1${h.buildTime.slice(0, 10)}`)
  .replace(/<meta name="apple-itunes-app"[^>]*>\n?/, (m) => SMART_BAR.on ? m : "").replace(/<p class="appline[\s\S]*?<\/p>\n?/g, (m) => APP_LINE.on ? m : "")
  .replace('<header class="top">', (m) => PHONES + m).replace(/<a href="([^"]*ct=races-nav[^"]*)">App<\/a>/, (_, url) => navApp(url))
  .replace(/<main[\s\S]*<\/main>/, (m) => gelMarks(liveLinks(m, h.has), h.buildTime.slice(0, 10))) }));
/** /races/jan, printed on the charts and share cards: a short way to the January page, kept out of Google. */
export const janStub = () => toolFile("static/jan.html");
/** /races/1000: the same for the year page. */
export const yearStub = () => toolFile("static/1000.html");
/** /races/results: the same for the lottery results page. */
export const resultsStub = () => toolFile("static/results.html");
/** /races/half: the same for the beginner plan. */
export const halfStub = () => toolFile("static/half.html");
/** /races/time and /races/shift stand on the last card of two January 2027 films. time opens the finish time calculator with a marathon picked, shift the plan for shift workers. */
export const timeStub = () => toolFile("static/time.html");
/** /races/score is said in the YouTube and TikTok copies of the film "How many MILES did you run in 2026?" and opens the score. */
export const scoreStub = () => toolFile("static/score.html");
export const shiftStub = () => toolFile("static/shift.html");
/** /races/apps stands on the last card of a film posted January 6, 2027 and opens the comparison of training apps. /races/crew opens the crew sheet: people shorten that address by themselves. */
export const appsStub = () => toolFile("static/apps.html");
export const crewStub = () => toolFile("static/crew.html");
/** /races/print stands on every free picture people share from the course print page. */
export const printStub = () => toolFile("static/print.html");
/** /races/coach stands on the nine printable charts: the App Store on an iPhone or a computer, a page with the free logs on Android. */
export const coachStub = () => toolFile("static/coach.html");
/** Races with a card on the results page (its ids are their slugs), and the line that leads there from their guides and the entry list. After DRAWS_UNTIL every 2027 draw is old news and the lines go by themselves. */
export const DRAW_RACES = ["crazy-mountain-100", "kettle-moraine-100", "leadville-100", "vermont-100", "moab-240", "cascade-crest-100", "waldo-100k", "superior-100", "wasatch-100", "badwater-135", "san-juan-solstice-50"], DRAWS_UNTIL = "2027-02-28";
export const drawsLine = (slug, today) => DRAW_RACES.includes(slug) && today <= DRAWS_UNTIL ? `<p class="note noprint">${slug === "badwater-135" ? "Applied" : "Entered"}? <a href="/races${DRAWS_PATH}#${slug}">See every results day and what happens after the draw</a></p>` : "";
export const drawsHubLine = (today) => today <= DRAWS_UNTIL ? `<p class="noprint"><b>Entered already?</b> <a href="/races${DRAWS_PATH}">See when each race tells you</a>.</p>` : "";
export const TOOL_ASSETS = ["gelask.js", "tool-pace.js", "tool-pace-more.js", "tool-race-data.js", "tool-january.js", "tool-month.js", "tool-friends.js", "tool-year.js", "tool-50k-plan.js", "tool-score.js", "tool-shift.js", "tool-crew.js", "tool-finish.js", "tool-apps.js", "tool-draws.js", "tool-first.js", "tool-calendar.js", "tool-firstpick.js", "tool-print-font.js", "tool-print-draw.js", "tool-course-print.js"];
export const TOOL_FILES = ["100-mile-finish-rates-2026.csv", "western-states-finish-rates.csv", "hurt-100-finish-rates.csv"].map((f) => [`${FINISH_RATES_PATH}${f}`, f]);
export const toolFile = (f) => readFileSync(new URL(`./tools/${f}`, import.meta.url), "utf8");

/** Printable charts of the January and the 1,000 miles page: the PDF, and its picture on the page. build.mjs publishes them from assets/. */
export const CHART_FILES = ["january-2027-100-mile-chart", "2027-1000-mile-chart", "2027-500-mile-chart", "2027-1500-mile-chart", "2027-2027-mile-chart", "2027-500-km-chart", "2027-1000-km-chart", "2027-1500-km-chart", "2027-2027-km-chart"].flatMap((f) => [`${f}.pdf`, `${f}.webp`]).concat("course-print.webp");
/** A link to a page that is not in this build becomes its text. */
const liveLinks = (html, has) => html.replace(/<a href="\/races(\/[^"?#]*)"[^>]*>([\s\S]*?)<\/a>/g, (a, p, text) => p === "/" || /\.csv$/.test(p) || CHART_FILES.some((f) => p === `/assets/${f}`) || has(p) ? a : text);

const CSS = `.tool{--card:#141414;--ink:#f5f5f5;--soft:#a3a3a3;--line:#262626;--brown:#d4d4d4;--sage:#92be2b;--orange:#92be2b;--orange-ink:#0a0a0a;--rest:#262626;--paper:#0a0a0a}
.tool [hidden]{display:none!important}.tool .wrap{padding:0;max-width:none}.tool section{padding:10px 0 6px}.tool .hero{padding:4px 0 4px;display:block}.tool h2{margin:26px 0 12px}.tool .card h2,.tool .card h3{margin-top:0}.tool .card p{margin:0 0 12px}.tool .lead{font-size:18px;color:var(--soft);max-width:680px}
.tool label{display:block;font-weight:700}.tool label small{display:block;font-weight:400;color:var(--soft);font-size:13px}.tool input,.tool select{width:100%;font-size:16px;margin-top:6px;min-height:48px}.tool .check{display:flex;gap:12px;align-items:flex-start;font-weight:400}.tool .check input{width:24px;min-height:24px;height:24px;flex:none;margin:2px 0 0}
.tool .fields{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}@media(min-width:680px){.tool .fields.two{grid-template-columns:1fr 1fr}}
.tool .btnrow{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}.tool .btn{min-height:48px;text-align:center}.tool .btn.alt{background:transparent;color:var(--ink);border:1px solid #525252}@media(max-width:640px){.tool .btnrow{flex-direction:column}.tool .btnrow .btn{width:100%}}
.tool .msg{margin:14px 0 0;font-weight:600}.tool .msg.err{color:#ef5350}.tool .msg.ok{color:#92be2b}.tool .num,.tool .fr .num{white-space:nowrap;overflow-wrap:normal}.tool{color-scheme:dark}.tool button,.tool input,.tool select{font-family:inherit}.tool .hp{position:absolute;left:-9999px;height:1px;overflow:hidden}.tool summary{min-height:28px}
:is(.tool input,.tool select,.tool button,.tool a):focus-visible{outline:3px solid #92be2b;outline-offset:2px}
.tool .fr .num{flex:none;white-space:nowrap}.tool #tbl td:first-child{min-width:92px}
@media print{.tool{color-scheme:light}:root{--bg:#fff;--panel:#fff;--text:#000;--muted:#444;--line:#bbb}.tool{--card:#fff;--ink:#000;--soft:#444;--line:#bbb;--rest:#eee}body{background:#fff;color:#000}}`;

// ---------- start dates ----------
const START_YEAR = "2027", DAY = 86400000, MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (d) => `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
/** Monday of week 1: the plan's weeks end the Sunday before race week. Same maths as the script on the page. */
export function planStart(iso, weeks) {
  const d = new Date(`${iso}T00:00:00Z`);
  return new Date(d.getTime() - (((d.getUTCDay() + 6) % 7) + weeks * 7) * DAY);
}
/** Races of 95 miles and up in START_YEAR that have not been run yet, by date. */
export const startRaces = (races, today) => races.filter((r) => Number(r.distance_mi) >= 95 && String(r.edition_date || "").startsWith(START_YEAR) && r.edition_date >= today)
  .sort((a, b) => a.edition_date.localeCompare(b.edition_date) || a.slug.localeCompare(b.slug));

function startData(races, { BASE, esc, shortName, buildTime }) {
  const name = (r) => shortName(r).replace(/ 100 Miler?(?: Endurance Run)?$/, " 100"); // the miles stand next to it
  const list = startRaces(races, buildTime.slice(0, 10));
  return {
    races: JSON.stringify(list.map((r) => [r.slug, name(r), r.edition_date, r.state || "", Number(r.distance_mi), r.date_estimated ? 1 : 0])).replace(/</g, "\\u003c"),
    none: list.length ? "" : " hidden",
    rows: list.map((r) => `<tr data-d="${r.edition_date}"><td><a href="${BASE}/${r.slug}/">${esc(name(r))}</a><small>${[r.state, `${Number(r.distance_mi)} mi`].filter(Boolean).map(esc).join(" · ")}</small></td><td>${shortDate(new Date(`${r.edition_date}T00:00:00Z`))}${r.date_estimated ? " <small>date not final</small>" : ""}</td>${[24, 20, 16].map((w) => `<td>${shortDate(planStart(r.edition_date, w))}</td>`).join("")}</tr>`).join("\n"),
  };
}

/** The pages as { path, html }. h.has(path) says whether an address is in this build; a link to a guide that is not becomes plain text. */
export function toolPages(races, h) {
  const { BASE, ORIGIN, page, planBox, buildTime, has } = h;
  return TOOLS.map(([path]) => {
    const slug = path.slice(1, -1), raw = toolFile(`${slug}.html`), data = { day: buildTime.slice(0, 10), ...(path === START_TOOL_PATH ? startData(races, h) : {}) };
    const [, front, head, main, scripts] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*?)<!-- body -->\n([\s\S]*?)<!-- scripts -->\n([\s\S]*)$/);
    const meta = Object.fromEntries(front.split("\n").map((l) => [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1).trim()]));
    const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => data[k]);
    const linked = gelMarks(liveLinks(fill(main), has), data.day);
    return { path, html: page({
      title: meta.title, description: meta.description, path: `${BASE}${path}`, plan: false, extraHead: `<style>\n${CSS}\n</style>\n${head.trim()}`,
      jsonld: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` }, { "@type": "ListItem", position: 2, name: meta.title, item: `${ORIGIN}${BASE}${path}` }] }],
      body: `<p class="note noprint"><a href="${BASE}/">Race guides</a> › ${meta.crumb}</p>\n<div class="tool">${linked.trim()}</div>\n<div id="plan">${planBox(`tool:${slug}:end`)}</div>\n${fill(scripts).trim()}`,
    }) };
  });
}
