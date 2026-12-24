// "Best first 50-mile races" hub: ranks every published 50-miler (and, as the next step up, every 100K) by how kind it is to a
// first-timer, using only fact-checked fields from races.facts (time limit, climbing, course format, aid spacing, altitude, entry rules).
// Same idea as first100.mjs, scaled for the distance: time limits are scored as the average pace they require, so a 12-hour 50-miler
// and a 15-hour 100K are compared fairly. No AI text, no invented facts, and the scoring rules are shown on the page.
import { regType, isLottery, entryLabel, isOver, aheadFirst } from "./entrystatus.mjs";

const FORMAT = {
  "multi-loop": { pts: 2, label: "Loops", why: "Loop course: you pass the same aid stations and your drop bag every lap" },
  "out-and-back": { pts: 1, label: "Out and back", why: "Out-and-back: the second half is trail you have already seen" },
};
const NOT_FOR_FIRST = /^invitational|must first have a finish in one of/i;
// Only wording that says the runner NEEDS a prior finish ("is a qualifier for Leadville" is a perk, not an entry rule).
const QUALIFIER = /must have (finished|completed)|runners must have completed|you must have finished|needs? a (50|qualif)|qualifying (race )?finish (is )?required|must qualify/i;

const r1 = (n) => Math.round(n * 10) / 10;
// Seconds are cut, not rounded, like paceText in search.mjs: the limit is never shown slower than it is, and 12.995 is not "12:60".
export const pace = (min) => { const s = Math.floor(min * 60 + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function score(r, h) {
  const f = r.facts || {}, dist = Number(f.distance_mi || r.distance_mi);
  const gain = Number(f.elevation_gain_ft) || null, gpm = gain ? Math.round(gain / dist) : null;
  const tl = Number(f.time_limit_hours) || null, hp = Number(f.high_point_ft) || null;
  const ppm = tl ? (tl * 60) / dist : null; // minutes per mile needed to beat the time limit
  const entry = String(f.entry || ""), type = regType(r);
  const qualifier = f.registration?.type === "qualifier" || QUALIFIER.test(entry);
  // Longest aid gap, only when the published list looks complete (no "partial list" note, 5+ stations, reaches within 12 mi of the finish).
  const listed = (f.aid_stations || []).filter((a) => typeof a.mile === "number" && a.mile > 0);
  let gap = null;
  if (!f.aid_list_note && listed.length >= 5 && Math.max(...listed.map((a) => a.mile)) >= dist - 12) {
    const g = Math.max(...h.aidRows(r).map((a) => a.dry));
    if (g <= 12) gap = r1(g);
  }
  const pts = [], pros = [], cons = [];
  if (gpm != null) {
    const p = gpm < 40 ? 3 : gpm < 90 ? 2 : gpm < 140 ? 1 : gpm < 200 ? 0 : -1;
    pts.push(p);
    if (p >= 2) pros.push(`Only ${gpm} ft of climbing per mile (${gain.toLocaleString("en-US")} ft total)`);
    if (p <= 0) cons.push(`${gpm} ft of climbing per mile (${gain.toLocaleString("en-US")} ft total)`);
  }
  if (ppm) {
    const p = ppm >= 17.5 ? 2 : ppm >= 15.5 ? 1 : ppm >= 14 ? 0 : -1;
    pts.push(p);
    if (p >= 1) pros.push(`Generous ${r1(tl)}-hour limit: a ${pace(ppm)} per mile average finishes`);
    if (p < 0) cons.push(`Tight ${r1(tl)}-hour limit: you need to average ${pace(ppm)} per mile`);
  }
  const fm = FORMAT[f.course_type];
  if (fm) { pts.push(fm.pts); pros.push(fm.why); }
  if (gap != null) {
    const p = gap <= 6 ? 1 : gap <= 8 ? 0.5 : gap > 10 ? -0.5 : 0;
    pts.push(p);
    if (p >= 0.5) pros.push(`Aid every ${gap} miles or less`);
    if (p < 0) cons.push(`One ${gap}-mile stretch between aid stations`);
  }
  if (hp && hp >= 10000) { pts.push(-2); cons.push(`High altitude: the course tops out at ${hp.toLocaleString("en-US")} ft`); }
  else if (hp && hp >= 8000) { pts.push(-1); cons.push(`Runs up to ${hp.toLocaleString("en-US")} ft above sea level`); }
  else if (hp && hp < 3000) pros.push(`Low elevation (high point ${hp.toLocaleString("en-US")} ft)`);
  if (isLottery(r)) { pts.push(-1); cons.push("Lottery entry: you may not get in"); }
  else if (type !== "full" && type !== "closed") pros.push(type === "open" ? "Open registration, no lottery" : "First-come entry, no lottery");
  if (qualifier) { pts.push(-0.5); cons.push("Needs a prior ultra finish to enter (details in the guide)"); }
  if (type === "full") cons.push("2027 is full (waitlist)");
  if (type === "closed") cons.push("2027 entry is closed");
  return { r, f, dist, gain, gpm, tl, ppm, hp, gap, type, qualifier, score: r1(pts.reduce((a, b) => a + b, 0)), pros, cons, blocked: NOT_FOR_FIRST.test(entry) };
}

const rank = (list) => list.filter((s) => !s.blocked).sort((a, b) => aheadFirst(a.r, b.r) || b.score - a.score || (a.gpm ?? 999) - (b.gpm ?? 999) || (b.ppm || 0) - (a.ppm || 0));

export function first50Page(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page } = h;
  const mi = (r) => Number(r.facts?.distance_mi || r.distance_mi || 0);
  const fifties = races.filter((r) => mi(r) >= 40 && mi(r) < 55).map((r) => score(r, h));
  const hundredKs = races.filter((r) => mi(r) >= 58 && mi(r) <= 70).map((r) => score(r, h));
  const ranked = rank(fifties), rankedK = rank(hundredKs);
  const blocked = [...fifties, ...hundredKs].filter((s) => s.blocked);
  const tier = (s) => s.score >= 4 ? "Great first 50" : s.score >= 1.5 ? "Good with the right training" : "Better as a second 50";
  const top = ranked.slice(0, 8);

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
<td class="n">${r1(s.dist)} mi</td><td class="n">${s.tl ? `${r1(s.tl)} h` : "—"}</td><td class="n">${s.ppm ? `${pace(s.ppm)}/mi` : "—"}</td><td class="n">${s.gpm != null ? `${s.gpm} ft` : "—"}</td><td>${esc(fmt(s))}</td><td class="n">${s.gap != null ? `${s.gap} mi` : "—"}</td><td class="n">${s.hp ? `${s.hp.toLocaleString("en-US")} ft` : "—"}</td><td>${esc(entryCell(s))}</td><td class="n"><b>${s.score}</b></td></tr>`;
  const table = (list) => `<div class="scroll"><table class="f100t"><thead><tr><th class="n">#</th><th>Race</th><th class="n">Distance</th><th class="n">Limit</th><th class="n">Pace to finish</th><th class="n">Climb/mi</th><th>Format</th><th class="n">Longest aid gap</th><th class="n">High point</th><th>${year} entry</th><th class="n">Score</th></tr></thead><tbody>
${list.map(row).join("\n")}
</tbody></table></div>`;

  const year = (buildTime.slice(0, 4) === "2026" ? 2027 : Number(buildTime.slice(0, 4)));
  const n = fifties.length;
  const limits = fifties.filter((s) => s.tl);
  const loosest = [...limits].sort((a, b) => b.ppm - a.ppm).slice(0, 3);
  const flattest = fifties.filter((s) => s.gpm != null).sort((a, b) => a.gpm - b.gpm).slice(0, 3);
  const openNow = ranked.filter((s) => s.type === "open" && !s.qualifier).slice(0, 5);
  const names = (list) => list.map((s) => shortName(s.r)).join(", ").replace(/, ([^,]*)$/, " and $1");
  const tls = limits.map((s) => s.tl);

  const faq = [
    { q: "What is the easiest 50-mile race in the US?", a: `No 50-miler is easy, but of the ${n} US 50-mile races we cover, the friendliest for a first attempt by our scoring${ranked.some((s) => isOver(s.r)) ? ", of those still ahead," : ""} are ${names(ranked.slice(0, 3))}. ${shortName(ranked[0].r)} scores best: ${ranked[0].pros.slice(0, 2).join("; ").toLowerCase()}.` },
    ...(flattest.length ? [{ q: "Which 50-mile races are the flattest?", a: `By climbing per mile, among the races that publish their total climb: ${flattest.map((s) => `${shortName(s.r)} (${s.gpm} ft per mile)`).join(", ")}. Flat races are still hard: you run more of the distance and use the same muscles all day.` }] : []),
    ...(tls.length ? [{ q: "How long do you get to finish a 50-mile race?", a: `Across the ${tls.length} 50-mile races here that publish a limit, you get from ${Math.min(...tls)} to ${Math.max(...tls)} hours. The most forgiving by pace are ${loosest.map((s) => `${shortName(s.r)} (${r1(s.tl)} hours, a ${pace(s.ppm)} per mile average)`).join(", ")}. For scale, a 12-hour limit means averaging ${pace(720 / 50)} per mile for 50 miles, aid station stops included.` }] : []),
    ...(openNow.length ? [{ q: "Which first 50-milers can I sign up for now without a lottery?", a: `Open now with no lottery and no qualifier, from our list: ${names(openNow)}. Each guide links to the official registration page.` }] : []),
    { q: "Do I need to run a 50K before my first 50-mile race?", a: `Most of these races take anyone who signs up: only ${fifties.filter((s) => s.qualifier).length} of the ${n} 50-milers ${fifties.filter((s) => s.qualifier).length === 1 ? "asks" : "ask"} for a prior ultra finish. Running a 50K first is still a good idea: it tests your fueling, feet and gear on a shorter day before you try 50 miles.` },
    ...(rankedK.length ? [{ q: "What is a good 100K after my first 50-miler?", a: `Of the ${rankedK.length} US 100K races we cover, the best scored for a step up are ${names(rankedK.slice(0, 3))}. A 100K is about 12 miles longer than a 50-miler, and the time limits here run from ${Math.min(...rankedK.filter((s) => s.tl).map((s) => s.tl))} to ${Math.max(...rankedK.filter((s) => s.tl).map((s) => s.tl))} hours, so plan for running after dark with a headlamp.` }] : []),
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) };
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: "Best first 50-mile races in the US", itemListElement: ranked.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${s.r.slug}/`, name: shortName(s.r) })) };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` },
    { "@type": "ListItem", position: 2, name: "Best first 50-mile races", item: `${ORIGIN}${BASE}/first-50-mile-races/` }] };

  const body = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · 50 milers</div>
<h1>Best first 50-mile races in the US for ${year}</h1>
<p class="sub">We scored all ${n} US 50-mile races in our guides by how kind they are to a first-timer: the pace the time limit asks for, climbing per mile, course format, aid station spacing, altitude and how hard it is to get in. Every number comes from the race's published information. Updated ${esc(fmtDate(buildTime.slice(0, 10)))}.</p>
<div class="capture noprint"><p><b>Picking your first 50?</b> Get an email when we add races and when registration news changes for the races we cover. Free.</p>${signupBox("", "Send me race updates", "hub:first50:top")}</div></section>

<h2>The top ${top.length} for a first 50</h2>
<div class="cards">${top.map(card).join("")}</div>

<h2 id="all">All ${ranked.length} 50-mile races, ranked</h2>
<p class="note">Pace to finish = the average pace per mile that beats the time limit, stops included. Climb = elevation gain per mile. Longest aid gap is shown only when the race publishes a full aid station list. Tap a race for its course, cutoffs and free pace calculator.${ranked.some((s) => isOver(s.r)) ? " Races already run this season are at the end." : ""}</p>
${table(ranked)}
${rankedK.length ? `<h2 id="100k">Next step: ${rankedK.length} 100K races, ranked the same way</h2>
<p class="note">Done a 50? A 100K adds about 12 miles and usually a finish in the dark. Same scoring as above.</p>
${table(rankedK)}` : ""}
${blocked.length ? `<h3 style="margin-top:22px">Not open to first-timers</h3><p class="note">${blocked.map((s) => `<a href="${BASE}/${esc(s.r.slug)}/">${esc(shortName(s.r))}</a>`).join(", ")}: entry is by invitation or needs a finish in the race's own qualifying races, so they are left out of the ranking.</p>` : ""}

