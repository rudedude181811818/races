// Turns a race's page into the few lines that can cost a runner the start or money, and compares two readings.
// Only facts are kept (dates, times, amounts, rule words), never the page's text: the state files are public.
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "-", mdash: "-", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', hellip: "...", frac12: "1/2", deg: " " };
const char = (n) => (n > 0 && n < 0x110000 && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : " ");
export const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (m, e) =>
  e[0] !== "#" ? NAMED[e.toLowerCase()] ?? m : char(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))));

const BLOCK = "address|article|aside|blockquote|br|button|dd|details|div|dl|dt|fieldset|figcaption|footer|form|h[1-6]|header|hr|label|legend|li|main|nav|ol|option|p|pre|section|summary|table|tbody|tfoot|thead|title|tr|ul";
/** Visible text, one line per block. Table cells of a row stay on one line. */
export function lines(html) {
  return decode(String(html)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|iframe|select)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/<\/?(td|th)\b[^<>]*>/gi, " | ")
    .replace(new RegExp(`</?(?:${BLOCK})\\b[^<>]*>`, "gi"), "\n")
    .replace(/<\/?[a-z][^<>]*>/gi, ""))
    .replace(/[\u2010-\u2015\u2212]/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u200b-\u200d\u00ad\ufeff]/g, "")
    .split("\n").map((l) => l.replace(/[^\S\n]+/g, " ").replace(/(?:\| )+\|/g, "|").replace(/^[ |]+|[ |]+$/g, "")).filter(Boolean);
}

