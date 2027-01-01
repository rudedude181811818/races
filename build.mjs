// Builds the static race-guide site served at https://100milesupply.com/races/
// Data comes from the races-engine edge function (Supabase). No dependencies: node build.mjs
import { mkdirSync, writeFileSync, rmSync, readFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import { registrationPage } from "./registration.mjs";
import { raceWeather } from "./raceweather.mjs";
import { regType, entryStatus, buildTime, DAY, isOver, aheadFirst } from "./entrystatus.mjs";
import { entrySoon, reminderComing, entryEvent, ics, googleLink } from "./entrycal.mjs";
import { refusal, usableRaces, skippedRaces, offerKeys, lastCount, lastOffers } from "./publishguard.mjs";
import { raceDay, prices } from "./sitecheck.mjs";
import { readJson, stop } from "./readdb.mjs";
import { cleanRace, sourceNote } from "./racetext.mjs";
import { correct, movedAddresses } from "./corrections.mjs";
import { priceStep } from "./pricesteps.mjs";
import { climb, climbWarnings, perMile } from "./climbing.mjs";
import { oddsBlock } from "./lotteryodds.mjs";
import { stretchBlock } from "./cutoffstretch.mjs";
import { courseVideo } from "./coursevideo.mjs";
import { backupLine } from "./backup.mjs";
import { fitTitle, fitDesc, guideTitle, guideDesc, realFaq, compareBlock, listDesc } from "./search.mjs";
import { entryTablePage, hasEntryTable, entryEmbed, entryCsv, TABLE_PATH, EMBED_PATH, CSV_PATH } from "./entrytable.mjs";
// Live race-dates calendar feed (edge function races-cal, test 240). race.js adds a per-browser &s= token to these hrefs.
const CAL_HOST = "qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-cal";
export function calLinks(src, lead) {
  const base = `${CAL_HOST}?src=${src}`;
  const web = `webcal://${base}`;
  return `<p class="calsub noprint">${lead} <a id="calsub" data-cal="${base}" href="${web}">iPhone, Mac or Outlook</a> · <a id="calg" data-cal="${base}" href="https://calendar.google.com/calendar/render?cid=${encodeURIComponent(web)}" target="_blank" rel="noopener">Google Calendar</a></p>`;
}
// One-event links for the day entry opens (entrycal.mjs), inside the hero box of guides whose entry has not opened.
function entryCal(r) {
  if (!entrySoon(r)) return "";
  const ev = entryEvent(r, shortName(r), ORIGIN, BASE);
  return `<p class="calsub" style="margin:4px 0 0">Or add it to your calendar: <a href="${BASE}/${r.slug}/entry-opens.ics">Apple or Outlook</a> · <a href="${esc(googleLink(ev))}" target="_blank" rel="noopener">Google</a></p>`;
}
function calFuture(reg, buildTime) {
  const today = DAY, d = /^\d{4}-\d{2}-\d{2}$/;
  return [reg?.opens, reg?.closes].some((x) => d.test(x || "") && x > today);
}
import { first100Page } from "./first100.mjs";
import { first50Page } from "./first50.mjs";
import { first50kPage } from "./first50k.mjs";
import { monthPages, CALENDAR_PATH } from "./months.mjs";
import { open100Page, OPEN100_PATH, UTMB100_PATH } from "./open100.mjs";
import { sharePage } from "./share.mjs";
import { wsqPage, WSQ_PATH, WSQ_WINDOW, isWsQualifier, qualifierLine } from "./wsq.mjs";
import { guideWarnings } from "./guidecheck.mjs";
import { shopLine } from "./shopline.mjs";
import { GEL_MIN_MI, gelAsk, lateMile } from "./gelask.mjs";
import { hrqPage, HRQ_PATH, isHrQualifier } from "./hrq.mjs";
import { loadGuides, guidesPages, GUIDES_PATH } from "./guides.mjs";
import { buildPodcast, liveEpisodes, PODCAST_PATH } from "./podcast.mjs";
import { prepGuides, stageGuides } from "./prepguides.mjs";
import { crewCard, cardPlan, cardPath } from "./crewcard.mjs";
import { raceDataPage, dataCsv, dataRows, DATA_PATH, DATA_CSV } from "./racedata.mjs";
import { toolPages, staticToolPages, janStub, yearStub, resultsStub, halfStub, timeStub, scoreStub, shiftStub, appsStub, crewStub, printStub, coachStub, drawsLine, DRAWS_PATH, HALF_PATH, STATIC_TOOLS, PLAN50K_PATH, JAN_PATH, YEAR_PATH, CREW_PATH, PRINT_PATH, FINISH_TOOL_PATH, FINISH_MAX_MI, finishToolLine, crewSheetUrl, toolFile, SCORE_TEXT, SCORE_URL, TOOLS, TOOL_ASSETS, TOOL_FILES, CHART_FILES, PACE_TOOL_PATH, START_TOOL_PATH, FINISH_RATES_PATH } from "./toolpages.mjs";
import { plannerPage, planData, fadeOptions, PLANNER_PATH } from "./planner.mjs";
import { planSection, planCard, offerOn, sellerNote, bonusLine } from "./planoffer.mjs";
import { raceWeek, raceWeekBlock, agreeTexts, RACE_WEEK_CSS } from "./raceweek.mjs";
import { pageDates } from "./pagedates.mjs";
import { answersBlock, mustDo, mustDoBlock, splitCrew, crewBlock, ANSWERS_CSS } from "./answers.mjs";
import { checkRaceNote } from "./checkrace.mjs";
import { answerFirst } from "./answerfirst.mjs";
import { calendarFirst } from "./calendarfirst.mjs";
import { nextDates } from "./nextdates.mjs";
import { tenFirst } from "./tenfirst.mjs";
import { racePicker } from "./liststep.mjs";
import { firstPick } from "./firstpick.mjs";
import { stillOpen } from "./stillopen.mjs";
import { sharePics } from "./sharepics.mjs";
import { withAidPicture, withSitemapPictures, CHART_PICS } from "./aidpics.mjs";
import { appLine, hubStart, smartBar, janLine, raceLead, stateLead, HUB_APP, APP_LINE, APP_FACT, navApp, PHONES } from "./appline.mjs";
import { clashes, crewRaces, dateClashes, emailClash, outsideClashes } from "./agree.mjs";
import { firstWeekPage, weekLink, paidPlan, FIRST_WEEK, FIRST_WEEK_PATH } from "./firstweek.mjs";

const EXPORT_URL = process.env.EXPORT_URL || "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-engine?route=export";
const API = "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-engine";
const ORIGIN = "https://100milesupply.com";
const BASE = "/races";
const OUT = process.env.OUT || "out";
const APP_ID = "6773119878";
const APP_URL = `https://apps.apple.com/app/id${APP_ID}`;
// App Store campaign links (job 237): pt = App Store Connect provider id, ct = campaign (max 40 chars), so App Analytics
// > Acquisition > Campaigns shows installs per kind of link: "races-nav", "raceguide" (race guides), "howto" (guides/), "races-hub" (the race list), "races-tools" (planner), "podcast" (podcast page and episode notes), "kit" (paid plan page).
// Apple shows a campaign only after 5 people installed from it, so one token per page never shows up; our own tracker has clicks per page (job 790).
const APP_PT = "128939698";
const appUrl = (ct) => `${APP_URL}?pt=${APP_PT}&ct=${encodeURIComponent(String(ct).slice(0, 40))}&mt=8`;
const STORE_URL = "https://100milesupply.com/";
const PLAN50K_URL = `${BASE}${PLAN50K_PATH}`;
// Free dated 12-week 50K plan (tools/static/50k-training-plan.html, on 100mile.ai-systems.cc until Dec 24 2026, test 72). Week 1 starts on the Monday 11 weeks before race week
// (same maths as the plan site's plan.js), so a 50K on Sat Mar 27 / Sun Mar 28 2027 starts on Mon Jan 4 (New Year push, job 207).
// The plan page reads ?race=YYYY-MM-DD (and ?for=<race name>) and ignores a date that is under 12 weeks away.
const PLAN_NY_RACE = "2027-03-27", PLAN_NY_UNTIL = "2027-01-05";
const planStart = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) - 77); return d.toISOString().slice(0, 10); };
// No utm tags on links inside our own site: they would hide where the visitor came from. The tracker stores the page a visitor clicked on.
const planUrl = (race, name) => `${PLAN50K_URL}${race ? `?race=${race}${name ? `&for=${encodeURIComponent(name)}` : ""}` : ""}`;
// A guide's own date works for the plan only when it is a confirmed date at least a full plan away.
const planFits = (r, today) => !!(r.edition_date && !r.date_estimated && planStart(r.edition_date) >= today);
// Race reports form on our own domain (share.mjs, job 191); guides pass ?race=<slug> so the race name is filled in.
const STORY_URL = `${BASE}/share-your-race/`;
// Free embeddable pace calculator for race websites (100mile.ai-systems.cc, test 157, job 203).
const RD_URL = "https://100mile.ai-systems.cc/for-race-directors/";
// General 100-mile pace calculator with slowdown levels, cutoff buffer and headlamp hours (toolpages.mjs).
const PACE100_URL = `${BASE}${PACE_TOOL_PATH}`;
// How many runners finish a 100 (toolpages.mjs, Dec 22 2026): 2026 starters and finishers of these 13 races, slug -> starters.
// While a guide's field size is that same number it is a starter count, not an entry cap, so the guide says so.
const FINISH_URL = `${BASE}${FINISH_RATES_PATH}`;
const STARTERS_2026 = { "western-states-100": 370, "hardrock-100": 147, "burning-river-100": 254, "run-rabbit-run-100": 506, "canyons-100": 243, "wasatch-100": 396, "leadville-100": 656, "superior-100": 256, "massanutten-mountain-trails-100-mile-run-mmt-100": 182, "grindstone-100": 230, "eastern-states-100": 268, "kodiak-100": 428, "hurt-100": 139 };
// Guides whose race is preloaded in 100mile.ai-systems.cc/race-data.js (slug -> key). These guides already have their own
// pace calculator, so they link the race director page preset to that race instead of embedding a second calculator.
const RD_KEYS = { "western-states-100": "ws", "hardrock-100": "hr", "bear-100": "bear", "wasatch-100": "was", "superior-100": "sup", "bighorn-100": "big", "leadville-100": "lead", "javelina-jundred": "jav", "vermont-100": "ver", "eastern-states-100": "eas", "waldo-100k": "wal" };
// AI Max analytics (same tracker as every AI Max site): views, scroll, clicks.
const TRACK_TAG = '<script src="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/aimax-track?route=js" defer data-aimax-track></script>';

// The export is read once per run (readdb.mjs tries again when the database is busy); indexnow.mjs reuses it through manifest.json.
// If it stays empty or much smaller than the live site (publishguard.mjs), the build stops with an error before it writes
// anything, and the site that is up stays up.
async function loadExport() {
  try {
    const last = lastCount(process.env.LAST_MANIFEST), allowSmaller = process.env.ALLOW_SMALLER === "true";
    return await readJson(EXPORT_URL, { what: "Race export", problem: (j) => refusal(j, last, allowSmaller, lastOffers(process.env.LAST_MANIFEST)), settled: (j) => usableRaces(j).length > 0, tries: Number(process.env.EXPORT_TRIES || 6), waitMs: Number(process.env.EXPORT_WAIT_MS || 15000) });
  } catch (e) { stop(`Not publishing, the live site stays as it is. ${e.message}`); }
}
const data = await loadExport();
const warn = (l) => console.log(`::warning::${l}`);
const races = usableRaces(data).map((r) => cleanRace(agreeTexts(climb(priceStep(correct(movedAddresses(r), warn), DAY), warn), warn)));
for (const l of climbWarnings(races)) warn(`Climbing. ${l}`);
if (skippedRaces(data).length) console.log(`::warning::No page for ${skippedRaces(data).join(", ")}: the export has no title or no facts for it`);
for (const l of guideWarnings(races, (r) => r.slug === "western-states-100" || isWsQualifier(r.slug))) console.log(`::warning::Guide check. ${l}`);
const offers = data.offers || {};

rmSync(OUT, { recursive: true, force: true });
// The repo is published as a GitHub Pages project site at /races/, so files live at the branch root
// while every URL keeps the /races prefix (same paths on github.io and on 100milesupply.com via proxy).
// These five only put one page in a better order (sharePics, the last, sets the pictures link cards show). When a list gets too short for that (the year goes on), the page goes out in its plain
// order with a warning in the log; the other races must not wait for it.
const orAsItWas = (fn, html, p) => { if (!html.includes("<main")) return html; // the small forwarding files
  try { return fn(html); } catch (e) { console.log(`::warning::${p}: ${e.message}`); return html; } };
// Then the picture of the aid station table goes under it (aidpics.mjs; the files are in the shop's /img/aid/). Only a guide's own page: /races/<slug>/index.html.
const AID_PICS = JSON.parse(readFileSync(process.env.AID_PICS_FILE || new URL("./aidpics.json", import.meta.url), "utf8")), withPicture = new Map();
const aidPicture = (html, p) => { const slug = /^\/races\/([^/]+)\/index\.html$/.exec(p)?.[1], out = slug ? withAidPicture(html, slug, AID_PICS) : html; if (out !== html) withPicture.set(slug, `/img/aid/${AID_PICS[slug].file}`); return out; };
const write = (p, s) => { const f = `${OUT}${p.startsWith(BASE + "/") ? p.slice(BASE.length) : p}`; mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, f.endsWith(".html") ? [calendarFirst, nextDates, tenFirst, firstPick, stillOpen, sharePics, (h) => aidPicture(h, p)].reduce((h, fn) => orAsItWas(fn, h, p), answerFirst(s.replace(/\bthe The /g, "the "))) : s); }; // race names that start with "The"
// GitHub Pages answers a folder URL without its trailing slash (/races/bear-100) with a 301 to rudedude181811818.github.io,
// and the 100milesupply.com proxy passes that on, so visitors left the domain. A same-named .html file is served for the
// no-slash URL instead; it sends the visitor to the real page on the same domain (keeping ?query and #hash).
// No noindex here: together with the canonical it tells Google two different things, and the old address should pass on what it has.
const slashStub = (dir) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="canonical" href="${ORIGIN}${dir}/"><meta http-equiv="refresh" content="0; url=${dir}/"><script>location.replace("${dir}/"+location.search+location.hash)</script><title>Moved</title></head><body><a href="${dir}/">Continue</a></body></html>`;
const writeDir = (dir, s) => { write(`${dir}/index.html`, s); if (dir !== BASE) write(`${dir}.html`, slashStub(dir)); };

// ---------- helpers ----------
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (n) => (n == null || n === "" ? null : Number(n).toLocaleString("en-US"));
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const fmtDate = (iso) => { if (!iso) return ""; const [y, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const monthKey = (iso) => { const [y, m] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${y}`; };
const dateLabel = (r) => r.edition_date ? (r.date_estimated ? `Expected ${fmtDate(r.edition_date)} (date not yet announced)` : fmtDate(r.edition_date)) : "Date to be announced";
const place = (r) => [r.city, r.state].filter(Boolean).join(", ");
function distGroup(r) {
  const mi = Number(r.distance_mi || 0);
  if (mi >= 150) return { slug: "200-plus", label: "200+ milers" };
  if (mi >= 95) return { slug: "100-mile", label: "100 milers" };
  if (mi >= 55) return { slug: "100k", label: "100K and 100-mile-lite" };
  if (mi >= 40) return { slug: "50-mile", label: "50 milers" };
  if (mi >= 27) return { slug: "50k", label: "50Ks" };
  if (mi >= 25) return { slug: "marathon", label: "Marathons" };
  return { slug: "half-and-shorter", label: "Half marathons and shorter" };
}
const DIST_TITLES = { "200-plus": "200-Mile Races", "100-mile": "100-Mile Races", "100k": "100K Races", "50-mile": "50-Mile Races", "50k": "50K Races", marathon: "Marathons", "half-and-shorter": "Half Marathons and Shorter Races" };
const distTitle = (g) => DIST_TITLES[g.slug] || g.label;
const STATES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
const stateName = (s) => STATES[s] || s;
const buyLink = (tier, slug) => offers[tier]?.link ? `${offers[tier].link}${offers[tier].link.includes("?") ? "&" : "?"}client_reference_id=${encodeURIComponent(slug)}` : "";

