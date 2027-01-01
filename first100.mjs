// "Best first 100-mile races" hub: ranks every published 100-miler by how beginner-friendly it is, using only fact-checked
// fields from races.facts (time limit, climbing, course format, aid spacing, altitude, entry rules). No AI text, no invented facts:
// every number and every "why" line on the page comes straight from the data, and the scoring rules are shown on the page.
import { gelAsk } from "./gelask.mjs";
import { racePicker } from "./liststep.mjs";
import { regType, isLottery, entryLabel, entryStatus, isOver, aheadFirst } from "./entrystatus.mjs";

const FORMAT = {
  "multi-loop": { pts: 2, label: "Loops", why: "Loop course: you pass the same aid stations and your drop bag every lap" },
  "out-and-back": { pts: 1, label: "Out and back", why: "Out-and-back: the second half is trail you have already seen" },
};
// Some entries can't be a first 100 at all: the race only takes runners with a finish in its qualifying races, or invites them.
const NOT_FOR_FIRST = /^invitational|must first have a finish in one of/i;
const QUALIFIER = /qualifier for the 100|qualifier is required|you need an?\b(?! \w+ account)|entrants need|must have finished|must show proof|must first have|qualifying requirement|qualifying race finish|must qualify|must complete a qualifying|requires a completed/i;

const r1 = (n) => Math.round(n * 10) / 10;

/** Price and entry in one or two whole sentences for the cards (firstpick.mjs, tool-firstpick.js), from the race's own checked entry note. "" when there is none. */
export function entryNote(r, max = 170) {
  const s = entryStatus(r), note = String(r.facts?.registration?.note || "").trim();
  if (/^(full|closed|done)$/.test(s.key)) return "";
  if (s.moved) return s.long; // the note was written before that day
  let out = "";
  for (const p of note.split(/(?<=[.!?])\s+(?=[A-Z0-9$])/)) { if ((out + " " + p).trim().length > (out ? max : 230)) break; out = (out + " " + p).trim(); }
  return out;
}

// Scores every published 100-miler for a first attempt; also used by the post-lottery page (open100.mjs).
export function rankFirst100(races, aidRows) {
  const pool = races.filter((r) => { const mi = Number(r.facts?.distance_mi || r.distance_mi || 0); return mi >= 95 && mi <= 110; });

  const scored = pool.map((r) => {
    const f = r.facts || {}, dist = Number(f.distance_mi || r.distance_mi);
    const gain = Number(f.elevation_gain_ft) || null, gpm = gain ? Math.round(gain / dist) : null;
    const tl = Number(f.time_limit_hours) || null, hp = Number(f.high_point_ft) || null;
    const entry = String(f.entry || ""), type = regType(r);
    const qualifier = f.registration?.type === "qualifier" || QUALIFIER.test(entry);
    // Longest gap between aid stations, only when the published list is complete enough to trust
    // (no "partial list" note, 8+ stations, runs to within 15 mi of the finish, and no gap over 15 mi from a half-listed out-and-back).
    const listed = (f.aid_stations || []).filter((a) => typeof a.mile === "number" && a.mile > 0);
    let gap = null;
    if (!f.aid_list_note && listed.length >= 8 && Math.max(...listed.map((a) => a.mile)) >= dist - 15) {
      const g = Math.max(...aidRows(r).map((a) => a.dry));
      if (g <= 15) gap = r1(g);
    }
    const pts = [], pros = [], cons = [];
    if (gpm != null) {
      const p = gpm < 40 ? 3 : gpm < 90 ? 2 : gpm < 140 ? 1 : gpm < 200 ? 0 : -1;
      pts.push(p);
      if (p >= 2) pros.push(`Only ${gpm} ft of climbing per mile (${gain.toLocaleString("en-US")} ft total)`);
      if (p <= 0) cons.push(`${gpm} ft of climbing per mile (${gain.toLocaleString("en-US")} ft total)`);
    }
    if (tl) {
      const p = tl >= 36 ? 2 : tl >= 32 ? 1 : tl >= 30 ? 0 : -1;
      pts.push(p);
      if (p >= 1) pros.push(`Generous ${r1(tl)}-hour time limit`);
      if (p < 0) cons.push(`Tight ${r1(tl)}-hour time limit`);
    }
    const fm = FORMAT[f.course_type];
    if (fm) { pts.push(fm.pts); pros.push(fm.why); }
    if (gap != null) {
      const p = gap <= 7 ? 1 : gap <= 10 ? 0.5 : gap > 12 ? -0.5 : 0;
      pts.push(p);
      if (p >= 0.5) pros.push(`Aid every ${gap} miles or less`);
      if (p < 0) cons.push(`One ${gap}-mile stretch between aid stations`);
    }
    if (hp && hp >= 10000) { pts.push(-2); cons.push(`High altitude: the course tops out at ${hp.toLocaleString("en-US")} ft`); }
    else if (hp && hp >= 8000) { pts.push(-1); cons.push(`Runs up to ${hp.toLocaleString("en-US")} ft above sea level`); }
    else if (hp && hp < 3000) pros.push(`Low elevation (high point ${hp.toLocaleString("en-US")} ft)`);
    if (isLottery(r)) { pts.push(-1); cons.push("Lottery entry: you may not get in"); }
    else if (type !== "full" && type !== "closed") pros.push(type === "open" ? "Open registration, no lottery" : "First-come entry, no lottery");
    if (qualifier) { pts.push(-0.5); cons.push("Needs a qualifying race finish to enter (details in the guide)"); }
    if (type === "full") cons.push("2027 is full (waitlist)");
    if (type === "closed") cons.push("2027 entry is closed");
    const score = r1(pts.reduce((a, b) => a + b, 0));
    return { r, f, dist, gain, gpm, tl, hp, gap, type, qualifier, score, pros, cons, blocked: NOT_FOR_FIRST.test(entry), known: pts.length };
  });

  const ranked = scored.filter((s) => !s.blocked).sort((a, b) => aheadFirst(a.r, b.r) || b.score - a.score || (a.gpm ?? 999) - (b.gpm ?? 999) || (b.tl || 0) - (a.tl || 0));
  const blocked = scored.filter((s) => s.blocked);
  return { pool, scored, ranked, blocked };
}

