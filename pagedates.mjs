// The day a page really changed, for sitemap.xml and IndexNow. Before (until Dec 24, 2026) the day came from the database row of the race, so
// everything the code adds to a guide (race week answers, corrections, answers at the top) looked unchanged to Google, which kept its old copy.
// Rule: compare the words of each page with the page that is live now. 20 new words or more = changed today. Otherwise the last day stays.
// Words that turn up as new on many pages at once are a new line in the template, not news about one race, and don't count.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
export const NEW_WORDS = 20, MANY_PAGES = 25;

/** The texts a visitor reads in the page's own part, one per block. */
export function texts(html) {
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? html;
  return main.replace(/<(script|style|svg|select)\b[\s\S]*?<\/\1>/g, " ").split(/<\/?(?:p|li|td|th|tr|h\d|div|section|small|summary|details|table|ul|ol)\b[^>]*>/)
    .map((s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);
}
/** "As of December 24" moves on with every build. That is the clock, not news, so the day of the build itself reads the same on both sides. */
export function noToday(s, day) {
  if (!day) return s;
  const d = new Date(`${day}T00:00:00Z`), long = d.toLocaleString("en-US", { month: "long", timeZone: "UTC" }), n = d.getUTCDate();
  return s.replaceAll(day, "today").replace(new RegExp(`\\b(?:${long}|${long.slice(0, 3)}) ${n}\\b(?:, ${d.getUTCFullYear()})?`, "g"), "today");
}
const count = (list) => list.reduce((n, s) => n + s.split(" ").length, 0);

/** pages: [{ url, file, day }], day = the day from the old rule, used for a page that is new; floor = a day the page can't be older than.
 *  Returns { days: Map url -> YYYY-MM-DD, changed: [url] }. Without the live site (a build on your own computer) every page keeps `day`. */
export function pageDates(pages, { liveDir, read, today }) {
  const map = liveDir && existsSync(join(liveDir, "sitemap.xml")) ? readFileSync(join(liveDir, "sitemap.xml"), "utf8") : "";
  let built = ""; // the day of the live build
  try { built = JSON.parse(readFileSync(join(liveDir, "manifest.json"), "utf8")).built.slice(0, 10); } catch { /* then only today's date is left out */ }
  const last = new Map([...map.matchAll(/<loc>([^<]+)<\/loc><lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
  const fresh = new Map(), pagesWith = new Map();
  for (const p of pages) {
    if (!last.has(p.url) || !existsSync(join(liveDir, p.file))) continue;
    const old = new Set(texts(noToday(readFileSync(join(liveDir, p.file), "utf8"), built)));
    const add = [...new Set(texts(noToday(read(p.file), today)))].filter((s) => !old.has(s));
    fresh.set(p.url, add);
    for (const s of add) pagesWith.set(s, (pagesWith.get(s) || 0) + 1);
  }
  const days = new Map(), changed = [];
  for (const p of pages) {
    const add = fresh.get(p.url), isNew = map && !last.has(p.url);
    const news = isNew || (add && count(add.filter((s) => pagesWith.get(s) < MANY_PAGES)) >= NEW_WORDS);
    if (news) changed.push(p.url);
    days.set(p.url, isNew || !add ? p.day : news ? today : [last.get(p.url), p.floor || ""].sort().at(-1));
  }
  return { days, changed };
}
