# 100 Mile Supply race guides

Static site for **https://100milesupply.com/races/**, rebuilt every 3 hours by GitHub Actions.

- Data: Supabase edge function `races-engine` (project qgwbrwqyeyvrilwemtvy), tables `races*`.
  The engine researches one race at a time overnight, writes the page, fact-checks it and publishes it.
- Build: `node build.mjs` → `out/` → pushed to the `gh-pages` branch (GitHub Pages, served at /races/).
- 100milesupply.com serves it through one Netlify rewrite on the main site:
  `/races/*  https://rudedude181811818.github.io/races/:splat  200`
- Buyer plans: Stripe Payment Links (client_reference_id = race slug) → webhook → plan page `/races/plan/?sid=...`.

## Publishing rule

A build is refused, and the site that is up stays up, when the export has no usable races or under 90% of the races that are live now
(`publishguard.mjs`), or when it lost every buy link. To publish a smaller site on purpose, run the workflow by hand with `allow_smaller` ticked (also when the live `manifest.json` is broken). An empty export is never published.

## Tests

`node --test entrystatus.test.mjs tests/*.test.mjs` builds the whole site from made-up races (`tests/fixtures/export.mjs`) and checks the pages.
It never calls the live export: any request that leaves the computer stops the test. GitHub runs it on every pull request.
