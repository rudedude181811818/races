// Is this script fit to become an episode? Used before the voices are rendered (next.mjs) and again right before publishing (publish.py).
// Limits: the two episodes Max approved have 91 and 109 lines and about 1,300 words, 8 to 9 minutes of talk.
// usage from Python: node podcast/bot/script.mjs episode.json episodes.json  (prints the problem, or nothing when it is fine)
import { readFileSync } from "node:fs";

export const MIN_LINES = 20, MIN_WORDS = 480, MAX_WORDS = 4500; // about 3 and 28 minutes
const text = (s) => (typeof s === "string" ? s.trim() : "");
const same = (a, b) => text(a).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() === text(b).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Why this script must not be published, or null. eps = podcast/episodes.json. */
export function scriptProblem(ep, eps) {
  if (!Number.isInteger(ep?.id)) return "it has no id";
  if (!text(ep.title)) return "it has no title";
  if (!text(ep.summary)) return "it has no summary";
  if (!Array.isArray(ep.lines) || ep.lines.length < MIN_LINES) return `it has ${Array.isArray(ep.lines) ? ep.lines.length : "no"} lines, at least ${MIN_LINES} are needed`;
  const empty = ep.lines.findIndex((l) => !/[a-z0-9]/i.test(text(l?.t)));
  if (empty >= 0) return `line ${empty + 1} has no words`;
  const words = ep.lines.reduce((n, l) => n + text(l.t).split(/\s+/).length, 0);
  if (words < MIN_WORDS || words > MAX_WORDS) return `it has ${words} words, ${MIN_WORDS} to ${MAX_WORDS} are needed`;
  // The same episode twice. A remake (replaces_n) may look like the one it replaces, and like no other.
  if (eps.some((e) => e.db_id === ep.id)) return "it is already published";
  if (ep.replaces_n != null && !eps.some((e) => e.n === ep.replaces_n)) return `it replaces episode ${ep.replaces_n}, which does not exist`;
  const twin = eps.find((e) => e.n !== ep.replaces_n && (same(e.title, ep.title) || (ep.race_slug && ep.kind === "race" && e.kind === "race" && e.race_slug === ep.race_slug)));
  return twin ? `episode ${twin.n} (${twin.title}) is already about this` : null;
}

if (process.argv[1]?.endsWith("script.mjs")) {
  const [ep, eps] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, "utf8")));
  process.stdout.write(scriptProblem(ep, eps) || "");
}
