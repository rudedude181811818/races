// 2027 registration and lottery calendar: one hub page built from every published guide's facts.
// facts.registration {type, opens, closes, draw, note, source_url} wins when a guide has it (filled by AI Max jobs);
// otherwise the type is read from the guide's fact-checked facts.entry sentence. No dates are invented.

const TYPES = {
  lottery: { label: "Lottery or application", order: 0, intro: "Enter a lottery or apply in a set window. Most windows for 2027 races run December to January, so check these first." },
  notyet: { label: "Registration not open yet", order: 1, intro: "The race has not opened 2027 registration yet, or opens on a set day. Get the guide's email so you don't miss it." },
  open: { label: "Open now, first come", order: 2, intro: "Sign up today on the race's registration page. Prices usually rise on set dates." },
  full: { label: "Sold out or full (waitlist)", order: 3, intro: "The 2027 field is full. Most of these keep a free waitlist that moves as runners drop." },
};

export function regType(r) {
  const reg = r.facts?.registration;
  if (reg && typeof reg === "object" && (reg.status || reg.type)) {
    const t = String(reg.type || "").toLowerCase(), st = String(reg.status || "").toLowerCase();
    if (/lottery|application|invit/.test(t)) return "lottery";
    if (/sold|full|wait/.test(st)) return "full";
    if (/closed/.test(st)) return "full";
    if (/not.?open|unknown|tba|upcoming|not.?announced/.test(st)) return "notyet";
    if (/open/.test(st)) return "open";
  }
  const e = String(r.facts?.entry || "");
  const lo = e.toLowerCase();
  const noLottery = /\b(no|not a)\s+(\w+\s+or\s+)?lottery|\bnot\s+(a\s+)?lottery|without a lottery|lottery or qualifier was|does not mention a lottery/.test(lo);
  // Only the opening words decide "lottery": later mentions are often about another race (e.g. "qualifies for the Western States lottery").
  if (!noLottery && /lottery/.test(lo.slice(0, 80))) return "lottery";
  if (/^invitational|application window|submit the online application/.test(lo)) return "lottery";
  if (/sold out|is full|full for 20|are full|field is full|field closed/.test(lo)) return "full";
  if (/not (yet )?open|has not opened|not open yet|will (re)?open|reopen|opens (on )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|registration opens/.test(lo)) return "notyet";
  return "open";
}

// First 1-2 sentences of the fact-checked entry text, capped so rows stay readable on a phone.
export function entrySummary(r, max = 260) {
  const reg = r.facts?.registration;
  if (reg && typeof reg === "object" && reg.note) return String(reg.note).trim();
  const e = String(r.facts?.entry || "").trim();
  const parts = e.match(/[^.!?]+(?:[.!?](?!\d)|$)+/g) || [e];
  let out = "";
  for (const p of parts) { if ((out + p).length > max && out) break; out += p; }
  out = out.trim();
  if (out.length > max) out = out.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
  return out;
}

