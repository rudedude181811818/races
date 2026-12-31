// "Best first 50K races" hub: ranks every published 50K-range guide (27-40 mi, same pool as /distance/50k/) by how kind it is
// to a first ultra, using only fact-checked fields from races.facts (time limit, climbing, course format, aid spacing, altitude,
// entry rules). No AI text, no invented facts: every number and every "why" line comes straight from the data, and the scoring
// rules are shown on the page. Same pattern as first100.mjs, with thresholds sized for 31 miles.
import { regType, isLottery, entryLabel, isOver, aheadFirst } from "./entrystatus.mjs";

const FORMAT = {
  "multi-loop": { pts: 1, label: "Loops", why: "Loop course: you pass the same aid station and your drop bag again" },
  "out-and-back": { pts: 1, label: "Out and back", why: "Out-and-back: the way home is ground you have already seen" },
};
const NOT_FOR_FIRST = /^invitational|must first have a finish in one of/i;
const QUALIFIER = /qualifier is required|you need an?\b(?! \w+ account)|entrants need|must have finished|must show proof|must first have|qualifying requirement|qualifying race finish|must qualify|must complete a qualifying|requires a completed/i;
// Surface from the published terrain text: only call it a road race when the race says the course is paved.
const ROAD = /^(the course is )?(entirely|all|fully) paved|paved road course|road race on pavement/i;

const r1 = (n) => Math.round(n * 10) / 10;

