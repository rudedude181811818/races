// The rule for publishing: a build that has no races, or far fewer than the site already shows, is refused.
// A refused build exits with an error before it touches out/, the workflow stops there, and the site that is up stays up.
// The last published count comes from manifest.json on the gh-pages branch (build.yml saves it and passes LAST_MANIFEST).
import { readFileSync } from "node:fs";

export const KEEP_SHARE = 0.9; // a new build needs at least 90% of the races that are live now

const filled = (o) => !!o && typeof o === "object" && Object.keys(o).length > 0;
/**
 * Races a page can be built from: a slug, a page title and at least one fact. The build skips the rest, so they must not count here either.
 * An empty {} is not enough: without a title the build crashes, and with no facts it would publish a guide that says nothing.
 */
export const usableRaces = (data) => (Array.isArray(data?.races) ? data.races : []).filter((r) => r && r.slug && typeof r.content?.title === "string" && r.content.title && filled(r.facts));
/** Slugs of the rows usableRaces() leaves out, for a warning in the build log: one bad row must not hold up the other guides, or vanish unseen. */
export const skippedRaces = (data) => { const ok = new Set(usableRaces(data)); return (Array.isArray(data?.races) ? data.races : []).filter((r) => !ok.has(r)).map((r) => r?.slug || "(no slug)"); };

/** What can be bought on the guides right now. */
export const offerKeys = (data) => Object.keys(data?.offers || {}).filter((k) => data.offers[k]?.link);

/**
 * Why this export must not be published, or null when it is fine. last = races on the live site, or null when there is no site yet.
 * lastOffers = what the live site sells: an export that lost every buy link would turn all guides into "opening soon".
 */
export function refusal(data, last, allowSmaller = false, lastOffers = []) {
  const n = new Set(usableRaces(data).map((r) => r.slug)).size;
  if (!n) return `the export has no usable races (${Array.isArray(data?.races) ? data.races.length : "no"} rows)`; // never allowed, with or without the override
  if (last != null && !allowSmaller && n < last * KEEP_SHARE) return `the export has ${n} usable races and the live site has ${last}; under ${KEEP_SHARE * 100}% is refused`;
  if (lastOffers.length && !allowSmaller && !offerKeys(data).length) return `the export has no buy links and the live site sells ${lastOffers.join(" and ")}`;
  return null;
}

const manifest = (path) => (!path || path === "none" ? null : JSON.parse(readFileSync(path, "utf8")));
/** Races in the last published manifest. "" = not given (a build on your own computer), "none" = first publish. A file that cannot be read stops the build. */
export function lastCount(path) {
  const m = manifest(path);
  if (!m) return null;
  if (!Array.isArray(m.races) || !m.races.length) throw new Error(`${path} lists no races, so the size of the live site is unknown`);
  return new Set(m.races.map((r) => r.slug)).size; // counted the same way as the new export
}
/** Offers in the last published manifest. A manifest from before this rule doesn't say, so nothing is compared that one time. */
export const lastOffers = (path) => { const o = manifest(path)?.offers; return Array.isArray(o) ? o : []; };
