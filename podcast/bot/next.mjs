// Find the oldest fact-checked script (status ready) that is not in podcast/episodes.json yet.
// Writes episode.json and sets the GitHub output has_work=true|false.
import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
const KEY = "sb_publishable_LQ6IgwAKwQwHomzFB5HAnA_CsjuQBsZ"; // public read-only key; RLS only exposes ready/published scripts
const url = "https://qgwbrwqyeyvrilwemtvy.supabase.co/rest/v1/podcast_episodes?status=eq.ready&select=id,kind,title,summary,lines,race_slug,replaces_n&order=id.asc";
const rows = await (await fetch(url, { headers: { apikey: KEY } })).json();
const done = new Set(JSON.parse(readFileSync("podcast/episodes.json", "utf8")).map((e) => e.db_id).filter(Boolean));
const next = Array.isArray(rows) ? rows.find((r) => !done.has(r.id) && Array.isArray(r.lines) && r.lines.length >= 20) : null;
if (next) writeFileSync("episode.json", JSON.stringify(next));
console.log(next ? `next: #${next.id} ${next.title} (${next.lines.length} lines)` : `nothing to render (${Array.isArray(rows) ? rows.length : JSON.stringify(rows)})`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `has_work=${next ? "true" : "false"}\n`);