export function first50kPage(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, shortName, signupBox, buildTime, page, aidRows, distGroup, plan, app = "" } = h;
  const pool = races.filter((r) => distGroup(r).slug === "50k");
  if (pool.length < 3) return null;

  const scored = pool.map((r) => {
    const f = r.facts || {}, dist = Number(f.distance_mi || r.distance_mi);
    const gain = Number(f.elevation_gain_ft) || null, gpm = gain ? Math.round(gain / dist) : null;
    const tl = Number(f.time_limit_hours) || null, hp = Number(f.high_point_ft) || null;
    const pace = tl ? Math.round((tl * 60) / dist * 10) / 10 : null; // minutes per mile the time limit allows
    const entry = String(f.entry || ""), type = regType(r);
    const qualifier = f.registration?.type === "qualifier" || QUALIFIER.test(entry);
    const road = ROAD.test(String(f.terrain || ""));
    // Longest gap between aid or water points, only when the published list looks complete
    // (no "partial list" note, 3+ points, the last one within 8 mi of the finish, no gap over 10 mi).
    const listed = (f.aid_stations || []).filter((a) => typeof a.mile === "number" && a.mile > 0);
    let gap = null;
    if (!f.aid_list_note && listed.length >= 3 && Math.max(...listed.map((a) => a.mile)) >= dist - 8) {
      const g = Math.max(...aidRows(r).map((a) => a.dry));
      if (g <= 10) gap = r1(g);
    }
    const pts = [], pros = [], cons = [];
    if (gpm != null) {
      const p = gpm < 50 ? 3 : gpm < 100 ? 2 : gpm < 160 ? 1 : gpm < 230 ? 0 : -1;
      pts.push(p);
      if (p >= 1) pros.push(`${p >= 2 ? "Only " : ""}${gpm} ft of climbing per mile (${gain.toLocaleString("en-US")} ft total)`);
      if (p <= 0) cons.push(`${gpm} ft of climbing per mile (${gain.toLocaleString("en-US")} ft total)`);
    }
    if (tl) {
      const p = pace >= 17 ? 2 : pace >= 15 ? 1 : pace >= 13 ? 0 : -1;
      pts.push(p);
      if (p >= 1) pros.push(`${r1(tl)}-hour limit: about ${Math.round(pace)} minutes per mile, room to hike`);
      if (p < 0) cons.push(`Tight ${r1(tl)}-hour limit (about ${Math.round(pace)} minutes per mile)`);
    }
    const fm = FORMAT[f.course_type];
    if (fm) { pts.push(fm.pts); pros.push(fm.why); }
    if (gap != null) {
      const p = gap <= 5 ? 1 : gap <= 7 ? 0.5 : gap > 9 ? -0.5 : 0;
      pts.push(p);
      if (p >= 0.5) pros.push(`Aid or water every ${gap} miles or less`);
      if (gap >= 8) cons.push(`One ${gap}-mile stretch between aid stations`);
    }
    if (hp && hp >= 10000) { pts.push(-2); cons.push(`High altitude: the course tops out at ${hp.toLocaleString("en-US")} ft`); }
    else if (hp && hp >= 8000) { pts.push(-1); cons.push(`Runs up to ${hp.toLocaleString("en-US")} ft above sea level`); }
    else if (hp && hp < 3000) pros.push(`Low elevation (high point ${hp.toLocaleString("en-US")} ft)`);
    if (road) pros.push("Paved road course: no roots or rocks, but no soft trail either");
    // Race-week heat from the guide's 10-year weather history (start town), scored because heat changes how hard a 50K is.
    const hi = Number(r.weather?.avg_high_f) || null;
    if (hi && hi >= 85) { pts.push(-1); cons.push(`Hot: race-week highs average ${hi}°F (10-year history)`); }
    else if (hi && hi <= 65) pros.push(`Cool race-week weather (average high ${hi}°F)`);
    if (isLottery(r)) { pts.push(-1); cons.push("Lottery entry: you may not get in"); }
    else if (type !== "full" && type !== "closed") pros.push(type === "open" ? "Open registration, no lottery" : "First-come entry, no lottery");
    if (qualifier) { pts.push(-0.5); cons.push("Needs a qualifying race finish to enter (details in the guide)"); }
    if (type === "full") cons.push("2027 is sold out (waitlist)");
    if (type === "closed") cons.push("2027 entry is closed");
    const score = r1(pts.reduce((a, b) => a + b, 0));
    return { r, f, dist, gain, gpm, tl, pace, hp, gap, type, qualifier, road, score, pros, cons, blocked: NOT_FOR_FIRST.test(entry) };
  });

  const ranked = scored.filter((s) => !s.blocked).sort((a, b) => aheadFirst(a.r, b.r) || b.score - a.score || (a.gpm ?? 999) - (b.gpm ?? 999) || (b.pace || 0) - (a.pace || 0));
  const blocked = scored.filter((s) => s.blocked);
  const tier = (s) => s.score >= 4 ? "Great first 50K" : s.score >= 1 ? "Good with the right training" : "Better as a second ultra";
  const top = ranked.slice(0, 10);

  const entryCell = (s) => {
    const base = entryLabel(s.r, "Sold out (waitlist)");
    return base + (s.qualifier ? " · qualifier" : "");
  };
  const fmt = (s) => s.f.course_type ? (FORMAT[s.f.course_type]?.label || s.f.course_type.replace(/-/g, " ").replace(/^./, (x) => x.toUpperCase())) : "—";
  const date = (r) => r.edition_date ? (r.date_estimated ? `~${fmtDate(r.edition_date)}` : fmtDate(r.edition_date)) : "Date TBA";
  const distTxt = (s) => `${r1(s.dist)} mi`;

  const card = (s, i) => `<div class="card f100"><div class="pill">#${i + 1} · ${esc(tier(s))}</div>
<h3 style="margin-top:8px"><a href="${BASE}/${esc(s.r.slug)}/">${esc(shortName(s.r))}</a></h3>
<small class="note">${esc(date(s.r))} · ${esc([s.r.city, s.r.state].filter(Boolean).join(", "))} · ${esc(distTxt(s))}</small>
<ul>${s.pros.slice(0, 4).map((p) => `<li class="ok-li">${esc(p)}</li>`).join("")}${s.cons.slice(0, 3).map((c) => `<li class="warn-li">${esc(c)}</li>`).join("")}</ul>
<a href="${BASE}/${esc(s.r.slug)}/">Course, cutoffs and pace chart →</a></div>`;

  const row = (s, i) => `<tr><td class="n">${i + 1}</td><td><a href="${BASE}/${esc(s.r.slug)}/"><b>${esc(shortName(s.r))}</b></a><br><small>${esc(date(s.r))} · ${esc(s.r.state || "")}</small></td>
<td class="n">${esc(distTxt(s))}</td><td class="n">${s.tl ? `${r1(s.tl)} h` : "—"}</td><td class="n">${s.gpm != null ? `${s.gpm} ft` : "—"}</td><td>${esc(fmt(s))}${s.road ? " · road" : ""}</td><td class="n">${s.gap != null ? `${s.gap} mi` : "—"}</td><td class="n">${s.hp ? `${s.hp.toLocaleString("en-US")} ft` : "—"}</td><td>${esc(entryCell(s))}</td><td class="n"><b>${s.score}</b></td></tr>`;

  // Races we cover at a longer distance whose official event list includes a 50K (facts.other_distances). Not scored:
  // the guide covers the longer race, so we only show what the data says and send runners to that guide.
  const alsoRe = /^50 ?k\b/i, notSolo = /relay|ruck|combined|challenge/i;
  const also = races.filter((r) => distGroup(r).slug !== "50k" && r.edition_date)
    .map((r) => ({ r, d: (r.facts?.other_distances || []).map(String).find((d) => alsoRe.test(d) && !notSolo.test(d)) }))
    .filter((x) => x.d).sort((a, b) => a.r.edition_date.localeCompare(b.r.edition_date));
  const alsoDetail = (d) => { const m = d.match(/\((.*)\)/) || d.match(/^50 ?k,\s*(.*)$/i); return m ? m[1].replace(/,?\s*per [A-Z][\w .]*$/, "").trim() : ""; }; // drop "per <source>" notes
  const alsoRow = (x) => `<tr><td><a href="${BASE}/${esc(x.r.slug)}/"><b>${esc(shortName(x.r))}</b></a></td><td>${esc(date(x.r))}</td><td>${esc(x.r.state || "")}</td><td><small>${esc(alsoDetail(x.d) || "50K on the same race weekend")}</small></td></tr>`;

  const n = pool.length;
  const timed = scored.filter((s) => s.tl);
  const openNow = ranked.filter((s) => s.type === "open" && !s.qualifier).slice(0, 5);
  const flattest = [...scored].filter((s) => s.gpm != null).sort((a, b) => a.gpm - b.gpm).slice(0, 3);
  const steepest = [...scored].filter((s) => s.gpm != null).sort((a, b) => b.gpm - a.gpm).slice(0, 3);
  const names = (list) => list.map((s) => shortName(s.r)).join(", ").replace(/, ([^,]*)$/, " and $1");
  const slowest = [...timed].sort((a, b) => b.pace - a.pace)[0], fastest = [...timed].sort((a, b) => a.pace - b.pace)[0];

  // Free dated 12-week plan box (job 207): a "Start Jan 4" call-to-action until Jan 4 2027, then a plain dated-plan box.
  // Lists each 50K in our guides whose confirmed date is still a full plan away, with its own week-1 date.
  const today = buildTime.slice(0, 10), ny = plan && today < plan.nyUntil;
  const fits = plan ? pool.filter((r) => plan.fits(r, today)).sort((a, b) => a.edition_date.localeCompare(b.edition_date)) : [];
  const fitsTxt = fits.map((r) => `<a href="${esc(plan.url(r.edition_date, shortName(r)))}">${esc(shortName(r))}</a> (${esc(fmtDate(r.edition_date))}${regType(r) === "full" ? ", sold out" : regType(r) === "closed" ? ", entry closed" : ""}): start ${esc(fmtDate(plan.start(r.edition_date)))}`).join(" · ");
  const planBox = !plan ? "" : `<div class="card nyplan noprint" id="plan"><h2 style="margin-top:0">${ny ? "New Year start: Monday, January 4" : "Free 12-week plan, dated to your race"}</h2>
<p>Our free first-50K plan puts every run on a real date, with easy weeks, a taper and a calendar file for your phone. ${ny ? "Start on the first Monday of 2027 and you are ready for a 50K on Saturday, March 27 or Sunday, March 28. Racing later? Start one week later for each week your race is later." : "Pick your race day and week 1 is counted back from it."}</p>
<a class="btn" href="${esc(ny ? plan.url(plan.nyRace) : plan.url())}">${ny ? "Start Jan 4: get the free plan" : "Get the free dated plan"}</a>
${fits.length ? `<p class="note" style="margin-top:12px"><b>Plan start dates for 50Ks in our guides:</b> ${fitsTxt}</p>` : ""}</div>`;
  const faq = [
    { q: "What is the best first 50K in the US?", a: `Of the ${n} US 50K races in our guides, the friendliest for a first ultra by our scoring${ranked.some((s) => isOver(s.r)) ? ", of those still ahead," : ""} are ${names(ranked.slice(0, 3))}. ${shortName(ranked[0].r)} scores best: ${ranked[0].pros.slice(0, 2).join("; ").toLowerCase()}.` },
    { q: "Which 50K races are the flattest?", a: `By climbing per mile: ${flattest.map((s) => `${shortName(s.r)} (${s.gpm} ft per mile)`).join(", ")}. The steepest we cover are ${steepest.map((s) => `${shortName(s.r)} (${s.gpm} ft per mile)`).join(", ")}: those are mountain races where most runners hike a lot of the course.` },
    ...(timed.length >= 2 ? [{ q: "How long do you get to finish a 50K?", a: `Across the ${timed.length} races here with a published limit, you get ${Math.min(...timed.map((s) => s.tl))} to ${Math.max(...timed.map((s) => s.tl))} hours. What matters for a first ultra is the pace that limit needs: ${shortName(fastest.r)} needs about ${Math.round(fastest.pace)} minutes per mile, while ${shortName(slowest.r)} allows about ${Math.round(slowest.pace)}${slowest.gpm > (fastest.gpm || 0) + 50 ? " (it has far more climbing)" : ""}. Each guide has a free pace calculator against every cutoff.` }] : []),
    ...(openNow.length ? [{ q: "Which first 50Ks can I sign up for right now?", a: `Open now with no lottery and no qualifier, from our list: ${names(openNow)}. Each guide links to the official registration page. Popular races can sell out, so check the race site.` }] : []),
    ...(plan ? [{ q: "When should I start training for a first 50K?", a: `About 12 weeks before race day if you already run around 20 miles a week. ${ny ? "Starting on Monday, January 4, 2027 has you ready for a 50K on March 27 or 28. " : ""}${fits.length ? `For the 50Ks in our guides: ${fits.slice(0, 4).map((r) => `${shortName(r)} (${fmtDate(r.edition_date)}) means starting ${fmtDate(plan.start(r.edition_date))}`).join("; ")}. ` : ""}Our free dated plan counts every week back from your race day.` }] : []),
    { q: "Is a 50K a good first ultramarathon?", a: "A 50K is 31 miles, about 5 miles longer than a marathon, which makes it the most common first ultra. On trail, time on your feet matters more than distance: a steep mountain 50K can take twice as long as a flat one, so climbing per mile and the time limit tell you more than the distance does." },
    { q: "Do I need a qualifier to run a 50K?", a: `${scored.filter((s) => s.qualifier).length ? `${scored.filter((s) => s.qualifier).length} of the ${n} races we cover ask for a qualifying finish.` : `None of the ${n} 50Ks we cover ask for a qualifying race.`} Most 50Ks take anyone who registers; some set a minimum age. Each guide's entry section has the exact rule.` },
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) };
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: "Best first 50K races in the US", itemListElement: ranked.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${s.r.slug}/`, name: shortName(s.r) })) };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Race guides", item: `${ORIGIN}${BASE}/` },
    { "@type": "ListItem", position: 2, name: "Best first 50K races", item: `${ORIGIN}${BASE}/first-50k-races/` }] };
  const year = (buildTime.slice(0, 4) === "2026" ? 2027 : Number(buildTime.slice(0, 4)));

  const body = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · 50Ks</div>
<h1>Best first 50K races in the US for ${year}</h1>
<p class="sub">We scored all ${n} US 50K races in our guides by how kind they are to a first ultra: the pace the time limit needs, climbing per mile, course format, aid spacing, altitude, race-week heat and how hard it is to get in. ${also.length ? `Below that, ${also.length} more races we cover that also hold a 50K. ` : ""}Every number comes from the race's published information. Updated ${esc(fmtDate(buildTime.slice(0, 10)))}.</p>
<div class="capture noprint"><p><b>Picking your first 50K?</b> Get an email when we add races and when registration news changes for the races we cover. Free.</p>${signupBox("", "Send me race updates", "hub:first50k:top")}</div></section>
${planBox}
${app}

<h2>${top.length < 10 ? `All ${top.length}, ranked for a first ultra` : "The top 10 for a first 50K"}</h2>
<div class="cards">${top.map(card).join("")}</div>

<h2 id="all">Side by side</h2>
<p class="note">Climb = elevation gain per mile. Longest aid gap counts aid and water points and is shown only when the race publishes a full list. Tap a race for its course, cutoffs and free pace calculator.${ranked.some((s) => isOver(s.r)) ? " Races already run this season are at the end." : ""}</p>
<div class="scroll"><table class="f100t"><thead><tr><th class="n">#</th><th>Race</th><th class="n">Distance</th><th class="n">Limit</th><th class="n">Climb/mi</th><th>Format</th><th class="n">Longest aid gap</th><th class="n">High point</th><th>${year} entry</th><th class="n">Score</th></tr></thead><tbody>
${ranked.map(row).join("\n")}
</tbody></table></div>
${also.length ? `<h2 id="more">${also.length} more 50Ks at races we cover</h2>
<p class="note">These races also hold a 50K on the same race weekend. Our guide covers the longer race, so the 50K is not scored here; its course and cutoffs can differ, so check the official site. The guide still has the trails, weather history and travel details.</p>
<div class="scroll"><table class="f100t f50a"><thead><tr><th>Race (our guide)</th><th>Main race date</th><th>State</th><th>About the 50K</th></tr></thead><tbody>
${also.map(alsoRow).join("\n")}
</tbody></table></div>` : ""}
${blocked.length ? `<h3 style="margin-top:22px">Not open to first-timers</h3><p class="note">${blocked.map((s) => `<a href="${BASE}/${esc(s.r.slug)}/">${esc(shortName(s.r))}</a>`).join(", ")}: entry is by invitation or needs a finish in the race's own qualifying races, so they are left out of the ranking.</p>` : ""}