// ---------- layout ----------
const CSS = `
:root{--bg:#0a0a0a;--panel:#141414;--line:#262626;--text:#f5f5f5;--muted:#a3a3a3;--accent:#92be2b;--accent-ink:#0a0a0a}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:var(--accent)}a:hover{opacity:.85}
.wrap{max-width:960px;margin:0 auto;padding:0 20px}
header.top{border-bottom:1px solid var(--line);position:sticky;top:0;background:rgba(10,10,10,.92);backdrop-filter:blur(8px);z-index:5}
header.top .wrap{display:flex;align-items:center;gap:20px;height:56px}
.brand{font-weight:900;letter-spacing:.08em;color:var(--text);text-decoration:none;font-size:14px}
.brand span{color:var(--accent)}
nav.links{margin-left:auto;display:flex;gap:18px;font-size:14px}nav.links a{color:var(--muted);text-decoration:none}nav.links a:hover{color:var(--text)}
.hero{padding:48px 0 28px}
.kicker{color:var(--accent);font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
h1{font-size:clamp(30px,5vw,46px);line-height:1.1;margin:10px 0 14px;font-weight:900;letter-spacing:-.02em}
h2{font-size:24px;margin:48px 0 14px;font-weight:800;letter-spacing:-.01em}
h3{font-size:17px;margin:0 0 6px}
.sub{color:var(--muted);font-size:17px;max-width:720px}
.meta{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 22px}
.chip{border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:13px;color:var(--muted)}
.btn{display:inline-block;background:var(--accent);color:var(--accent-ink);font-weight:800;text-decoration:none;border-radius:10px;padding:13px 20px;border:0;cursor:pointer;font-size:15px}
.btn.ghost{background:transparent;color:var(--text);border:1px solid var(--line)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px}
.stat b{display:block;font-size:22px;font-weight:800}.stat small{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.06em}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px}
.card p{margin:0;color:#d4d4d4}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--muted);font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:12px}
.note{color:var(--muted);font-size:13px}
.offer{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
.offer .card{padding:24px}.offer .price{font-size:34px;font-weight:900;margin:6px 0}
.offer ul{padding-left:18px;color:#d4d4d4;margin:12px 0 20px}.offer .best{border-color:var(--accent)}
.week{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:10px}
.week ol{margin:8px 0 0;padding-left:0;list-style:none}.week li{padding:4px 0;border-bottom:1px dashed var(--line);font-size:14px}.week li:last-child{border:0}
details{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-bottom:8px}
summary{cursor:pointer;font-weight:700}details p{margin:10px 0 0;color:#d4d4d4}
.calc{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0 14px}
input,select{background:#0f0f0f;border:1px solid var(--line);color:var(--text);border-radius:10px;padding:11px 12px;font-size:15px}
::placeholder{color:var(--muted);opacity:1}
.ok{color:var(--accent)}.warn{color:#f5b041}.bad{color:#ef5350}
.list a{display:block;text-decoration:none;color:var(--text)}.list .card:hover{border-color:#3a3a3a}
.list .card small{color:var(--muted)}.card .why{margin-top:6px;font-size:13px;color:var(--muted)}
footer{border-top:1px solid var(--line);margin-top:64px;padding:28px 0 48px;color:var(--muted);font-size:13px}
.signup{display:flex;gap:8px;flex-wrap:wrap}.signup input{flex:1;min-width:220px}
/* Email capture in the hero: visible on a phone without scrolling (job 126, Dec 16). */
.calsub{font-size:14px;margin:8px 0 12px}.calsub a{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;font-weight:700}
.capture{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px;margin:4px 0 10px;max-width:640px}
.capture p{margin:0 0 10px;font-size:15px;line-height:1.45}.capture .note{margin:8px 0 0;font-size:13px}.capture .note:empty{display:none}.hubstart a{display:inline-flex;align-items:center;min-height:44px;font-weight:700}.hubstart .appline{margin:0;border-top:1px solid var(--line);padding-top:10px}
.brand,nav.links a{white-space:nowrap;overflow-wrap:normal}@media (max-width:400px){header.top .wrap{gap:12px}nav.links{gap:12px;font-size:13px}}@media (max-width:350px){.brand{font-size:12px;letter-spacing:.04em}nav.links{gap:9px;font-size:12px}}
.signup input{font-size:16px}.herolinks{margin:6px 0 0;font-size:15px}
@media (max-width:560px){.hero{padding:22px 0 12px;display:flex;flex-direction:column}.hero>.kicker{order:-3}.hero>h1{order:-2}.hero>.capture{margin:0 0 14px}.hero>.capture.hubstart{order:-1}h1{margin:8px 0 10px}.sub{font-size:16px;line-height:1.5}.meta{margin:12px 0 14px}.signup input,.signup .btn{flex:1 1 100%;min-width:0}}
.pill{display:inline-block;background:rgba(146,190,43,.12);color:var(--accent);border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700}
/* Long source links and stat text wrap on phones instead of making the page scroll sideways (sitecheck Dec 16). */
a,p,li,h1,h2,h3,summary,.chip,.stat,.card{overflow-wrap:anywhere}.stat,.card{min-width:0}
${ANSWERS_CSS}${RACE_WEEK_CSS}/* Free 12-week plan box (lead magnet, Dec 18): on every indexable page. */
html{scroll-padding-top:76px}.planbox{background:var(--panel);border:1px solid var(--accent);border-radius:14px;padding:16px;margin:28px 0}.planbox.top{margin:6px 0 22px}
.planbox h2,.planbox h3{font-size:18px;margin:0 0 4px}.planbox p{margin:0 0 10px;color:#d4d4d4;font-size:15px;line-height:1.45}
.planbox form{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}.planbox label{display:flex;flex-direction:column;font-size:12px;color:var(--muted);gap:3px}
.planbox input[type=email]{flex:1 1 220px;min-width:0;font-size:16px}.planbox input,.planbox select{font-size:16px}.planbox .hp{position:absolute;left:-5000px}
.planbox .note:empty{display:none}.planbox .note{margin:8px 0 0;font-size:13px;color:var(--muted)}@media (max-width:560px){.planbox label,.planbox .btn{flex:1 1 100%}}
/* Thumb-sized taps on phones (job 777): bigger touch areas, and 16px inputs so iPhones don't zoom in on the goal-time box. */
@media screen and (max-width:640px){nav.links a,.brand{display:inline-flex;align-items:center;min-height:44px}.brand span{margin-left:.4em}a.chip{display:inline-flex;align-items:center;min-height:40px;padding:4px 14px}
.kicker a{display:inline-block;padding:12px 0;margin:-12px 0}details:not([data-plan-set])>summary{margin:-14px -16px;padding:14px 16px}details[open]:not([data-plan-set])>summary{margin-bottom:-4px;padding-bottom:4px}
.glist li{margin:0}.glist li a,.srcs li a{display:inline-block;padding:10px 0}
/* Links on their own (taps() marks the lines that are only links), names in cards and table cells: 40 px or more to tap. Links inside a sentence stay as they are. */
.taps{margin-top:4px;margin-bottom:4px}.taps a:not([class]),.f100>a,td.tap a{display:inline-block;padding:11px 0}.regtable td{overflow-wrap:anywhere}h3>a{display:inline-block;padding:10px 0;margin:-10px 0}.f100>a{margin:-8px 0}
input,select{font-size:16px}
/* The aid-gap chart shrank to 4px labels on a phone: keep it readable and let it scroll sideways. */
.gapchart{overflow-x:auto;-webkit-overflow-scrolling:touch}.gapchart svg{width:820px;max-width:none}.gapchart+figcaption::before{content:"Swipe the chart sideways. "}}
/* Paper (job 694): dark text on white, small margins, no signup boxes, rows and boxes never cut across a page. */
@media print{@page{margin:.38in .45in}:root{--bg:#fff;--panel:#fff;--line:#bbb;--text:#000;--muted:#444;--accent:#4c6612}
header.top,footer,.noprint,.planbox,.capture,form.signup,.btn{display:none!important}html,body{background:#fff;color:#000}body{font-size:10pt;line-height:1.35}.wrap{max-width:none;padding:0}
a,.ok,.warn,.bad{color:#000}.sub,.note,.card p,details p,.offer ul,.planbox p{color:#333}.sub{font-size:10.5pt;max-width:none}.note{font-size:8.5pt}
.hero{padding:0 0 6px}h1{font-size:20pt;margin:2px 0 6px}h2{font-size:13pt;margin:14px 0 5px}h3{font-size:10.5pt;margin:0 0 3px}h1,h2,h3{break-after:avoid}p,ul,ol{margin-top:5px;margin-bottom:5px;orphans:3;widows:3}
.meta{margin:6px 0}.chip{padding:1px 8px;font-size:8.5pt}.grid{grid-template-columns:repeat(4,1fr);gap:5px}.stat{padding:5px 8px;border-radius:6px}.stat b{font-size:11.5pt}.stat small{font-size:7.5pt}
.cards{grid-template-columns:1fr 1fr;gap:6px}.card,.week,details{padding:7px 10px;margin-bottom:6px;border-radius:6px}.card,.stat,.week,details,tr,li,svg{break-inside:avoid}
table{font-size:9pt}th,td{padding:3px 6px}thead{display:table-header-group}.scroll{overflow:visible;border-radius:0}.week li{padding:1px 0;font-size:9pt}details p{margin:3px 0 0}}
`;

// Search snippets (job 241, Dec 17): Google cuts titles past ~60 chars and descriptions past ~160, so long titles drop the
// brand suffix and descriptions end on a whole sentence or word. Every page gets an og:image (the race's pin, else the site pin).
const BRAND_SUFFIX = " | 100 Mile Supply";
const seoTitle = (t) => fitTitle(t.length > 60 && t.endsWith(BRAND_SUFFIX) ? t.slice(0, -BRAND_SUFFIX.length) : t);
const seoDesc = (d) => fitDesc(d);
// For every page, so a new hub gets it too: a line that holds nothing but links ("A · B · C") is marked, and phones give those links
// a thumb-sized box; a table that can be wider than the screen gets a name and can be scrolled with the keyboard.
const ONLY_LINKS = /<p((?: [^>]*)?)>((?:\s|·|<a [^>]*>(?:(?!<\/?(?:a|p)\b)[\s\S])*<\/a>)+)<\/p>/g;
const SCROLLS = 'role="group" aria-label="Table, scrolls sideways" tabindex="0"';
const easyTaps = (html) => html.split(/(<script[\s\S]*?<\/script>)/).map((part) => part.startsWith("<script") ? part : part // page scripts hold HTML in strings: leave them alone
  .replace(ONLY_LINKS, (_, at, links) => `<p${/ class="/.test(at) ? at.replace(' class="', ' class="taps ') : ` class="taps"${at}`}>${links}</p>`)
  .replace(/<div (class="(?:scroll|tbl|mt|tw)"|style="overflow-x:auto")>(?=<table)/g, `<div $1 ${SCROLLS}>`)).join("");
function page({ title, description, path, body, jsonld = [], extraHead = "", noindex = false, image = "", plan = !noindex, smart = !noindex }) {
  const canonical = `${ORIGIN}${path}`;
  title = seoTitle(title); description = seoDesc(description);
  const img = image || `${ORIGIN}${BASE}/pins/_races.png`;
  return easyTaps(`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<link rel="icon" href="${BASE}/favicon.ico" sizes="any"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${BASE}/apple-touch-icon.png">
${[noindex ? '<meta name="robots" content="noindex">' : "", smart ? smartBar({ appId: APP_ID, pt: APP_PT }) : ""].filter(Boolean).join("\n")}
<meta name="generator" content="100ms-races">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1000"><meta property="og:image:height" content="1500"><meta property="og:site_name" content="100 Mile Supply"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${img}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${BASE}/assets/site.css?v=${buildTime.slice(0, 10)}">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("\n")}
${extraHead}
</head><body>
${PHONES}<header class="top"><div class="wrap">
<a class="brand" href="${STORE_URL}">100 MILE <span>SUPPLY</span></a>
<nav class="links"><a href="${BASE}/">Races</a><a href="${BASE}${GUIDES_PATH}">Guides</a><a href="${STORE_URL}">Store</a>${navApp(esc(appUrl("races-nav")))}</nav>
</div></header>
<main class="wrap">${body}${plan ? planBox(`footer:${path}`, plan === true ? {} : plan) : ""}</main>
<footer><div class="wrap">
<p>100 Mile Supply race guides are independent and not affiliated with or endorsed by any race. Race details come from each race's published information and can change; always confirm with the official race website and participant guide.</p>
<p>Training plans are general guidance, not medical advice. Check with a doctor before starting a new training program.</p>
<p class="noprint">Run a race? <a href="${RD_URL}?utm_source=races&amp;utm_medium=footer">Put our free pace calculator on your site</a>. Runners pick a goal time and see every aid station and cutoff.</p>
<p><a href="${BASE}/">All race guides</a> · <a href="${STORY_URL}">Share your race</a> · <a href="${BASE}/legal/">Terms, refunds &amp; privacy</a> · <a href="${BASE}/help/">Help and refunds</a> · <a href="mailto:support@100milesupply.com">support@100milesupply.com</a></p>
</div></footer>
${TRACK_TAG}
${body.includes("data-plan") || plan ? `<script src="${BASE}/assets/planbox.js?v=${buildTime.slice(0, 10)}" defer></script>` : ""}
<script>/* closed FAQ answers would print as bare questions, so open them for paper (not podcast transcripts) */
addEventListener("beforeprint",function(){document.querySelectorAll("main details:not([open])").forEach(function(d){if(d.textContent.length<2500){d.open=true;d.dataset.p=1}})});addEventListener("afterprint",function(){document.querySelectorAll("details[data-p]").forEach(function(d){d.open=false;d.removeAttribute("data-p")})});</script>
</body></html>`);
}

