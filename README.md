# 100 Mile Supply race guides

Static site for **https://100milesupply.com/races/**, rebuilt every 3 hours by GitHub Actions.

- Data: Supabase edge function `races-engine` (project qgwbrwqyeyvrilwemtvy), tables `races*`.
  The engine researches one race at a time overnight, writes the page, fact-checks it and publishes it.
- Build: `node build.mjs` → `out/` → pushed to the `gh-pages` branch (GitHub Pages, served at /races/).
- 100milesupply.com serves it through one Netlify rewrite on the main site:
  `/races/*  https://rudedude181811818.github.io/races/:splat  200`
- Buyer plans: Stripe Payment Links (client_reference_id = race slug) → webhook → plan page `/races/plan/?sid=...`.
