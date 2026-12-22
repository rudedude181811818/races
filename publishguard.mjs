// The rule for publishing: a build that has no races, or far fewer than the site already shows, is refused.
// A refused build exits with an error before it touches out/, the workflow stops there, and the site that is up stays up.
// The last published count comes from manifest.json on the gh-pages branch (build.yml saves it and passes LAST_MANIFEST).
import { readFileSync } from "node:fs";

export const KEEP_SHARE = 0.9; // a new build needs at least 90% of the races that are live now

/** Races a page can be built from. Rows without content or facts are skipped by the build, so they must not count here either. */
export const usableRaces = (data) => (Array.isArray(data?.races) ? data.races : []).filter((r) => r && r.slug && r.content && r.facts);

/** Why this export must not be published, or null when it is fine. last = races on the live site, or null when there is no site yet. */
export function refusal(data, last, allowSmaller = false) {
  const n = new Set(usableRaces(data).map((r) => r.slug)).size;
  if (!n) return `the export has no usable races (${Array.isArray(data?.races) ? data.races.length : "no"} rows)`; // never allowed, with or without the override
  if (last != null && !allowSmaller && n < last * KEEP_SHARE) return `the export has ${n} usable races and the live site has ${last}; under ${KEEP_SHARE * 100}% is refused`;
  return null;
}

/** Races in the last published manifest. "" = not given (a build on your own computer), "none" = first publish. A file that cannot be read stops the build. */
export function lastCount(path) {
  if (!path || path === "none") return null;
  const m = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(m.races) || !m.races.length) throw new Error(`${path} lists no races, so the size of the live site is unknown`);
  return new Set(m.races.map((r) => r.slug)).size; // counted the same way as the new export
}