// Free 12-week plan signup (ms-club route=plan): emails a dated first-50K plan, 3 training emails, then The Long Run weekly.
// The box always says "first 50K", because that is the plan we send (job 640: guides for 100-milers used to promise a plan
// "dated to your race"). 50K guides with a confirmed date a full plan away pass {name, date} and get that race day filled in;
// other guides pass {name}. planbox.js folds race day and weekly miles into one line, so the first ask is only an email.
// kind: "marathon" and "100-mile" race guides get a headline that fits those readers (decision 1685, job 801).
function planBox(src, { top = false, name = "", date = "", kind = "", line = "" } = {}) {
  const head = date ? `Free 12-week plan for ${name}` : kind === "marathon" ? "A 50K is only about 5 miles past a marathon" : name && kind === "100-mile" ? `Is ${name} the dream? Start with a 50K` : name ? `Not ready for ${name} yet? Start with a 50K` : "Free 12-week plan for your first 50K";
  const lead = date ? `Every run for 12 weeks, counted back from race day on ${fmtDate(date)}.` : name ? "Get our free 12-week first 50K plan by email: every run on a real date, plus a calendar file." : "Every run for 12 weeks by email, on real dates, plus a calendar file.";
  return `<div class="planbox noprint${top ? " top" : ""}" id="free-plan"><h2>${esc(head)}</h2>
${line ? `<p>${esc(line)}</p>\n` : ""}<p>${esc(lead)}</p>
<form data-plan data-src="${esc(src)}"${date ? ` data-race="${esc(date)}"` : ""}><input type="email" name="email" required autocomplete="email" placeholder="you@email.com" aria-label="Email">
<label>Race day<input type="date" name="race"></label>
<label>Miles a week now<select name="base"><option value="20">About 20</option><option value="25" selected>About 25</option><option value="30">About 30</option><option value="35">35+</option></select></label>
<input class="hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
<button class="btn" type="submit">${kind ? "Email me the 50K plan" : "Email me the plan"}</button></form><p class="note" data-plan-msg role="status"></p>
<p class="note">You also get 3 short training emails, then The Long Run, our weekly newsletter. Unsubscribe anytime.</p></div>`;
}

function signupBox(slug, text, src) {
  return `<form class="signup noprint" data-signup data-slug="${esc(slug || "")}"${src ? ` data-src="${esc(src)}"` : ""}>
<input type="email" name="email" required placeholder="you@email.com" aria-label="Email">
<button class="btn" type="submit">${esc(text)}</button></form>
<p class="note" data-signup-msg></p>`;
}

// Places to get aid on the way: the finish (added by aidRows, or listed by the race, sometimes just short of the full distance),
// a mile-0 start row and "no aid" checkpoints are not aid stations.
const isFinishRow = (a, i, rows, dist) => i === rows.length - 1 && (/\bfinish\b/i.test(a.name || "") || !!(dist && globalThis.RacePace.atLine(a, dist)));
function aidStops(r, rows) {
  const dist = Number(r.facts?.distance_mi || r.distance_mi) || 0;
  return rows.filter((a, i) => a.mile > 0 && !a.noAid && !isFinishRow(a, i, rows, dist));
}
// The stored station count sometimes includes the finish row. A lap race's count can be lower than its stops (5 stations, 19 stops); that is right.
function aidCount(r, rows) {
  const n = r.content?.stats?.aid_count || null, stops = aidStops(r, rows).length;
  return n && !r.facts.aid_list_note && stops && n > stops && n <= rows.length ? stops : n;
}

// Guide-specific signup hook, built from races.facts with a template (no AI) so every promise matches what races-mail sends:
// the pace email tables every aid row with cutoff buffers; dated races also get the taper/fueling/drop-bag countdown (job 173, Dec 17).
function signupHook(r, rows) {
  const f = r.facts || {}, name = esc(r.name);
  const aids = aidStops(r, rows), stations = aidCount(r, rows);
  const cuts = rows.filter((a) => a.cutoff && !/h limit$/i.test(a.cutoff)).length;
  const limit = f.time_limit_hours ? ` against the ${esc(f.time_limit_hours)}-hour limit` : "";
  let what;
  if (aids.length >= 2 && !f.aid_list_note) what = `your arrival time at ${aids.length === 2 ? "both" : `all ${aids.length}`} aid station${stations && stations < aids.length ? " stops" : "s"} for three finish goals${cuts ? `, with your buffer on ${cuts === 1 ? "the cutoff" : `each of the ${cuts} cutoffs`}` : limit}`;
  else if (rows.length) what = `your arrival time at ${aids.length === 1 ? "the published checkpoint" : `the ${aids.length} published checkpoints`} and the finish for three finish goals${limit}`;
  const upcoming = r.edition_date && !r.date_estimated && r.edition_date > buildTime.slice(0, 10);
  const then = upcoming ? ` Then taper, fueling and race-week reminders counted back from the ${esc(fmtDate(r.edition_date))} start.` : "";
  // No published aid list: the pace email can only point at the live calculator, so don't promise a chart.
  if (!rows.length) return `<b>Get the ${name} race-prep emails:</b> ${(r.content?.key_challenges || []).length ? "the things that decide this race and " : ""}a link to the live pace calculator.${then} Free.`;
  return `<b>Get the ${name} pace chart by email:</b> ${what}.${then} Free.`;
}

// What the table on the buyer's page (assets/plan.js) can show for this race: only as much as the race has published.
export function kitTimes(r) {
  const rows = aidRows(r), stops = rows.filter((a) => Number(a.mile) > 0).length, cut = rows.some((a) => a.cutoff && !/h limit$/i.test(a.cutoff));
  if (stops < 2) return "your times at the mile marks (this race has no station list yet)";
  return `your time at ${r.facts?.aid_list_note ? "the stations we know" : "each aid station"}${cut ? " and what you have to spare before the cutoffs" : ""}`;
}
// A kit somebody could really have bought, as the buyer's page shows it (same noAmount), so a buyer sees what the money gets. It comes from the shop (setting kit_sample), and nothing is shown without it.
function kitSample() {
  const s = offers?.kit?.sample, k = s?.kit; if (!s?.race || !k) return "";
  const shown = globalThis.PlanView.kit(k), li = (l) => `<ul>${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const parts = globalThis.PlanView.KIT_PARTS.map(([h, key]) => [h, shown[key], key]).filter(([, l]) => Array.isArray(l) && l.length); if (!parts.length) return "";
  // Two drop bag lines stand open: they are what the free pages of a guide don't have. The rest is one tap away, whole, so nobody pays for a surprise.
  const bags = parts.find(([, , key]) => key === "drop_bags")?.[1] || [];
  return `${bags.length ? `<p><b>From the ${esc(s.race)} kit, drop bags:</b></p>${li(bags.slice(0, 2))}` : ""}<details><summary>See a real one: from the ${esc(s.race)} kit</summary>${parts.map(([h, l]) => `<h4>${h}</h4>${li(l)}`).join("")}<p class="note">These are all the written parts of a finished kit, as they stand on the buyer's page. Above them the buyer has the table with the times. Yours is written for your race.</p></details>`;
}
// What the kit holds, said the same way wherever it is sold. The table comes last and says that the calculator is free: a reader has just used it.
const kitList = (r) => `<ul><li>Drop bag, crew and gear lists written for this course</li><li>Carbs and sodium per hour for the weather this race usually has. Thirst decides how much you drink</li><li>Night running notes if the time limit means running in the dark</li><li>${kitTimes(r)[0].toUpperCase() + kitTimes(r).slice(1)}, for any goal you type. The calculator on this page is free; the kit puts its times next to your lists, in one place you can print</li></ul>`;
const seller = (link) => sellerNote(link) ? ` ${esc(sellerNote(link))}` : "";
// The kit on its own, for guides where the plan is already offered next to the calculator.
function kitOnly(r) {
  const kit = buyLink("kit", r.slug);
  return kit ? `<div class="card" id="kit" style="scroll-margin-top:76px"><h3>${esc(shortName(r))} Race Day Kit</h3><div class="price">${esc(offers.kit.price)}</div>
<p>For runners who are already trained. It is part of the race plan, so don't buy both.</p>${kitList(r)}
${kitSample()}<a class="btn ghost" data-ax-buy="kit" href="${kit}" rel="nofollow">Get the race day kit</a><p class="note">Ready a few minutes after you pay, in your browser and by email. You pay once, for this one race. 30-day no-questions refund: <a href="${BASE}/help/?topic=refund">ask here</a>.${seller(offers.kit.link)}</p></div>` : "";
}
function offerBlock(r) {
  const plan = buyLink("plan", r.slug), kit = buyLink("kit", r.slug);
  if (!plan && !kit) {
    return `<div class="card best"><h3>${esc(r.name)} race plans are opening soon</h3>
<p>We're finishing the checkout. Leave your email and we'll tell you the day it opens.</p><br>${signupBox(r.slug, "Notify me")}</div>`;
  }
  const short = r.name.replace(/\s*(Endurance Run|Mile Endurance Run|Trail Run)$/i, "");
  // The plan is at least 4 and at most 20 weeks long and ends on race day. Under 4 weeks out its first days would already be over, so it is not sold then.
  if (r.edition_date && r.edition_date < buildTime.slice(0, 10)) return `<p>This edition has already been run, and we don't have a plan for the next one until its date is out. ${FIRST_WEEK.on ? `<a class="noprint" href="${esc(weekLink(BASE, r.slug, "guide_plan"))}">See races you have time to train for</a>.` : ""}</p>`;
  const span = paidPlan(r), late = span && !span.fits;
  if (late && !kit) return `<p>There are less than 4 weeks to race day, too few for a training plan. Rest, and use the pace calculator above.</p>`;
  return `<div class="offer">
${late ? `<div class="card"><h3>Too late for a training plan</h3><p>There are less than 4 weeks to race day. Hard training now makes you tired, not fitter, so we don't sell the ${esc(offers.plan?.price || "")} plan for this race anymore. ${FIRST_WEEK.on ? `<a href="${esc(weekLink(BASE, r.slug, "guide_plan"))}">Get a free easy week</a>, or see races you have time for.` : ""}</p></div>` : plan ? `<div class="card best">
<h3>${esc(short)} Race Plan</h3><div class="price">${esc(offers.plan.price)}</div>
${span ? `<p class="note">${span.weeks} weeks, ending on race day${r.date_estimated ? " (expected date)" : ""}. ${span.start > buildTime.slice(0, 10) ? `Week 1 starts Monday, ${esc(fmtDate(span.start))}.` : ""}</p>
` : ""}<ul><li>A week-by-week plan counted back from race day</li><li>Scaled to the hours you can train each week and your experience</li>
<li>Workouts matched to this course: ${r.content?.stats?.profile ? esc(r.content.stats.profile) + " terrain, " : ""}climbing, descents and cutoffs</li>
<li>Calendar file for your phone, and a printable PDF</li><li>Includes the full Race Day Kit</li>${offers.plan.app_bonus ? `<li><b>Bonus:</b> ${esc(bonusLine(offers.plan.app_bonus))}</li>` : ""}</ul>
<a class="btn" data-ax-buy="plan" href="${plan}" rel="nofollow">Get the race plan</a></div>` : ""}
${kit ? `<div class="card" id="kit" style="scroll-margin-top:76px"><h3>${esc(short)} Race Day Kit</h3><div class="price">${esc(offers.kit.price)}</div>
${kitList(r)}
<a class="btn ghost" data-ax-buy="kit" href="${kit}" rel="nofollow">Get the race day kit</a></div>` : ""}
</div>
<p class="note">Ready a few minutes after you pay, in your browser and by email. 30-day no-questions refund: <a href="${BASE}/help/?topic=refund">ask here</a>.${seller(offers.plan?.link || offers.kit?.link)}</p>`;
}