<h2>How we score</h2>
<div class="cards">
<div class="card"><h3>Climbing per mile</h3><p>Under 50 ft: +3. Under 100 ft: +2. Under 160 ft: +1. Under 230 ft: 0. More: −1.</p></div>
<div class="card"><h3>Time limit</h3><p>Scored by the pace it needs. 17+ minutes per mile: +2. 15 to 17: +1. 13 to 15: 0. Faster: −1.</p></div>
<div class="card"><h3>Course format</h3><p>Loops or out and back: +1 (familiar trail, easy drop bag and crew). Point to point and single big loops: 0.</p></div>
<div class="card"><h3>Aid spacing</h3><p>Longest gap 5 miles or less: +1. Up to 7: +0.5. Over 9: −0.5. Not scored when the race doesn't publish a full list.</p></div>
<div class="card"><h3>Altitude</h3><p>High point over 10,000 ft: −2. Over 8,000 ft: −1. Thin air slows almost everyone who doesn't live high.</p></div>
<div class="card"><h3>Race-week heat</h3><p>Average race-week high of 85°F or more (10-year history at the start town): −1. Shown as a plus when it averages 65°F or less.</p></div>
<div class="card"><h3>Getting in</h3><p>Lottery: −1. Qualifying finish required: −0.5. A sold-out ${year} race keeps its score; its waitlist is noted.</p></div>
</div>
<p class="note">Scores only use facts the race has published. A missing fact scores 0, so check the guide. Rankings update automatically when a race changes its details or we add a new 50K guide.</p>

