// The last look before a build goes live (build.yml, after "Build site"): the finished out/ folder against the site that is up.
// Any of these stops the run, and the site that is up stays up:
//   page   an address that works today is gone (a redirect page counts as still there)
//   date   a race day moved, or lost its confirmation, and the race's own date note doesn't name the new day
//   price  a plan or kit has another price or another buy link than the live site, or one that was sold is gone
//   link   a link, image or #anchor on our own pages leads nowhere
//   fault  a page shows "undefined", "NaN" or template code, has no title or another page's title, broken search data (JSON-LD),
//          no visit counter, more than 400 KB, or is missing from the sitemap; or Google's ownership file is not there
// A reason can come from the data: when date_note names the new day, that is the reason and nothing has to be allowed.
// Otherwise start the workflow by hand and put the names from the log into "allow", for example: date:bear-100, page:state/ut/
// "allow_smaller" lets every lost page go, but not a link that still points to one.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** Does this text name this day? "August 20, 2027", "Aug. 20", "20 August 2027" or 2027-08-20. The same day with another year is not it. */
export function namesDay(text, iso) {
  const [y, m, d] = String(iso || "").split("-").map(Number);
  if (!y || !m || !d) return false;
  const full = MONTHS[m - 1], mon = `(?:${full}|${full.slice(0, 3)}|${full.slice(0, 4)})\\.?`, otherYear = `(?!,?\\s+(?!${y})20\\d\\d)`;
  return new RegExp(`\\b${mon}\\s+0?${d}(?!\\d)(?:st|nd|rd|th)?${otherYear}|\\b0?${d}(?:st|nd|rd|th)?\\s+${mon}(?![a-z])${otherYear}|\\b${iso}\\b`, "i").test(String(text || ""));
}

/** What the build writes about a race and the shop into manifest.json, so the next build can compare. */
export const raceDay = (r) => ({ date: r.edition_date || null, expected: !!r.date_estimated, date_named: namesDay(r.facts?.date_note, r.edition_date) });
export const prices = (offers) => Object.fromEntries(Object.entries(offers || {}).filter(([, o]) => o?.link).map(([k, o]) => [k, { price: o.price ?? null, link: o.link }]));

const address = (f) => f.replace(/(^|\/)index\.html$/, "$1") || "/";
export function lostPages(before, now) {
  const has = new Set(now);
  return before.filter((f) => f.endsWith(".html") && !has.has(f)).map((f) => ({ id: `page:${address(f)}`, why: "this address works on the live site and is not in the new build" }));
}
export function movedDates(before, now) {
  const next = new Map((now.races || []).map((r) => [r.slug, r])), out = [];
  for (const was of before?.races || []) {
    const is = next.get(was.slug);
    if (!is || was.date === undefined) continue; // a lost race is a lost page; a manifest from before this check has no dates
    const id = `date:${was.slug}`;
    if (was.date && !is.date) out.push({ id, why: `the race day ${was.date} is gone` });
    else if (was.date && was.date !== is.date && !is.date_named) out.push({ id, why: `the race day moved from ${was.date} to ${is.date}, and its date note does not name the new day` });
    else if (was.date === is.date && was.date && !was.expected && is.expected && !is.date_named) out.push({ id, why: `${is.date} was confirmed and is now only expected, and its date note does not name it` });
  }
  return out;
}
export function changedPrices(before, now) {
  if (!before?.prices) return [];
  return Object.entries(before.prices).flatMap(([k, was]) => {
    const is = now.prices?.[k], id = `price:${k}`;
    if (!is) return [{ id, why: `the live site sells it for ${was.price} and the new build doesn't sell it` }];
    if (is.price !== was.price) return [{ id, why: `the price is ${was.price} on the live site and ${is.price} in the new build${k === "plan" ? ". 100milesupply.com/start names it too: change that page by hand (Netlify)" : ""}` }];
    return is.link !== was.link ? [{ id, why: "its buy link is another one than on the live site" }] : [];
  });
}