// ---------- crew sheet (test 112, job 208) ----------
// Free crew sheet maker (tools/static/crew-sheet.html, on 100mile.ai-systems.cc until Dec 25 2026). It takes the race by guide address and reads its
// stations, cutoffs and start from the planner page, so a link never carries a typed copy of them.
const CREW_URL = `${BASE}${CREW_PATH}`;
// First clock time in a free-text start ("6:00 AM CST, Saturday", "16:00", "12:00 p.m."), as "HH:MM"; null if unclear.
function startClock(s) {
  if (!s || /wave/i.test(s)) return null;
  const m = String(s).match(/\b(\d{1,2}):(\d{2})\s*([ap])?\.?\s*m?\.?/i);
  if (!m) return null;
  let h = +m[1]; const min = +m[2], ap = (m[3] || "").toLowerCase();
  if (min > 59 || h > 23 || (ap && (h < 1 || h > 12))) return null;
  if (ap === "p" && h < 12) h += 12;
  if (ap === "a" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}
/** The day the time limit runs out, for search data. No start time or limit: unknown, so left out. */
function endDate(r) {
  const clock = startClock(r.facts.start_time), h = Number(r.facts.time_limit_hours);
  return clock && h > 0 ? new Date(Date.parse(`${r.edition_date}T${clock}:00Z`) + h * 36e5).toISOString().slice(0, 10) : "";
}
/** One plain sentence about the race for search data. Day and place have their own fields there. */
function eventText(r) {
  const f = r.facts, has = [f.elevation_gain_ft && `${num(f.elevation_gain_ft)} ft of climbing`, f.time_limit_hours && `a ${f.time_limit_hours}-hour time limit`].filter(Boolean);
  return `${f.distance_label?.replace(/^([\d.]+) miles?$/, "$1-mile") || (f.distance_mi ? `${f.distance_mi}-mile` : "Running")} race${has.length ? ` with ${has.join(" and ")}` : ""}.`;
}
function crewSheetNote(r, rows) {
  if (!["100-mile", "200-plus"].includes(distGroup(r).slug)) return "";
  const aids = rows.filter((a, i) => a.mile > 0 && a.name && !isFinishRow(a, i, rows, Number(r.facts.distance_mi || r.distance_mi || 0))), url = crewSheetUrl(r);
  const link = `<p class="note noprint"><b>Crewing or pacing ${esc(r.name)}?</b> <a href="${esc(url || CREW_URL)}">Make a free crew sheet</a>`;
  if (!url || !aids.length) return `${link}: type in the aid stations from the runner's manual and get the runner's arrival time at each one, a printable page and a link for your crew.</p>`;
  return `${link} with the runner's arrival time at ${r.facts.aid_list_note ? "the aid stations we know so far" : "each aid station"} for their goal. Print it, or text your crew a link they can update on race day.</p>`;
}

// Required gear from the race's own rules (facts.gear, sourced; Dec 18 2026, sprint job 305).
// facts.gear = { required:[str], conditional:[{when, items:[str]}], recommended:[str], none_note, source_url, source_label, checked }
function gearSection(r) {
  const f = r.facts || {}, g = f.gear;
  const list = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const more = `<p class="note noprint">Packing for it? Use our free <a href="/races/guides/100-mile-gear-checklist/">ultra gear checklist</a>, <a href="/races/guides/100-mile-drop-bag-checklist/">drop bag checklist</a> and <a href="/races/guides/headlamps-and-night-gear/">night gear guide</a>.</p>`;
  if (!g && typeof f.mandatory_gear === "string" && f.mandatory_gear) return `<h2 id="gear">Required gear</h2>\n<p>${esc(f.mandatory_gear)}</p>\n<p class="note">From the official runner handbook. Gear rules can change each year; the current handbook always wins.</p>\n${more}`;
  if (!g) return "";
  const req = g.required || [], cond = g.conditional || [], rec = g.recommended || [];
  const src = g.source_url ? `<a href="${esc(g.source_url)}" rel="noopener" target="_blank">${esc(g.source_label || "official race rules")}</a>` : esc(g.source_label || "the official race rules");
  return `<h2 id="gear">Required gear</h2>
${req.length ? `<p>${esc(r.name)} requires you to carry:</p>${list(req)}` : `<p>${esc(g.none_note || `${r.name} does not publish a mandatory gear list.`)}</p>`}
${cond.map((c) => `<h3>${esc(c.when)}</h3>${list(c.items || [])}`).join("")}
${g.extra_note ? `<p>${esc(g.extra_note)}</p>` : ""}
${rec.length ? `<h3>${req.length ? "Recommended (not required)" : "What the race recommends"}</h3>${list(rec)}` : ""}
<p class="note">Source: ${src}${g.checked ? `, checked ${esc(g.checked)}` : ""}. Gear rules can change each year and gear checks can be strict; the current official list always wins.</p>
${more}`;
}

// ---------- race page ----------
function aidRows(r) {
  const f = r.facts, aids = (f.aid_stations || []).filter((a) => typeof a.mile === "number").sort((a, b) => a.mile - b.mile);
  // dry = miles since the last stop that has aid or water; a row named "... no aid ..." is only a checkpoint.
  let prev = 0, lastAid = 0;
  const rows = aids.map((a) => {
    const gap = Math.round((a.mile - prev) * 10) / 10, dry = Math.round((a.mile - lastAid) * 10) / 10, noAid = /\bno aid\b/i.test(a.name || "");
    prev = a.mile; if (!noAid) lastAid = a.mile;
    return { ...a, gap, dry, noAid };
  });
  // A listed finish can sit just short of the nominal distance (Kodiak: 99.4 of 100), so don't add a second one. Same rule as races-engine aidPoints().
  const end = aids[aids.length - 1], hasFinish = end && (globalThis.RacePace.atLine(end, Number(f.distance_mi)) || (/\bfinish\b/i.test(end.name || "") && end.mile >= Number(f.distance_mi) * 0.95));
  if (f.distance_mi && aids.length && !hasFinish) rows.push({ name: "Finish", mile: Number(f.distance_mi), gap: Math.round((Number(f.distance_mi) - prev) * 10) / 10, dry: Math.round((Number(f.distance_mi) - lastAid) * 10) / 10, cutoff: f.time_limit_hours ? `${f.time_limit_hours} h limit` : null });
  return rows;
}
function gapChart(rows) {
  if (rows.length < 3) return "";
  const W = 900, H = 220, padL = 36, padR = 64, padB = 46, top = 16; // padR: room for the last rotated station label
  const max = Math.max(...rows.map((r) => r.gap));
  const bw = (W - padL - padR) / rows.length;
  const longest = rows.reduce((a, b) => (b.dry > a.dry ? b : a)), via = longest.dry > longest.gap;
  const bars = rows.map((r, i) => {
    const h = (r.gap / max) * (H - padB - top), x = padL + i * bw + 3, y = H - padB - h;
    const hot = r === longest;
    return `<g><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 6).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${hot ? "#92be2b" : "#3a3a3a"}"><title>${esc(r.name)}: ${r.gap} mi from the previous station</title></rect>` +
      (bw > 26 ? `<text x="${(x + (bw - 6) / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="11" fill="#a3a3a3">${r.gap}</text>` : "") +
      `<text transform="translate(${(x + (bw - 6) / 2).toFixed(1)},${H - padB + 12}) rotate(40)" font-size="10" fill="#a3a3a3">${esc(r.name.slice(0, 16))}</text></g>`;
  }).join("");
  return `<figure style="margin:14px 0"><div class="gapchart" role="group" aria-label="Chart, scrolls sideways" tabindex="0"><svg viewBox="0 0 ${W} ${H + 30}" width="100%" role="img" aria-label="Miles between aid stations; the longest stretch without aid is ${longest.dry} miles, before ${esc(longest.name)}">
<text x="0" y="12" font-size="12" fill="#a3a3a3">miles</text>${bars}</svg></div>
<figcaption class="note">Miles between aid stations. ${via ? "Longest stretch without aid" : "Longest stretch (green)"}: ${longest.dry} mi, arriving at ${esc(longest.name)}${via ? ", because the checkpoint before it has no aid" : ""}.</figcaption></figure>`;
}

const planLine = (r) => {
  const today = buildTime.slice(0, 10);
  if (distGroup(r).slug === "50k" && planFits(r, today)) return `<p class="note noprint" style="margin-top:12px"><b>Training for ${esc(shortName(r))}?</b> <a href="${esc(planUrl(r.edition_date, shortName(r)))}">Get the free 12-week 50K plan dated to race day</a>: week 1 starts Monday, ${esc(fmtDate(planStart(r.edition_date)))}.</p>`;
  if (today < PLAN_NY_UNTIL) return `<p class="note noprint" style="margin-top:12px"><b>First ultra?</b> <a href="${esc(planUrl(PLAN_NY_RACE))}">Start the free 12-week 50K plan on Monday, January 4</a>, ready for a 50K on March 27 or 28.</p>`;
  return `<p class="note noprint" style="margin-top:12px"><b>First ultra?</b> <a href="${PLAN50K_URL}">Get the free dated 12-week 50K plan</a>.</p>`;
};
// What the free plan box on a guide offers: this race's own dated plan (50Ks), a first 50K after a marathon or on the way to a longer race, or the plain box.
const planBoxFor = (r) => {
  if (distGroup(r).slug === "50k") return planFits(r, buildTime.slice(0, 10)) ? { name: shortName(r), date: r.edition_date } : {};
  if (distGroup(r).slug === "marathon") return { kind: "marathon" };
  return Number(r.distance_mi || 0) >= 40 ? { name: shortName(r), kind: distGroup(r).slug === "100-mile" ? "100-mile" : "" } : {};
};
// A title written for a search ("Superior 100 Lottery 2027: Dates, Qualifier") must not rename the race: on Dec 31 2026 lists, planner and printouts said "Superior 100 Lottery".
const shortName = (r) => (r.content?.title || "").replace(/\s*\|\s*100 Mile Supply.*$/i, "").split(/\s+(Training Plan|Training Guide|Course Guide|Race Guide|Guide)\b|:/)[0].replace(/(\s+(\(?20\d\d\)?|Lottery|Registration|Entry))+$/i, "").trim() || r.name;
// Race-specific 100 Mile Coach app box (job 237). Links carry ct=raceguide (App Analytics) and data-ax-app (click tracker label).
// Which product for whom (Dec 23 2026): one race with a date = the race plan, on any phone. Running all year with an iPhone = the app. The app is iPhone only,
// so an Android phone never gets its button. withPlan: this guide sells the plan above, so the two stand next to each other and the reader can tell them apart.
export const NO_IPHONE = `<script>if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add("android");</script>`;
function appCta(r, withPlan) {
  const n = shortName(r), d = r.facts?.distance_label;
  const when = r.edition_date && !r.date_estimated ? fmtDate(r.edition_date) : null;
  const info = [d, when].filter(Boolean).join(", ");
  if (withPlan) return `${NO_IPHONE}<style>.android #app .ios{display:none}#app .droid{display:none}.android #app .droid{display:block}</style><div class="card noprint" id="app" style="margin-top:28px"><h2 style="margin-top:0">The race plan or our app?</h2>
<p><b>Training for ${esc(n)}, and that's it:</b> take the race plan. You pay ${esc(offers.plan.price)} once, and it works on any phone, on a computer and on paper. <a href="#plan">See its first two weeks, free</a>.</p>${offers.plan.app_bonus ? `
<p class="ios"><b>Want both?</b> The race plan comes with ${esc(bonusLine(offers.plan.app_bonus))}.</p>` : ""}
<p class="ios"><b>Running all year, with an iPhone:</b> take 100 Mile Coach. It builds a week-by-week plan from your current running and how many days a week you can train, for the goal race you set, and eases it off after two hard runs. The app is free to download. The full plan needs a paid subscription; the App Store shows the price before you pay.</p>
<p class="droid">Our app, 100 Mile Coach, is for iPhone only, so on this phone the race plan is the one for you.</p>
<p class="ios" style="margin:14px 0 0"><a class="btn ghost" data-ax-app="${esc(r.slug)}" href="${esc(appUrl("raceguide"))}" rel="noopener">See the iPhone app</a></p></div>`;
  if (isOver(r)) return `${NO_IPHONE}<style>.android #app{display:none}</style><div class="card noprint" id="app" style="margin-top:28px"><h2 style="margin-top:0">Picked your next race?</h2>
<p>Set it as your goal race. 100 Mile Coach builds a week-by-week plan from your current running and how many days a week you can train, and eases it off after two hard runs. The iPhone app is free to download. The full plan needs a paid subscription; the App Store shows the price before you pay.</p>
<p style="margin:14px 0 0"><a class="btn" data-ax-app="${esc(r.slug)}" href="${esc(appUrl("raceguide"))}" rel="noopener">Get the app</a></p></div>`;
  return `${NO_IPHONE}<style>.android #app{display:none}</style><div class="card noprint" id="app" style="margin-top:28px"><h2 style="margin-top:0">Build your ${esc(n)} training plan in the 100 Mile Coach app</h2>
<p>Set ${esc(n)}${info ? ` (${esc(info)})` : ""} as your goal race. 100 Mile Coach builds a week-by-week plan from your current running and how many days a week you can train, and eases it off after two hard runs. The iPhone app is free to download. The full plan needs a paid subscription; the App Store shows the price before you pay.</p>
<p style="margin:14px 0 0"><a class="btn" data-ax-app="${esc(r.slug)}" href="${esc(appUrl("raceguide"))}" rel="noopener">Get the app for ${esc(n)}</a></p></div>`;
}
// Free race-week kits (guides/*.md with front matter race: <slug>), linked from that race's guide (booster job 419, Dec 19 2026).
const RACE_KITS = new Map(loadGuides().filter((g) => g.race).map((g) => [g.race, g]));
function raceKitNote(r) {
  const k = RACE_KITS.get(r.slug);
  if (k?.slug.endsWith("-crew-sheet")) return `<p class="note noprint"><b>Crew rules for this race:</b> <a href="${BASE}${GUIDES_PATH}${k.slug}/">where crew can go, when to be there, pacer rules and drop bags</a>, checked against the official race pages.</p>`;
  return k ? `<p class="note noprint"><b>Racing ${esc(r.name)} this year?</b> <a href="${BASE}${GUIDES_PATH}${k.slug}/">Free ${esc(r.name)} race week kit</a>: pace chart with the cutoffs, drop bag plan, crew access and a day-by-day countdown.</p>` : "";
}
function racePage(r0, all) {
  const r = { ...r0, name: shortName(r0) };
  const f = r.facts, c = r.content, st = c.stats || {}, w = r.weather;
  const path = `${BASE}/${r.slug}/`;
  const rows = aidRows(r);
  const hook = signupHook(r, rows);
  const hookBtn = rows.length ? "Email me the pace chart" : "Send me the race emails";
  // Registration not open yet: the hero box leads with a reminder offer. races-regmail emails guide subscribers 1-3 days before facts.registration.opens.
  const reg = f.registration || {};
  const regSoon = entrySoon(r), es = entryStatus(r);
  // From about a day before entry opens the last reminder has gone out, so the box no longer promises one.
  const remind = reminderComing(r), gets = rows.length ? "the pace chart" : "the race-prep emails";
  const heroHook = regSoon ? `<b>${es.lottery ? "The lottery" : "Registration"} opens ${fmtDate(reg.opens)}.</b> ${remind ? `We'll email you a reminder before it opens. You also get ${gets} now` : `Sign up and you get ${gets} now`}: ${hook.replace(/^<b>.*?<\/b> /, "")}` : hook;
  const heroBtn = remind ? "Remind me" : hookBtn;
  const stats = [
    ["Distance", f.distance_label || (f.distance_mi ? `${f.distance_mi} mi` : null)],
    ["Elevation gain", f.elevation_gain_ft ? `${num(f.elevation_gain_ft)} ft` : null],
    ["Elevation loss", f.elevation_loss_ft ? `${num(f.elevation_loss_ft)} ft` : null],
    ["Gain per mile", perMile(f) ? `${perMile(f)} ft` : null],
    ["High point", f.high_point_ft ? `${num(f.high_point_ft)} ft` : null],
    ["Time limit", f.time_limit_hours ? `${f.time_limit_hours} hours` : null],
    ["Start time", f.start_time],
    ["Aid stations", aidCount(r, rows)],
    ["Longest aid gap", Number(st.longest_gap?.miles) ? `${st.longest_gap.miles} mi` : null],
    ["Finish rate", f.finish_rate_pct ? `${f.finish_rate_pct}%` : null],
    [f.field_size && Number(f.field_size) === STARTERS_2026[r.slug] ? "Starters in 2026" : "Field size", f.field_size ? num(f.field_size) + (f.field_size_note ? ` (${f.field_size_note})` : "") : null],
    ["Course", f.course_type],
  ].filter(([, v]) => v != null && v !== "");
  const related = similarRaces(r, all);
  const calcData = planData(r, rows), faq = realFaq(c.faq), { crew, rest } = splitCrew(faq), gear = gearSection(r);
  const has = { "week-answers": !!raceWeek(r), "must-do": mustDo(r).length > 0, cutoffs: !!(rows.length || f.aid_list_note), entry: !!(f.registration || f.entry), crew: crew.length > 0, gear: !!gear };
  // The true two-week sample and its offer, only once the shop delivers exactly that plan (planoffer.mjs).
  const sample = offerOn(offers) ? planSection(r, { BASE, esc, shortName, offers, buyLink, times: kitTimes(r), later: FIRST_WEEK.on ? weekLink(BASE, r.slug, "guide_plan") : "", app: APP_LINE.on ? { url: appUrl("raceguide"), fact: APP_FACT } : null }) : "";
  const dist = distGroup(r), distPath = groups.get(dist.slug)?.items.length >= 2 ? `${BASE}/distance/${dist.slug}/` : "", statePath = states.get(r.state)?.length >= 2 ? `${BASE}/state/${r.state.toLowerCase()}/` : "";
  const up = (href, text) => (href ? `<a href="${href}" style="color:inherit;text-decoration:none">${esc(text)}</a>` : esc(text));
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) };
  const eventLd = r.edition_date && !r.date_estimated ? [{
    "@context": "https://schema.org", "@type": "SportsEvent", name: f.official_name || r.name, startDate: r.edition_date, sport: "Running",
    ...(endDate(r) ? { endDate: endDate(r) } : {}), description: eventText(r), image: [`${ORIGIN}${BASE}/pins/${r.slug}.png`],
    eventStatus: "https://schema.org/EventScheduled", url: r.website,
    location: { "@type": "Place", name: place(r), address: { "@type": "PostalAddress", addressLocality: r.city, addressRegion: r.state, addressCountry: "US" } },
  }] : [];
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` },
    ...(distPath ? [{ "@type": "ListItem", position: 2, name: distTitle(dist), item: `${ORIGIN}${distPath}` }] : []),
    { "@type": "ListItem", position: distPath ? 3 : 2, name: r.name, item: `${ORIGIN}${path}` }] };

  const body = `