<h2>How we score</h2>
<div class="cards">
<div class="card"><h3>Pace to finish</h3><p>Time limit divided by distance. 17:30 per mile or slower: +2. 15:30 to 17:29: +1. 14:00 to 15:29: 0. Faster than 14:00 per mile: −1.</p></div>
<div class="card"><h3>Climbing per mile</h3><p>Under 40 ft: +3. Under 90 ft: +2. Under 140 ft: +1. Under 200 ft: 0. More: −1.</p></div>
<div class="card"><h3>Course format</h3><p>Loops: +2 (same aid and drop bag every lap, easy for crew). Out and back: +1. Point to point and single big loops: 0.</p></div>
<div class="card"><h3>Aid spacing</h3><p>Longest gap 6 miles or less: +1. Up to 8: +0.5. Over 10: −0.5. Not scored when the race doesn't publish a full list.</p></div>
<div class="card"><h3>Altitude</h3><p>High point over 10,000 ft: −2. Over 8,000 ft: −1. Thin air slows almost everyone who doesn't live high.</p></div>
<div class="card"><h3>Getting in</h3><p>Lottery: −1. Prior ultra finish required: −0.5. A sold-out ${year} race keeps its score; its waitlist is noted.</p></div>
</div>
<p class="note">Score 4 or more: great first 50. 1.5 to 3.5: good with the right training. Below 1.5: better as a second 50. Scores only use facts the race has published. A missing fact scores 0, so check the guide. Rankings update automatically when a race changes its details.</p>

