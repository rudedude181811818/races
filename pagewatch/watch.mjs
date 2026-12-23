// Reads each race's page once a month and writes a line in the month's report when a rule about dates, cutoffs, fees or gear changed.
//   node pagewatch/watch.mjs --state <folder>            read what is due today, save it and write the report
//   node pagewatch/watch.mjs --state <folder> --dry      the same, but saves nothing
// It never changes a guide, opens an issue, publishes a page or sends anything.
// No database, no paid service. pages.json holds one address per race; the folder holds one small file per race.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rules, compare, firm } from "./read.mjs";
import { robots } from "./robots.mjs";

export const NAME = "RacePageCheck";
export const AGENT = `${NAME}/1.0 (automated; reads one public page once a month; follows robots.txt)`;
export const PER_RUN = 12;      // most races in one run; the rest wait for the next day
const WAIT = 10_000;            // between two requests to the same host
const GAP_DAYS = 25;           // fewest days between two readings of a page, also around the end of a month
const MAX_BYTES = 4_000_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Each race has its own day, 1 to 28, so one host with many races gets them spread over the month. */
export const dayOf = (slug) => { let h = 0; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 28) + 1; };
/** Due once per calendar month, from its day on. A missed day is caught up the next day. */
export function due(slug, state, now) {
  const month = now.toISOString().slice(0, 7);
  if (state?.tried && now - new Date(`${state.tried}T00:00:00Z`) < GAP_DAYS * 86_400_000) return false;
  return (state?.tried ?? "").slice(0, 7) !== month && now.getUTCDate() >= dayOf(slug);
}
// A redirect may go to another name of the same site, never to another site or into a private network.
const site = (u) => new URL(u).hostname.split(".").slice(-2).join(".");
export const sameSite = (a, b) => /^https?:$/.test(new URL(b).protocol) && !new URL(b).port && !/^[\d.]+$|:/.test(new URL(b).hostname) && site(a) === site(b);

async function body(res) {
  const parts = []; let n = 0;
  for await (const c of res.body ?? []) { n += c.length; if (n > MAX_BYTES) throw new Error("page too large"); parts.push(c); }
  return Buffer.concat(parts).toString("utf8");
}

/** One polite reader per run: robots.txt once per host, then one request per race. Never tries again. */
export function reader({ fetch = globalThis.fetch, wait = sleep, clock = Date.now } = {}) {
  const hosts = new Map(), last = new Map();
  const get = async (url, delay = 0) => {
    const host = new URL(url).host, gap = Math.max(WAIT, delay * 1000) - (clock() - (last.get(host) ?? -Infinity));
    if (gap > 0) await wait(gap);
    try { return await fetch(url, { redirect: "manual", headers: { "user-agent": AGENT, accept: "text/html,text/plain;q=0.8" }, signal: AbortSignal.timeout(20_000) }); } finally { last.set(host, clock()); }
  };
  const rulesFor = async (u) => {
    if (!hosts.has(u.origin)) hosts.set(u.origin, await (async () => {
      let at = `${u.origin}/robots.txt`;
      for (let i = 0; i < 4; i++) {
        const r = await get(at);
        if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { const to = new URL(r.headers.get("location"), at).href; if (!sameSite(at, to)) return null; at = to; continue; }
        if (r.status >= 200 && r.status < 300) return robots(await body(r), NAME);
        return r.status >= 400 && r.status < 500 && r.status !== 429 ? robots("", NAME) : null; // no file: free to read. Server trouble: stay away.
      }
      return null;
    })().catch(() => null));
    return hosts.get(u.origin);
  };
  return async function read(url) {
    try {
      for (let i = 0; i < 4; i++) {
        const u = new URL(url); if (!/^https?:$/.test(u.protocol)) return { miss: "address is not a web page" };
        const r = await rulesFor(u);
        if (!r) return { miss: "robots.txt could not be read" };
        if (!r.allowed(u.pathname + u.search)) return { miss: "robots.txt asks us not to read this page", forbidden: true };
        if (r.delay > 120) return { miss: "robots.txt asks for a longer pause than we can keep" };
        const res = await get(u.href, r.delay);
        if (res.status >= 300 && res.status < 400 && res.headers.get("location")) { const to = new URL(res.headers.get("location"), u).href; if (!sameSite(u.href, to)) return { miss: "the page now sends visitors to another site", gone: true }; url = to; continue; }
        if (res.status !== 200) return { miss: `the page answered ${res.status}`, gone: res.status === 404 || res.status === 410 };
        if (!/text\/|xhtml/.test(res.headers.get("content-type") ?? "text/html")) return { miss: "not a text page" };
        return { html: await body(res) };
      }
      return { miss: "too many redirects" };
    } catch (e) { return { miss: `no answer (${e.name === "TimeoutError" ? "timeout" : /^[A-Z_]{2,40}$/.test(e.cause?.code) ? e.cause.code : "connection failed"})` }; }
  };
}

const NAMES = { dates: "Dates and entry", cutoff: "Cutoffs", fees: "Fees and refunds", gear: "Gear, bags and dogs" };
const WALL = /<title[^<>]*>[^<]{0,80}(just a moment|attention required|access denied|are you (?:a )?(?:human|robot)|captcha|security check|under maintenance|not found)/i;