<section class="hero">
<div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · ${up(distPath, dist.label)}${r.state ? ` · ${up(statePath, stateName(r.state))}` : ""}</div>
<h1>${esc(c.title)}</h1>
${answersBlock(r, { esc }, has)}
<p class="sub">${esc(c.intro)}</p>
${isOver(r) && !r.date_estimated ? `<p class="note" id="over"><b>Race day has passed.</b> This guide was written for the ${esc(fmtDate(r.edition_date))} edition. Check the race's own page for the next one.</p>\n` : ""}<div class="meta"><span class="chip">${esc(dateLabel(r))}</span><span class="chip">${esc(place(r))}</span>${f.distance_label ? `<span class="chip">${esc(f.distance_label)}</span>` : ""}${f.elevation_gain_ft ? `<span class="chip">${num(f.elevation_gain_ft)} ft gain</span>` : ""}</div>
<div class="capture noprint"><p>${heroHook}</p>
${signupBox(r.slug, heroBtn)}${entryCal(r)}</div>
<p class="herolinks noprint">${sample ? `<a href="#plan">Your first two weeks of training, free</a>` : `${FIRST_WEEK.on ? `<a href="${esc(weekLink(BASE, r.slug, "guide_top"))}">Free first week of training</a> · ` : ""}<a href="#plan">See the race plan</a>`} · <a href="#pacing">Pace calculator</a> · <a href="#free-plan">Free 50K plan</a></p>
</section>
${((x) => (x ? `\n${x}` : ""))(stretchBlock(r, rows, { esc, name: shortName(r) }))}
${raceWeekBlock(r, { esc, name: shortName(r) })}
<h2>${esc(r.name)} at a glance</h2>
${f.official_name && f.official_name !== r.name ? `<p class="note" style="margin-top:-6px">Official name: ${esc(f.official_name)}</p>` : ""}
<div class="grid">${stats.map(([k, v]) => `<div class="stat"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join("")}</div>
${sample ? planCard(r, { esc, shortName, offers, fmtDate, buyLink }) : ""}
${f.finish_rate_pct && distGroup(r).slug === "100-mile" ? `<p class="note noprint" style="margin-top:12px"><a href="${FINISH_URL}">${STARTERS_2026[r.slug] ? "Compare this finish rate with 12 other 100-mile races" : "Compare with the finish rates of 13 US 100-mile races"}</a></p>` : ""}
${has.entry ? `<h2 id="entry">How to get into ${esc(r.name)}</h2>` : ""}
${f.registration ? `<p class="note" id="entry-status" data-status="${es.key}" style="margin-top:12px"><b>Entry status:</b> ${esc(es.long)}${es.source ? ` <a href="${esc(es.source)}" rel="nofollow noopener" target="_blank">Race page</a>` : ""}</p>` : ""}
${f.entry ? `<p class="note"${f.registration ? "" : ` style="margin-top:12px"`}><b>${f.registration ? "How entry works" : "Entry"}:</b> ${esc(f.entry)}</p>` : ""}
${oddsBlock(r, (slug, name) => all.some((x) => x.slug === slug) ? `<a href="${BASE}/${slug}/">${esc(name)}</a>` : esc(name))}${drawsLine(r.slug, buildTime.slice(0, 10))}
${f.entry || f.registration ? `<p class="note noprint"><a href="${BASE}/registration-2027/">See every 2027 lottery and registration date</a>${months.linkFor(r) ? ` · <a href="${months.linkFor(r).href}">${months.linkFor(r).text}</a>` : ""}</p>` : ""}
${calFuture(reg, buildTime) ? calLinks("guide", "<b>Follow the 2027 entry dates in your calendar.</b> It updates itself when we re-check a race:") : ""}
${backupLine(r, rankSimilar(r, all).map((x) => x.race), { BASE, esc, distGroup, shortName })}
${distGroup(r).slug === "100-mile" && regType(r) !== "open" ? `<p class="note noprint">Can't get in, or not open yet? <a href="${BASE}${OPEN100_PATH}">100-mile races still open for 2027</a></p>` : ""}
${isWsQualifier(r.slug) ? `<p class="note" id="ws-qualifier">${esc(qualifierLine(r))} <a class="noprint" href="${BASE}${WSQ_PATH}">See all ${WSQ_WINDOW.lottery} qualifying races, time limits and dates</a></p>` : ""}
${r.slug === "western-states-100" ? `<p class="note noprint"><a href="${BASE}${WSQ_PATH}">Want in next time? See every race that qualifies you for the ${WSQ_WINDOW.lottery} lottery</a></p>` : ""}
${isHrQualifier(r.slug) || r.slug === "hardrock-100" ? `<p class="note noprint"><a href="${BASE}${HRQ_PATH}">${r.slug === "hardrock-100" ? "Missed the draw? See the Hardrock qualifiers you can still enter for 2027" : "A Hardrock 100 qualifier: see which qualifiers are still open for 2027"}</a></p>` : ""}
${distGroup(r).slug === "100-mile" ? `<p class="note noprint"><a href="${BASE}/first-100-mile-races/">Planning your first 100? See the best first 100-mile races, ranked</a></p>` : ""}
${["50-mile", "100k"].includes(distGroup(r).slug) ? `<p class="note noprint"><a href="${BASE}/first-50-mile-races/">Planning your first 50 or 100K? See the best first 50-mile races, ranked</a></p>` : ""}
${distGroup(r).slug === "50k" ? `<p class="note noprint"><a href="${BASE}/first-50k-races/">Picking a first ultra? See the best first 50K races, ranked</a></p>` : ""}
${f.date_note ? `<p class="note"><b>Date:</b> ${esc(f.date_note)}</p>` : ""}

${mustDoBlock(r, { esc })}
${checkRaceNote(r, { esc })}
<h2>The course</h2>
<p>${esc(c.course_summary)}</p>
${f.terrain ? `<p class="note">${esc(f.terrain)}</p>` : ""}

${rows.length || f.aid_list_note ? `<h2 id="cutoffs">Aid stations and cutoffs</h2>
${f.aid_list_note ? `<p class="note">${esc(f.aid_list_note)}</p>` : gapChart(rows)}
${rows.length ? `<div class="scroll"><table><thead><tr><th>Aid station</th><th class="n">Mile</th>${f.aid_list_note ? "" : '<th class="n">Gap</th>'}<th>Cutoff</th></tr></thead><tbody>
${rows.map((a) => `<tr><td>${esc(a.name)}</td><td class="n">${a.mile}</td>${f.aid_list_note ? "" : `<td class="n">${a.gap}</td>`}<td>${esc(a.cutoff || "—")}</td></tr>`).join("")}
</tbody></table></div>` : ""}
<p class="note">As published by the race. Cutoffs and mileages can change; confirm them in the official participant guide before race day.</p>` : ""}${((x) => (x ? `\n${x}` : ""))(courseVideo(r, { esc, name: shortName(r) }))}
${crewSheetNote(r, rows)}
${crewBlock(crew, { esc })}
${raceKitNote(r)}
${gear}

<h2 id="pacing">Free ${esc(r.name)} pace calculator</h2>
<p>${rows.length ? "Enter a goal finish time and how much you expect to slow down. You see when you'd reach each aid station and how much buffer you'd have on each cutoff." : "Enter a goal finish time and how much you expect to slow down. You see when you'd reach each part of the course."}</p>
<div class="calc noprint"><label>Goal finish time <input id="goal" placeholder="e.g. 28:30" size="8"></label><label>Slowdown <select id="fade">${fadeOptions(0)}</select></label><button class="btn" id="calc" type="button">Calculate</button></div>
${finishRaces.has(r.slug) ? `<p class="note noprint">${finishToolLine(r.slug)}</p>
` : ""}<div id="calc-out"></div>
${sample ? sample : FIRST_WEEK.on ? `<div class="card noprint" id="first-week" style="margin:14px 0"><h3>Train for this goal: your first week, free</h3><p>Say what you run now and get seven dated training days for ${esc(r.name)}. No email. It also tells you if there is still time to train.</p><p style="margin-top:12px"><a class="btn" id="week-link" href="${esc(weekLink(BASE, r.slug, "guide_goal"))}">Get my first week</a></p></div>` : ""}
<p class="noprint" style="margin:14px 0"><a class="btn ghost" id="crew-print" href="${BASE}${PLANNER_PATH}?race=${esc(r.slug)}">Print this plan as a crew sheet</a></p>
${(() => { const mi = Number(r.facts?.distance_mi || r.distance_mi || 0); return mi >= 95 && mi <= 110 ? `<p class="note noprint">Want more detail? The <a href="${PACE100_URL}">100-mile pace calculator</a> also shows section paces and how many hours you'll need a headlamp.</p>` : ""; })()}
<script type="application/json" id="calc-data">${JSON.stringify(calcData).replace(/</g, "\\u003c")}</script>
<p class="note">This is an estimate by distance only, so real splits will be slower on climbs and faster on descents. Use it to see where cutoffs get tight.</p>
${cardPlan(r, rows) ? `<p class="noprint" style="margin:14px 0"><a class="btn ghost" id="crew-card" href="${BASE}${cardPath(r.slug)}">Print a crew card for any pace</a></p>` : ""}
<div class="card noprint" style="margin-top:16px"><h3>${rows.length ? `Get the printable ${esc(r.name)} pace chart` : `Get the ${esc(r.name)} race-prep emails`}</h3>
<p>${hook.replace(/^<b>.*?<\/b> /, "").replace(/^./, (x) => x.toUpperCase())}</p>
${signupBox(r.slug, hookBtn)}</div>
${RD_KEYS[r.slug] ? `<p class="note noprint" style="margin-top:12px"><b>Help run the ${esc(r.name)}?</b> <a href="${RD_URL}?race=${RD_KEYS[r.slug]}&amp;utm_source=races&amp;utm_medium=guide&amp;utm_content=${esc(r.slug)}">Put a free pace and cutoff calculator for this race on its website</a>, with its aid stations already filled in.</p>` : ""}
${planLine(r)}
${janLine({ esc, today: buildTime.slice(0, 10) })}

${w ? `<h2>Race-day weather history</h2>
<div class="grid">
<div class="stat"><small>Average high</small><b>${w.avg_high_f}°F</b></div>
<div class="stat"><small>Average low</small><b>${w.avg_low_f}°F</b></div>
<div class="stat"><small>Hottest day</small><b>${w.hottest_f}°F</b></div>
<div class="stat"><small>Coldest night</small><b>${w.coldest_f}°F</b></div>
<div class="stat"><small>Days with rain</small><b>${w.rain_day_pct}%</b></div></div>
<p class="note">Daily highs and lows in ${esc(r.city || "the start town")} for the 7 days around race day, ${esc(w.years)} (${w.days} days, Open-Meteo historical data). Conditions on the course can be very different from the start town, especially in canyons and at altitude.</p>
${raceWeather(r, { esc })}
${shopLine(r, { esc, fmtDate, today: buildTime.slice(0, 10) })}` : ""}

<h2>What makes this race hard</h2>
<div class="cards">${(c.key_challenges || []).map((k) => `<div class="card"><h3>${esc(k.title)}</h3><p>${esc(k.detail)}</p></div>`).join("")}</div>

<h2>How to train for ${esc(r.name)}</h2>
<div class="cards">${(c.training_focus || []).map((k) => `<div class="card"><h3>${esc(k.title)}</h3><p>${esc(k.detail)}</p></div>`).join("")}</div>
${appLine({ esc, appUrl, ct: "raceguide", label: `line:${r.slug}`, lead: raceLead(r, shortName(r), buildTime.slice(0, 10)) })}
${prepGuidesBlock(r)}
${sample ? "" : `<h2>Free preview: the first two weeks</h2>
${c.preview?.note ? `<p class="note">${esc(c.preview.note)}</p>` : ""}
${(c.preview?.weeks || []).map((wk) => `<div class="week"><h3>${esc(wk.label)}${wk.focus ? ` — <span style="font-weight:400;color:#a3a3a3">${esc(wk.focus)}</span>` : ""}</h3><ol>${(wk.days || []).map((d) => `<li>${esc(d)}</li>`).join("")}</ol></div>`).join("")}

${FIRST_WEEK.on ? `<p class="note noprint">These two weeks are the same for everyone. <a href="${esc(weekLink(BASE, r.slug, "guide_preview"))}">Get a first week with real dates, set to the miles you run now</a>, free.</p>` : ""}`}
<div class="noprint">${sample ? `<h2>Already trained? The Race Day Kit</h2>` : `<h2 id="plan">Get your ${esc(r.name)} plan</h2>`}
${sample ? kitOnly(r) : offerBlock(r)}

</div><h2>Race-day tips</h2>
<ul>${(c.race_day || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>

${raceGelAsk(r)}
${stageGuidesBlock(r)}
<h2>${esc(r.name)} FAQ</h2>
${rest.map((q) => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join("")}

<div class="card capture noprint" id="signup-end" style="margin-top:20px"><p>${hook}</p>
${signupBox(r.slug, hookBtn)}</div>

<h2>Sources</h2>
<p class="note">Official website: <a href="${esc(r.website)}" rel="nofollow noopener">${esc(r.website)}</a></p>
<ul class="note srcs">${[...new Map((f.sources || []).filter((s) => /^https?:/.test(s.url || "")).map((s) => [s.url, s])).values()].slice(0, 12).map((s) => `<li><a href="${esc(s.url)}" rel="nofollow noopener">${esc(s.url.replace(/^https?:\/\//, "").slice(0, 70))}</a>${sourceNote(s.fields) ? ` — ${esc(sourceNote(s.fields))}` : ""}</li>`).join("")}</ul>
<p class="note">Last checked ${esc(fmtDate((r.updated_at || buildTime).slice(0, 10)))}.</p>

${related.length ? `<div class="noprint"><h2>Similar races</h2><p class="note">Picked from our guides by distance, then by how close the start line and race month are.</p><div class="cards list">${related.map(({ race, why }) => cardHtml(race, why)).join("")}</div></div>` : ""}

<h2 class="noprint">Ran ${esc(r.name)}?</h2>
<p class="noprint">Finished or DNF, tell the next runner how it went: the hardest moment, one tip, and what you ate. <a href="${STORY_URL}?race=${encodeURIComponent(r.slug)}">Share your race report</a>. Did your watch record it? <a href="${BASE}${PRINT_PATH}?utm_source=races&amp;utm_medium=guide">See your race hour by hour</a> and print it.</p>

${appCta(r, !!sample && sample.includes('id="yp-form"'))}
<script src="${BASE}/assets/pace.js?v=${buildTime.slice(0, 10)}" defer></script>
<script src="${BASE}/assets/race.js?v=${buildTime.slice(0, 10)}" defer></script>${sample ? ["firstweek", "planmaker", "planview", "planoffer"].map((f) => `<script src="${BASE}/assets/${f}.js?v=${buildTime.slice(0, 10)}" defer></script>`).join("") : ""}`;
  return page({
    title: guideTitle(r0, r.name, rows), description: guideDesc(r0), path, body, image: `${ORIGIN}${BASE}/pins/${r.slug}.png`, plan: planBoxFor(r),
    jsonld: [faqLd, crumbs, ...eventLd],
  });
}

// Two how-to guides picked from this race's own weather, climb and distance (prepguides.mjs), plus its month page.
const HOWTO = loadGuides();
/** Races the finish time calculator can open by name: those in the open data file, up to its longest distance. */
const finishRaces = new Set(dataRows(races, { BASE, ORIGIN, shortName }).filter((x) => x.mi <= FINISH_MAX_MI).map((x) => x.slug));
const EPISODES = liveEpisodes();
function prepGuidesBlock(r) {
  const picks = prepGuides(r, distGroup(r).slug, HOWTO, r.city), month = months.linkFor(r);
  if (!picks.length) return "";
  return `<div class="noprint"><h2 id="prep-guides">Free guides that fit this race</h2>
<div class="cards list">${picks.map(({ guide, why }) => `<a href="${BASE}${GUIDES_PATH}${guide.slug}/"><div class="card"><h3>${esc(guide.title)}</h3><p class="why">${esc(why)}</p></div></a>`).join("")}</div>
<p class="note"><a href="${BASE}${GUIDES_PATH}">All free ultra guides</a> · ${month ? `<a href="${month.href}">${esc(month.text)}</a>` : `<a href="${BASE}${CALENDAR_PATH}">2027 ultra calendar by month</a>`}</p>${episodeLine(r)}</div>`;
}

// The guides a runner needs next, from taper to recovery (stageGuides in prepguides.mjs). Ultras only.
function stageGuidesBlock(r) {
  const group = distGroup(r).slug, stages = stageGuides(group, HOWTO, prepGuides(r, group, HOWTO, r.city).map((p) => p.guide.slug));
  if (!stages.length) return "";
  return `<div class="noprint"><h2 id="race-week">Free guides for race week and after</h2>
<ul>${stages.map(([name, list]) => `<li><b>${name}:</b> ${list.map((g) => `<a href="${BASE}${GUIDES_PATH}${g.slug}/">${esc(g.text)}</a>`).join(" · ")}</li>`).join("")}</ul></div>
`;
}

/** The question about our gel (gelask.mjs), only on races long enough to eat gels for most of a day. */
function raceGelAsk(r) {
  const mi = Number(r.facts?.distance_mi || r.distance_mi) || 0;
  return mi >= GEL_MIN_MI ? gelAsk(`race-${r.slug}`.slice(0, 70), { mile: lateMile(mi), version: buildTime.slice(0, 10) }) : "";
}

// Races with their own podcast episode link straight to it.
function episodeLine(r) {
  const e = EPISODES.find((x) => x.race_slug === r.slug);
  return e ? `\n<p class="note">Prefer to listen? <a href="${BASE}${PODCAST_PATH}#ep-${e.n}">${esc(e.title)}</a>, ${Math.round(e.duration_s / 60)} min on The Long Run podcast (voiced by AI).</p>` : "";
}

function cardHtml(r, why = "") {
  return `<a href="${BASE}/${r.slug}/"><div class="card"><h3>${esc(shortName(r))}</h3><small>${esc(r.edition_date ? (r.date_estimated ? `~${fmtDate(r.edition_date)}` : fmtDate(r.edition_date)) : "Date TBA")} · ${esc(place(r))}</small>
<p style="margin-top:8px">${esc([r.facts?.distance_label, r.facts?.elevation_gain_ft ? `${num(r.facts.elevation_gain_ft)} ft gain` : null, r.facts?.time_limit_hours ? `${r.facts.time_limit_hours} h limit` : null].filter(Boolean).join(" · "))}</p>${typeof why === "string" && why ? `<p class="why">${esc(why)}</p>` : ""}</div></a>`;
}

// "Similar races" on each guide: data-built, no AI text. Same distance class first, then the nearest start line
// (lat/lon) and race month, so every guide links to 6 related guides (crawl depth + pages per visit).
const DIST_ONE = { "half-and-shorter": "half marathon or shorter", marathon: "marathon", "50k": "50K", "50-mile": "50 miler", "100k": "100K-class race", "100-mile": "100 miler", "200-plus": "200+ miler" };
const DIST_ORDER = ["half-and-shorter", "marathon", "50k", "50-mile", "100k", "100-mile", "200-plus"];
function milesApart(a, b) {
  if (a.lat == null || a.lon == null || b.lat == null || b.lon == null) return null;
  const rad = (d) => (Number(d) * Math.PI) / 180, dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
const monthOf = (r) => (r.edition_date ? Number(r.edition_date.slice(5, 7)) : null);
function rankSimilar(r, all) {
  const g = DIST_ORDER.indexOf(distGroup(r).slug), m = monthOf(r);
  return all.filter((x) => x.slug !== r.slug && !isOver(x)).map((x) => {
    const gap = Math.abs(DIST_ORDER.indexOf(distGroup(x).slug) - g), mi = milesApart(r, x), mx = monthOf(x);
    const mGap = m && mx ? Math.min(Math.abs(m - mx), 12 - Math.abs(m - mx)) : 3;
    const score = gap * 2000 + (mi == null ? (x.state && x.state === r.state ? 150 : 1500) : mi) + mGap * 150;
    const why = [gap === 0 ? `Also a ${distGroup(x).slug === "100-mile" && Number(x.distance_mi) >= 110 ? "100+ mile race" : DIST_ONE[distGroup(x).slug]}` : null,
      x.state && x.state === r.state ? `also in ${stateName(r.state)}` : mi != null ? `${num(Math.round(mi / 10) * 10 || 10)} mi away` : null,
      mGap === 0 ? "same month" : null].filter(Boolean).join(", ");
    return { race: x, why: why ? why[0].toUpperCase() + why.slice(1) : "", score, back: score - gap * 1500 };
  }).sort((a, b) => a.score - b.score);
}
// Top 6 matches, plus a link back: a race that fewer than 3 other guides picked (few races of its distance or area) is
// also added to the lists of its own closest matches (here nearness counts for more than distance class), so no race guide is left without links from other guides (job 667).
const SIMILAR_N = 6, SIMILAR_MIN_IN = 3, SIMILAR_MAX_EXTRA = 2;
let similarMap = null;
function similarRaces(r, all) {
  if (!similarMap) {
    const ranked = new Map(all.map((x) => [x.slug, rankSimilar(x, all)])), extra = new Map();
    similarMap = new Map([...ranked].map(([s, l]) => [s, l.slice(0, SIMILAR_N)]));
    const inbound = new Map(all.map((x) => [x.slug, 0]));
    for (const l of similarMap.values()) for (const { race } of l) inbound.set(race.slug, inbound.get(race.slug) + 1);
    for (const x of all.filter((y) => !isOver(y))) { // a race already run is suggested nowhere
      let need = SIMILAR_MIN_IN - inbound.get(x.slug);
      for (const { race } of [...ranked.get(x.slug)].sort((a, b) => a.back - b.back)) {
        if (need <= 0) break;
        const list = similarMap.get(race.slug), added = extra.get(race.slug) || 0;
        if (added >= SIMILAR_MAX_EXTRA || list.some((y) => y.race.slug === x.slug)) continue;
        list.push(ranked.get(race.slug).find((y) => y.race.slug === x.slug));
        extra.set(race.slug, added + 1); need--;
      }
    }
  }
  return similarMap.get(r.slug) || [];
}

function listPage({ path, title, h1, intro, description = intro, items, extra = "", start = "", noindex = false, compare = false, app = "", picker = "" }) {
  const byMonth = new Map();
  for (const r of [...items].sort(aheadFirst)) { const k = isOver(r) ? "Already run" : r.edition_date ? monthKey(r.edition_date) : "Date to be announced"; if (!byMonth.has(k)) byMonth.set(k, []); byMonth.get(k).push(r); }
  const body = `<section class="hero"><div class="kicker">100 Mile Supply race guides</div><h1>${esc(h1)}</h1><p class="sub">${esc(intro)}</p>
${start}<div class="capture noprint${start ? " later" : ""}"><p><b>New race guides every week.</b> Get an email when we publish a guide for a race you're training for.</p>${signupBox("", "Get updates", "hub:index:top")}</div></section>
${compare ? "" : extra}
${compare ? `${compareBlock(items, { BASE, esc, shortName })}\n${app}<h2>More lists and tools</h2>\n${extra}` : [...byMonth.entries()].map(([m, rs]) => `<h2>${esc(m)}</h2><div class="cards list">${rs.map(cardHtml).join("")}</div>`).join("")}
<h2>New race guides every week</h2><p>Get an email when we publish a guide for a race you're training for.</p>${signupBox("", "Get updates", "hub:index:end")}
<script src="${BASE}/assets/race.js?v=${buildTime.slice(0, 10)}" defer></script>${picker}`;
  const ld = { "@context": "https://schema.org", "@type": "ItemList", itemListElement: items.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${r.slug}/`, name: r.name })) };
  return page({ title, description, path, body, jsonld: [ld], noindex, smart: true, ...(picker ? { plan: false } : {}) });
}

