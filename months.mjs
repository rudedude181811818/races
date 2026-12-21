// "Ultramarathons by month" (job 311): one calendar hub with every ultra we cover, plus a page per month that has enough races
// to be worth its own page (MIN_RACES). Built only from fact-checked fields (dates, climb, limits, weather history, registration);
// no AI text and no invented facts. A month that drops under MIN_RACES (or rolls to the next year) redirects to the calendar.
import { regType, entrySummary } from "./registration.mjs";

const YEAR = 2027, MIN_RACES = 6, ULTRA_MI = 27;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const CALENDAR_PATH = `/ultramarathon-calendar-${YEAR}/`;
const monthPath = (m) => `/ultramarathons-${MONTHS[m].toLowerCase()}-${YEAR}/`;

const r1 = (n) => Math.round(n * 10) / 10;
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const pluralWord = (n, one, many) => `${WORDS[n] || n} ${n === 1 ? one : many}`; // "two 50Ks", not "2 50Ks"
const mi = (r) => Number(r.facts?.distance_mi || r.distance_mi || 0);
const reg = (r) => (r.facts?.registration && typeof r.facts.registration === "object" ? r.facts.registration : {});
const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
const climb = (r) => (Number(r.facts?.elevation_gain_ft) ? Math.round(Number(r.facts.elevation_gain_ft) / mi(r)) : null);

