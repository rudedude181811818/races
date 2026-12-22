// Tells Bing/IndexNow about race pages published or updated in the last 26 hours (the "every 3h"
// cron really fires every ~16-20h, so a 6h window missed most edits), plus the hub pages that list them,
// plus the 2027 registration calendar and the first-100 / first-50K rankings (they list every race), but only once 100milesupply.com/races is actually serving this site (proxy live).
const EXPORT_URL = "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-engine?route=export";
const HOST = "100milesupply.com";
const live = await fetch(`https://${HOST}/races/`).then((r) => r.text()).catch(() => "");
if (!live.includes('content="100ms-races"')) { console.log("100milesupply.com/races not live yet; skipping IndexNow"); process.exit(0); }
const data = await (await fetch(EXPORT_URL)).json();
const since = Date.now() - 26 * 3600 * 1000;
const fresh = (data.races || []).filter((r) => Date.parse(r.published_at || 0) > since || Date.parse(r.updated_at || 0) > since);
if (!fresh.length) { console.log("nothing new"); process.exit(0); }
// distance/state hub pages from the freshly built sitemap (they list the changed races)
let hubs = [];
try {
  const { readFileSync } = await import("node:fs");
  hubs = [...readFileSync(`${process.env.OUT || "out"}/sitemap.xml`, "utf8").matchAll(/<loc>([^<]+\/races\/(?:distance\/|state\/|ultramarathon)[^<]+)<\/loc>/g)].map((m) => m[1]);
} catch { /* sitemap not found: send the race pages only */ }
const urlList = [...new Set([`https://${HOST}/races/`, `https://${HOST}/races/registration-2027/`, `https://${HOST}/races/first-100-mile-races/`, `https://${HOST}/races/first-50-mile-races/`, `https://${HOST}/races/first-50k-races/`, `https://${HOST}/races/western-states-qualifiers/`, `https://${HOST}/races/hardrock-100-qualifiers/`, `https://${HOST}/races/guides/`, ...fresh.map((r) => `https://${HOST}/races/${r.slug}/`), ...hubs])];
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST", headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: data.indexnow_key, keyLocation: `https://${HOST}/races/${data.indexnow_key}.txt`, urlList }),
});
console.log("IndexNow", res.status, urlList.length, "urls");
