// One set of entry-status words for every race, worked out from the race's own dates at each build (job 840).
// Stored words (facts.registration.status): open, not_open, not_announced, full, closed. Older words are mapped here, so a guide
// written with one of them still reads right; the database maps them on save too (trigger races_entry_status).
// Shown status = stored word + dates. A passed closing date means closed. A passed opening date means "opened": the race said it
// would open that day, but nobody has looked since, so the page never says "open" or "full" until the race page was checked.
// BUILD_TIME (ISO) sets the clock for tests: node entrystatus.test.mjs
export const buildTime = process.env.BUILD_TIME || new Date().toISOString();
// The date on the US west coast: a window that closes tonight is still open tonight, also when it is already tomorrow in UTC.
export const dayOf = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
export const DAY = dayOf(buildTime);

const WORDS = {
  open: "open",
  not_open: "not_open", upcoming: "not_open",
  not_announced: "not_announced", unknown: "not_announced", tba: "not_announced",
  full: "full", sold_out: "full", waitlist: "full",
  closed: "closed",
};
export const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Year shown when it is not obvious: a past year, or a day more than about six months ahead ("Open until Nov 11" reads as passed in December).
export const shortDay = (iso, day = DAY) => {
  const [y, m, d] = iso.split("-").map(Number), far = Date.parse(iso) - Date.parse(day) > 183 * 864e5;
  return `${MON[m - 1]} ${d}${y < Number(day.slice(0, 4)) || far ? `, ${y}` : ""}`;
};
const longDay = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MON[m - 1]} ${d}, ${y}`; };

/** The stored word as one of the five. An opening date turns "not announced" into "not open" and the other way round. */
export function normStatus(reg) {
  const w = WORDS[String(reg?.status || "").trim().toLowerCase().replace(/[\s-]+/g, "_")] || "not_announced";
  if (w === "not_open" || w === "not_announced") return isDay(reg?.opens) ? "not_open" : "not_announced";
  return w;
}

// Guides without a registration record yet: read the fact-checked entry sentence.
function fromEntry(r) {
  const lo = String(r.facts?.entry || "").toLowerCase();
  const noLottery = /\b(no|not a)\s+(\w+\s+or\s+)?lottery|\bnot\s+(a\s+)?lottery|without a lottery|lottery or qualifier was|does not mention a lottery/.test(lo);
  // Only the opening words decide "lottery": later mentions are often about another race (e.g. "qualifies for the Western States lottery").
  const lottery = (!noLottery && /lottery/.test(lo.slice(0, 80))) || /^invitational|application window|submit the online application/.test(lo);
  if (!lottery && /sold out|is full|full for 20|are full|field is full|field closed/.test(lo)) return { lottery, key: "full" };
  if (!lottery && /not (yet )?open|has not opened|not open yet|will (re)?open|reopen|opens (on )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|registration opens/.test(lo)) return { lottery, key: "not_announced" };
  return { lottery, key: lottery || !lo ? "not_announced" : "open" };
}

/**
 * {key, lottery, opens, closes, moved, text, long} for a race on a day.
 * key: open | opened | not_open | not_announced | full | closed | done
 * moved: the date changed the status since the race page was last checked, so the note may describe the time before.
 */
export function entryStatus(r, day = DAY) {
  const f = r.facts || {}, reg = f.registration && typeof f.registration === "object" && (f.registration.status || f.registration.type) ? f.registration : null;
  const opens = isDay(reg?.opens) ? reg.opens : null, closes = isDay(reg?.closes) ? reg.closes : null;
  const source = reg?.source_url || f.official_website || r.website || "";
  const guess = reg ? null : fromEntry(r);
  const lottery = reg ? /lottery|application|invit/i.test(reg.type || "") : guess.lottery;
  let key = reg ? normStatus(reg) : guess.key, moved = false;
  if ((key === "open" || key === "full") && !source) key = "not_announced"; // never claim open or full without a source
  if (key === "open" && opens && opens > day) key = "not_open";
  if (key === "not_open" && opens && opens < day) { key = "opened"; moved = true; }
  if (key !== "closed" && closes && closes < day) { key = "closed"; moved = true; }
  if (r.edition_date && r.edition_date < day) { key = "done"; moved = false; }
  const L = lottery ? "Lottery " : "", up = (s) => (lottery ? s.toLowerCase() : s), S = (d) => shortDay(d, day);
  const text = {
    open: closes ? `${L}${up("Open")} until ${S(closes)}` : lottery ? "Lottery or application" : "Open now",
    opened: `${L}${up("Opened")} ${opens && S(opens)}, check the race page`,
    not_open: opens ? `${L}${up("Opens")} ${opens === day ? "today, " : ""}${S(opens)}` : "Not open yet", // the date stays: a page built last night may still say "today" for a few hours
    not_announced: lottery && !reg ? "Lottery or application" : "Opening date not announced",
    full: "Full",
    closed: lottery ? "Lottery closed" : "Entry closed",
    done: "Already run",
  }[key];
  const what = lottery ? "The lottery" : "Entry", seen = isDay(reg?.checked) ? longDay(reg.checked) : null;
  const long = {
    open: `${what} was open${seen ? ` when we checked on ${seen}` : " at our last check"}${closes ? ` and closes ${longDay(closes)}` : ""}.`,
    opened: `${what} opened on ${opens && longDay(opens)}, going by the date the race gave${closes ? `, and closes ${longDay(closes)}` : ""}. Check the race page ${lottery ? "before you enter" : "for what is left"}.`,
    not_open: `${what} opens ${opens === day ? "today, " : ""}${opens && longDay(opens)}${closes ? ` and closes ${longDay(closes)}` : ""}.`,
    not_announced: `No opening date announced${seen ? ` when we checked on ${seen}` : " yet"}.`,
    full: `Full${seen ? ` when we checked on ${seen}` : " at our last check"}. Check the race page for a waitlist.`,
    closed: `${what} ${closes && closes < day ? `closed ${longDay(closes)}` : "is closed"}.`,
    done: "This edition has already been run.",
  }[key];
  return { key, lottery, opens, closes, moved, seen, text, long, source };
}

/** Which table a race belongs in: lottery (window ahead or running) | notyet | open | opened | full | closed. */
export function regType(r, day = DAY) {
  const s = entryStatus(r, day);
  if (s.key === "done" || s.key === "closed") return "closed";
  if (s.key === "full") return "full";
  if (s.lottery) return "lottery";
  return { open: "open", opened: "opened" }[s.key] || "notyet";
}
/** The race day we know of has passed: such a guide is not a goal race, a suggestion or a top pick any more. */
export const isOver = (r, day = DAY) => !!r.edition_date && r.edition_date < day;
/** For sort(): races still ahead first, the ones already run last. */
export const aheadFirst = (a, b) => isOver(a) - isOver(b);
export const isLottery = (r) => entryStatus(r).lottery;

/** Short entry label for the ranking tables, with the date when one is ahead. */
export function entryLabel(r, full = "Full (waitlist)") {
  const s = entryStatus(r);
  if (s.key === "full") return full;
  if (s.key === "open") return s.lottery ? (s.closes ? s.text : "Lottery") : "Open";
  return s.key === "not_announced" ? (s.lottery ? "Lottery" : "Not open yet") : s.text;
}

// First 1-2 sentences of the fact-checked entry text, capped so rows stay readable on a phone.
export function entrySummary(r, max = 260) {
  const s = entryStatus(r), reg = r.facts?.registration;
  if (reg && typeof reg === "object" && reg.note) {
    const note = String(reg.note).trim();
    return s.moved ? `${s.long} ${s.seen ? `Details as of ${s.seen}:` : "Details from before that:"} ${note}` : note;
  }
  const e = String(r.facts?.entry || "").trim();
  const parts = e.match(/[^.!?]+(?:[.!?](?!\d)|$)+/g) || [e];
  let out = "";
  for (const p of parts) { if ((out + p).length > max && out) break; out += p; }
  out = out.trim();
  if (out.length > max) out = out.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
  return out;
}