export function monthPages(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, distGroup, shortName, stateName, signupBox, buildTime, page, planUrl, planFits } = h;
  const today = buildTime.slice(0, 10);
  const covered = races.filter((r) => isDay(r.edition_date) && r.edition_date.startsWith(`${YEAR}-`))
    .sort((a, b) => a.edition_date.localeCompare(b.edition_date) || mi(b) - mi(a));
  const ultras = covered.filter((r) => mi(r) >= ULTRA_MI);
  const inMonth = (list, m) => list.filter((r) => Number(r.edition_date.slice(5, 7)) === m + 1);
  const short = (iso) => { const [, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${d}`; };
  const weekday = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  const names = (list) => list.map((r) => shortName(r)).join(", ").replace(/, ([^,]*)$/, " and $1");
  const url = (r) => `${BASE}/${esc(r.slug)}/`;

  // Entry status as of today, from the race's own registration dates.
  const entry = (r) => {
    const g = reg(r), t = regType(r), over = isDay(g.closes) && g.closes < today, ahead = isDay(g.opens) && g.opens > today;
    if (r.edition_date < today) return { key: "done", text: "Already run" };
    if (over) return { key: "closed", text: t === "lottery" ? "Lottery closed" : "Entry closed" };
    if (t === "lottery") {
      if (/closed|full|sold/.test(String(g.status || "").toLowerCase())) return { key: "closed", text: "Lottery closed" };
      return { key: "lottery", text: ahead ? `Lottery opens ${short(g.opens)}` : isDay(g.closes) ? `Lottery until ${short(g.closes)}` : "Lottery or application" };
    }
    if (t === "full") return { key: "closed", text: /closed/.test(String(g.status || "").toLowerCase()) ? "Entry closed" : "Full" };
    if (ahead) return { key: "soon", text: `Opens ${short(g.opens)}` };
    if (t === "notyet") return { key: "soon", text: "Not open yet" };
    return { key: "open", text: isDay(g.closes) ? `Open until ${short(g.closes)}` : "Open now" };
  };

  const alsoRuns = (r) => {
    const o = (Array.isArray(r.facts?.other_distances) ? r.facts.other_distances : []).map((x) => String(x).replace(/\s*[(,].*$/, "").trim()).filter((x) => x && x.length <= 18);
    return [...new Set(o)].slice(0, 4).join(", ");
  };
  const row = (r) => {
    const w = r.weather || {}, e = entry(r), c = climb(r), also = alsoRuns(r), tl = Number(r.facts?.time_limit_hours) || null;
    return `<tr><td class="d"><b>${esc(short(r.edition_date))}</b> <small>${r.date_estimated ? "expected" : esc(weekday(r.edition_date))}</small></td>
<td class="r"><a href="${url(r)}"><b>${esc(shortName(r))}</b></a><br><small>${esc([r.city, stateName(r.state)].filter(Boolean).join(", "))}${also ? ` · also ${esc(also)}` : ""}</small></td>
<td data-l="Distance">${r1(mi(r))} mi</td><td data-l="Climb">${c != null ? `${Number(r.facts.elevation_gain_ft).toLocaleString("en-US")} ft` : "—"}</td><td data-l="Time limit">${tl ? `${r1(tl)} h` : "—"}</td><td data-l="Usual high / low">${w.avg_high_f != null && w.avg_low_f != null ? `${w.avg_high_f}° / ${w.avg_low_f}°F` : "—"}</td><td data-l="Entry" class="e-${e.key}">${esc(e.text)}</td></tr>`;
  };
  const table = (list) => `<div class="mt"><table><thead><tr><th>Date</th><th>Race</th><th>Distance</th><th>Climb</th><th>Limit</th><th>Usual high / low</th><th>Entry</th></tr></thead><tbody>
${list.map(row).join("\n")}
</tbody></table></div>`;
  const style = `<style>.mt{border:1px solid var(--line);border-radius:12px;overflow-x:auto}.mt td:not(.r){white-space:nowrap}.mt small{color:var(--muted)}.mt .r{min-width:200px}.mt tr:last-child td{border-bottom:0}.e-open{color:var(--accent);font-weight:700}.e-lottery,.e-soon{color:#f5d08a}.e-closed,.e-done{color:var(--muted)}
@media (max-width:640px){.mt thead{display:none}.mt table,.mt tbody{display:block}.mt tr{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px 10px;padding:14px;border-bottom:1px solid var(--line)}.mt tr:last-child{border-bottom:0}.mt td,.mt td:not(.r){display:block;border:0;padding:0;white-space:normal}.mt .d,.mt .r{grid-column:1/-1;min-width:0}.mt td[data-l="Entry"]{grid-column:span 2}.mt td[data-l]::before{content:attr(data-l);display:block;color:var(--muted);font-size:12px;font-weight:400}}</style>`;
  const script = `<script src="${BASE}/assets/race.js?v=${today}" defer></script>`;
  const ld = (faq, list, name, trail) => [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) },
    { "@context": "https://schema.org", "@type": "ItemList", name, itemListElement: list.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${r.slug}/`, name: shortName(r) })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ name: "Race guides", path: "/" }, ...trail].map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: `${ORIGIN}${BASE}${t.path}` })) },
  ];
  const questions = (faq) => `<h2>Questions</h2>
${faq.map((q) => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join("\n")}`;
  const coverage = `<p class="note">These are the ultras we have a full guide for, not every race in the country. "Usual high / low" is the average at the start town in the week around race day over the past 10 years. Dates and entry details come from each race's official site and can change; the official site always wins. We're independent and not affiliated with any race.</p>`;
  const distMix = (list) => {
    const m = new Map(); for (const r of list) { const g = distGroup(r); m.set(g.slug, (m.get(g.slug) || 0) + 1); }
    const L = { "50k": ["50K", "50Ks"], "50-mile": ["50-miler", "50-milers"], "100k": ["race of 55 to 95 miles", "races of 55 to 95 miles"], "100-mile": ["100-miler", "100-milers"], "200-plus": ["200-plus-miler", "200-plus-milers"] };
    return Object.keys(L).filter((k) => m.has(k)).map((k) => pluralWord(m.get(k), ...L[k])).join(", ").replace(/, ([^,]*)$/, " and $1");
  };

  const own = MONTHS.map((_, m) => inMonth(ultras, m).length >= MIN_RACES);
  const monthHref = (m) => own[m] ? `${BASE}${monthPath(m)}` : `${BASE}${CALENDAR_PATH}#${MONTHS[m].toLowerCase()}`;
  const monthNav = (cur) => `<p class="meta">${MONTHS.map((n, m) => { const c = inMonth(ultras, m).length; return !c ? "" : m === cur ? `<span class="chip" style="color:var(--text);border-color:var(--accent)">${n} (${c})</span>` : `<a class="chip" href="${monthHref(m)}">${n} (${c})</a>`; }).join("")}</p>`;
  const more = `<p class="noprint" style="margin-top:14px"><a href="${BASE}/registration-2027/">All 2027 registration and lottery dates</a> · <a href="${BASE}/first-50k-races/">Best first 50Ks</a> · <a href="${BASE}/first-50-mile-races/">Best first 50-milers</a> · <a href="${BASE}/first-100-mile-races/">Best first 100-milers</a></p>`;
  const out = [], redirects = [];

  for (let m = 0; m < 12; m++) {
    if (!own[m]) { redirects.push({ from: monthPath(m), to: CALENDAR_PATH }); continue; }
    const M = MONTHS[m], list = inMonth(ultras, m), n = list.length;
    const marathons = inMonth(covered, m).filter((r) => mi(r) < ULTRA_MI);
    const open = list.filter((r) => entry(r).key === "open"), lot = list.filter((r) => entry(r).key === "lottery"), soon = list.filter((r) => entry(r).key === "soon");
    const wx = list.filter((r) => r.weather?.avg_high_f != null).sort((a, b) => a.weather.avg_high_f - b.weather.avg_high_f);
    const byClimb = list.filter((r) => climb(r) != null).sort((a, b) => climb(a) - climb(b));
    const byPace = list.filter((r) => Number(r.facts?.time_limit_hours)).map((r) => ({ r, tl: Number(r.facts.time_limit_hours), p: (Number(r.facts.time_limit_hours) * 60) / mi(r) })).sort((a, b) => b.p - a.p);
    const mmss = (p) => { const s = Math.round(p * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    const stateN = new Set(list.map((r) => r.state).filter(Boolean)).size;
    const planRaces = list.filter((r) => distGroup(r).slug === "50k" && planFits(r, today)).slice(0, 3);
    const cool = wx[0], hot = wx[wx.length - 1], flat = byClimb[0], steep = byClimb[byClimb.length - 1], easy = byPace[0];
    const card = (label, r, text) => `<div class="card"><div class="pill">${label}</div><h3 style="margin-top:8px"><a href="${url(r)}">${esc(shortName(r))}</a></h3><p>${esc(text)}</p></div>`;
    const glance = [
      flat && card("Least climbing", flat, `${climb(flat)} ft of climb per mile, ${Number(flat.facts.elevation_gain_ft).toLocaleString("en-US")} ft in total.`),
      steep && steep !== flat && card("Most climbing", steep, `${climb(steep)} ft of climb per mile, ${Number(steep.facts.elevation_gain_ft).toLocaleString("en-US")} ft in total.`),
      cool && card("Coolest", cool, `Usual high of ${cool.weather.avg_high_f}°F and low of ${cool.weather.avg_low_f}°F at the start town.`),
      hot && hot !== cool && card("Hottest", hot, `Usual high of ${hot.weather.avg_high_f}°F. The hottest day in 10 years of records was ${hot.weather.hottest_f}°F.`),
      easy && card("Most time per mile", easy.r, `${r1(easy.tl)} hours for ${r1(mi(easy.r))} miles: a ${mmss(easy.p)} per mile average finishes, stops included.`),
    ].filter(Boolean);
    const faq = [
      { q: `What ultramarathons are in ${M} ${YEAR}?`, a: `We cover ${n} US ultras in ${M} ${YEAR}: ${distMix(list)}. In date order: ${list.map((r) => `${shortName(r)} (${r.date_estimated ? "expected " : ""}${short(r.edition_date)}, ${r.state})`).join(", ")}.` },
      { q: `Which ${M} ${YEAR} ultras can I still enter?`, a: `${open.length ? `Open now with first-come entry: ${names(open)}.` : "None of the first-come races we cover are open right now."}${lot.length ? ` Lottery or application: ${names(lot)}.` : ""}${soon.length ? ` Not open yet: ${names(soon)}.` : ""} Status comes from each race's registration page the last time we checked it.` },
      ...(wx.length > 1 ? [{ q: `How hot are ultras in ${M}?`, a: `It depends on where you race. Usual highs at the start towns run from ${cool.weather.avg_high_f}°F (${shortName(cool)}) to ${hot.weather.avg_high_f}°F (${shortName(hot)}), from 10 years of weather records around each race day. High points on mountain courses are colder than the start town.` }] : []),
      ...(byClimb.length > 1 ? [{ q: `What is the flattest ultra in ${M}?`, a: `By climbing per mile among the ${byClimb.length} that publish their total climb, ${shortName(flat)} is the flattest at ${climb(flat)} ft per mile. ${shortName(steep)} has the most at ${climb(steep)} ft per mile.` }] : []),
    ];
    const prev = own.lastIndexOf(true, m - 1), next = own.indexOf(true, m + 1);
    const body = `<section class="hero"><div class="kicker"><a href="${BASE}${CALENDAR_PATH}" style="color:inherit;text-decoration:none">${YEAR} ultra calendar</a> · ${M}</div>
<h1>Ultramarathons in ${M} ${YEAR}</h1>
<p class="sub">${plural(n, "US ultra")} in ${plural(stateN, "state")}: ${esc(distMix(list))}. ${open.length ? `${open.length} ${open.length === 1 ? "is" : "are"} open for entry today.` : ""} Dates, climb, time limits, usual weather and entry status, each linked to a full course guide. Updated ${esc(fmtDate(today))}.</p>
<div class="capture noprint"><p><b>Racing in ${M}?</b> Get an email when registration opens or news changes for the races we cover. Free.</p>${signupBox("", "Send me race updates", `hub:month-${M.toLowerCase()}:top`)}</div></section>
<h2 id="races">${M} ${YEAR} ultras by date</h2>
${table(list)}
${coverage}
<h2>Pick by what matters to you</h2>
<div class="cards">${glance.join("")}</div>
${open.length ? `<h2 id="open">How to enter the ${plural(open.length, "open race")}</h2>
<div class="cards">${open.map((r) => { const s = reg(r).source_url || r.facts?.official_website || r.website; return `<div class="card"><h3><a href="${url(r)}">${esc(shortName(r))}</a></h3><p style="font-size:14px">${esc(entrySummary(r, 200))}${s ? ` <a href="${esc(s)}" rel="nofollow noopener" target="_blank">Official site</a>` : ""}</p></div>`; }).join("")}</div>` : ""}
${planRaces.length ? `<p class="noprint" style="margin-top:20px"><b>Running a ${M} 50K?</b> Free 12-week plan dated to your race: ${planRaces.map((r) => `<a href="${esc(planUrl("month_page", r.edition_date, shortName(r)))}">${esc(shortName(r))}</a>`).join(", ")}.</p>` : ""}
${marathons.length ? `<p style="margin-top:20px"><b>Not ready for an ultra?</b> Shorter ${M} races we cover: ${marathons.map((r) => `<a href="${url(r)}">${esc(shortName(r))}</a> (${esc(short(r.edition_date))})`).join(", ")}.</p>` : ""}
${questions(faq)}
<h2>Other months</h2>
${monthNav(m)}
<p class="noprint">${prev >= 0 && m > 0 ? `<a href="${BASE}${monthPath(prev)}">← ${MONTHS[prev]}</a> · ` : ""}<a href="${BASE}${CALENDAR_PATH}">Full ${YEAR} calendar</a>${next >= 0 ? ` · <a href="${BASE}${monthPath(next)}">${MONTHS[next]} →</a>` : ""}</p>
${more}${style}${script}`;
    out.push({ path: monthPath(m), html: page({
      title: `Ultramarathons in ${M} ${YEAR}: Dates & Entry | 100 Mile Supply`,
      description: `${n} US ultramarathons in ${M} ${YEAR} by date: distance, climb, time limit, usual weather and which are still open for entry.`,
      path: `${BASE}${monthPath(m)}`, body, jsonld: ld(faq, list, `Ultramarathons in ${M} ${YEAR}`, [{ name: `${YEAR} ultra calendar`, path: CALENDAR_PATH }, { name: M, path: monthPath(m) }]) }) });
  }

  const openAll = ultras.filter((r) => entry(r).key === "open");
  const counts = MONTHS.map((M, m) => ({ M, m, c: inMonth(ultras, m).length })).filter((x) => x.c);
  const busy = [...counts].sort((a, b) => b.c - a.c);
  const firsts = ultras.filter((r) => distGroup(r).slug === "100-mile");
  const faq = [
    { q: `When is ultramarathon season in the US?`, a: `Among the ${ultras.length} US ultras we cover for ${YEAR}, the busiest months are ${busy.slice(0, 4).map((x) => `${x.M} (${x.c})`).join(", ").replace(/, ([^,]*)$/, " and $1")}. The quietest are ${busy.slice(-3).map((x) => `${x.M} (${x.c})`).join(", ").replace(/, ([^,]*)$/, " and $1")}.` },
    { q: `Which ${YEAR} ultras are still open?`, a: `${openAll.length} of the ${ultras.length} are open for first-come entry today (${fmtDate(today)}). The Entry column shows the status of every race, and each month page lists how to enter.` },
    { q: `How many 100-mile races are there in ${YEAR}?`, a: `We cover ${firsts.length} US races of about 100 miles in ${YEAR}, from ${shortName(firsts[0])} on ${fmtDate(firsts[0].edition_date)} to ${shortName(firsts[firsts.length - 1])} in ${MONTHS[Number(firsts[firsts.length - 1].edition_date.slice(5, 7)) - 1]}. There are more in the country; these are the ones with a full guide here.` },
  ];
  const calBody = `<section class="hero"><div class="kicker"><a href="${BASE}/" style="color:inherit;text-decoration:none">Race guides</a> · ${YEAR}</div>
<h1>${YEAR} ultramarathon calendar, month by month</h1>
<p class="sub">${ultras.length} US ultras in date order: ${esc(distMix(ultras))}. ${openAll.length} are open for entry today. Every row has the climb, time limit, usual weather and entry status. Updated ${esc(fmtDate(today))}.</p>
<div class="capture noprint"><p><b>Planning your ${YEAR}?</b> Get an email when registration opens or news changes for the races we cover. Free.</p>${signupBox("", "Send me race updates", "hub:calendar:top")}</div></section>
${monthNav(-1)}
${coverage}
${counts.map(({ M, m, c }) => `<h2 id="${M.toLowerCase()}">${M} ${YEAR} (${c})</h2>
${table(inMonth(ultras, m))}${own[m] ? `<p><a href="${BASE}${monthPath(m)}">${M} in detail: weather, climb and how to enter →</a></p>` : ""}`).join("\n")}
${questions(faq)}
${more}${style}${script}`;
  if (ultras.length) out.unshift({ path: CALENDAR_PATH, html: page({
    title: `${YEAR} Ultramarathon Calendar by Month | 100 Mile Supply`,
    description: `${ultras.length} US ultramarathons in ${YEAR}, month by month: dates, distance, climb, time limit, usual weather and which are still open for entry.`,
    path: `${BASE}${CALENDAR_PATH}`, body: calBody, jsonld: ld(faq, ultras, `${YEAR} US ultramarathon calendar`, [{ name: `${YEAR} ultra calendar`, path: CALENDAR_PATH }]) }) });
  // Link from a race guide to its month page, or to that month in the calendar when it has no page of its own.
  const linkFor = (r) => (ultras.some((x) => x.slug === r.slug) ? { href: monthHref(Number(r.edition_date.slice(5, 7)) - 1), text: `Other ultras in ${MONTHS[Number(r.edition_date.slice(5, 7)) - 1]} ${YEAR}` } : null);
  return { pages: out, redirects, linkFor };
}