export function first100Page(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page, aidRows, crewHubUrl } = h;
  const { pool, scored, ranked, blocked } = rankFirst100(races, aidRows);
  const tier = (s) => s.score >= 5 ? "Great first 100" : s.score >= 2.5 ? "Good with the right training" : "Better as a second 100";
  const top = ranked.slice(0, 10);

  const entryCell = (s) => {
    const base = entryLabel(s.r);
    return base + (s.qualifier ? " · qualifier" : "");
  };
  const fmt = (s) => s.f.course_type ? (FORMAT[s.f.course_type]?.label || s.f.course_type.replace(/-/g, " ").replace(/^./, (x) => x.toUpperCase())) : "—";
  const date = (r) => r.edition_date ? (r.date_estimated ? `~${fmtDate(r.edition_date)}` : fmtDate(r.edition_date)) : "Date TBA";

  const card = (s, i) => `<div class="card f100"><div class="pill">#${i + 1} · ${esc(tier(s))}</div>
<h3 style="margin-top:8px"><a href="${BASE}/${esc(s.r.slug)}/">${esc(shortName(s.r))}</a></h3>
<small class="note">${esc(date(s.r))} · ${esc([s.r.city, s.r.state].filter(Boolean).join(", "))}</small>
<ul>${s.pros.slice(0, 4).map((p) => `<li class="ok-li">${esc(p)}</li>`).join("")}${s.cons.slice(0, 3).map((c) => `<li class="warn-li">${esc(c)}</li>`).join("")}</ul>
<a href="${BASE}/${esc(s.r.slug)}/">Course, cutoffs and pace chart →</a></div>`;

  const row = (s, i) => `<tr><td class="n">${i + 1}</td><td><a href="${BASE}/${esc(s.r.slug)}/"><b>${esc(shortName(s.r))}</b></a><br><small>${esc(date(s.r))} · ${esc(s.r.state || "")}</small></td>
<td class="n">${s.tl ? `${r1(s.tl)} h` : "—"}</td><td class="n">${s.gpm != null ? `${s.gpm} ft` : "—"}</td><td>${esc(fmt(s))}</td><td class="n">${s.gap != null ? `${s.gap} mi` : "—"}</td><td class="n">${s.hp ? `${s.hp.toLocaleString("en-US")} ft` : "—"}</td><td${entryNote(s.r) ? ` data-n="${esc(entryNote(s.r))}"` : ""}>${esc(entryCell(s))}</td><td class="n"><b>${s.score}</b></td></tr>`;

  const n = pool.length;
  const limits = scored.filter((s) => s.tl).map((s) => s.tl);
  const limitCounts = limits.reduce((m, t) => m.set(t, (m.get(t) || 0) + 1), new Map());
  const commonLimit = [...limitCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const openNoLottery = ranked.filter((s) => s.type === "open" && !s.qualifier).slice(0, 5);
  const qualCount = scored.filter((s) => s.qualifier).length;
  const flattest = [...scored].filter((s) => s.gpm != null).sort((a, b) => a.gpm - b.gpm).slice(0, 3);
  const names = (list) => list.map((s) => shortName(s.r)).join(", ").replace(/, ([^,]*)$/, " and $1");

  const faq = [
    { q: "What is the easiest 100-mile race in the US?", a: `No 100 is easy, but of the ${n} US 100-mile races we cover, the friendliest for a first attempt by our scoring${ranked.some((s) => isOver(s.r)) ? ", of those still ahead," : ""} are ${names(ranked.slice(0, 3))}. ${shortName(ranked[0].r)} scores best: ${ranked[0].pros.slice(0, 2).join("; ").toLowerCase()}.` },
    { q: "Which 100-mile races are the flattest?", a: `By climbing per mile: ${flattest.map((s) => `${shortName(s.r)} (${s.gpm} ft per mile)`).join(", ")}. Flat courses are still hard: you run more of the distance and use the same muscles all day.` },
    ...(openNoLottery.length ? [{ q: "Which first 100-milers can I still sign up for without a lottery?", a: `Open now with no lottery and no qualifier, from our list: ${names(openNoLottery)}. Each guide links to the official registration page.` }] : []),
    ...(commonLimit ? [{ q: "How long do you get to finish a 100-mile race?", a: `Across the ${limits.length} races here, time limits run from ${Math.min(...limits)} to ${Math.max(...limits)} hours. The most common is ${commonLimit[0]} hours (${commonLimit[1]} races). A longer limit gives you more room to walk the climbs and rest at aid stations.` }] : []),
    { q: "Do I need a qualifier for my first 100-mile race?", a: `${qualCount} of the ${n} races we cover ask for a qualifying finish (often a 50-mile or 100K race) when you sign up. The rest take anyone who registers. Each guide's entry section has the exact rule.` },
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) };
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: "Best first 100-mile races in the US", itemListElement: ranked.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${s.r.slug}/`, name: shortName(s.r) })) };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` },
    { "@type": "ListItem", position: 2, name: "Best first 100-mile races", item: `${ORIGIN}${BASE}/first-100-mile-races/` }] };
  const year = (buildTime.slice(0, 4) === "2026" ? 2027 : Number(buildTime.slice(0, 4)));

  const body = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · 100 milers</div>