/** Reads one race. Returns the new state and, if there is something to do, a job. The baseline is never replaced by a bad reading. */
export function judge(slug, url, state, got, now) {
  const at = now.toISOString().slice(0, 10), old = state?.url === url ? state : null; // another address starts over
  const base = { url, tried: at };
  const miss = (why, gone, forbidden) => {
    const misses = (old?.misses ?? 0) + 1, next = { ...old, ...base, misses, why };
    const tell = misses % 6 === (forbidden || gone ? 1 : 2); // a busy server gets a second month; said again after half a year
    return { state: next, job: tell ? { title: `Race page can't be read: ${slug}`, body: `The monthly check could not read ${url}: ${why}.\n\nFind the page that now holds the rules and put it in pagewatch/pages.json.` } : null };
  };
  if (got.miss) return miss(got.miss, got.gone, got.forbidden);
  if (WALL.test(got.html.slice(0, 20_000))) return miss("the site showed an error or a check for people instead of the page");
  const now_ = rules(got.html);
  if (!now_.length) return miss("no line about dates, cutoffs, fees or gear was found (perhaps the page needs a browser)");
  if (old?.keys && old.keys.length >= 5 && now_.length < old.keys.length * 0.3) return miss(`only ${now_.length} of ${old.keys.length} rule lines were left (perhaps an error page)`);
  if (!old?.keys && now_.length < 3) return miss(`only ${now_.length} rule lines were found, too few to compare`);
  const next = { ...base, read: at, misses: 0, keys: now_.map((r) => r.key).sort() };
  if (!old?.keys) return { state: next, job: null, first: true };
  const { added, removed } = compare(old.keys, now_);
  if (!added.length && !removed.length) return { state: next, job: null };
  const sure = [...added.map((r) => r.key), ...removed].some(firm);
  const kinds = Object.keys(NAMES).filter((k) => added.some((r) => r.kind === k) || removed.some((r) => r.startsWith(`${k} `)));
  const plain = (k) => k.split(" ").slice(1).filter((x) => x[0] !== "#").map((x) => x.replace(/^[dynwt]:/, "")).join(", ") || "a line without numbers";
  const text = [`The race's page changed since ${old.read}. Compare it with our guide and correct the guide if it says something else.`, "", `Page: ${url}`, `Guide: https://100milesupply.com/races/${slug}/`, ""];
  for (const k of kinds) {
    const a = added.filter((r) => r.kind === k), r = removed.filter((x) => x.startsWith(`${k} `));
    text.push(`### ${NAMES[k]}`, ...a.slice(0, 12).map((x) => `- now: \`${plain(x.key)}\``), ...(a.length > 12 ? [`- and ${a.length - 12} more new lines`] : []),
      ...r.slice(0, 12).map((x) => `- gone, a line with: \`${plain(x)}\``), ...(r.length > 12 ? [`- and ${r.length - 12} more`] : []), "");
  }
  return { state: next, job: { title: `${sure ? "Race page changed" : "Perhaps only new wording"}: ${slug} (${kinds.join(", ")})`, body: text.join("\n") } };
}

/** The report is a file next to the readings, one per month: no issue, no mail, no page. The same entry is not written twice. */
export function reports(dir, now) {
  const at = now.toISOString(), file = path.join(dir, "reports", `${at.slice(0, 7)}.md`);
  return (slug, job) => {
    const text = `## ${job.title}\n\n${job.body}\n`, old = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : `# Race pages, ${at.slice(0, 7)}\n\nWritten by pagewatch/watch.mjs. Facts read by a program, not checked by a person.\n`;
    if (old.includes(text)) return "already in the report";
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${old}\n${text}`); return "in the report";
  };
}

export async function run({ pages, dir, now = new Date(), read, open, dry = false, log = console.log, limit = PER_RUN }) {
  const file = (s) => path.join(dir, `${s}.json`);
  const load = (s) => (fs.existsSync(file(s)) ? JSON.parse(fs.readFileSync(file(s), "utf8")) : null);
  const list = Object.keys(pages).filter((s) => /^[a-z0-9-]+$/.test(s)).map((s) => [s, load(s)]).filter(([s, st]) => due(s, st, now))
    .sort((a, b) => (a[1]?.tried ?? "").localeCompare(b[1]?.tried ?? "") || a[0].localeCompare(b[0])).slice(0, limit);
  const sum = { read: 0, first: 0, same: 0, changed: 0, missed: 0, failed: 0 };
  for (const [slug, st] of list) {
    const got = await read(pages[slug]), r = judge(slug, pages[slug], st, got, now);
    let said = "";
    // The report comes first. If it can't be written, the old reading stays, and the change is found again next time.
    if (r.job && !dry) try { said = await open(slug, r.job); } catch (e) { sum.failed++; log(`${slug}: ${e.message}. Nothing saved.`); continue; }
    if (!dry) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file(slug), JSON.stringify(r.state, null, 1) + "\n"); }
    if (r.state.misses) { sum.missed++; log(`${slug}: ${r.state.why}`); } else { sum.read++; sum[r.first ? "first" : r.job ? "changed" : "same"]++; }
    if (r.job) log(`${slug}: ${r.job.title}${said && ` [${said}]`}${dry ? `\n${r.job.body}` : ""}`);
  }
  log(`Page watch: ${list.length} due, ${JSON.stringify(sum)}`);
  return sum;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf("--state"), dir = at > 0 && process.argv[at + 1];
  if (!dir || dir.startsWith("--")) { console.error("Say where the readings are: --state <folder>"); process.exit(2); }
  const dry = process.argv.includes("--dry"), now = new Date();
  const pages = JSON.parse(fs.readFileSync(new URL("./pages.json", import.meta.url), "utf8"));
  const sum = await run({ pages, dir, dry, now, read: reader(), open: reports(dir, now) });
  if (sum.failed) process.exit(1);
}