export function registrationPage(races, h) {
  const { BASE, ORIGIN, esc, fmtDate, distGroup, shortName, signupBox, buildTime, page, calLinks, entrySoon } = h;
  const rows = races.filter((r) => r.facts?.entry || r.facts?.registration);
  const byType = new Map(Object.keys(TYPES).map((k) => [k, []]));
  for (const r of rows) byType.get(regType(r)).push(r);
  const opens = (r) => r.facts?.registration?.opens || "";
  const byDate = (a, b) => String(a.edition_date || "9999").localeCompare(String(b.edition_date || "9999"));
  for (const [k, list] of byType) list.sort(k === "notyet" ? (a, b) => String(opens(a) || "9999").localeCompare(String(opens(b) || "9999")) || byDate(a, b) : byDate);
  const dists = [...new Map(rows.map((r) => { const g = distGroup(r); return [g.slug, g]; })).values()];
  const counts = Object.fromEntries([...byType.entries()].map(([k, v]) => [k, v.length]));
  const updated = fmtDate(buildTime.slice(0, 10));

  const row = (r) => {
    const g = distGroup(r);
    const date = r.edition_date ? (r.date_estimated ? `~${fmtDate(r.edition_date)} (expected)` : fmtDate(r.edition_date)) : "Date TBA";
    const reg = r.facts?.registration && typeof r.facts.registration === "object" ? r.facts.registration : null;
    const site = reg?.source_url || r.facts?.official_website || r.website;
    const win = reg ? [reg.opens ? `Opens ${fmtDate(reg.opens)}` : null, reg.closes ? `Closes ${fmtDate(reg.closes)}` : null].filter(Boolean).join("<br>") || (reg.status === "not_open" || reg.status === "unknown" ? "Not announced" : "See note") : "See note";
    return `<tr data-dist="${esc(g.slug)}"><td><a href="${BASE}/${esc(r.slug)}/"><b>${esc(shortName(r))}</b></a><br><small>${esc(r.facts?.distance_label || r.distance_label || "")} · ${esc([r.city, r.state].filter(Boolean).join(", "))}</small></td>
<td>${esc(date)}</td><td>${win.split("<br>").map(esc).join("<br>")}${entrySoon(reg, buildTime.slice(0, 10)) ? `<br><a class="addcal noprint" href="${BASE}/${esc(r.slug)}/entry-opens.ics">Add to calendar</a>` : ""}</td><td>${esc(entrySummary(r))}${site ? ` <a href="${esc(site)}" rel="nofollow noopener" target="_blank">Official site</a>` : ""}</td></tr>`;
  };

  const sections = [...byType.entries()].filter(([, v]) => v.length).map(([k, list]) => `<h2 id="${k}">${esc(TYPES[k].label)} (${list.length})</h2>
<p>${esc(TYPES[k].intro)}</p>
<div style="overflow-x:auto"><table class="regtable"><thead><tr><th>Race</th><th>2027 race date</th><th>Registration window</th><th>How to get in</th></tr></thead><tbody>
${list.map(row).join("\n")}
</tbody></table></div>`).join("\n");

  const faq = [
    { q: "When do ultramarathon lotteries open for 2027?", a: `Most big 2027 lotteries and application windows run from November 2026 to January 2027. This page lists ${counts.lottery} lottery or application races with the window each race has published; open each guide for the full details.` },
    { q: "Which ultras can I still sign up for without a lottery?", a: `${counts.open} races on this page have open, first-come registration right now. Prices usually rise on set dates, which are listed in each row when the race has published them.` },
    { q: "Where does this information come from?", a: "Each row comes from the race's official website or registration page, checked when the guide was written or last updated. Races change details, so the official site always wins." },
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
  const listLd = { "@context": "https://schema.org", "@type": "ItemList", name: "2027 ultramarathon registration and lottery dates", itemListElement: rows.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${ORIGIN}${BASE}/${r.slug}/`, name: r.name })) };

  const body = `<section class="hero"><div class="kicker">100 Mile Supply race guides</div>
<h1>2027 ultra registration and lottery dates</h1>
<p class="sub">How to get into ${rows.length} trail races and ultras in 2027: which ones are lotteries, which are open now, which are full, and when registration opens. Updated ${esc(updated)}.</p>
<div class="capture noprint"><p><b>Don't miss a lottery window.</b> Get an email when we add races and when registration news changes for the races we cover.</p>${signupBox("", "Remind me", "hub:registration:top")}</div>
${calLinks("reg", "<b>Follow these dates in your calendar.</b> It updates itself when we re-check a race:")}</section>
<p class="noprint"><b>Missed a lottery?</b> <a href="${BASE}/100-mile-races-still-open-2027/">See the 100-mile races still open for 2027</a>.</p>
<p class="meta"><a class="chip" href="#lottery">Lotteries (${counts.lottery})</a><a class="chip" href="#notyet">Not open yet (${counts.notyet})</a><a class="chip" href="#open">Open now (${counts.open})</a><a class="chip" href="#full">Full (${counts.full})</a></p>
<p class="noprint"><label for="regdist">Distance: </label><select id="regdist"><option value="">All distances</option>${dists.map((g) => `<option value="${esc(g.slug)}">${esc(g.label)}</option>`).join("")}</select></p>
${sections}
<h2>Questions</h2>
${faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n")}
<div class="card capture noprint" style="margin-top:20px"><p><b>Training for one of these?</b> Each guide has the course, cutoffs, aid station gaps and a pace chart. Leave your email and we'll send registration reminders and new guides.</p>${signupBox("", "Remind me", "hub:registration:end")}</div>
<p class="note">We're independent and not affiliated with any race. Details can change; the official race website always takes priority.</p>
<style>.addcal{display:inline-flex;align-items:center;min-height:40px;font-weight:700}.regtable td{vertical-align:top;padding:10px 8px;border-top:1px solid var(--line)}.regtable th{text-align:left;padding:8px;color:var(--muted);font-weight:600}.regtable td:first-child{min-width:150px}.regtable td:nth-child(2),.regtable td:nth-child(3){white-space:nowrap}@media (max-width:560px){.regtable thead{display:none}.regtable tr{display:block;border-top:1px solid var(--line);padding:8px 0}.regtable td{display:block;border:0;padding:3px 0;white-space:normal!important}}</style>
<script>(function(){var s=document.getElementById("regdist");if(!s)return;s.addEventListener("change",function(){var v=s.value;document.querySelectorAll(".regtable tbody tr").forEach(function(tr){tr.style.display=!v||tr.dataset.dist===v?"":"none"});if(window.axEv)window.axEv("filter","reg:"+(v||"all"))})})();</script>
<script src="${BASE}/assets/race.js?v=${buildTime.slice(0, 10)}" defer></script>`;

  return page({
    title: "2027 Ultra Registration & Lottery Dates | 100 Mile Supply",
    description: `When registration and lotteries open for ${rows.length} 2027 ultras and trail races: lottery windows, open races, sold-out races, with official links.`,
    path: `${BASE}/registration-2027/`, body, jsonld: [faqLd, listLd],
  });
}
