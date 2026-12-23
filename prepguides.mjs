// "Guides that fit this race" on each race guide (sprint job 642, Dec 21 2026). Data-built, no AI text:
// one how-to guide for the condition that stands out most in this race's own numbers (heat, cold, rain, climbs, altitude, descents),
// plus one for its distance. New race guides get theirs automatically.
const r0 = (n) => Math.round(Number(n)).toLocaleString("en-US");
const hrs = (n) => String(Math.round(Number(n) * 10) / 10);

export function prepGuides(r, group, guides, townName) {
  const f = r.facts || {}, w = r.weather || {}, mi = Number(f.distance_mi || r.distance_mi || 0);
  const up = mi && f.elevation_gain_ft ? f.elevation_gain_ft / mi : 0, down = mi && f.elevation_loss_ft ? f.elevation_loss_ft / mi : 0;
  const town = townName || "the start town", lim = Number(f.time_limit_hours) || 0, high = Number(f.high_point_ft) || 0;
  const has = (slug) => guides.find((g) => g.slug === slug);

  // [strength, guide, reason]. Strength 1 = clearly worth preparing for; bigger = stands out more.
  const conditions = [
    w.avg_high_f >= 82 && [1 + (w.avg_high_f - 82) / 6, "heat-training-for-ultras", `The average high around race day is ${w.avg_high_f}°F in ${town}.`],
    w.avg_low_f != null && w.avg_low_f <= 38 && [1 + (38 - w.avg_low_f) / 7, "running-ultras-in-the-cold", `The average low around race day is ${w.avg_low_f}°F in ${town}.`],
    w.rain_day_pct >= 45 && [1 + (w.rain_day_pct - 45) / 12, "running-ultras-in-rain-and-mud", `It has rained on ${w.rain_day_pct}% of days around race day in ${town}.`],
    up >= 120 && [1 + (up - 120) / 70, "hill-and-power-hiking-training", `${r0(f.elevation_gain_ft)} ft of climbing, about ${r0(up)} ft per mile.`],
    high >= 9000 && [1.5 + (high - 9000) / 1500, "running-ultras-at-altitude", `The course goes up to ${r0(high)} ft, where the air is thin.`],
    down >= 60 && down > up * 1.2 && [1.5 + (down - 60) / 70, "how-to-run-downhill-in-an-ultra", `More down than up: ${r0(f.elevation_loss_ft)} ft of descent.`],
  ].filter(Boolean).filter((x) => has(x[1])).sort((a, b) => b[0] - a[0]);

  const night = lim >= 24 ? `The ${hrs(lim)}-hour limit means most runners will be out overnight.` : "Most runners will be out after dark.";
  const byDistance = {
    "200-plus": [["how-to-run-your-first-200-mile-race", "Sleep stops, crew rules and drop bags for a race this long."], ["sleep-deprivation-in-a-100-mile-race", "At this distance you need a sleep plan."], ["100-mile-drop-bag-strategy", "Several days out means more to plan for in your drop bags."]],
    "100-mile": [["running-through-the-night-in-a-100", night], ["how-to-pace-a-100-mile-race", "How to hold back early and still beat the cutoffs."]],
    "100k": [["how-to-run-your-first-100k", "New to the distance? Start here."], ["ultra-fueling-schedule-by-the-hour", lim ? `Up to ${hrs(lim)} hours on course is a lot of eating to plan.` : "A long day on course is a lot of eating to plan."], ["how-to-move-fast-through-aid-stations", "Easy minutes to save over a long day."]],
    "50-mile": [["how-to-run-your-first-50-miler", "New to the distance? Start here."], ["how-to-move-fast-through-aid-stations", "Easy minutes to save over a long day."]],
    "50k": [["how-to-run-your-first-50k", "New to the distance? Start here."], ["pacing-an-ultra-with-a-gps-watch", "How to pace trails when the watch and the course disagree."]],
  }[group] || [["how-to-run-your-first-50k", "Thinking about going longer next?"], ["strength-training-for-ultrarunners", "Stronger legs help at every distance."]];

  const picks = [];
  if (conditions[0]) picks.push([conditions[0][1], conditions[0][2]]);
  for (const d of byDistance) if (picks.length < 2 && has(d[0]) && !picks.some((p) => p[0] === d[0])) picks.push(d);
  return picks.map(([slug, why]) => ({ guide: has(slug), why }));
}

// "Race week, race day and after" (booster job 1086, Dec 23 2026): the guides a runner needs next, in the order they need them.
// 36 of our guides had no link from any race guide, only from the guides index and each other. Races under 50K get none.
const ULTRA = ["50k", "50-mile", "100k", "100-mile", "200-plus"], LONG = ["100-mile", "200-plus"];
const STAGES = [
  ["Before", [
    ["first-100-mile-training-plan", "100-mile training plan", ["100-mile"]],
    ["how-to-taper-for-a-100-mile-race", "How to taper", ["100k", ...LONG]],
    ["how-to-choose-trail-shoes-for-ultras", "Choosing trail shoes", ["50k", "50-mile", "100k"]],
    ["first-100-mile-race-faq", "First 100-miler questions", ["100-mile"]],
    ["first-ultra-faq", "First ultra questions", ["50k", "50-mile"]],
    ["100-mile-drop-bag-strategy", "What goes in drop bags", LONG],
    ["ultra-first-aid-kit-checklist", "First aid kit list", ULTRA],
  ]],
  ["Race day", [
    ["100-mile-race-morning-checklist", "Race morning checklist", ["100-mile"]],
    ["how-to-fuel-a-100-mile-race", "How to fuel 100 miles", LONG],
    ["hydration-and-sodium-for-a-100", "Drinking and sodium", ["100k", ...LONG]],
    ["blisters-in-a-100-miler", "Treat and prevent blisters", ULTRA],
    ["how-to-prevent-chafing-in-an-ultra", "Prevent chafing", ULTRA],
    ["fix-nausea-and-stomach-problems-in-an-ultra", "Fix nausea and stomach trouble", ULTRA],
    ["the-mental-game-in-a-100-miler", "Getting through low points", ULTRA],
    ["when-to-drop-or-push-on", "When to drop or push on", LONG],
  ]],
  ["Your crew", [
    ["first-time-crew-guide", "First-time crew guide", LONG],
    ["how-to-pace-a-runner-in-a-100", "How to pace a runner", LONG],
  ]],
  ["After", [
    ["recovering-after-a-100-mile-race", "How to recover", ["100k", ...LONG]],
    ["common-ultra-injuries", "Common injuries and when to rest", ULTRA],
  ]],
];

// shown = guide slugs this page already links to, so nothing is listed twice.
export function stageGuides(group, guides, shown = []) {
  const live = new Set(guides.map((g) => g.slug));
  return STAGES.map(([name, list]) => [name, list.filter(([slug, , groups]) => groups.includes(group) && live.has(slug) && !shown.includes(slug)).map(([slug, text]) => ({ slug, text }))])
    .filter(([, list]) => list.length);
}