// ---------- pages ----------
const tableHelp = { BASE, ORIGIN, esc, fmtDate, distGroup, distTitle, shortName, page, buildTime }, TABLE_ON = hasEntryTable(races, tableHelp);
const groups = new Map(), states = new Map();
for (const r of races) {
  const g = distGroup(r); if (!groups.has(g.slug)) groups.set(g.slug, { ...g, items: [] }); groups.get(g.slug).items.push(r);
  if (r.state) { if (!states.has(r.state)) states.set(r.state, []); states.get(r.state).push(r); }
}
// A state page says little of its own until it lists a few races, so small ones stay for visitors but out of Google and the sitemap.
const STATE_MIN_INDEX = 4;
const stateIndexed = (items) => items.length >= STATE_MIN_INDEX;
// The state chips are only on the front page: on every list page they were most of the text and made the pages near copies.
const hubChips = (withStates) => `<div class="meta">${[...groups.values()].filter((g) => g.items.length >= 2).map((g) => `<a class="chip" href="${BASE}/distance/${g.slug}/">${esc(g.label)}</a>`).join("")}
${withStates ? [...states.entries()].filter(([, v]) => v.length >= 2).map(([s]) => `<a class="chip" href="${BASE}/state/${s.toLowerCase()}/">${esc(stateName(s))}</a>`).join("") : ""}
<a class="chip" href="${BASE}/registration-2027/"><b>2027 registration &amp; lottery dates</b></a>
<a class="chip" href="${BASE}${CALENDAR_PATH}"><b>2027 calendar by month</b></a>${TABLE_ON ? `\n<a class="chip" href="${BASE}${TABLE_PATH}"><b>Entry dates table for your site</b></a>` : ""}
<a class="chip" href="${BASE}${DATA_PATH}"><b>Race data (CSV)</b></a>
<a class="chip" href="${BASE}/first-100-mile-races/"><b>Best first 100-milers</b></a>
<a class="chip" href="${esc(SCORE_URL)}"><b>${SCORE_TEXT}</b></a>
<a class="chip" href="${BASE}${JAN_PATH}"><b>100 miles in January</b></a>
<a class="chip" href="${BASE}${YEAR_PATH}"><b>1,000 miles in 2027</b></a>
<a class="chip" href="${BASE}${DRAWS_PATH}"><b>Lottery results 2027: every draw day</b></a>
<a class="chip" href="${BASE}${HALF_PATH}"><b>Couch to half marathon: free walk/run plan</b></a>
<a class="chip" href="${PLAN50K_URL}"><b>12-week 50K plan</b></a>
<a class="chip" href="${BASE}${PLANNER_PATH}"><b>Finish and cutoff planner</b></a>
${FIRST_WEEK.on ? `<a class="chip" href="${BASE}${FIRST_WEEK_PATH}"><b>Free first week of training</b></a>\n` : ""}<a class="chip" href="${PACE100_URL}"><b>100-mile pace calculator</b></a>
<a class="chip" href="${BASE}${FINISH_TOOL_PATH}"><b>Finish time calculator</b></a>
<a class="chip" href="${BASE}${START_TOOL_PATH}"><b>When to start training for a 100</b></a>
<a class="chip" href="${FINISH_URL}"><b>How many finish a 100?</b></a>
<a class="chip" href="${BASE}/100-mile-races-still-open-2027/"><b>100-mile races still open for 2027</b></a>
<a class="chip" href="${BASE}${WSQ_PATH}"><b>Western States qualifying races</b></a>
<a class="chip" href="${BASE}${HRQ_PATH}"><b>Hardrock 100 qualifiers</b></a>
<a class="chip" href="${BASE}/missed-utmb-lottery-2027/"><b>Missed the UTMB lottery?</b></a>
<a class="chip" href="${BASE}/first-50-mile-races/"><b>Best first 50-milers</b></a>
<a class="chip" href="${BASE}/first-50k-races/"><b>Best first 50Ks</b></a>
<a class="chip" href="${BASE}${GUIDES_PATH}first-100-mile-training-plan/"><b>100-mile training plan</b></a>
<a class="chip" href="${BASE}${GUIDES_PATH}"><b>Free ultra guides &amp; checklists</b></a>
${EPISODES.length ? `<a class="chip" href="${BASE}${PODCAST_PATH}">The Long Run podcast</a>\n` : ""}<a class="chip" href="${STORY_URL}">Share your race report</a></div>`;
const hubLinks = hubChips(true), listLinks = hubChips(false);
const byNext = (items) => [...items].sort((a, b) => aheadFirst(a, b) || String(a.edition_date || "9999").localeCompare(String(b.edition_date || "9999"))).map(shortName);

