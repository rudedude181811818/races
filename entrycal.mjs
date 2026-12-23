// "Add to calendar" for races whose 2027 entry has not opened (job 770): one .ics file per race for the moment entry opens,
// plus the same event as a Google Calendar link. Everything comes from facts.registration; nothing is guessed:
// a clock time is used only when the note gives it, with its time zone, right after the opening date. Without a zone
// ("12:00 PM on UltraSignup") or with two times the event is an all-day one on the opening date and the note says the rest.
import { entryStatus, dayOf, buildTime, DAY } from "./entrystatus.mjs";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ZONES = { E: "America/New_York", C: "America/Chicago", M: "America/Denver", P: "America/Los_Angeles" };

export const entrySoon = (r, day = DAY) => { const s = entryStatus(r, day); return s.key === "not_open" && !!s.opens && s.opens > day; };
/** Will someone who signs up on this page still get the entry reminder? races-regmail sends it once a day at 15:10 UTC, last on the day before entry opens.
 *  Six hours to spare, because a built page stays up until the next build (every 3 hours, sometimes late). */
export const reminderComing = (r, now = buildTime) => entrySoon(r, dayOf(now)) && Date.parse(now) + 6 * 36e5 <= Date.parse(`${entryStatus(r, dayOf(now)).opens}T15:10:00Z`) - 864e5;

/** The opening time in the note, as {h, m, zone}, or null. */
export function openTime(reg, state) {
  const note = String(reg?.note || ""), [, mo, d] = reg.opens.split("-").map(Number);
  const first = note.match(/\b\d{1,2}(?::\d{2})?\s?[ap]\.?m\b\.?/i);
  if (!first) return null;
  const day = new RegExp(`\\b${MON[mo - 1]}[a-z]*\\.? ${d}(?:, \\d{4})?,? ?(?:at |\\()?$`, "i");
  if (!day.test(note.slice(0, first.index))) return null; // the first time in the note must follow the opening date itself
  const z = note.slice(first.index + first[0].length).match(/^ ?([ECMP])[SD]?T\b/);
  if (!z) return null;
  const [, hh, mm, ap] = first[0].match(/(\d{1,2})(?::(\d{2}))?\s?([ap])/i);
  return { h: (Number(hh) % 12) + (/p/i.test(ap) ? 12 : 0), m: Number(mm || 0), zone: z[1] === "M" && state === "AZ" ? "America/Phoenix" : ZONES[z[1]] };
}

/** That local time as a UTC Date (daylight saving included). */
export function toUtc(iso, t) {
  const guess = Date.parse(`${iso}T${String(t.h).padStart(2, "0")}:${String(t.m).padStart(2, "0")}:00Z`);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: t.zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
  return new Date(guess + (guess - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute)));
}

const next = (iso) => new Date(Date.parse(`${iso}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
const clean = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const fold = (l) => { const out = []; let cur = ""; for (const ch of l) { if (Buffer.byteLength(cur + ch) > 73) { out.push(cur); cur = " "; } cur += ch; } out.push(cur); return out.join("\r\n"); };
const z = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");

export function entryEvent(r, name, origin, base) {
  const reg = r.facts.registration, t = openTime(reg, r.state);
  const start = t ? toUtc(reg.opens, t) : null, end = start && new Date(start.getTime() + 30 * 6e4);
  const what = reg.type === "lottery" ? "lottery opens" : "entry opens";
  const guide = `${origin}${base}/${r.slug}/`, src = reg.source_url || r.website || guide;
  const text = `${reg.note || ""}\n\nSource: ${src}${reg.checked ? ` (checked ${reg.checked})` : ""}\nRace guide: ${guide}\nDates can change. The race's own page always wins.`;
  const day = (iso) => iso.replace(/-/g, "");
  return { title: `${name}: ${what}`, start, end, allDay: !t, text, src, day: day(reg.opens), dayEnd: day(next(reg.opens)), uid: `entry-${r.slug}-2027@100milesupply.com` };
}

export function ics(ev, stamp) {
  const alarm = (trig) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${clean(ev.title)}`, `TRIGGER:${trig}`, "END:VALARM"];
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//100 Mile Supply//Entry dates//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${ev.uid}`, `DTSTAMP:${stamp.replace(/[-:]|\.\d+/g, "")}`,
    ...(ev.allDay ? [`DTSTART;VALUE=DATE:${ev.day}`, `DTEND;VALUE=DATE:${ev.dayEnd}`] : [`DTSTART:${z(ev.start)}`, `DTEND:${z(ev.end)}`]),
    `SUMMARY:${clean(ev.title)}`, `DESCRIPTION:${clean(ev.text)}`, `URL:${ev.src}`, "TRANSP:TRANSPARENT",
    ...alarm(ev.allDay ? "-PT12H" : "-P1D"), ...(ev.allDay ? [] : alarm("-PT15M")), "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
}

export const googleLink = (ev) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: ev.title, dates: ev.allDay ? `${ev.day}/${ev.dayEnd}` : `${z(ev.start)}/${z(ev.end)}`, details: ev.text })}`;
