// "Check these with the race": a short note on every guide that has not been read a second time against the race's own pages.
// On Dec 23 2026, 54 guides were read that way, and the qualifier lines of all 136 were compared with the official lists. These are the kinds of facts and how many were wrong, out of date or missing:
// [checked, not right]. The guides were not picked at random (races in our videos, and guides a check had named), so treat the shares as rough.
export const FOUND = {
  date: [50, 0], start: [52, 2], cutoffs: [51, 7], price: [40, 1], entry: [35, 3], crew: [44, 9], drop_bags: [30, 4],
  refund: [48, 25], gear: [35, 13], forms: [27, 19], qualifier: [44, 15],
};
/** A kind is named in the note when at least a third of what we checked was not right. */
export const LIMIT = 1 / 3;
export const asks = (found = FOUND) => Object.keys(found).filter((k) => found[k][1] / found[k][0] >= LIMIT);
export const WORDS = {
  refund: "refund and deferral rules", gear: "required and banned gear", forms: "forms and check-in times", qualifier: "whether a finish counts as a qualifier",
};

// Guides read a second time -> how many facts.must_do entries they have once that reading's corrections are live.
// With fewer, the corrections are not in yet and the note stays. After reading another guide: put its corrections live and add it here.
export const READ = {
  "american-river-50": 5, "antelope-island-buffalo-run-50": 3, "badwater-135": 2, "black-canyon-100k": 2, "bull-run-run-50": 4, "canyons-100": 3,
  "chuckanut-50k": 5, "co-canal-100": 3, "collegiate-peaks-50": 3, "georgia-death-race": 4, "gorge-waterfalls-100k": 3, "hardrock-100": 2,
  "hellbender-100": 3, "hurt-100": 4, "ice-age-trail-50": 2, "javelina-jundred": 1, "lake-martin-50": 2, "lake-sonoma-50": 4, "leadville-100": 1,
  "manitous-revenge": 2, "massanutten-mountain-trails-100-mile-run-mmt-100": 3, "miwok-100k-trail-race": 4, "moab-240": 5, "pikes-peak-ascent": 4,
  "pikes-peak-marathon": 4, "quad-rock-50": 2, "rocky-raccoon-100": 3, "run-rabbit-run-100": 3, "salt-flats-100": 3, "san-diego-100": 5,
  "sean-obrien-100k": 2, "siskiyou-out-back-100k": 1, "superior-100": 4, "tunnel-hill-100": 4, "umstead-100": 3, "wasatch-100": 4,
  "way-too-cool-50k": 3, "white-river-50-mile-endurance-run": 3, "worlds-end-100k": 3, "zion-100": 4, "zumbro-100": 4,
  // Second reading by nd-0040-f
  "quicksilver-100k": 3, "cruel-jewel-100": 4, "tillamook-burn-50": 3, "keys-100": 3, "berryman-50": 3, "highball-to-thurmond-ultra-and-relay": 3,
  "bishop-high-sierra-100k": 2, "smith-rock-classic-50": 2, "scout-mountain-ultras-100-mile": 4, "cayuga-trails-50": 3, "rabid-raccoon-100": 3, "mohican-100": 3,
  // Second reading by nd-0125-f, December 23, 2026
  "old-dominion-100": 4, "deadwood-mickelson-trail-marathon": 3, "steamboat-marathon": 3, "laurel-highlands-ultra": 3, "kettle-moraine-100": 6, "bighorn-100": 3,
  "broken-arrow-skyrace": 3, "san-juan-solstice-50": 3, "grandmas-marathon": 3, "tahoe-200": 4, "black-hills-100": 3, "leadville-trail-marathon": 4,
  "western-states-100": 3, "running-with-the-devil": 2,
  // Second reading by nd-0230-e, December 23, 2026
  "missoula-marathon": 2, "afton-50k": 3, "finger-lakes-50": 4, "silverheels-100-mile": 4, "brink-100": 3, "mount-hood-50": 4,
  "silver-rush-50": 4, "high-lonesome-100": 5, "cascade-crest-100": 3, "ouray-100": 4, "tahoe-rim-trail-100": 5, "vermont-100": 6,
  "speedgoat-50k": 4, "minnesota-voyageur-trail-ultramarathon": 3,
  // Second reading by nd-0320-a, December 23, 2026
  "outlaw-100": 4, "lovit-100": 3, "old-pueblo-50": 3, "pistol-ultra-100": 4, "potawatomi-trail-100": 3, "hyner-trail-challenge-50k": 4,
  "cocodona-250": 5, "crazy-mountain-100": 5, "lean-horse-100": 3, "burning-river-100": 4, "never-summer-100k": 5, "loopy-looper-100-mile": 4,
  "ute-100": 3, "waldo-100k": 4, "bigfoot-200": 5, "eastern-states-100": 5, "twisted-branch-100k": 3,
  // Second reading by nd-0400-d, December 23, 2026 (live January 1, 2027)
  "angeles-crest-100-mile-endurance-run-ac100": 5, "arkansas-traveller-100": 3, "bear-100": 5, "brazos-bend-100": 4, "bryce-canyon-100": 4,
  "cactus-rose-100-mile": 5, "canal-corridor-100": 4, "chicago-lakefront-50": 2, "cuyamaca-100k": 3, "des-moines-marathon": 2,
  "door-county-fall-50": 4, "grindstone-100": 5, "guthrie-wineglass-marathon": 4, "hennepin-hundred": 5, "imtuf-100": 2,
  "indiana-trail-100": 2, "jfk-50": 2, "kodiak-100": 3, "lake-liberty-trail-runs": 3,
  // Second reading by nd-0400-e, December 23, 2026 (live January 1, 2027)
  "mammoth-trailfest-50k": 3, "marquette-marathon": 3, "midstate-massive-ultra-trail-100-mile": 3, "mines-of-spain-100": 5, "mogollon-monster-100": 4,
  "mount-desert-island-marathon": 6, "mountain-lakes-100": 6, "oil-creek-100-trail-runs": 4, "pine-creek-challenge": 5, "pinhoti-100": 6,
  "plain-100-endurance-runs": 3, "quad-cities-marathon": 3, "rio-del-lago-100": 1, "sangre-de-cristo-100-mile": 5, "the-rut-mountain-runs": 4,
  "tussey-mountainback-50-mile-relay-and-ultramarathon": 4, "twin-cities-marathon": 4, "vermont-50-ultra-run": 5, "yeti-100": 2,
};
export const isRead = (r) => (Object.hasOwn(READ, r.slug) && (Array.isArray(r.facts?.must_do) ? r.facts.must_do.length : 0) >= READ[r.slug])
  // Guides from the newer writer carry an answer, or "looked and not found", with a source for each of these.
  || ["refund", "gear", "forms"].every((k) => r.facts?.rules?.[k] && "answer" in r.facts.rules[k] && /^https?:\/\//.test(r.facts.rules[k].source_url ?? ""));

export function checkRaceNote(r, { esc }) {
  if (isRead(r) || !/^https?:\/\//.test(r.website || "")) return "";
  const qualifies = /qualif/i.test(JSON.stringify([r.facts?.entry, r.content?.faq]) || "");
  const list = asks().filter((k) => k !== "qualifier" || qualifies).map((k) => WORDS[k]), last = list.pop();
  return `<p class="note" id="check-race"><b>Check these with the race:</b> ${esc(list.length ? `${list.join(", ")}, and ${last}` : last)}. This guide may be incomplete or out of date on these. <a href="${esc(r.website)}" rel="nofollow noopener" target="_blank">Race website</a></p>`;
}