<h2>Questions</h2>
${faq.map((q) => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join("\n")}

<div class="card capture noprint" style="margin-top:20px"><p><b>Found your race?</b> Every guide has a free pace calculator with your buffer on each cutoff. Leave your email for registration reminders and new guides.</p>${signupBox("", "Send me race updates", "hub:first50:end")}</div>
<p class="noprint" style="margin-top:14px"><a href="${BASE}/registration-2027/">2027 registration and lottery dates</a> · <a href="${BASE}/distance/50-mile/">All 50-mile guides</a> · <a href="${BASE}/distance/100k/">All 100K guides</a> · <a href="${BASE}/first-100-mile-races/">Best first 100-milers</a></p>
<style>.f100 ul{padding-left:18px;margin:10px 0 12px;font-size:14px}.f100 li{margin:3px 0}.f100 .ok-li::marker{color:var(--accent)}.f100 .warn-li{color:#f5d08a}.f100 .warn-li::marker{color:#f5b041}.f100t td{white-space:nowrap}.f100t td:nth-child(2){white-space:normal;min-width:170px}</style>
<script src="${BASE}/assets/race.js?v=${buildTime.slice(0, 10)}" defer></script>`;

  return page({
    title: `Best First 50-Mile Races in the US (${year}) | 100 Mile Supply`,
    description: `${n} US 50-mile races (plus ${rankedK.length} 100Ks) ranked for first-timers by time limit pace, climbing per mile, loops, aid spacing, altitude and entry rules. All from official race data.`,
    path: `${BASE}/first-50-mile-races/`, body, jsonld: [faqLd, listLd, crumbs],
  });
}
