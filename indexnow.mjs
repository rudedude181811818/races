// Tells Bing/IndexNow about race pages published or updated in the last 6 hours,
// but only once 100milesupply.com/races is actually serving this site (proxy live).
const EXPORT_URL = "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-engine?route=export";
const HOST = "100milesupply.com";
const live = await fetch(`https://${HOST}/races/`).then((r) => r.text()).catch(() => "");
if (!live.includes('content="100ms-races"')) { console.log("100milesupply.com/races not live yet; skipping IndexNow"); process.exit(0); }
const data = await (await fetch(EXPORT_URL)).json();
const since = Date.now() - 6 * 3600 * 1000;
const fresh = (data.races || []).filter((r) => Date.parse(r.published_at || 0) > since || Date.parse(r.updated_at || 0) > since);
if (!fresh.length) { console.log("nothing new"); process.exit(0); }
const urlList = [`https://${HOST}/races/`, ...fresh.map((r) => `https://${HOST}/races/${r.slug}/`)];
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST", headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: data.indexnow_key, keyLocation: `https://${HOST}/races/${data.indexnow_key}.txt`, urlList }),
});
console.log("IndexNow", res.status, urlList.length, "urls");
