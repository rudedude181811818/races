// Evergreen ultrarunning guides at /races/guides/ (Dec 18 2026, thread "Grow 100 Mile Supply audience").
// Source: guides/<slug>.md (front matter: title, category, description, source = draft file name in project files 100ms/).
// No AI text at build time: the markdown is rendered as written. Every guide carries the free 12-week plan signup (planBox).
import { readdirSync, readFileSync } from "node:fs";
import { appLine } from "./appline.mjs";
import { SCORE_TEXT, SCORE_URL, STATIC_TOOLS, TOOLS } from "./toolpages.mjs";
import { fillFuel } from "./fuel.mjs";
import { gelAsk } from "./gelask.mjs";

export const GUIDES_PATH = "/guides/";
const DIR = new URL("./guides/", import.meta.url);
export const CATS = [
  ["start", "Getting started"], ["training", "Training"], ["race", "Race day"], ["fuel", "Fueling and hydration"],
  ["body", "Feet, injuries and recovery"], ["gear", "Gear and printable checklists"], ["crew", "Crew, pacers and volunteers"],
];

export function loadGuides() {
  let files = [];
  try { files = readdirSync(DIR).filter((f) => f.endsWith(".md")); } catch { return []; }
  return files.map((f) => {
    const raw = fillFuel(readFileSync(new URL(f, DIR), "utf8").replace(/\r/g, ""), `guides/${f}`);
    const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    const meta = {};
    if (m) for (const line of m[1].split("\n")) { const i = line.indexOf(":"); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
    return { slug: f.slice(0, -3), title: meta.title || f, category: meta.category || "race", description: meta.description || "", race: meta.race || "", published: meta.published || "", updated: meta.updated || meta.published || "", faq: /^y/i.test(meta.faq || ""), app: /^y/i.test(meta.app || ""), appLead: meta.app_lead || "", planBefore: meta.plan_before || "", planLine: meta.plan_line || "", md: m ? m[2] : raw };
  }).sort((a, b) => a.title.localeCompare(b.title));
}

// Small markdown renderer for the shapes these guides use: ## headings, paragraphs, - / 1. lists, ☐ / [ ] checkboxes,
// | tables |, > notes, --- rules, **bold**, *italic*, [links](url).
function inline(s, esc) {
  let out = esc(s);
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const ext = /^https?:/.test(u) && !u.startsWith("https://100milesupply.com");
    return `<a href="${u}"${ext ? ' rel="noopener" target="_blank"' : ""}>${t}</a>`;
  });
  out = out.replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;])/g, (_, p, u) => `${p}<a href="${u}" rel="noopener" target="_blank">${u.replace(/^https?:\/\//, "").slice(0, 60)}${u.length > 68 ? "…" : ""}</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<i>$2</i>");
  out = out.replace(/\[ \]|☐/g, '<span class="box"></span>');
  return out;
}
export function renderMd(md, esc) {
  md = String(md).replace(/<!--[\s\S]*?-->/g, ""); // editor notes never reach the page (job 694)
  const lines = md.split("\n"), html = [];
  let i = 0;
  const isBlockStart = (l) => /^(#{1,4} |[-*] |\d+\. |\||> |---\s*$)/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,4}) (.*)$/))) { const n = Math.max(2, m[1].length); html.push(`<h${n}>${inline(m[2], esc)}</h${n}>`); i++; continue; }
    if (/^---\s*$/.test(l)) { html.push("<hr>"); i++; continue; }
    if (l.startsWith("> ")) { const b = []; while (i < lines.length && lines[i].startsWith(">")) b.push(lines[i++].replace(/^>\s?/, "")); html.push(`<div class="note-box">${inline(b.join(" "), esc)}</div>`); continue; }
    if (l.startsWith("|")) {
      const rows = []; while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|\s*$/g, "").split("|").map((c) => c.trim());
      const body = rows.filter((r) => !/^\|[\s:|-]+\|?\s*$/.test(r));
      const head = rows.length > 1 && /^\|[\s:|-]+\|?\s*$/.test(rows[1]) ? cells(body.shift()) : null;
      const hasHead = head && head.some((c) => c);
      html.push(`<div class="tbl"><table>${hasHead ? `<thead><tr>${head.map((c) => c ? `<th>${inline(c, esc)}</th>` : "<td></td>").join("")}</tr></thead>` : ""}<tbody>${body.map((r) => `<tr>${cells(r).map((c) => { const t = inline(c, esc); return `<td${t.includes("<a ") && !/[a-z]{3}/i.test(t.replace(/<a [^>]*>.*?<\/a>/g, "")) ? ' class="tap"' : ""}>${t}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    if (/^([-*]|\d+\.) /.test(l)) {
      const ordered = /^\d+\. /.test(l), items = [];
      while (i < lines.length && (/^([-*]|\d+\.) /.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        const t = lines[i++];
        if (/^\s{2,}\S/.test(t)) items[items.length - 1] += " " + t.trim(); else items.push(t.replace(/^([-*]|\d+\.) /, ""));
      }
      const check = items.every((t) => /^(\[ \]|☐)/.test(t));
      html.push(`<${ordered ? "ol" : "ul"}${check ? ' class="checks"' : ""}>${items.map((t) => `<li>${inline(t, esc)}</li>`).join("")}</${ordered ? "ol" : "ul"}>`);
      continue;
    }
    const p = []; while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) p.push(lines[i++]);
    html.push(`<p>${p.map((x) => inline(x, esc)).join("<br>")}</p>`);
  }
  return html.join("\n");
}