<h1>Best first 100-mile races in the US for ${year}</h1>
<p class="sub">We scored all ${n} US 100-mile races in our guides by how kind they are to a first-timer: time limit, climbing per mile, course format, aid station spacing, altitude and how hard it is to get in. Every number comes from the race's published information. Updated ${esc(fmtDate(buildTime.slice(0, 10)))}.</p>
<div class="capture noprint"><p><b>Picking your first 100?</b> Get an email when we add races and when registration news changes for the races we cover. Free.</p>${signupBox("", "Send me race updates", "hub:first100:top")}</div></section>

<h2>The top 10 for a first 100</h2>
<div class="cards">${top.map(card).join("")}</div>

<h2 id="all">All ${ranked.length} races, ranked</h2>
<p class="note">Climb = elevation gain per mile. Longest aid gap is shown only when the race publishes a full aid station list. Tap a race for its course, cutoffs and free pace calculator.${ranked.some((s) => isOver(s.r)) ? " Races already run this season are at the end." : ""}</p>
<div class="scroll"><table class="f100t"><thead><tr><th class="n">#</th><th>Race</th><th class="n">Limit</th><th class="n">Climb/mi</th><th>Format</th><th class="n">Longest aid gap</th><th class="n">High point</th><th>${year} entry</th><th class="n">Score</th></tr></thead><tbody>
${ranked.map(row).join("\n")}
</tbody></table></div>
${blocked.length ? `<h3 style="margin-top:22px">Not open to first-timers</h3><p class="note">${blocked.map((s) => `<a href="${BASE}/${esc(s.r.slug)}/">${esc(shortName(s.r))}</a>`).join(", ")}: entry is by invitation or needs a finish in the race's own qualifying races, so they are left out of the ranking.</p>` : ""}

