// Find the oldest fact-checked script (status ready) that is not in podcast/episodes.json yet.
// Writes episode.json and sets the GitHub output has_work=true|false. This is the only database read of the podcast run:
// the render and publish jobs get episode.json as an artifact.
import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { readJson, stop } from "../../readdb.mjs";
const KEY = "sb_publishable_LQ6IgwAKwQwHomzFB5HAnA_CsjuQBsZ"; // public read-only key; RLS only exposes ready/published scripts
const url = "https://qgwbrwqyeyvrilwemtvy.supabase.co/rest/v1/podcast_episodes?status=eq.ready&select=id,kind,title,summary,lines,race_slug,replaces_n&order=id.asc";
const rows = await readJson(url, { what: "Podcast script list", headers: { apikey: KEY }, waitMs: Number(process.env.DB_WAIT_MS || 15000), problem: (j) => (Array.isArray(j) ? null : `not a list: ${JSON.stringify(j).slice(0, 120)}`) })
  .catch((e) => stop(`No episode was looked for, the next run tries again. ${e.message}`));
const done = new Set(JSON.parse(readFileSync("podcast/episodes.json", "utf8")).map((e) => e.db_id).filter(Boolean));
const next = rows.find((r) => !done.has(r.id) && Array.isArray(r.lines) && r.lines.length >= 20) || null;
if (next) writeFileSync(process.env.EPISODE_FILE || "episode.json", JSON.stringify(next));
console.log(next ? `next: #${next.id} ${next.title} (${next.lines.length} lines)` : `nothing to render (${rows.length} ready)`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `has_work=${next ? "true" : "false"}\n`);