const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
/** Links between our own pages. read(file) gives the text of a built page; files is everything in the build. Outside sites are not asked. */
export function deadLinks(files, read, { origin = "https://100milesupply.com", base = "/races" } = {}) {
  const all = new Set(files), ids = new Map(), bad = new Map();
  const markup = (f) => read(f).replace(/<(script|style|template)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, " ");
  const idsOf = (f) => { if (!ids.has(f)) ids.set(f, new Set([...markup(f).matchAll(/\s(?:id|name)="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, "&")))); return ids.get(f); };
  const fileFor = (path) => {
    const p = decode(path.slice(base.length + 1));
    return [p === "" || p.endsWith("/") ? `${p}index.html` : p, `${p}.html`, `${p}/index.html`].find((x) => all.has(x))
      || (/^pins\/.+\.png$/.test(p) && all.has(p.replace(/png$/, "svg")) ? p : null); // the workflow makes the PNG from the SVG after this check
  };
  for (const f of files) {
    if (!f.endsWith(".html") || /^google[\da-f]+\.html$/.test(f)) continue;
    for (const [, , raw] of markup(f).matchAll(/\s(href|src|action)="([^"]*)"/g)) {
      const link = raw.replace(/&amp;/g, "&").trim();
      if (!link || /^(mailto|tel|data|javascript|webcal|sms):/i.test(link)) continue;
      let u; try { u = new URL(link, `${origin}${base}/${address(f).replace(/^\/$/, "")}`); } catch { bad.set(link, f); continue; }
      if (u.origin !== origin || (u.pathname !== base && !u.pathname.startsWith(`${base}/`))) continue;
      const target = u.pathname === base ? "index.html" : fileFor(u.pathname);
      const hash = decode(u.hash.slice(1));
      if (!target) bad.set(u.pathname, bad.get(u.pathname) || f);
      // "#key=value" and packed crew sheets are read by a script, not a place on the page
      else if (/^[a-z][\w-]{0,40}$/i.test(hash) && hash !== "top" && target.endsWith(".html") && !idsOf(target).has(hash) && !scripted(target)) bad.set(`${u.pathname}#${hash}`, f);
    }
  }
  return [...bad].map(([to, from]) => ({ id: `link:${to}`, why: `linked from ${address(from)}` }));
}
const scripted = (f) => /crew-sheet|^plan\//.test(f);

export const MAX_PAGE = 400_000; // characters; the biggest page was under 250,000 on Dec 22, 2026
const OWNER_FILE = "google2b041eb891db77ca.html"; // Search Console loses the site without it
const BARE = /^(?:google[\da-f]+|embed\/.*)\.html$/; // no title, counter or sitemap entry on purpose
const JUNK = /\bundefined\b|\bNaN\b|\[object \w+\]|\bInvalid Date\b|\$\{|\{\{|<%/;
/** Faults on single pages that a visitor or Google would see. Redirect pages only pass people on, so they are not looked at. */
export function pageFaults(files, read, { origin = "https://100milesupply.com", base = "/races" } = {}) {
  const bad = [], titles = new Map(), all = new Set(files), fault = (f, what, why) => bad.push({ id: `fault:${address(f)}:${what}`, why });
  if (!all.has(OWNER_FILE) || !read(OWNER_FILE).includes(OWNER_FILE)) fault(OWNER_FILE, "missing", "Google's ownership file for Search Console is gone or empty");
  const locs = new Set(all.has("sitemap.xml") ? [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()) : []);
  if (!locs.size) fault("sitemap.xml", "empty", "the sitemap is missing or lists no pages");
  for (const f of files) {
    if (!f.endsWith(".html") || f === OWNER_FILE) continue;
    const html = read(f);
    if (/<meta[^>]+http-equiv="?refresh/i.test(html)) continue;
    // What people read: the text, and the words in attributes such as alt and content. Scripts may say "undefined".
    const shown = html.replace(/<(script|style|template)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, " "), junk = shown.match(JUNK);
    if (junk) fault(f, "text", `the page shows "${junk[0]}": ${shown.slice(Math.max(0, junk.index - 40), junk.index + 40).replace(/\s+/g, " ").trim()}`);
    for (const [, json] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      try { JSON.parse(json); } catch (e) { fault(f, "json-ld", `its search data can't be read: ${e.message}`); break; }
      if (/"(?:undefined|NaN)"|\bundefined\b/.test(json)) { fault(f, "json-ld", "its search data says undefined or NaN"); break; }
    }
    if (html.length > MAX_PAGE) fault(f, "size", `the page is ${Math.round(html.length / 1000)} KB, over ${MAX_PAGE / 1000}`);
    if (BARE.test(f)) continue;
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].trim();
    if (!title) fault(f, "title", "the page has no title");
    else if (titles.has(title)) fault(f, "title", `it has the same title as ${address(titles.get(title))}: ${title}`);
    else titles.set(title, f);
    if (!html.includes("data-aimax-track")) fault(f, "counter", "the visit counter is not on the page");
    if (locs.size && !/<meta[^>]+name="robots"[^>]+noindex/i.test(html) && !locs.has(`${origin}${base}/${address(f).replace(/^\/$/, "")}`)) fault(f, "sitemap", "Google may show this page, but the sitemap doesn't list it");
  }
  return bad;
}

/** Everything that stops this build. allow = the names given by hand; smaller = pages may go. */
export function problems({ liveFiles, live, files, manifest, read, allow = [], smaller = false }) {
  const ok = new Set(allow.map((a) => a.replace(/\/$/, "")));
  return [...(smaller ? [] : lostPages(liveFiles, files)), ...movedDates(live, manifest), ...changedPrices(live, manifest), ...deadLinks(files, read), ...pageFaults(files, read)].filter((p) => !ok.has(p.id.replace(/\/$/, "")));
}
export const allowList = (text) => String(text || "").split(/[\s,]+/).filter(Boolean);

function main(env) {
  const out = env.OUT || "out", files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath ?? f.path, f.name).slice(join(out).length + 1).replace(/\\/g, "/"));
  const first = env.LAST_MANIFEST === "none" && !env.LAST_FILES; // no site yet
  if (!first && !(env.LAST_FILES && existsSync(env.LAST_FILES))) throw new Error("the list of live pages is missing, so nothing can be compared");
  const liveFiles = first ? [] : readFileSync(env.LAST_FILES, "utf8").split("\0").filter(Boolean);
  if (!first && !liveFiles.some((f) => f.endsWith(".html"))) throw new Error("the list of live pages is empty");
  const live = !env.LAST_MANIFEST || env.LAST_MANIFEST === "none" ? null : JSON.parse(readFileSync(env.LAST_MANIFEST, "utf8"));
  if (live && !live.prices) console.log("::notice::The live site is from before this check, so dates and prices are compared from the next build on");
  const manifest = JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")), allow = allowList(env.ALLOW);
  const found = problems({ liveFiles, live, files, manifest, read: (f) => readFileSync(join(out, f), "utf8"), allow, smaller: env.ALLOW_SMALLER === "true" });
  if (!found.length) return console.log(`Site check passed: ${files.filter((f) => f.endsWith(".html")).length} pages, ${liveFiles.filter((f) => f.endsWith(".html")).length} live before`);
  for (const p of found.slice(0, 40)) console.error(`::error::${p.id}: ${p.why}`);
  if (found.length > 40) console.error(`and ${found.length - 40} more`);
  console.error(`::error::Not publishing, the live site stays as it is. ${found.length} ${found.length === 1 ? "problem" : "problems"}. If it is right, start the workflow by hand with allow: ${found.map((p) => p.id).join(", ")}`);
  process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { try { main(process.env); } catch (e) { console.error(`::error::Not publishing, the live site stays as it is: ${e.message}`); process.exitCode = 1; } }