${crewHubUrl ? `<p class="note noprint"><b>Bringing a crew or a pacer?</b> Most first-timers do. <a href="${crewHubUrl}">Make a free crew sheet</a> with your arrival time at each aid station for your goal, a printable page and a link your crew can update on race day.</p>` : ""}

${gelAsk("first-100-races", { version: buildTime.slice(0, 10) })}

<h2>How we score</h2>
<div class="cards">
<div class="card"><h3>Climbing per mile</h3><p>Under 40 ft: +3. Under 90 ft: +2. Under 140 ft: +1. Under 200 ft: 0. More: −1.</p></div>
<div class="card"><h3>Time limit</h3><p>36 hours or more: +2. 32 to 35: +1. 30 to 31: 0. Under 30: −1.</p></div>
<div class="card"><h3>Course format</h3><p>Loops: +2 (same aid and drop bag every lap, easy for crew). Out and back: +1. Point to point and single big loops: 0.</p></div>
<div class="card"><h3>Aid spacing</h3><p>Longest gap 7 miles or less: +1. Up to 10: +0.5. Over 12: −0.5. Not scored when the race doesn't publish a full list.</p></div>
<div class="card"><h3>Altitude</h3><p>High point over 10,000 ft: −2. Over 8,000 ft: −1. Thin air slows almost everyone who doesn't live high.</p></div>
<div class="card"><h3>Getting in</h3><p>Lottery: −1. Qualifying finish required: −0.5. A sold-out ${year} race keeps its score; its waitlist is noted.</p></div>
</div>
<p class="note">Scores only use facts the race has published. A missing fact scores 0, so check the guide. Rankings update automatically when a race changes its details.</p>

<h2>Questions</h2>
${faq.map((q) => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join("\n")}

<div class="card capture noprint" style="margin-top:20px"><p><b>Found your race?</b> Every guide has a free pace calculator with your buffer on each cutoff. Leave your email for registration reminders and new guides.</p>${signupBox("", "Send me race updates", "hub:first100:end")}</div>
<p class="noprint" style="margin-top:14px"><a href="${BASE}/100-mile-races-still-open-2027/">100-mile races still open for 2027</a> · <a href="${BASE}/registration-2027/">2027 registration and lottery dates</a> · <a href="${BASE}/distance/100-mile/">All 100-mile guides</a> · <a href="${BASE}/1000-miles-in-a-year/">1,000 miles in 2027: weekly plan and tracker</a></p>
<style>.f100 ul{padding-left:18px;margin:10px 0 12px;font-size:14px}.f100 li{margin:3px 0}.f100 .ok-li::marker{color:var(--accent)}.f100 .warn-li{color:#f5d08a}.f100 .warn-li::marker{color:#f5b041}.f100t td{white-space:nowrap}.f100t td:nth-child(2){white-space:normal;min-width:170px}</style>
<script src="${BASE}/assets/race.js?v=${buildTime.slice(0, 10)}" defer></script>`;

  const picker = h.offers ? racePicker(ranked.map((s) => s.r), h) : "";
  return page({
    title: `Best First 100-Mile Races in the US (${year}) | 100 Mile Supply`,
    description: `${n} US 100-mile races ranked for first-timers by time limit, climbing per mile, loops, aid spacing, altitude and entry rules. All from official race data.`,
    path: `${BASE}/first-100-mile-races/`, body: body + picker, plan: !picker, jsonld: [faqLd, listLd, crumbs],
  });
}
