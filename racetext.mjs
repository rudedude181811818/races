// Text rules for words that come from research notes: field names and notes-to-self must never reach a page.
const WORDS = {
  official_name: "name", official_website: "official site", edition_date: "race date", date_status: "date status", date_note: "date details", date_estimated: "expected date",
  start_time: "start time", time_limit_hours: "time limit", distance_mi: "distance", distance_label: "distance", other_distances: "other distances",
  elevation_gain_ft: "elevation gain", elevation_loss_ft: "elevation loss", high_point_ft: "high point", low_point_ft: "low point", course_type: "course type",
  aid_stations: "aid stations", aid_list_note: "aid station list", field_size: "field size", finish_rate_pct: "finish rate", mandatory_gear: "required gear",
};
// Not a field name when it is part of a web address, an email address, an @handle, a #tag or a file name.
const FIELD = /(?<![\w/.=&?@#-])[a-z]+(?:_[a-z]+)+_?(?![\w/=@-]|\.(?:com|org|net|run|us|co|pdf|html?|php|aspx?|docx?|xlsx?|jpe?g|png)\b)/g;
const plainField = (k) => WORDS[k] || k.replace(/_(ft|mi|pct|hours)$/, "").replace(/_+/g, " ").trim();

// A researcher (or a model) talking to itself or to whoever asked, instead of to a runner.
const SELF = [
  /\bI (?:did not|didn['’]t|could not|couldn['’]t|was not able|was unable|cannot|can['’]t|have not|haven['’]t|only) (?:able to )?(?:find|found|confirm|verify|see|locate|access|open|reach|check)\b/i,
  /\bI (?:found|searched|assumed|estimated|inferred|left)\b/i,
  // "the notes say" and "the instructions ask" are kept: races write notes and instructions for runners too.
  /\b(?:your (?:notes?|instructions?)|(?:your|the) (?:prompt|hint|brief)) (?:said|says?|asks?|asked|states?|stated|mentions?|mentioned|gave)\b/i,
  /\b(?:as an AI|language model|system prompt|you (?:asked|provided) me|the user (?:asked|said|wants))\b/i,
  /\bnot in any source\b|\bleft (?:null|as \[\])|\b(?:\w+_\w+|fields?|lists?|values?) (?:(?:is|are|was|were) )?left (?:empty|blank)\b|\bset to null\b|\bnot (?:from a source page|taken from a web)|\bno fetched page\b/i,
];
export const isSelfTalk = (s) => SELF.some((re) => re.test(String(s ?? "")));
export const hasFieldName = (s) => (String(s ?? "").match(FIELD) || []).length > 0;

/** Research text for the page: sentences where the researcher talks to itself are dropped, field names become plain words. */
export function cleanNote(s) {
  if (typeof s !== "string" || (!isSelfTalk(s) && !hasFieldName(s))) return s;
  const parts = s.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?](?!\s|$)[^.!?]*)*[.!?]*\s*/g) || [s];
  return parts.filter((p) => !isSelfTalk(p)).join("").replace(FIELD, plainField).trim();
}

/** The words next to a source link ("race date, start time"), cut at a word. Empty when the note was not written for readers. */
export function sourceNote(fields, max = 80) {
  let s = String(fields ?? "").replace(/\s+/g, " ").trim();
  if (!s || isSelfTalk(s)) return "";
  s = s.replace(FIELD, plainField).replace(/\blat\s*(?:,|\/|and)\s*lon\b/g, "start location");
  if (s.length > max) s = `${s.slice(0, max + 1).replace(/\s+\S*$/, "").replace(/\s*\([^)]*$/, "").replace(/[\s,;:(—-]+$/, "")}…`;
  return s === "…" ? "" : s;
}

const NO_FULL_LIST = "We could not confirm the race's full aid station list. Check the official participant guide.";
/** One race from the export with its research text cleaned. A partial aid list keeps a note, so it is never shown as complete. */
export function cleanRace(r) {
  const f = { ...r.facts };
  for (const k of ["date_note", "aid_list_note", "entry", "terrain", "mandatory_gear"]) if (typeof f[k] === "string") f[k] = cleanNote(f[k]);
  if (r.facts.aid_list_note && !f.aid_list_note) f.aid_list_note = NO_FULL_LIST;
  if (f.registration && typeof f.registration === "object") f.registration = { ...f.registration, note: cleanNote(f.registration.note) };
  if (f.gear && typeof f.gear === "object") f.gear = { ...f.gear, none_note: cleanNote(f.gear.none_note), extra_note: cleanNote(f.gear.extra_note) };
  return { ...r, facts: f };
}
