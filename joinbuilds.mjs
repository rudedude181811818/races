// Joins build triggers that come close together, so ten changes in a row make one or two builds and not ten (each build reads the
// whole race export). On Dec 22 2026, 28 merges and 25 hand-started runs came in under 5 hours, and nearly every one was a build.
// The rule, for every run of build.yml (GitHub runs one at a time and keeps only the newest waiting one):
//   1. Covered: if the site that is up was built from the newest code, and that build started after this run was asked for, it already
//      holds this change. Nothing is built.
//   2. Too soon: builds start at least GAP apart (also after a failed one, so a busy database is not asked again right away). The run
//      waits, and only then takes the newest code and data, so everything that arrived while it waited is in the same build.
//   3. Otherwise it builds at once. A single change is as fast as before.
// The last change is never lost: a trigger is only skipped when a published build started later than it. When anything is unknown, it builds.
import { appendFileSync, readFileSync } from "node:fs";
import { readJson } from "./readdb.mjs";

export const GAP_MS = 15 * 60000;
const SKEW_MS = 30000; // clocks of GitHub and the build computer can differ a little; in doubt, build

/** What to do with a run. Times in ms, null when unknown. asked: when the run was triggered; built, sha: start and code of the published build; head: newest code. */
export function plan({ now, asked, built, sha, head, failed = null, force = false }) {
  if (force) return { build: true, waitMs: 0, why: "allow_smaller is ticked, so no waiting" };
  if (asked && built && sha && sha === head && built > asked + SKEW_MS) return { build: false, waitMs: 0, why: "the site that is up was built after this was asked for, from the same code" };
  const last = Math.max(built || 0, failed || 0), waitMs = Math.min(Math.max(last + GAP_MS - now, 0), GAP_MS);
  return { build: true, waitMs: last ? waitMs : 0, why: last && waitMs ? "the last build was under 15 minutes ago; changes that arrive meanwhile join this one" : "no build in the last 15 minutes" };
}

const time = (s) => Date.parse(s || "") || null;
/** The run's own facts. A question GitHub does not answer is null, and that never skips a build. */
export async function facts(env, ask = readJson) {
  const get = (path) => ask(`${env.GITHUB_API_URL}/repos/${env.GITHUB_REPOSITORY}/actions/${path}`, { what: "GitHub", headers: { authorization: `Bearer ${env.GH_TOKEN}`, accept: "application/vnd.github+json" }, tries: 2, waitMs: 2000, timeoutMs: 20000 })
    .catch((e) => { console.log(e.message); return null; });
  let live = {};
  try { live = JSON.parse(readFileSync(env.LAST_MANIFEST, "utf8")); } catch { /* first publish */ }
  const run = await get(`runs/${env.GITHUB_RUN_ID}`);
  const bad = await get(`workflows/build.yml/runs?status=failure&branch=${encodeURIComponent(env.GITHUB_REF_NAME)}&per_page=1`);
  return {
    now: Date.now(), built: time(live.built), sha: live.sha || null, head: env.HEAD_SHA || null, failed: time(bad?.workflow_runs?.[0]?.updated_at), force: env.ALLOW_SMALLER === "true",
    asked: Number(env.GITHUB_RUN_ATTEMPT) > 1 ? null : time(run?.created_at), // "Re-run" keeps the old time, and whoever pressed it wants a build
  };
}

if (import.meta.main ?? process.argv[1]?.endsWith("joinbuilds.mjs")) {
  const p = plan(await facts(process.env)), line = p.build ? (p.waitMs ? `Building in ${Math.ceil(p.waitMs / 60000)} min: ${p.why}` : `Building now: ${p.why}`) : `Not building: ${p.why}`;
  console.log(`::notice::${line}`);
  if (process.env.JOIN_DRY !== "true") await new Promise((ok) => setTimeout(ok, p.waitMs));
  appendFileSync(process.env.GITHUB_OUTPUT, `build=${p.build}\n`);
}
