// The next step on the 100-mile lists (job 1516, Dec 30 2026): people read them for minutes and had nowhere to go but the sign-up site and a plan for a first 50K.
// twoWeeks: a link in every row to that race's own free two weeks. racePicker: choose a race, land on its weeks. priceBox: the entry prices that go up in the next 14 days.
// Counted by the words of the link and the button, "Your first 2 weeks, free" and "Show my two weeks". UNDO: revert the pull request; nothing else reads this file.
import { DAY, isOver } from "./entrystatus.mjs";
import { STEPS } from "./pricesteps.mjs";
import { planRace, planSells, offerOn } from "./planoffer.mjs";

/** Does this race's guide have the section with the two weeks (planSection), and is there still time for a plan at all? */
export const hasWeeks = (r, offers) => { if (!offerOn(offers) || !r.edition_date || isOver(r)) return false; const p = planRace(r); return !!p.distance && planSells(p); };

export const twoWeeks = (r, { BASE, esc, offers }) => hasWeeks(r, offers) ? `<br><a href="${BASE}/${esc(r.slug)}/#plan" style="display:inline-block;padding:9px 0">Your first 2 weeks, free</a>` : "";

/** Takes the place of the first 50K box, which stays as a link. "" when no race can be picked: the page then keeps its old box. */
export function racePicker(races, { BASE, esc, shortName, offers, plan50k }) {
  const list = races.filter((r) => hasWeeks(r, offers)).map((r) => [r.slug, shortName(r)]).sort((a, b) => a[1].localeCompare(b[1]));
  if (!list.length) return "";
  return `<div class="planbox noprint" id="race-picker"><h2>Which 100 are you thinking about?</h2>
<p>Pick it and see the first two weeks of your own training plan for that race, with real dates. Free, no email.</p>
<form id="rp-form" autocomplete="off"><label style="flex:1 1 220px;min-width:0">Race<select id="rp-race" required style="width:100%"><option value="">Choose a race</option>${list.map(([s, n]) => `<option value="${esc(s)}">${esc(n)}</option>`).join("")}</select></label>
<label>Miles a week now<input id="rp-miles" type="text" inputmode="numeric" maxlength="3" size="5"></label>
<button class="btn" type="submit">Show my two weeks</button></form>
<noscript><p class="note">The picker needs JavaScript. Every race guide has the same two weeks under "Can you train for that time?"</p></noscript>
<p class="note">Never run an ultra? <a href="${esc(plan50k)}">Start with the free 12-week plan for a first 50K</a>.</p></div>
<script>document.getElementById("rp-form").addEventListener("submit",function(e){e.preventDefault();var s=document.getElementById("rp-race").value,m=document.getElementById("rp-miles").value.trim();if(s)location.href="${BASE}/"+s+"/"+(/^\\d{1,3}$/.test(m)?"?miles="+m:"")+"#plan"});</script>`;
}

// Two sources of these races name different days for the same rise, so no day is promised here. The row on the page tells both.
const DISAGREE = ["mohican-100", "loopy-looper-100-mile"];
const MONTHS = "January February March April May June July August September October November December".split(" ");
const day = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const named = (text, iso) => { const m = MONTHS[Number(iso.slice(5, 7)) - 1], d = Number(iso.slice(8)); return new RegExp(`\\b(?:${m}|${m.slice(0, 3)}) ${d}\\b`).test(text); };
const dollars = (text) => { const m = /\$(\d+(?:,\d{3})*(?:\.\d\d)?)/.exec(text); return m && { text: m[0], n: Number(m[1].replace(/,/g, "")) }; };
/** Prices of these races that end within `days` days: [{ r, last, now, next }], read from the steps the guides follow (pricesteps.mjs). Refund steps are left out. A step counts only while its old text
 * is still in the race, names its day (the last day, or "before" the first new one) and has a lower price than the new text. */
export function risingPrices(races, today = DAY, days = 14, steps = STEPS) {
  const out = [];
  for (const { from, races: by } of steps) {
    const last = day(from, -1); if (last < today || last > day(today, days)) continue;
    for (const r of races) {
      if (DISAGREE.includes(r.slug) || out.some((x) => x.r === r)) continue;
      for (const [place, was, now] of by[r.slug] || []) {
        const text = place === "facts.registration.note" ? r.facts?.registration?.note : place === "facts.entry" ? r.facts?.entry : "", a = dollars(was), b = dollars(now);
        if (!a || !b || !(b.n > a.n) || /refund/i.test(was) || !String(text || "").includes(was) || !(named(was, last) || (/\b(before|from|on)\b/.test(was) && named(was, from)))) continue;
        out.push({ r, last, now: a.text, next: b.text }); break;
      }
    }
  }
  return out;
}
/** One line per day, plain text: the races stand right below with their links. The page can be a day old when somebody reads it, so a line also takes itself away after its last day (US west coast), and the box with the last line. */
export function priceBox(races, { esc, fmtDate, shortName }, today = DAY) {
  const list = risingPrices(races, today), days = [...new Set(list.map((x) => x.last))].sort(); if (!list.length) return "";
  return `<div class="card noprint" id="price-rises" style="margin:14px 0;padding:14px"><h3 style="margin:0">Cheaper if you enter soon</h3>
${days.map((d) => `<p data-last="${d}" style="margin:6px 0 0;font-size:15px;line-height:1.45"><b>Until ${esc(fmtDate(d).replace(/, \d{4}$/, ""))}:</b> ${list.filter((x) => x.last === d).map((x) => `${esc(shortName(x.r))} ${esc(x.now)}, then ${esc(x.next)}`).join(" · ")}</p>`).join("\n")}
<p class="note" style="margin:10px 0 0">100-mile entry prices as each race lists them. The sign-up site may add a fee.</p></div>
<script>(function(){var b=document.getElementById("price-rises"),t=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());b.querySelectorAll("[data-last]").forEach(function(p){if(p.dataset.last<t)p.remove()});if(!b.querySelector("[data-last]"))b.remove()})();</script>`;
}