const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const MM = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** The facts in one line, written one way: "Feb. 9th, 2027" and "2/9/27" are both d:2-9 and y:2027. */
export function facts(line) {
  const out = new Set(); let s = ` ${line.toLowerCase()} `;
  const take = (re, f) => { s = s.replace(re, (...m) => { const v = f(m); if (v == null) return m[0]; for (const x of [v].flat()) out.add(x); return " "; }); };
  const year = (y) => (y ? [`y:${y.length === 2 ? `20${y}` : y}`] : []);
  take(/\b(20\d\d)-(\d\d)-(\d\d)\b/g, (m) => [`d:${+m[2]}-${+m[3]}`, `y:${m[1]}`]);
  take(new RegExp(`\\b(${MONTH})\\.? (\\d{1,2})(?:st|nd|rd|th)?\\b(?!:\\d)(?: ?(?:-|to|&|and) ?(\\d{1,2})(?:st|nd|rd|th)?\\b(?!:\\d| ?[ap]\\.?m))?(?:,? (20\\d\\d)\\b)?`, "g"),
    (m) => { const mo = MM.indexOf(m[1].slice(0, 3)) + 1; return [`d:${mo}-${+m[2]}`, ...(m[3] ? [`d:${mo}-${+m[3]}`] : []), ...year(m[4])]; });
  take(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTH})\\b\\.?(?:,? (20\\d\\d)\\b)?`, "g"), (m) => [`d:${MM.indexOf(m[2].slice(0, 3)) + 1}-${+m[1]}`, ...year(m[3])]);
  take(/\b(\d{1,2})\/(\d{1,2})(?:\/(20\d\d|\d\d))?\b/g, (m) => (+m[1] < 13 && +m[1] > 0 && +m[2] < 32 && +m[2] > 0 ? [`d:${+m[1]}-${+m[2]}`, ...year(m[3])] : null));
  take(/\$ ?(\d[\d,]*(?:\.\d\d)?)/g, (m) => `$${Number(m[1].replace(/,/g, ""))}`);
  take(/(\d+(?:\.\d+)?) ?(?:%|percent\b)/g, (m) => `${Number(m[1])}%`);
  // "2-6 PM": the first hour takes the second one's half of the day.
  take(/\b(\d{1,2})(?::(\d\d))? ?(?:-|to) ?(\d{1,2})(?::(\d\d))? ?([ap])\.?m\b\.?/g, (m) => (+m[1] < 13 && +m[3] < 13 ? [`t:${+m[1]}:${m[2] || "00"}${m[5]}`, `t:${+m[3]}:${m[4] || "00"}${m[5]}`] : null));
  take(/\b(\d{1,2})(?::(\d\d))?(?::00)? ?([ap])\.?m\b\.?/g, (m) => `t:${+m[1]}:${m[2] || "00"}${m[3]}`);
  take(/\b(?:12 )?(noon|midnight)\b/g, (m) => (m[1] === "noon" ? "t:12:00p" : "t:12:00a"));
  take(/\b(\d{1,2}):(\d\d)\b/g, (m) => `t:${+m[1]}:${m[2]}`);
  take(/\b(\d+(?:\.\d+)?)\+?[ -]?(hours?|hrs?|days?|weeks?|months?|miles?|liters?|litres?|oz|ounces?|lumens?|years?|l)\b/g, (m) => `n:${Number(m[1])}${m[2][0] === "m" ? m[2].slice(0, 2) : m[2].slice(0, 1)}`);
  take(/\b(20[2-9]\d)\b/g, (m) => `y:${m[1]}`);
  // The day of the week counts where no date says it: "8 AM Sunday". Next to a date it only repeats the date.
  if ([...out].some((x) => x.startsWith("t:")) && ![...out].some((x) => x.startsWith("d:"))) take(/\b(mon|tue|wed|thu|fri|sat|sun)(?:s|sday|nesday|rs|rsday|urday|day)?\b/g, (m) => `w:${m[1]}`);
  return [...out].sort();
}

// Words that turn a rule around although no number changes.
const TURN = ["no", "not", "never", "none", "cannot", "can't", "won't", "don't", "must", "mandatory", "required", "requires", "recommended", "optional", "suggested", "banned", "prohibited", "forbidden", "allowed", "permitted", "closed", "closes", "open", "opens",
  "waitlist", "canceled", "cancelled", "postponed", "refund", "refunds", "non-refundable", "defer", "deferral", "deferrals", "transfer", "transfers", "credit", "qualifier", "disqualified", "disqualification", "tbd", "tba", "only", "except", "unless"];
const GEAR = /\b(gear|headlamps?|head ?lights?|flashlights?|lights?|lamps?|jackets?|blankets?|bivy|whistles?|poles?|headphones?|earbuds?|earphones?|cups?|cupless|bottles?|hydration|gloves|hats?|beanie|buff|layers?|batteries|water filter|gps|tracker|bear spray|crampons|spikes|reflective|vest|drop bags?|dogs?|pets?|animals?|music)\b/;
const KIND = [
  ["cutoff", /\b(cut-? ?offs?|time limit|course closes|hour limit|must (?:finish|leave|reach|be out))\b/],
  ["fees", /\$ ?\d|\b(refund(?:s|able)?|non-?refundable|entry fees?|fees?|price|prices|credits?|deferr?(?:al|als|ed|ment|ments)?|transfers?|rollovers?)\b/],
  ["dates", /\b(regist\w+|lottery|entr(?:y|ies)|appl(?:y|ications?)|opens?|closes?|clos(?:ed|ing)|deadline|sold out|wait ?list|check-?in|pick-? ?up|briefing|meeting|start(?:s|ing)?|qualif\w+|service hours|volunteer|trail ?work|race day|cancel+ed|postponed|withdraw\w*)\b/],
];
// Lines that change by themselves: counters, stamps, copyright, other people's names and shares.
const NOISE = /\b\d+ (?:days?|hrs?|hours?|mins?|minutes?|secs?|seconds?)(?:,? \d+ \w+)* (?:left|to go|remaining|until|ago)\b|\b\d+ (?:spots?|places?|slots?|entries) (?:left|remaining|available)\b|\b\d+ (?:registered|participants?|entrants|followers|likes|views|comments)\b|\b(?:last )?updated\b|\bposted\b|copyright|\(c\)|\u00a9|all rights reserved|\bcookies?\b|privacy policy/i;

const hash = (s) => { let h = 0xcbf29ce484222325n; for (const b of new TextEncoder().encode(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h.toString(16).padStart(16, "0"); };

/** The rule lines of a page: [{ kind, key }]. A key holds numbers and words from the lists above, never other words of the page. */
export function rules(html) {
  const all = lines(html), out = new Map();
  all.forEach((line, i) => {
    if (line.length > 3000 || NOISE.test(line)) return;
    // Paragraphs are cut into sentences, so that a change in one shows as one.
    for (const part of line.length > 90 ? line.split(/(?<=[a-z0-9)][.!?])(?<!\b[ap]\.m\.) (?=[A-Z"(])/) : [line]) {
      const f = facts(part); let low = part.toLowerCase(), kind = GEAR.test(low) ? "gear" : KIND.find(([, re]) => re.test(low))?.[0];
      // "Cutoff" and "34 hours" in two boxes: the value takes the line above as its label.
      if (!kind && f.length && part.length < 60 && all[i - 1]?.length < 60) { low = `${all[i - 1].toLowerCase()} ${low}`; kind = KIND.find(([, re]) => re.test(low))?.[0]; }
      if (!kind && f.some((x) => x.startsWith("d:"))) kind = "dates";
      if (!kind) continue;
      const words = low.match(/[a-z][a-z'-]*/g) || [], turn = TURN.filter((w) => words.includes(w));
      if (/sold out/.test(low)) turn.push("sold out");
      if (!f.length && !turn.length && kind !== "gear") continue; // a menu word such as "Registration"
      if (kind === "gear" && !f.length && !turn.length && words.length < 2) continue;
      // Gear has no numbers to compare, so its words count, in any order. The hash hides the race's text.
      const key = [kind, ...f, ...turn, ...(kind === "gear" ? [low.match(GEAR)[1].replace(" ", "-"), `#${hash([...new Set(words)].sort().join(" ")).slice(0, 10)}`] : [])].join(" ");
      if (!out.has(key)) out.set(key, { kind, key });
    }
  });
  return [...out.values()];
}

// Fund-raising totals and prize money grow by themselves. No entry fee on our list is this high.
const TOTAL = 2000;
const counts = (key) => !(key.match(/\$[\d.]+/g) ?? []).some((x) => Number(x.slice(1)) >= TOTAL);
/** A key with a number, or about gear. The others ("fees no refunds") hold only rule words, and a reworded sentence can change them. */
export const firm = (key) => /^gear |[\d$]/.test(key);

/** What changed between the saved keys and a new reading. Moved or reworded lines with the same facts are no change. */
export function compare(oldKeys, now) {
  const before = new Set(oldKeys), after = new Set(now.map((r) => r.key));
  return { added: now.filter((r) => counts(r.key) && !before.has(r.key)), removed: [...before].filter((k) => counts(k) && !after.has(k)) };
}