write(`${BASE}/index.html`, listPage({
  path: `${BASE}/`, title: "Ultra Race Guides 2027: Courses, Cutoffs, Pace Charts",
  h1: "Ultra race guides for 2027: courses, cutoffs and training plans",
  intro: "Course stats, aid station gaps, cutoff pacing, race-day weather history and a training plan built for each specific race, from 50Ks to 100 milers.",
  items: races, extra: hubLinks, start: hubStart({ esc, appUrl, scoreUrl: SCORE_URL, scoreText: SCORE_TEXT }),
}));
const urls = [`${ORIGIN}${BASE}/`];
const newest = new Map(); // page -> day its newest race changed, for the sitemap
const listed = (p, items) => { urls.push(`${ORIGIN}${p}`); newest.set(`${ORIGIN}${p}`, items.map((r) => r.updated_at || "").sort().at(-1)); };
for (const g of groups.values()) {
  if (g.items.length < 2) continue;
  const p = `${BASE}/distance/${g.slug}/`, name = distTitle(g), n = g.items.length, low = name.toLowerCase().replace(/(\d)k\b/g, "$1K"), mi = g.items.map((r) => Math.round(Number(r.distance_mi || 0))).sort((a, b) => a - b);
  writeDir(p.slice(0, -1), listPage({ path: p, compare: true, title: `${name} in the US 2027: ${n} Compared`, h1: `${name.replace(/ Races$/, " races")} in 2027: ${n} compared`,
    description: listDesc(`${n} US ${low} side by side`, byNext(g.items), "2027 dates, climb, time limits, weather and entry status."),
    intro: `The ${n} US ${low} we have a full guide for${mi[0] !== mi.at(-1) ? `, from ${mi[0]} to ${mi.at(-1)} miles` : ""}, side by side: 2027 date, usual weather, climb, the pace each time limit asks for, and the entry status from our last check.`, items: g.items, extra: listLinks, picker: g.slug === "100-mile" ? racePicker(g.items, { BASE, esc, shortName, offers, plan50k: PLAN50K_URL }) : "" }));
  listed(p, g.items);
}
for (const [s, items] of states) {
  if (items.length < 2) continue;
  const p = `${BASE}/state/${s.toLowerCase()}/`, name = stateName(s), ultras = items.filter((r) => Number(r.distance_mi || 0) >= 27).length, other = items.length - ultras;
  const what = ultras >= 4 ? "ultramarathons" : "trail races and ultras", count = ultras >= 4 ? `${ultras} ultra${ultras === 1 ? "" : "s"}${other ? ` and ${other} shorter race${other === 1 ? "" : "s"}` : ""}` : `${items.length} races`;
  const head = `${name} ${what === "ultramarathons" ? "Ultramarathons" : "Races"} 2027`;
  writeDir(p.slice(0, -1), listPage({ path: p, compare: true, noindex: !stateIndexed(items), title: `${head}: Dates, Climb, Limits, Entry`, h1: `${name} ${what} in 2027`,
    description: listDesc(`${count} in ${name} for 2027`, byNext(items), "Dates, climb, time limits and entry status."),
    intro: `The ${count} in ${name} we have a full guide for, side by side: 2027 date, usual weather, climb, the pace each time limit asks for, and the entry status from our last check.`, items, extra: listLinks,
    app: stateLead(s, name) && appLine({ esc, appUrl, ct: "races-hub", label: `line:state-${s.toLowerCase()}`, lead: stateLead(s, name) }) }));
  if (stateIndexed(items)) listed(p, items);
}
// 2027 ultra calendar plus one page per busy month (months.mjs, job 311). Thin months redirect to the calendar.
const months = monthPages(races, { BASE, ORIGIN, esc, fmtDate, distGroup, shortName, stateName, signupBox, buildTime, page, planUrl, planFits });
for (const r of races) { writeDir(`${BASE}/${r.slug}`, racePage(r, races)); const card = crewCard(r, aidRows(r), { BASE, ORIGIN, esc, page, shortName, fmtDate }); const cardDir = `${BASE}${cardPath(r.slug).slice(0, -1)}`; if (card) writeDir(cardDir, card); else for (const f of [`${cardDir}/index.html`, `${cardDir}.html`]) write(f, slashStub(`${BASE}/${r.slug}`)); /* no card (yet, or no longer): the address leads to the guide, so it never goes dead */ if (entrySoon(r)) write(`${BASE}/${r.slug}/entry-opens.ics`, ics(entryEvent(r, shortName(r), ORIGIN, BASE), buildTime)); urls.push(`${ORIGIN}${BASE}/${r.slug}/`); }

// 2027 registration and lottery calendar (registration.mjs)
writeDir(`${BASE}/registration-2027`, registrationPage(races, { BASE, ORIGIN, esc, fmtDate, distGroup, shortName, signupBox, buildTime, page, calLinks, entrySoon, tablePath: TABLE_ON ? TABLE_PATH : "" }));
urls.push(`${ORIGIN}${BASE}/registration-2027/`);

// "Best first 100-mile races" ranking hub (first100.mjs), built from the same facts so it stays in sync.
writeDir(`${BASE}/first-100-mile-races`, first100Page(races, { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page, aidRows, crewHubUrl: CREW_URL, offers, plan50k: PLAN50K_URL }));
urls.push(`${ORIGIN}${BASE}/first-100-mile-races/`);

// "Didn't get into Western States?" post-lottery hub: 100-milers still open for 2027 (open100.mjs, test 151).
const open100 = open100Page(races, { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page, aidRows, offers, plan50k: PLAN50K_URL });
if (open100) { writeDir(`${BASE}${OPEN100_PATH.slice(0, -1)}`, open100); urls.push(`${ORIGIN}${BASE}${OPEN100_PATH}`); }
// Same page for runners in the UTMB 2027 lottery (results Feb 2 2027): open100.mjs "utmb" variant, test 165.
const utmb100 = open100Page(races, { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page, aidRows, crewUrl: CREW_URL, planUrl: `${BASE}${GUIDES_PATH}first-100-mile-training-plan/` }, "utmb");
if (utmb100) { writeDir(`${BASE}${UTMB100_PATH.slice(0, -1)}`, utmb100); urls.push(`${ORIGIN}${BASE}${UTMB100_PATH}`); }

// "Best first 50-mile races" ranking hub, with 100Ks as the next step (first50.mjs).
writeDir(`${BASE}/first-50-mile-races`, first50Page(races, { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page, aidRows }));
urls.push(`${ORIGIN}${BASE}/first-50-mile-races/`);
// "Best first 50K races" ranking hub (first50k.mjs), same facts-only pattern for the 50K pool.
const first50k = first50kPage(races, { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page, aidRows, distGroup, app: appLine({ esc, appUrl, ct: "howto", label: "line:first-50k-races", lead: "Want to keep going after your first 50K?" }), plan: { start: planStart, url: planUrl, fits: planFits, nyRace: PLAN_NY_RACE, nyUntil: PLAN_NY_UNTIL } });
if (first50k) { writeDir(`${BASE}/first-50k-races`, first50k); urls.push(`${ORIGIN}${BASE}/first-50k-races/`); }
// Western States qualifying races hub (wsq.mjs, job 307): official qualifier list x our guides.
const wsq = wsqPage(races, { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page });
if (wsq) { writeDir(`${BASE}${WSQ_PATH.slice(0, -1)}`, wsq); urls.push(`${ORIGIN}${BASE}${WSQ_PATH}`); }
// Hardrock 100 qualifiers still open for 2027 (hrq.mjs, job 261): official qualifier list x our registration data.
const hrq = hrqPage(races, { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page });
if (hrq) { writeDir(`${BASE}${HRQ_PATH.slice(0, -1)}`, hrq); urls.push(`${ORIGIN}${BASE}${HRQ_PATH}`); }
// Calendar and month pages (months.mjs, built above so the guides can link to them).
for (const p of months.pages) { writeDir(`${BASE}${p.path.slice(0, -1)}`, p.html); urls.push(`${ORIGIN}${BASE}${p.path}`); }
if (months.pages.length) for (const { from, to } of months.redirects) { const stub = slashStub(`${BASE}${to.slice(0, -1)}`); write(`${BASE}${from}index.html`, stub); write(`${BASE}${from.slice(0, -1)}.html`, stub); }
// Finish and cutoff planner with a printable crew sheet (planner.mjs): every race's stations are written into the page, so it needs no database.
const planner = plannerPage(races, { BASE, ORIGIN, esc, page, aidRows, shortName, distGroup, fmtDate, buildTime, week: FIRST_WEEK.on, app: HUB_APP.on ? appLine({ esc, appUrl, ct: "races-tools", label: "tool:planner", lead: "Still building up to this race?" }) : "" });
if (planner) { writeDir(`${BASE}${PLANNER_PATH.slice(0, -1)}`, planner); urls.push(`${ORIGIN}${BASE}${PLANNER_PATH}`); }
// "Your free first week" (firstweek.mjs), a test that can be switched off there.
const week = FIRST_WEEK.on ? firstWeekPage(races, { BASE, ORIGIN, esc, page, shortName, distGroup, buildTime, buyLink, offers, appUrl, planUrl }) : null;
if (week) { writeDir(`${BASE}${FIRST_WEEK_PATH.slice(0, -1)}`, week); urls.push(`${ORIGIN}${BASE}${FIRST_WEEK_PATH}`); }
// "Share your race" report form (share.mjs): faceless runner spotlights, posts to ms-club route=spotlight.
writeDir(`${BASE}/share-your-race`, sharePage(races, { BASE, esc, shortName, page }));
urls.push(`${ORIGIN}${BASE}/share-your-race/`);

// Entry dates other sites can copy, download or embed (entrytable.mjs). The embed is a bare page: no tracker, no fonts, no signup.
if (TABLE_ON) { writeDir(`${BASE}${TABLE_PATH.slice(0, -1)}`, entryTablePage(races, tableHelp)); urls.push(`${ORIGIN}${BASE}${TABLE_PATH}`); }
else { const stub = slashStub(`${BASE}/registration-2027`); write(`${BASE}${TABLE_PATH}index.html`, stub); write(`${BASE}${TABLE_PATH.slice(0, -1)}.html`, stub); }
write(`${BASE}${EMBED_PATH}`, entryEmbed(races, tableHelp)); write(`${BASE}${CSV_PATH}`, entryCsv(races, tableHelp));
// Open race data (racedata.mjs, test 433): every ultra with the page each figure came from. Before the runner tools, which link to it.
writeDir(`${BASE}${DATA_PATH.slice(0, -1)}`, raceDataPage(races, { ...tableHelp, table: TABLE_ON })); urls.push(`${ORIGIN}${BASE}${DATA_PATH}`);
write(`${BASE}${DATA_CSV}`, dataCsv(races, tableHelp));

// Runner tools (toolpages.mjs, tools/*.html): pace calculator, training start dates, finish rates with two CSV files.
for (const c of [...clashes(races, aidRows), ...clashes(races, aidRows, crewRaces(), {}, "crew sheet"), ...dateClashes(races), ...emailClash(), ...(process.env.CHECK_COPIES === "true" ? await outsideClashes(races, aidRows) : [])]) console.log(`::warning::Two of our pages disagree. ${c.replace(/\s+/g, " ")}`);
const inBuild = (p) => p === "/legal/" || p === "/help/" || urls.includes(`${ORIGIN}${BASE}${p}`) || p === GUIDES_PATH || HOWTO.some((g) => p === `${GUIDES_PATH}${g.slug}/`) || [...TOOLS, ...STATIC_TOOLS].some(([t]) => p === t);
for (const t of [...toolPages(races, { BASE, ORIGIN, esc, page, planBox, shortName, buildTime, has: inBuild }), ...staticToolPages({ buildTime, has: inBuild })]) { writeDir(`${BASE}${t.path.slice(0, -1)}`, t.html); urls.push(`${ORIGIN}${BASE}${t.path}`); }
write(`${BASE}/jan/index.html`, janStub()); write(`${BASE}/jan.html`, janStub());
write(`${BASE}/1000/index.html`, yearStub()); write(`${BASE}/1000.html`, yearStub());
write(`${BASE}/results/index.html`, resultsStub()); write(`${BASE}/results.html`, resultsStub());
write(`${BASE}/half/index.html`, halfStub()); write(`${BASE}/half.html`, halfStub());
write(`${BASE}/time/index.html`, timeStub()); write(`${BASE}/time.html`, timeStub());
write(`${BASE}/score/index.html`, scoreStub()); write(`${BASE}/score.html`, scoreStub());
write(`${BASE}/shift/index.html`, shiftStub()); write(`${BASE}/shift.html`, shiftStub());
write(`${BASE}/apps/index.html`, appsStub()); write(`${BASE}/apps.html`, appsStub());
write(`${BASE}/crew/index.html`, crewStub()); write(`${BASE}/crew.html`, crewStub());
write(`${BASE}/coach/index.html`, coachStub()); write(`${BASE}/coach.html`, coachStub());
write(`${BASE}/print/index.html`, printStub()); write(`${BASE}/print.html`, printStub());
for (const [path, f] of TOOL_FILES) write(`${BASE}${path}`, toolFile(f));

// Evergreen ultra guides (guides.mjs, guides/*.md): /races/guides/ index + one page per guide, each with the free plan box.
for (const gp of guidesPages(HOWTO, { BASE, ORIGIN, esc, version: buildTime.slice(0, 10), page: (o) => page({ ...o, plan: false }), planBox, appUrl, has: (p) => urls.includes(`${ORIGIN}${BASE}${p}`) })) { writeDir(gp.path.slice(0, -1), gp.html); urls.push(`${ORIGIN}${gp.path}`); if (gp.updated) newest.set(`${ORIGIN}${gp.path}`, gp.updated); }

// Retired duplicate slugs: keep the old URL working by sending visitors (and search engines) to the canonical guide.
// Guides joined into a fuller one (Dec 22 2026): both halves covered the same search.
const MOVED_GUIDES = { "foot-care-for-ultras": "blisters-in-a-100-miler", "mental-toughness-for-a-100-mile-race": "the-mental-game-in-a-100-miler" };
for (const [from, to] of Object.entries(MOVED_GUIDES)) {
  if (HOWTO.some((g) => g.slug === from) || !HOWTO.some((g) => g.slug === to)) continue;
  const stub = slashStub(`${BASE}${GUIDES_PATH}${to}`);
  write(`${BASE}${GUIDES_PATH}${from}/index.html`, stub); write(`${BASE}${GUIDES_PATH}${from}.html`, stub);
}
const MOVED = { "mohican-trail-run": "mohican-100", "superior-fall-trail-race": "superior-100" };
for (const [from, to] of Object.entries(MOVED)) {
  if (races.some((r) => r.slug === from) || !races.some((r) => r.slug === to)) continue;
  const stub = slashStub(`${BASE}/${to}`);
  write(`${BASE}/${from}/index.html`, stub); write(`${BASE}/${from}.html`, stub);
}

// buyer plan page (private, noindex)
writeDir(`${BASE}/plan`, page({
  title: "Your race plan | 100 Mile Supply", description: "Your race plan.", path: `${BASE}/plan/`, noindex: true,
  body: `<section class="hero"><div class="kicker">Your race plan</div><h1 id="plan-title">Building your plan…</h1>
<p class="sub" id="plan-sub">This usually takes a few minutes. This page updates on its own.</p></section>
<div id="plan-root"></div>
<script>window.RACES_API=${JSON.stringify(API)};window.RACES_BASE=${JSON.stringify(BASE)};</script>
<script src="${BASE}/assets/firstweek.js?v=${buildTime.slice(0, 10)}" defer></script><script src="${BASE}/assets/planmaker.js?v=${buildTime.slice(0, 10)}" defer></script><script src="${BASE}/assets/planview.js?v=${buildTime.slice(0, 10)}" defer></script><script src="${BASE}/assets/pace.js?v=${buildTime.slice(0, 10)}" defer></script><script src="${BASE}/assets/plan.js?v=${buildTime.slice(0, 10)}" defer></script>`,
}));

// The page behind the Sunday email of a plan (races-mail v29). Private: the signed link is after the "#", so no server and no other site gets to see it.
writeDir(`${BASE}/plan/week`, page({
  title: "Your week | 100 Mile Supply", description: "Tell your race plan how your week went.", path: `${BASE}/plan/week/`, noindex: true,
  body: `<section class="hero"><div class="kicker">Your race plan</div><h1 id="wk-title">Opening your week…</h1><p class="sub" id="wk-sub" role="status"></p></section>
<style>#wk form{max-width:560px}#wk .wk-n{display:flex;flex-direction:column;gap:6px;margin:0 0 16px}#wk .wk-n input{min-height:44px;font:inherit;font-size:18px;width:8em;max-width:100%;box-sizing:border-box}#wk fieldset{border:0;padding:0;margin:0 0 16px}#wk legend{padding:0;margin:0 0 6px}#wk .wk-r{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer}#wk .wk-r input{width:20px;height:20px;flex:none}#wk .card{margin:0 0 20px}#wk li{margin-bottom:8px}@media screen{#wk{color-scheme:dark}}</style>
<div id="wk"></div><noscript><p>This page needs JavaScript. You can also <a href="${BASE}/help/">write to us</a>.</p></noscript>
<script>window.RACES_API=${JSON.stringify(API)};window.RACES_BASE=${JSON.stringify(BASE)};</script><script src="${BASE}/assets/weekly.js?v=${buildTime.slice(0, 10)}" defer></script>`,
}));

