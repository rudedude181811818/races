// Pictures of the aid station table under each race guide (100milesupply.com/img/aid/), Dec 31 2026.
// The picture is drawn once from the finished table. A guide shows it only while its table still says the same:
// the manifest holds a hash of the table's words, so a changed cutoff takes the old picture off by itself.
import { createHash } from "node:crypto";
const ent = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " " };
const words = (s) => s.replace(/<[^>]+>/g, "").replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&(amp|lt|gt|quot|nbsp);/g, (_, k) => ent[k]).replace(/\s+/g, " ").trim();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
export function aidTable(page) {
  const at = page.indexOf('id="cutoffs"'); if (at < 0) return null;
  const from = page.indexOf("<table>", at), to = page.indexOf("</table>", from); if (from < 0 || to < 0) return null;
  const html = page.slice(from, to), cells = (r, t) => [...r.matchAll(new RegExp(`<${t}[^>]*>(.*?)</${t}>`, "gs"))].map((m) => words(m[1]));
  const head = cells(html, "th"), rows = [...html.slice(html.indexOf("<tbody>")).matchAll(/<tr>(.*?)<\/tr>/gs)].map((m) => cells(m[1], "td"));
  const sig = createHash("sha1").update([head, ...rows].map((r) => r.join("|")).join("\n")).digest("hex").slice(0, 12);
  return { head, rows, sig, end: to + 8 };
}
/** Adds the picture under the table of a finished race guide. Returns the page unchanged if there is none or the table moved on. */
export function withAidPicture(page, slug, manifest) {
  const m = manifest[slug]; if (!m || page.includes("/img/aid/")) return page;
  const t = aidTable(page); if (!t || t.sig !== m.sig) return page;
  const src = `/img/aid/${m.file}`, note = page.indexOf("</p>", t.end); if (note < 0) return page;
  const fig = `\n<figure class="noprint" style="display:flex;gap:16px;align-items:center;margin:18px 0"><a href="${src}" target="_blank" rel="noopener" style="flex:0 0 132px"><img src="${src}" width="${m.w}" height="${m.h}" loading="lazy" alt="${esc(m.alt)}" style="display:block;width:132px;height:176px;object-fit:cover;object-position:top;border-radius:8px"></a><figcaption><b>No signal out there?</b><br><a href="${src}" target="_blank" rel="noopener">Open this chart as a picture</a> and save it on your phone, or send it to your crew.</figcaption></figure>`;
  return page.slice(0, note + 4) + fig + page.slice(note + 4);
}
/** Printable charts that stand on their page as a picture already: page -> pictures. The trails lie with the shop's files, not in this repo. */
export const CHART_PICS = {
  "1000-miles-in-a-year": ["/races/assets/2027-1000-mile-chart.webp", "/img/charts/1000-mile-tracker-2027-mountain-trail.webp", "/img/charts/500-mile-tracker-2027-mountain-trail.webp", "/img/charts/2027-mile-tracker-2027-mountain-trail.webp"],
  "100-miles-in-january": ["/races/assets/january-2027-100-mile-chart.webp", "/img/charts/100-mile-tracker-mountain-trail.webp"],
};
/** Google picture search: adds the pictures to the page's own line in the sitemap. pics = [slug, path of the picture], only for pages that really show it. */
export function withSitemapPictures(xml, pics, base = "https://100milesupply.com") {
  let n = xml.includes("xmlns:image=") ? xml : xml.replace("<urlset ", '<urlset xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" ');
  for (const [slug, src] of pics) {
    const at = n.indexOf(`<loc>${base}/races/${slug}/</loc>`), end = n.indexOf("</url>", at); if (at < 0) continue;
    n = `${n.slice(0, end)}<image:image><image:loc>${base}${src}</image:loc></image:image>${n.slice(end)}`;
  }
  return n;
}
