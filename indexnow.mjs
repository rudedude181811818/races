// Tells Bing/IndexNow about the pages whose words changed in this build, and about race pages published or updated in the last 26 hours (the "every 3h"
// cron really fires every ~16-20h, so a 6h window missed most edits), plus the hub pages that list them,
// plus the 2027 registration calendar and the first-100 / first-50K rankings (they list every race), but only once 100milesupply.com/races is actually serving this site (proxy live).
// Runs after the site is published, so it never reads the database again (everything it needs is in the manifest.json and sitemap.xml
// the build just wrote) and it never turns a good publish red: a problem here is a yellow warning and the next build pings again.
import { readFileSync } from "node:fs";
const HOST = "100milesupply.com", SITE = `https://${HOST}/races`, OUT = process.env.OUT || "out";
const HUBS = ["", "registration-2027/", "100-mile-races-still-open-2027/", "entry-dates-table/", "data/", "first-100-mile-races/", "first-50-mile-races/", "first-50k-races/", "western-states-qualifiers/", "hardrock-100-qualifiers/", "guides/", "when-to-start-training-for-a-100-miler/"];

/** The addresses to send, or [] when no race changed. Only pages in the sitemap: a hub that was not built today is a redirect. */
export function changedUrls(manifest, locs, now = Date.now()) {
  const since = now - 26 * 3600 * 1000, isNew = (t) => Date.parse(t || 0) > since;
  const fresh = (manifest.races || []).filter((r) => isNew(r.published_at) || isNew(r.updated_at)).map((r) => `${SITE}/${r.slug}/`);
  const words = manifest.changed || []; // pages whose words this build changed, also when the race row did not (pagedates.mjs)
  if (!fresh.length) return words.filter((u) => locs.includes(u));
  const lists = locs.filter((u) => /\/races\/(?:distance\/|state\/|ultramarathon)/.test(u)); // they list the changed races
  return [...new Set([...HUBS.map((h) => `${SITE}/${h}`), ...fresh, ...lists, ...words])].filter((u) => locs.includes(u));
}

async function ping() {
  const live = await fetch(`${SITE}/`, { signal: AbortSignal.timeout(30000) }).then((r) => r.text()).catch(() => "");
  if (!live.includes('content="100ms-races"')) return "100milesupply.com/races not live yet; skipping IndexNow";
  const manifest = JSON.parse(readFileSync(`${OUT}/manifest.json`, "utf8"));
  const locs = [...readFileSync(`${OUT}/sitemap.xml`, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const urlList = changedUrls(manifest, locs), key = manifest.indexnow_key;
  if (!urlList.length) return "nothing new";
  if (!key) throw new Error("the race export had no indexnow_key");
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ host: HOST, key, keyLocation: `${SITE}/${key}.txt`, urlList }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${urlList.length} urls`);
  return `IndexNow ${res.status} ${urlList.length} urls`;
}
if (import.meta.main ?? process.argv[1]?.endsWith("indexnow.mjs")) {
  try { console.log(await ping()); } catch (e) { console.log(`::warning::The site is published, but IndexNow was not told: ${e.message}`); }
}