writeDir(`${BASE}/legal`, page({
  title: "Terms, refunds & privacy | 100 Mile Supply race guides", description: "Terms, refund policy and privacy for 100 Mile Supply race plans.", path: `${BASE}/legal/`,
  body: `<section class="hero"><h1>Terms, refunds &amp; privacy</h1><p class="sub">For race guides, race plans and course prints sold at 100milesupply.com/races.</p></section>
<h2>What you're buying</h2><p>Race plans and race day kits are digital training guides generated for the race and the details you choose at checkout. They are ready on a private page a few minutes after payment, and we email you the link. Keep it; you can print it to PDF and download a calendar file with a plan.${seller(offers?.plan?.link || offers?.kit?.link)}</p>
<h2>Refunds</h2><p>If you're not happy with your plan or print, <a href="${BASE}/help/?topic=refund">tell us here</a> or email <a href="mailto:support@100milesupply.com">support@100milesupply.com</a> within 30 days of purchase and we'll refund you in full. No questions asked. Shirts, caps and other items from our shop have <a href="/returns/">their own return rules</a>.</p>
<h2>Health and safety</h2><p>Plans are general training guidance, not medical advice. Check with a doctor before starting a new training program, and stop and get help if you feel unwell. You are responsible for your own safety in training and racing.</p>
<h2>Race information</h2><p>We're independent and not affiliated with or endorsed by any race. Race names belong to their owners and are used only to describe which race a guide is for. Details come from each race's published information and can change; the official race website and participant guide always take priority.</p>
<h2>Privacy</h2><p>At checkout, Stripe processes your payment; we receive your email address, the race you chose and your training answers so we can build your plan. We email you a link to your plan so you can always get back to it. Claude, an AI made by Anthropic, helps write your plan: we send it your race and your training answers, not your name or email address. If you buy a plan, we also email you on Sundays until race day to ask how your week went, and every one of those emails has a link to stop them. We keep your answers (the miles you ran, and whether you felt fine, sore, or hurt or sick) with your order, only to make your coming weeks again. If you ask for a pace chart, we store your email address to send it, and every email has a link to stop further emails; you can also ask us to delete your address at any time. Emails are sent through our email provider, Resend. If you send us a message on the help page, we keep it with your email address so we can answer; Claude may read both to help us. If you start or join a crew on our 100 miles in January page, we keep the nickname you type and your miles for each day, and everyone with the crew's link can see them. Leaving the crew deletes them, and we delete the whole crew 90 days after its last logged miles. If you make a course print, your watch file is read on your own device and is not sent to us. When you go on to pay, we keep the drawing (a shape without a map position), the words you typed and your email address, so you can open your print again; if you don't pay, we delete the drawing after 14 days. We don't sell your information.</p>
<h2>Contact</h2><p><a href="${BASE}/help/">Send us a message</a> or write to <a href="mailto:support@100milesupply.com">support@100milesupply.com</a></p>`,
}));
urls.push(`${ORIGIN}${BASE}/legal/`);

// Help and refunds. A message is saved by races-engine route=contact, which puts it on the to-do list and on the phone. The address alone is not enough: no system of ours reads that mailbox.
writeDir(`${BASE}/help`, page({
  title: "Help and refunds | 100 Mile Supply race guides", description: "Ask for a refund, report a missing email or ask a question about your race plan or race day kit.", path: `${BASE}/help/`, noindex: true,
  body: `<section class="hero"><h1>Help and refunds</h1><p class="sub">For race plans, race day kits, race guides and orders from our shop. We answer by email.</p></section>
<style>#help label{display:flex;flex-direction:column;gap:6px;margin:0 0 14px;max-width:560px;color:var(--muted);font-size:14px}#help :is(input,select,textarea){width:100%;min-height:44px;font:inherit;font-size:16px;box-sizing:border-box}#help .hp{position:absolute;left:-9999px}@media screen{#help{color-scheme:dark}}</style>
<form id="help"><label>What is it about?<select name="topic"><option value="refund">I want a refund</option><option value="email">I paid but got no email, or typed the wrong address</option><option value="plan">A question about my plan or kit</option><option value="other">A shop order, or something else</option></select></label>
<label>Your email address<input name="email" type="email" autocomplete="email" maxlength="200" required></label>
<label>Your message<textarea name="message" rows="5" maxlength="4000" required></textarea></label>
<label class="hp" aria-hidden="true">Leave this empty<input name="site" tabindex="-1" autocomplete="off"></label>
<button class="btn" type="submit">Send</button><p id="help-say" role="status"></p></form>
<p class="note"><b>Race plans and kits:</b> for a refund, use the email address you paid with, or add the name of your race. Within 30 days you get all of it back.</p>
<p class="note" id="shop-orders"><b>Shirts, hoodies, caps and gaiters:</b> these are made for you, so we don't take them back for size or a change of mind. Damaged, misprinted or the wrong item? Tell us within 30 days of delivery and pick a free replacement or your money back for that item. We will ask you for a photo by email. To cancel, write within 12 hours of ordering. Add your order reference. <a href="/returns/">Full return rules</a></p>
<p class="note">You can also write to <a href="mailto:support@100milesupply.com">support@100milesupply.com</a>.</p>
<script>window.RACES_API=${JSON.stringify(API)};</script><script src="${BASE}/assets/help.js?v=${buildTime.slice(0, 10)}" defer></script>`,
}));

// Hub pages that are not built today (too few races, or no 100-miler left to enter) are still linked from other hubs, guides and
// search results, so their address sends visitors to the closest page instead of a 404. Same idea as the thin months above.
for (const [path, to] of [[OPEN100_PATH, "/registration-2027"], [UTMB100_PATH, "/registration-2027"], [WSQ_PATH, "/registration-2027"], [HRQ_PATH, "/registration-2027"], [CALENDAR_PATH, "/registration-2027"], [FIRST_WEEK_PATH, PLANNER_PATH.slice(0, -1)], ["/first-50k-races/", ""], ...DIST_ORDER.map((d) => [`/distance/${d}/`, ""])]) {
  if (urls.includes(`${ORIGIN}${BASE}${path}`)) continue;
  const stub = slashStub(`${BASE}${to}`);
  write(`${BASE}${path}index.html`, stub); write(`${BASE}${path.slice(0, -1)}.html`, stub);
}

// The Long Run podcast (podcast.mjs, idea #87): /races/podcast/ + feed.xml
if (buildPodcast({ BASE, ORIGIN, OUT, esc, page, writeDir, write, fmtDate }).count) urls.push(`${ORIGIN}${BASE}${PODCAST_PATH}`);

// sitemap + indexnow key + assets. The day is the day the words of the page changed (pagedates.mjs), compared with the live site in LAST_SITE.
const dated = pageDates(urls.map((url) => {
  const r = races.find((x) => url === `${ORIGIN}${BASE}/${x.slug}/`), week = r && raceWeek(r);
  return { url, file: `${url.slice(`${ORIGIN}${BASE}/`.length)}index.html`, day: (r?.updated_at || newest.get(url) || buildTime).slice(0, 10),
    floor: week ? week.rows.map((x) => x.read).sort().at(-1) : url.includes(`${BASE}/guides/`) ? newest.get(url) : "" };
}), { liveDir: process.env.LAST_SITE, read: (f) => readFileSync(`${OUT}/${f}`, "utf8"), today: buildTime.slice(0, 10) });
// A chart is named only if its page still shows it.
const charts = Object.entries(CHART_PICS).flatMap(([slug, pics]) => pics.map((src) => [slug, src])).filter(([slug, src]) => existsSync(`${OUT}/${slug}/index.html`) && readFileSync(`${OUT}/${slug}/index.html`, "utf8").includes(`src="${src}"`));
write(`${BASE}/sitemap.xml`, withSitemapPictures(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc><lastmod>${dated.days.get(u)}</lastmod></url>`).join("\n")}\n</urlset>\n`, [...withPicture, ...charts]));
console.log(`${withPicture.size ? "" : "::warning::"}Pictures of the aid station table: ${withPicture.size} of ${Object.keys(AID_PICS).length}`);
if (data.indexnow_key) write(`${BASE}/${data.indexnow_key}.txt`, data.indexnow_key);
write(`${BASE}/assets/site.css`, CSS);
write(`${BASE}/assets/race.js`, readFileSync(new URL("./assets/race.js", import.meta.url), "utf8").replace("__API__", API));
for (const f of ["pace.js", "planner.js", "firstweek.js", "firstweek-page.js", "planmaker.js", "planview.js", "weekly.js", "planoffer.js", "help.js", "shop.js", ...TOOL_ASSETS]) write(`${BASE}/assets/${f}`, readFileSync(new URL(`./assets/${f}`, import.meta.url), "utf8"));
write(`${BASE}/assets/plan.js`, readFileSync(new URL("./assets/plan.js", import.meta.url), "utf8"));
write(`${BASE}/assets/planbox.js`, readFileSync(new URL("./assets/planbox.js", import.meta.url), "utf8"));
for (const f of CHART_FILES) write(`${BASE}/assets/${f}`, readFileSync(new URL(`./assets/${f}`, import.meta.url)));
for (const f of ["favicon.ico", "apple-touch-icon.png"]) write(`${BASE}/${f}`, readFileSync(new URL(`./assets/icons/${f}`, import.meta.url)));
// Google Search Console ownership file for the https://100milesupply.com/races/ property (keep it: removing it un-verifies the property).
write(`${BASE}/google2b041eb891db77ca.html`, "google-site-verification: google2b041eb891db77ca.html");
write(`${BASE}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}${BASE}/sitemap.xml\n`);
write(`/.nojekyll`, "");
write(`${BASE}/unsubscribed/index.html`, page({ title: "Unsubscribed | 100 Mile Supply", description: "You're unsubscribed.", path: `${BASE}/unsubscribed/`, noindex: true, body: `<section class="hero"><h1>You're unsubscribed</h1><p class="sub">You won't get any more emails from 100 Mile Supply race guides. <a href="${BASE}/">Back to the race guides</a></p></section>` }));
write(`/404.html`, page({ title: "Page not found | 100 Mile Supply", description: "Page not found", path: `${BASE}/`, noindex: true, body: `<section class="hero"><h1>Page not found</h1><p class="sub"><a href="${BASE}/">See all race guides</a></p></section>` }));

// Pinterest pin images (SVG; the workflow converts them to PNG)
for (const r of races) {
  const f = r.facts, rows = aidRows(r);
  const name = shortName(r);
  const words = name.split(" "); const lines = []; let cur = "";
  for (const w0 of words) { if (cur && (cur + " " + w0).trim().length > 12) { lines.push(cur.trim()); cur = w0; } else cur += " " + w0; }
  lines.push(cur.trim());
  const max = Math.max(1, ...rows.map((x) => x.gap));
  const bars = f.aid_list_note ? "" : rows.slice(0, 30).map((a, i, arr) => { const bw = 820 / arr.length, h = a.gap / max * 180; return `<rect x="${90 + i * bw}" y="${1180 - h}" width="${bw - 6}" height="${h}" rx="4" fill="#92be2b" opacity="${0.45 + 0.55 * a.gap / max}"/>`; }).join("");
  const facts = [f.distance_label, f.elevation_gain_ft ? `${num(f.elevation_gain_ft)} ft gain` : null, f.time_limit_hours ? `${f.time_limit_hours} h cutoff` : null].filter(Boolean);
  write(`${BASE}/pins/${r.slug}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500" viewBox="0 0 1000 1500">
<rect width="1000" height="1500" fill="#0a0a0a"/>
<text x="90" y="170" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" font-weight="bold" fill="#92be2b" letter-spacing="4">TRAINING PLAN + COURSE GUIDE</text>
${lines.map((l, i) => `<text x="90" y="${300 + i * 118}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${lines.length > 3 ? 76 : 92}" font-weight="bold" fill="#ffffff">${esc(l)}</text>`).join("")}
<text x="90" y="${330 + lines.length * 118}" font-family="DejaVu Sans, Arial, sans-serif" font-size="44" fill="#a3a3a3">${esc(dateLabel(r).replace(" (date not yet announced)", ""))}</text>
<text x="90" y="${400 + lines.length * 118}" font-family="DejaVu Sans, Arial, sans-serif" font-size="44" fill="#a3a3a3">${esc(place(r))}</text>
${facts.map((t, i) => `<text x="90" y="${560 + lines.length * 118 + i * 70}" font-family="DejaVu Sans, Arial, sans-serif" font-size="54" font-weight="bold" fill="#ffffff">${esc(t)}</text>`).join("")}
${bars ? `${bars}<text x="90" y="1240" font-family="DejaVu Sans, Arial, sans-serif" font-size="30" fill="#a3a3a3">Miles between aid stations</text>` : ""}
<rect x="90" y="1320" width="820" height="100" rx="18" fill="#92be2b"/>
<text x="500" y="1386" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="40" font-weight="bold" fill="#0a0a0a">100milesupply.com/races</text>
</svg>`);
}
// Site-wide share image for hub pages (job 241); CI turns pins/*.svg into PNG.
write(`${BASE}/pins/_races.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500" viewBox="0 0 1000 1500">
<rect width="1000" height="1500" fill="#0a0a0a"/>
<text x="90" y="170" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" font-weight="bold" fill="#92be2b" letter-spacing="4">FREE RACE GUIDES</text>
${["Ultra and", "trail race", "guides"].map((l, i) => `<text x="90" y="${330 + i * 118}" font-family="DejaVu Sans, Arial, sans-serif" font-size="92" font-weight="bold" fill="#ffffff">${l}</text>`).join("")}
${["Course and aid stations", "Cutoffs and pacing", "Training plans", "2027 registration dates"].map((t, i) => `<text x="90" y="${780 + i * 80}" font-family="DejaVu Sans, Arial, sans-serif" font-size="50" fill="#a3a3a3">${t}</text>`).join("")}
<rect x="90" y="1320" width="820" height="100" rx="18" fill="#92be2b"/>
<text x="500" y="1386" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="40" font-weight="bold" fill="#0a0a0a">100milesupply.com/races</text>
</svg>`);
// Also read by the next build (publishguard.mjs, sitecheck.mjs, and joinbuilds.mjs: built is taken before the export is read) and by indexnow.mjs right after publishing.
writeFileSync(`${OUT}/manifest.json`, JSON.stringify({ built: buildTime, sha: process.env.BUILD_SHA || null, offers: offerKeys(data), prices: prices(data.offers), indexnow_key: data.indexnow_key || null, races: races.map((r) => ({ slug: r.slug, name: r.name, ...raceDay(r), published_at: r.published_at, updated_at: r.updated_at, url: `${ORIGIN}${BASE}/${r.slug}/`, pin: `${BASE}/pins/${r.slug}.png`, pin_title: r.content?.pin_title, pin_description: r.content?.pin_description })), urls, changed: dated.changed }, null, 1));
console.log(`built ${races.length} race pages, ${urls.length} urls, ${dated.changed.length} changed since the live site`);
