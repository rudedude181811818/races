// Text rules for words that come from research notes: field names and notes-to-self must never reach a page.
const WORDS = {
  official_name: "name", official_website: "official site", edition_date: "race date", date_status: "date status", date_note: "date details", date_estimated: "expected date",
  start_time: "start time", time_limit_hours: "time limit", distance_mi: "distance", distance_label: "distance", other_distances: "other distances",
  elevation_gain_ft: "elevation gain", elevation_loss_ft: "elevation loss", high_point_ft: "high point", low_point_ft: "low point", course_type: "course type",
  aid_stations: "aid stations", aid_list_note: "aid station list", field_size: "field size", finish_rate_pct: "finish rate", mandatory_gear: "required gear",
};
// Not a field name when it is part of a web address, an email address, an @handle, a #tag or a file name.
const FIELD = /(?<![\w/.=&?@#-])[a-z]+(?:_[a-z]+)+_?(?![\w/=@-]|\.(?:com|org|net|run|us|co|pdf|html?|php|aspx?|docx?|xlsx?|jpe?g|png)\b)/g;
// A name with an underscore that belongs to the race: a discount code, a social media name, a file. Changing it would break it.
const THEIRS = /(?:\b(?:codes?|coupons?|promo|password|username|user|handle|hashtag|account|profile|page|group|channel|file|named|called|follow|instagram|insta|ig|facebook|fb|twitter|tiktok|strava|youtube|discord|telegram|venmo)\b[\s:"'“‘(]*(?:(?:is|at|on|us|the|named|called|as)[\s:"'“‘(]+)*)$/i;
const plainField = (k) => WORDS[k] || k.replace(/_(ft|mi|pct|hours)$/, "").replace(/_+/g, " ").trim();

// A researcher (or a model) talking to itself or to whoever asked, instead of to a runner.
const SELF = [
  /\bI (?:did not|didn['’]t|could not|couldn['’]t|was not able to|was unable to|cannot|can['’]t|have not|haven['’]t|only) (?:been able to )?(?:find|found|confirm|verify|see|locate|access|open|reach|check)\b/i,
  /\bI (?:found|searched|assumed|estimated|inferred|left)\b/i,
  // "the notes say" and "the instructions ask" are kept: races write notes and instructions for runners too.
  /\b(?:your (?:notes?|instructions?)|(?:your|the) (?:prompt|hint|brief)) (?:said|says?|asks?|asked|states?|stated|mentions?|mentioned|gave)\b/i,
  /\b(?:as an AI|language model|system prompt|you (?:asked|provided) me|the user (?:asked|said|wants))\b/i,
  /\bnot in any source\b|\bleft (?:null|as \[\])|\b\w+_\w+ (?:(?:is|are|was|were) )?left (?:empty|blank)\b|\b(?:fields?|lists?|values?) (?:is|are|was|were) left (?:empty|blank)\b|\bset to null\b|\bnot (?:from a source page|taken from a web)|\bno fetched page\b/i,
];
export const isSelfTalk = (s) => SELF.some((re) => re.test(String(s ?? "")));
export const hasFieldName = (s) => (String(s ?? "").match(FIELD) || []).length > 0;

// "I could not confirm the 2027 cutoff" is a doubt runners need to see: the fact next to it must not read as certain. So it is said by the site instead.
const DOUBT = /\bI (?:did not|didn['’]t|could not|couldn['’]t|was not able to|was unable to|cannot|can['’]t|have not been able to|have not|haven['’]t) (?:able to )?(?:confirm|verify|confirmed|verified)\b/gi;
const weDoubt = (s) => s.replace(DOUBT, (_, i) => (/(?:^|[.!?]\s+)$/.test(s.slice(0, i)) ? "We could not confirm" : "we could not confirm"));

// "St. Mary's", "Dr. Smith" and "vs. the old one" are not the end of a sentence, or half of it would stay behind when the sentence is dropped.
const TITLE = /\b(?:St|Ste|Mt|Ft|Dr|Mr|Mrs|Ms|No|Rd|Hwy|Rte|Rt|vs)\.\s+$/;
function sentences(s) {
  const out = [];
  for (const p of s.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?](?!\s|$)[^.!?]*)*[.!?]*\s*/g) || [s]) {
    const last = out.at(-1), goesOn = last && !/^(?:I|Your|The)\b/.test(p) && (TITLE.test(last) || (/\b(?:[a-z]{1,6}|[a-z]\.[a-z])\.\s+$/.test(last) && /^[a-z\d]/.test(p)));
    if (goesOn) out[out.length - 1] += p; else out.push(p);
  }
  return out;
}

/** Research text for the page: sentences (and asides in brackets) where the researcher talks to itself are dropped, field names become plain words. */
export function cleanNote(s) {
  if (typeof s !== "string" || (!isSelfTalk(s) && !hasFieldName(s))) return s;
  const said = weDoubt(s).replace(/\s*\([^()]*\)/g, (aside) => (isSelfTalk(aside) ? "" : aside));
  return sentences(said).filter((p) => !isSelfTalk(p)).join("").replace(FIELD, (k, i, all) => (!WORDS[k] && (THEIRS.test(all.slice(0, i)) || /^\s+(?:on|via) (?:instagram|facebook|twitter|tiktok|strava|youtube|venmo|x)\b/i.test(all.slice(i + k.length))) ? k : plainField(k))).trim();
}

/** The words next to a source link ("race date, start time"), cut at a word. Empty when the note was not written for readers. */
export function sourceNote(fields, max = 80) {
  let s = String(fields ?? "").replace(/\s+/g, " ").trim();
  if (!s || isSelfTalk(s)) return "";
  s = s.replace(FIELD, plainField).replace(/\blat\s*(?:,|\/|and)\s*lon\b/g, "start location");
  if (s.length > max) s = `${s.slice(0, max + 1).replace(/\s+\S*$/, "").replace(/\s*\([^)]*$/, "").replace(/[\s,;:(—-]+$/, "")}…`;
  return s === "…" ? "" : s;
}

const NO_GEAR_LIST = "We could not confirm a required gear list for this race. Check the official race rules.";
const NO_FULL_LIST = "We could not confirm the race's full aid station list. Check the official participant guide.";
/** One race from the export with its research text cleaned. A partial aid list keeps a note, so it is never shown as complete. */
export function cleanRace(r) {
  const f = { ...r.facts };
  for (const k of ["date_note", "aid_list_note", "entry", "terrain", "mandatory_gear"]) if (typeof f[k] === "string") f[k] = cleanNote(f[k]);
  if (r.facts.aid_list_note && !f.aid_list_note) f.aid_list_note = NO_FULL_LIST;
  if (f.registration && typeof f.registration === "object") f.registration = { ...f.registration, note: cleanNote(f.registration.note) };
  // A dropped "I could not find a gear list" must not turn into the page's default, "this race does not publish a mandatory gear list".
  if (f.gear && typeof f.gear === "object") f.gear = { ...f.gear, none_note: f.gear.none_note && (cleanNote(f.gear.none_note) || NO_GEAR_LIST), extra_note: cleanNote(f.gear.extra_note) };
  return { ...r, facts: f };
}
