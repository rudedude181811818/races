// "What the race says" about heat and cold, under the start-town numbers of a race guide (job 1176, test 437, Dec 23 2026).
// Start-town averages miss canyons and high passes, so a guide also prints what the race's own site says, from facts.race_weather =
// { text, hot, checked, source_url }. Races without it look exactly as before.

// Western States only: Auburn's high on race day and the share of starters who finished, from wser.org/weather-history (read Dec 23 2026; no race in 2020).
const WSER = { url: "https://www.wser.org/weather-history/", rows: [[2026, 73, 87], [2025, 95, 77.2], [2024, 94, 76.3], [2023, 80, 86.5], [2022, 97, 79.6], [2021, 101, 66], [2019, 83, 86.4], [2018, 98, 81], [2017, 95, 67.2], [2016, 93, 79.3], [2015, 91, 68.5], [2014, 89, 78.7], [2013, 102, 72], [2012, 71, 82], [2011, 82, 82], [2010, 91, 77.5]] };

const heatTable = () => `<details style="margin-top:14px"><summary>Heat and finish rate at Western States, year by year</summary>
<p style="margin-bottom:10px">Auburn's high on race day and how many starters finished. It is a pattern, not proof: entry rules changed over these years too.</p>
<div class="scroll"><table><thead><tr><th>Year</th><th>Auburn high</th><th>Finished</th></tr></thead><tbody>${WSER.rows.map(([y, hi, pct]) => `<tr><td>${y}</td><td>${hi}°F</td><td>${pct}%</td></tr>`).join("")}</tbody></table></div>
<p class="note">Source: <a href="${WSER.url}">race weather history, wser.org</a>. There was no race in 2020.</p></details>`;

export function raceWeather(r, { esc }) {
  const x = r.facts?.race_weather;
  if (!x?.text || !/^https:\/\//.test(x.source_url || "")) return "";
  return `<div class="card" id="race-weather" style="margin-top:14px"><h3>What the race says</h3><p>${esc(x.text)}</p>
<p class="note"><a href="${esc(x.source_url)}">Read it on the race's own site</a>${x.checked ? `, checked ${esc(x.checked)}` : ""}.</p></div>${r.slug === "western-states-100" ? heatTable() : ""}`;
}