<h2>Questions</h2>
${faq.map((q) => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join("\n")}

<div class="card capture noprint" style="margin-top:20px"><p><b>Found your race?</b> Every guide has a free pace calculator with your buffer on each cutoff. Leave your email for registration reminders and new guides.</p>${signupBox("", "Send me race updates", "hub:first50k:end")}</div>
<p class="noprint" style="margin-top:14px"><a href="${BASE}/distance/50k/">All 50K guides</a> · <a href="${BASE}/registration-2027/">2027 registration and lottery dates</a> · <a href="${BASE}/first-50-mile-races/">Next step: best first 50-mile races</a> · <a href="${BASE}/first-100-mile-races/">Best first 100-mile races</a> · <a href="${BASE}/1000-miles-in-a-year/">1,000 miles in 2027: weekly plan and tracker</a></p>
<style>.f100 ul{padding-left:18px;margin:10px 0 12px;font-size:14px}.f100 li{margin:3px 0}.f100 .ok-li::marker{color:var(--accent)}.f100 .warn-li{color:#f5d08a}.f100 .warn-li::marker{color:#f5b041}.f100t td{white-space:nowrap}.f100t td:nth-child(2){white-space:normal;min-width:170px}.f50a td:first-child{white-space:normal;min-width:170px}.f50a td:nth-child(4){white-space:normal;min-width:200px}.nyplan{margin-top:18px;border-left:5px solid var(--accent)}.nyplan .note a{white-space:nowrap}</style>
<script src="${BASE}/assets/race.js?v=${buildTime.slice(0, 10)}" defer></script>`;

  return page({
    title: `Best First 50K Races in the US (${year}) | 100 Mile Supply`,
    description: `${n} US 50K races ranked for a first ultra by time limit pace, climbing per mile, course format, aid spacing, altitude, heat and entry rules${ny ? ", plus a free 12-week plan that starts Jan 4" : ""}. All from official race data.`,
    path: `${BASE}/first-50k-races/`, body, jsonld: [faqLd, listLd, crumbs],
  });
}