// FAQ guides (front matter "faq: yes"): every "## 1. Question?" heading and its text also go out as FAQPage data (job 731).
export function faqItems(md) {
  const plain = (t) => t.replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/\*+/g, "").replace(/\s+/g, " ").trim();
  return String(md).split(/^## /m).slice(1).map((x) => { const i = x.indexOf("\n"); return [x.slice(0, i), x.slice(i + 1)]; })
    .filter(([q]) => /^\d+\. .*\?\s*$/.test(q)).map(([q, a]) => ({ "@type": "Question", name: plain(q.replace(/^\d+\. /, "")), acceptedAnswer: { "@type": "Answer", text: plain(a) } }));
}

// The plan box normally closes a guide. With front matter "plan_before: <heading text>" it sits just above that heading instead,
// where the reader has just finished the part about training, with "plan_line" tying it to the guide (job 990). Still one box per page.
export function splitForPlan(g) {
  if (!g.planBefore) return [g.md, ""];
  const lines = g.md.split("\n"), at = lines.findIndex((l) => /^#{2,3} /.test(l) && l.replace(/^#+ /, "").trim() === g.planBefore);
  if (at < 0) throw new Error(`guides/${g.slug}.md: plan_before names a heading that isn't there: "${g.planBefore}"`);
  return [lines.slice(0, at).join("\n"), lines.slice(at).join("\n")];
}

// 100 Mile Coach box under a how-to guide (front matter "app: yes"), the same box the race guides carry (job 790).
// The app is iPhone only: an Android phone gets the way to a race plan instead.
const appBox = (g, esc, appUrl, BASE) => `<script>if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add("android");</script><style>.droid{display:none}.android #app .ios{display:none}.android #app .droid{display:block}</style><div class="card noprint" id="app" style="margin:28px 0"><h2 style="margin-top:0">Turn this overview into your own weekly plan</h2>
<p class="droid">Pick your race in <a href="${BASE}/">our race guides</a> and type what you run now. You see the first two weeks of your own plan with real dates, free. It works on any phone.</p>
<p class="ios">Set your goal race in the 100 Mile Coach app. It builds a week-by-week plan from your current running and how many days a week you can train, and eases it off after two hard runs. Free to start on iPhone. The full plan is a paid subscription.</p>
<p class="ios" style="margin:14px 0 0"><a class="btn" data-ax-app="howto:${esc(g.slug)}" href="${esc(appUrl("howto"))}" rel="noopener">See 100 Mile Coach on the App Store</a></p></div>
`;
const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
// The race list a reader wants after this guide, by what the guide is about. Only lists that exist in this build are linked.
const LISTS = [
  [/50k|first-ultra|ultra-costs|glossary/, "/first-50k-races/", "Best first 50K races, ranked"], [/50-miler/, "/first-50-mile-races/", "Best first 50-mile races, ranked"], [/100k/, "/distance/100k/", "100K races compared"], [/200-mile/, "/distance/200-plus/", "200-mile races compared"],
  [/first-100|(?:pace|taper-for|fuel)-a-100/, "/first-100-mile-races/", "Best first 100-mile races, ranked"], [/first-100|lotteries|pick-a-2027/, "/100-mile-races-still-open-2027/", "100-mile races still open for 2027"],
  [/lotteries/, "/western-states-qualifiers/", "Western States qualifying races"], [/lotteries|pick-a-2027/, "/registration-2027/", "2027 entry and lottery dates"], [/pick-a-2027|first-ultra|50-miler/, "/ultramarathon-calendar-2027/", "2027 ultra calendar by month"],
];
const findRace = (g, { BASE, has }) => { const l = LISTS.filter(([re, p]) => re.test(g.slug) && has(p)); return l.length ? `<p class="note noprint" id="find-race"><b>Find a race:</b> ${l.map(([, p, t]) => `<a href="${BASE}${p}">${t}</a>`).join(" · ")}</p>\n` : ""; };
/** A line [[gel-ask:name]] in a guide becomes the question about our gel (gelask.mjs). */
const gelMarks = (html, version) => html.replace(/<p>\[\[gel-ask:([a-z0-9-]+)\]\]<\/p>/g, (_, src) => gelAsk(src, { version }));
const isPrintable = (g) => /checklist|log\b|first aid kit/i.test(g.title) || /printable/i.test(g.md.slice(0, 300));
const GUIDE_CSS = `<style>
.guide h2{margin-top:30px}.guide .planbox h2{margin-top:0}.guide p,.guide li{line-height:1.65}.guide ul,.guide ol{padding-left:22px}.guide li{margin:5px 0}
.guide ul.checks{list-style:none;padding-left:0}.guide .box{display:inline-block;width:14px;height:14px;border:2px solid currentColor;border-radius:3px;margin-right:6px;vertical-align:-2px}
.guide .tbl{overflow-x:auto;margin:14px 0}.guide table{border-collapse:collapse;width:100%;font-size:15px}.guide th,.guide td{border:1px solid #333;padding:7px 9px;text-align:left;vertical-align:top}
.guide .note-box{border-left:4px solid #92be2b;padding:10px 14px;margin:14px 0;background:rgba(146,190,43,.08)}
.guide hr{border:0;border-top:1px solid #333;margin:24px 0}.guide a{word-break:break-word}
.planlink{margin:-6px 0 18px;font-weight:700}.glist{columns:2 280px;column-gap:28px;padding-left:18px}.glist li{margin:6px 0;break-inside:avoid}
@media print{.guide hr{margin:7px 0;border-color:#bbb}.guide th,.guide td{border-color:#999;padding:3px 6px}.guide table{font-size:9pt}.guide .tbl{overflow:visible;margin:6px 0}
.guide .note-box{background:none;padding:3px 10px;margin:7px 0;break-inside:avoid}.guide .box{width:11px;height:11px;border-width:1.5px}.guide ul.checks{columns:2;column-gap:22px}.guide ul.checks li{padding-left:19px;text-indent:-19px}.guide{font-size:9.5pt}.guide p,.guide li{line-height:1.26}.guide li{margin:.5px 0}.guide p,.guide ul,.guide ol{margin-top:4px;margin-bottom:4px}.guide h2{margin-top:8px;font-size:12pt}.guide p:has(+ul),.guide p:has(+.tbl){break-after:avoid}.guide .tbl:not(:has(tbody tr:nth-child(11))){break-inside:avoid}}
</style>`;

export function guidesPages(guides, h) {
  const { BASE, ORIGIN, esc, page, planBox, appUrl } = h;
  if (!guides.length) return [];
  const out = [];
  const url = (g) => `${BASE}${GUIDES_PATH}${g.slug}/`;
  const catName = Object.fromEntries(CATS);
  for (const g of guides) {
    // The next 6 guides in the category, wrapping around, so every guide is linked by its neighbours. (Taking the first
    // 6 by title left the guides at the end of each category with no links except the index, job 667.)
    const cat = guides.filter((x) => x.category === g.category), at = cat.indexOf(g);
    const related = [...cat.slice(at + 1), ...cat.slice(0, at)].slice(0, 6);
    const printable = isPrintable(g);
    const [before, after] = splitForPlan(g);
    const box = `<div id="plan">${planBox(`guide:${g.slug}:${after ? "mid" : "end"}`, { line: g.planLine })}</div>${g.appLead ? appLine({ esc, appUrl, ct: "howto", label: `line:${g.slug}`, lead: g.appLead }) : ""}`;
    const body = `<p class="note noprint"><a href="${BASE}${GUIDES_PATH}">Ultra guides</a> › ${esc(catName[g.category] || "Guides")}</p>
<section class="hero"><div class="kicker">${esc(catName[g.category] || "Guide")}</div><h1>${esc(g.title)}</h1>
${printable ? `<p class="noprint"><button class="btn ghost" type="button" onclick="window.print()">Print this page</button></p>` : ""}</section>
<p class="planlink noprint"><a href="#plan">Free 12-week plan for your first 50K &darr;</a></p>
<article class="guide">${gelMarks(renderMd(before, esc), h.version)}${after ? `\n${box}\n${gelMarks(renderMd(after, esc), h.version)}` : ""}</article>
${g.updated ? `<p class="note">Last updated ${esc(day(g.updated))}.</p>\n` : ""}${findRace(g, h)}${g.app ? appBox(g, esc, appUrl, BASE) : ""}${after ? "" : box}
${related.length ? `<h2 class="noprint">More ${esc((catName[g.category] || "guides").toLowerCase())}</h2><ul class="glist noprint">${related.map((x) => `<li><a href="${url(x)}">${esc(x.title)}</a></li>`).join("")}</ul>` : ""}
<p class="noprint"><a href="${BASE}${GUIDES_PATH}">All ultra guides</a> · <a href="${BASE}/">Race-by-race course guides</a></p>`;
    out.push({ path: url(g), updated: g.updated, html: page({
      title: `${g.title} | 100 Mile Supply`, description: g.description, path: url(g), extraHead: GUIDE_CSS,
      jsonld: [{ "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description, url: `${ORIGIN}${url(g)}`, ...(g.published ? { datePublished: g.published, dateModified: g.updated } : {}),
        author: { "@type": "Organization", name: "100 Mile Supply" }, publisher: { "@type": "Organization", name: "100 Mile Supply" } },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Ultra guides", item: `${ORIGIN}${BASE}${GUIDES_PATH}` },
        { "@type": "ListItem", position: 2, name: g.title, item: `${ORIGIN}${url(g)}` }] },
      ...(g.faq && faqItems(g.md).length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqItems(g.md) }] : [])],
      body,
    }) });
  }
  const index = `<section class="hero"><div class="kicker">Free ultra guides</div><h1>Ultrarunning guides, from your first 50K to your first 100</h1>
<p class="sub">Training, pacing, fueling, feet, night running, crewing and printable checklists. Plain advice, with the research cited where there is some.</p></section>
${planBox("guides:index:top", { top: true })}
<h2>Free tools</h2><ul class="glist"><li><a href="${esc(SCORE_URL)}">${SCORE_TEXT}</a></li>${[...STATIC_TOOLS.filter(([, t]) => t !== SCORE_TEXT), ...TOOLS].map(([p, t]) => `<li><a href="${BASE}${p}">${esc(t)}</a></li>`).join("")}</ul>
${CATS.map(([k, name]) => { const list = guides.filter((g) => g.category === k); return list.length ? `<h2>${esc(name)}</h2><ul class="glist">${list.map((g) => `<li><a href="${url(g)}">${esc(g.title)}</a></li>`).join("")}</ul>` : ""; }).join("\n")}
<p>Looking for a specific race? <a href="${BASE}/">See the race-by-race course guides</a>.</p>`;
  out.push({ path: `${BASE}${GUIDES_PATH}`, html: page({ title: "Free Ultrarunning Guides: Training, Pacing, Fueling | 100 Mile Supply",
    description: "Free ultrarunning guides: first 50K to first 100-miler training, pacing, fueling, blisters, night running, crewing and printable race checklists.",
    path: `${BASE}${GUIDES_PATH}`, extraHead: GUIDE_CSS, body: index }) });
  return out;
}
