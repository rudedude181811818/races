// Builds newsletter/longrun-bank.sql: The Long Run tip/gear rows made from guides/*.md (run: node newsletter/longrun-bank.mjs > newsletter/longrun-bank.sql). Loaded once into ms_longrun_bank on Dec 18 2026.
import { loadGuides, renderMd } from "../guides.mjs";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const G = Object.fromEntries(loadGuides().map((g) => [g.slug, g]));
const TIPS = ["treadmill-training-for-ultras","running-ultras-in-the-cold","strength-training-for-ultrarunners","how-to-pick-your-first-100-mile-race","how-to-fuel-a-100-mile-race","how-to-run-downhill-in-an-ultra","hydration-and-sodium-for-a-100","how-to-pace-a-100-mile-race","the-mental-game-in-a-100-miler","blisters-in-a-100-miler","hill-and-power-hiking-training","how-to-taper-for-a-100-mile-race","fix-nausea-and-stomach-problems-in-an-ultra","running-through-the-night-in-a-100","heat-training-for-ultras","how-to-move-fast-through-aid-stations","sleep-deprivation-in-a-100-mile-race","recovering-after-a-100-mile-race","how-to-prevent-chafing-in-an-ultra","when-to-drop-or-push-on","running-ultras-in-rain-and-mud","pacing-an-ultra-with-a-gps-watch","mental-toughness-for-a-100-mile-race","common-ultra-injuries","100-mile-drop-bag-strategy","how-to-run-your-first-50-miler"];
const GEAR = ["weekly-ultra-training-log","headlamps-and-night-gear","100-mile-gear-checklist","trekking-poles-for-a-100-mile-race","how-to-choose-trail-shoes-for-ultras","100-mile-drop-bag-checklist","ultra-first-aid-kit-checklist","crew-car-checklist","100-mile-race-morning-checklist","100-mile-post-race-recovery-checklist"];
const link = (g, part) => `https://100milesupply.com/races/guides/${g.slug}/?utm_source=email&utm_medium=newsletter&utm_campaign=longrun&utm_content=${part}`;
const A = (h, t) => `<a href="${esc(h)}" style="color:#d9480f;font-weight:700">${esc(t)}</a>`;
function summary(g) {
  const md = g.md.replace(/^\*[^\n]*\*\n/m, "");
  const paras = md.split(/\n\s*\n/).filter((p) => p.trim() && !/^(#|-|\||\*|>|\d\.|---|☐)/.test(p.trim()));
  let first = paras[0] || g.description;
  const m = md.match(/^## (The short version|Quick checklist)\n+((?:[-*] .*\n?)+)/m);
  const bullets = m ? m[2].trim().split("\n").map((l) => l.replace(/^[-*] /, "")) : [];
  return { first, bullets };
}
const plain = (s) => renderMd(s, esc).replace(/^<p>|<\/p>$/g, "").replace(/<a /g, '<a style="color:#d9480f" ');
const rows = [];
for (const s of TIPS) { const g = G[s]; if (!g) throw new Error(s); const { first, bullets } = summary(g);
  const body = `<p style="margin:0 0 10px">${plain(first)}</p>${bullets.length ? `<ul style="margin:0 0 10px;padding-left:20px">${bullets.map((b) => `<li>${plain(b)}</li>`).join("")}</ul>` : ""}<p style="margin:0">${A(link(g, "tip"), "Read the full guide")}</p>`;
  rows.push(["tip", g.title.replace(/:.*$/, ""), body]); }
for (const s of GEAR) { const g = G[s]; if (!g) throw new Error(s); const { first } = summary(g);
  const printable = /checklist|log/i.test(g.title);
  rows.push(["gear", (printable ? "Free printable: " : "") + g.title.replace(/:.*$/, ""), `<p style="margin:0 0 10px">${plain(printable ? g.description : first)}</p><p style="margin:0">${A(link(g, "gear"), printable ? "Open and print it" : "Read the guide")}</p>`]); }
const q = (s) => "$q$" + s + "$q$";
console.log("insert into ms_longrun_bank (kind, title, body_html) values\n" + rows.map((r) => `(${q(r[0])}, ${q(r[1])}, ${q(r[2])})`).join(",\n") + ";");
