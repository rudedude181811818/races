# 100 Mile Supply race guides

Static site for **https://100milesupply.com/races/**, rebuilt every 3 hours by GitHub Actions.

- Data: Supabase edge function `races-engine` (project qgwbrwqyeyvrilwemtvy), tables `races*`.
  The engine researches one race at a time overnight, writes the page, fact-checks it and publishes it.
- Build: `node build.mjs` → `out/` → pushed to the `gh-pages` branch (GitHub Pages, served at /races/).
- 100milesupply.com serves it through one Netlify rewrite on the main site:
  `/races/*  https://rudedude181811818.github.io/races/:splat  200`
- Buyer plans: the buy links go to `races-engine?route=checkout` (client_reference_id = race slug), which opens a Stripe checkout named 100 Mile Supply → plan page
  `/races/plan/?sid=...`. The plan page and a job that runs every minute look up paid orders in Stripe, so no webhook is needed.

## Publishing rule

A build is refused, and the site that is up stays up, when the export has no usable races or under 90% of the races that are live now
(`publishguard.mjs`), or when it lost every buy link. To publish a smaller site on purpose, run the workflow by hand with `allow_smaller` ticked (also when the live `manifest.json` is broken). An empty export is never published.

After the build, `sitecheck.mjs` compares the finished pages with the live ones and stops the run, so the live site stays, when:

- `page`: an address that works today is gone (a page that became a redirect is fine)
- `date`: a race day moved, vanished or lost its confirmation. It goes through by itself when the race's `date_note` names the new day: that is the reason
- `price`: a plan or kit has another price or buy link, or is no longer sold
- `link`: a link, picture or #anchor between our own pages leads nowhere (other sites are not asked)
- `fault`: a page shows "undefined", "NaN" or template code, has no title or the title of another page, has broken search data (JSON-LD), lost the
  visit counter, is over 400 KB, or is missing from the sitemap; or Google's ownership file is gone

If the change is right, copy the names from the log into `allow` when starting the workflow by hand, such as `date:bear-100, page:state/ut/`. `allow_smaller`
lets all lost pages go, but not links that still point to them. The first run after this check was added has no dates or prices to compare with yet.

## Joining builds

Builds start at least 15 minutes apart (`joinbuilds.mjs`). A single change builds at once. When more changes follow, the next run waits and then
builds the newest code and data, so they all go live together, at most about 15 minutes later. A run that finds its change is already live ends green
without building ("Not building" in the run's notes). Starting the workflow by hand after a data change is still right: the last one is never lost.
A run with `allow_smaller` ticked does not wait itself; if it shows as cancelled, a newer run took its place in the queue, so start it again.

## Entry dates put right without the database

`corrections.mjs` holds two short lists. `FIXES`: an entry note, old and new (and, in `text`, the sentences elsewhere on the guide that say the same); used only while the database still has exactly the old note, so the database wins as soon as it changes,
and the build log names the lines that can go. Calendar feed and emails read the database, not this file, so put the same fix there too. `MORE`: races without a guide that open soon,
shown on `/races/registration-2027/#more`; each one leaves by itself after its opening day or lottery close.

`pricesteps.mjs` holds the prices that go up on a day the race named itself: the old sentence, the new one and the first day of the new price. The build after midnight (US west coast) shows the new one. The database wins as soon as its text changes. Refund windows that end work the same way. Entry windows that open or close work the same way. Prices and refunds reach to April 30, entry windows to March 31, 2027. `node stepcheck.mjs races.json <from> <to>` lists what is missing for the next round.

`raceweek.mjs` holds the race week lines of six guides (pickup, drop bags, parking, crew, last day for a refund or credit), each with its page and the day it was read. A line leaves after its own last day, the block two days after the start, and all of it if the race day in the database changes.

`climbing.mjs` names the source of every climbing figure of the 95 to 110 mile races (race page, sign-up page, somebody else's list, or not found again), and the few figures it puts right while the database still has the old text. A new race or a changed figure: read it on the race's page and add or change its line, or the build prints a warning. Kit pages and the finish rates are compared with the same list by `tests/climbing.test.mjs`.

## Reading the database

Each run reads the database once. `readdb.mjs` (and `get()` in `reels/bot/run.py`) asks a busy database again after 15, 30, 60, 120 and 240
seconds (or as long as the server asks), then stops with one clear error line. A complete answer that the publishing rule refuses is read twice, not six times. `indexnow.mjs` runs after publishing and reads nothing: it uses the `manifest.json` and
`sitemap.xml` the build just wrote, and a problem there is a warning, not a failed run.

## Finish and cutoff planner

`/races/planner/` (`planner.mjs`, `assets/planner.js`) and the calculator on every guide (`assets/race.js`) share one file of maths and warnings, `assets/pace.js`.
A US race that runs through 2:00 AM on a daylight saving Sunday gets a `shift` (`clockShift` in `planner.mjs`): times of day move, time to a cutoff is never given an extra hour, and a note says so.
`tests/pace.realraces.test.mjs` checks 12 real races against sums made outside this code.
The stations of all races are written into the page when it is built, so it needs no database. The year of a list comes from the source notes (`listYear`).

## Course film on a guide

`coursevideo.mjs` shows a YouTube film under the aid station table when `facts.course_video` is set, for example `{"youtube":"<video id>","length":"3:44"}`. Guides without it do not change.

## Runner tools

`/races/100-mile-pace-calculator/`, `/races/when-to-start-training-for-a-100-miler/` and `/races/100-mile-race-finish-rates/` (`toolpages.mjs`, `tools/*.html`). The start dates
come from the race data at every build. The pace calculator's stations (`assets/tool-race-data.js`) and the finish rates are fixed lists, checked in December 2026.
`/races/100-miles-in-january/`, `/races/50k-training-plan/`, `/races/how-far-can-i-run/` and `/races/shift-work-running-plan/` moved here from 100mile.ai-systems.cc on Dec 24 2026, `/races/crew-sheet/` on Dec 25 (`STATIC_TOOLS`). `/races/finish-time-calculator/` was made for this site on Dec 25, and so were `/races/ultramarathon-training-apps/`, `/races/1000-miles-in-a-year/`, `/races/ultra-lottery-results-2027/` and `/races/couch-to-half-marathon/`.
They are finished pages in `tools/static/` with their own copy of the header and footer: change the site's header or footer, and change these ten too. `/races/jan`, `/races/1000`, `/races/results`, `/races/half`, `/races/time`, `/races/score`, `/races/shift`, `/races/apps` and `/races/crew` are short links to the January, the year, the lottery results and the beginner page, the finish time calculator (it adds `from=marathon`, which picks a marathon there), the "How far could you run" score, the shift plan, the comparison of training apps and the crew sheet; `/races/coach` (Dec 29 2026) opens the app in the App Store, or on Android a page with the free logs; `jan` and `coach` are printed on charts, `jan` on share cards too, `time`, `score`, `shift` and `apps` stand in films: never remove them.
Three list pages are put in a better order just before they are written (`orAsItWas` in `build.mjs`): `calendarfirst.mjs` gives the 2027 calendar its filter (`assets/tool-calendar.js`; raise `V` in the module when the script changes),

`sharepics.mjs` runs last in the same place: pages people send each other (`PICS`) get a picture of their own for link cards, and every page without a robots tag lets Google show large pictures. The pictures live in the shop's `/img/` folder.
`nextdates.mjs` opens `/races/registration-2027/` with the next dates, `tenfirst.mjs` puts the ten races of `/races/first-50k-races/` before the plan and email boxes. When one can't find its parts the page goes out in its plain order with a warning in the log.
The year page (`assets/tool-year.js`) says 2027 in its title, tables and link texts: check it every December. So do the line on every race guide (`janLine` in `appline.mjs`, gone after June 30) and the sentences that lead there from five guides, two first-race lists and four tools (search for `1000-miles-in-a-year`).
The printable charts on both pages are fixed files for 2027 (`assets/january-2027-100-mile-chart` and `assets/2027-1000-mile-chart`, each `.pdf` and `.webp`): make new ones every December too.
The year page also has ready charts for 500, 1,500 and 2,027 miles and 500, 1,000, 1,500 and 2,027 km (`assets/2027-<goal>-<mile|km>-chart`, all named in `CHART_FILES`); `assets/tool-year.js` picks one by the goal a visitor sets. Each chart has a code to scan that opens the log (`utm_source=chart`; `utm_medium=qr` is a scan, `pdf` a tap in the file). `tools/chart-app-line.py` adds the line about the app (short link `/races/coach`, counted as `ct=chart`; a tap in the file as `ct=chartpdf`): run it once after making new charts. Sources of all nine: AutoLeadHQ/autoleadhq-outreach, branch `claude/handoff-year-return`, `handoff/year-return/charts/`.
Somebody who comes back to the year page or the couch to half marathon page sees their own total or week first (`front()` in `assets/tool-year.js` and `assets/tool-first.js`); a new visitor sees the goal and the questions first. The browser checks for both are in the same folder.
On the year page a second line at the bottom (`bar()` in `assets/tool-year.js`) offers the weeks for the calendar from the start (since Dec 29 2026), but not to somebody who comes back to log; a tap counts as `plan_ics` `year:first`, or `year:bar` after a chart was opened.
The line at the bottom of the screen after the first tap on six tools ("Show my result") is the last part of `assets/planbox.js`: when a tool's result box gets another id, change it there too.
The beginner plan has its week table three times: in the page, in `assets/tool-first.js` and in `races-cal ?route=first` (AutoLeadHQ/autoleadhq-outreach), so change all three together.
The results page (`assets/tool-draws.js`) has its dates three times: in the page text, in the script and in `races-cal ?route=draws` (AutoLeadHQ/autoleadhq-outreach), so change all three together. The lines that lead there from eleven guides, `/registration-2027/` and the UTMB page (`drawsLine`, `drawsHubLine`) stop after `DRAWS_UNTIL`; the 2028 dates need a new page address.
The crew sheet (`assets/tool-crew.js`) reads its race list from the planner page (script id `pl-data`) and does its cutoffs with `assets/pace.js`: rename either and it must follow. Eleven races with checked crew rules are typed into its `RACES`;
each build compares those with the guides (`agree.mjs`). Every guide, crew card and the pace calculator open it with `?race=<guide address>` (`crewSheetUrl`), never with a typed list.
The finish time calculator (`assets/tool-finish.js`) reads its races from `/races/data/ultra-race-data-2027.csv` in the visitor's browser: when that file gets a new name or year, the script must follow (`tests/finishtool.test.mjs` checks the columns). Its last four columns (`entry_status`, `entry_type`, `entry_opens`, `entry_closes`) come from `facts.registration`; the script compares them with the reader's own day and shows races you can enter first, full ones last.
Its line stands under every goal time box (`finishToolLine`). It counts `plan_finish_done` with the race and whether the estimate fits the limit, never a time.
The app comparison (`assets/tool-apps.js`) reads its facts from the table rows on its own page (`data-` attributes): prices and limits were read on Dec 25 2026, and what it says our app cannot do must stay true for the app in the store.
The old copies stay up for emails and calendars that point there. The score is the only web score: it opens the race list (`hubStart` in `appline.mjs`, off with `HUB_APP`), and we build no second one.
**Reading app taps:** the tracker stores a click as the link's words plus the host ("See 100 Mile Coach on the App Store -> apps.apple.com") with the page's path. From `aimax-track` v20 on, the link's name
(`data-ax-app`, or its `ct=` campaign without one) stands next to it in `aimax_web_events.meta->>'app'`; clicks before that release have only words and path. `tests/appline.test.mjs` keeps the words on one page different.

## Your free first week (a test)

`/races/first-week/` (`firstweek.mjs`, `assets/firstweek.js` for the maths, `assets/firstweek-page.js`) turns a race, a goal and today's weekly miles into seven dated training days,
says when a race is too soon, and offers only what fits. No email, no request. **Switch it off:** set `on: false` in `firstweek.mjs`; the page and every link to it go away.

## The race plan and its two-week sample

`assets/planmaker.js` writes the whole paid plan: every week and day, from what the runner does now and the course. No AI, no request. Its limits (`LIMITS`) keep runners from getting hurt;
`tests/planmaker.test.mjs` checks them over thousands of runners and over 60 made-up people (`tests/fixtures/runners.mjs`). The shop (`races-engine`) carries a copy of `firstweek.js` and `planmaker.js`, so the free weeks on a guide are weeks of the plan.
**Change either file here and the shop's copy must change with it, first there, then here.** Raise `version` in `planmaker.js` when the plan changes: the guide shows its offer only when the shop says it has that version. Version 3 (Dec 24 2026): base weeks no longer raise the biggest week, the long run says its share of the climbing, and short plans start nearer the course.
**Base weeks:** a race more than 20 weeks away gets easy weeks from next Monday (`baseWeeks()`), then the same 20 weeks of race training. Nobody under 15 miles a week gets a 100-mile plan.
**The check:** `make()` ends with `check()`, which reads the finished plan back from its text (dates, sums, jumps, easier weeks, taper, rest around races, food, broken words). A plan with a fault has `ok: false` and `why: "check"`, so the guide shows no price for it.
The shop refuses the same plans at checkout. `assets/planview.js` draws a week, the overview and the notes for the guide and the buyer's page, so the week a visitor sees is the week a buyer gets.
`planoffer.mjs` puts the free weeks, one real later week and the offer after the pace calculator, but only when the export says `offers.plan.maker` is at least that version. **Switch it off:** `on: false` in `planoffer.mjs`, or the shop setting `plan_maker` = `off`.

## After paying, and which product for whom

The buyer's page (`assets/plan.js`) works out the arrival time and the time to spare at each station for a goal the runner can change. It reads the stations from the race guide's own `calc-data`,
so it can't disagree with the guide. `kitTimes()` in `build.mjs` words the promise by what the race has published: many races have no station list. If the shop sends `mail`, the page shows where the link
goes and points at common typing mistakes. If the shop sends `offers.kit.sample`, guides show that finished kit before anyone pays.
`PlanView.kit()` (`assets/planview.js`) is the last look at a kit's lines, on the buyer's page and in the sample: it takes out amounts to drink the shop's `noAmount` leaves. `planCard()` in `planoffer.mjs` puts the kit
near the top of a guide when the race is too near for any plan (`planSells()`), and names it under the plan card otherwise. `kitList()` in `build.mjs` is the one text of what a kit holds.
**One rule:** training for one race with a date = the race plan, on any phone. Running all year with an iPhone = the app. No page sends an Android phone to the App Store: class `ios` is hidden there, class `droid` shows only there (`PHONES` in `appline.mjs`, in every header; `tests/browser/android.test.mjs` opens every page).
What a visitor typed stays in the tab (`sessionStorage`, `yp:<slug>`); nothing is sent.
**Help and refunds:** `/races/help/` (`assets/help.js`) posts to races-engine `route=contact`. The message is saved in `races_contact`, whose trigger makes a to-do and a phone alert. No system reads support@100milesupply.com, so refund lines lead to the form first.

## Keep this chart

Under the pace calculator of a guide, `assets/race.js` adds a box: the chart on screen by email (`goal` in minutes and `fade` in percent go to races-engine `route=subscribe`, races-mail writes the chart) or as a crew sheet to print.
No box without a station list, without a time, or for a race through a clock change (`shift`). Sign-ups from it are counted as `chart:<slug>`, the other form as `race:<slug>`.

## The day a page changed

`pagedates.mjs` compares the words of every page with the live site (`LAST_SITE`, saved by the workflow) and gives `sitemap.xml` the day they last changed:
20 new words or more count, today's date and a new line on 25 pages at once don't. The same list goes to IndexNow (`changed` in `manifest.json`).
Google still picks its own moment: a page that matters this week needs "Request indexing" in Search Console as well.

## What search results show

`search.mjs` works out titles, descriptions and the tables on `/races/distance/` and `/races/state/` from the race data. A guide whose stored title only says "X Race Guide"
gets what the page has (lottery, cutoffs, aid stations); every title gets the year while that edition is ahead. Questions answered only with "not published" are left out.
State pages with under 4 races stay for visitors but out of the sitemap. A how-to guide needs `published: YYYY-MM-DD` in its front matter; add `updated:` when you change it.
`/races/missed-utmb-lottery-2027/` is in test 165: its text comes from the shared `open100.mjs`, so compare that page before and after a change there.

## The answers at the top of a guide

`answers.mjs` puts race day, start, time limit and entry under the title, then links to the cutoffs, entry rules, crew and pacers and gear. A start time that only an earlier
year published reads "Not published yet". `facts.must_do` (`[{ by: "2027-06-21" or null, text, source_url }]`) lists what can cost a runner the place or the fee; a passed date
drops out by itself, an item without a source is not shown. Questions about crew or pacers stand in their own section by the cutoffs instead of the FAQ.
`agree.mjs` compares the hand-copied race lists of the runner tools with the guides at every build and prints a warning for each difference.
It also reads the two race lists on 100mile.ai-systems.cc (crew sheet, calculator for race sites) when `CHECK_COPIES=true`, as the build workflow sets it; compares the closing day in a guide's own texts with
`facts.registration.closes`; and knows the fingerprint of the `assets/pace.js` the pace chart email runs on (`MAIL_PACE`). A list it cannot read is a warning too. Nothing here stops a build.

`checkrace.mjs` puts a short "Check these with the race" note on guides nobody has read a second time against the race's own pages. It names the kinds of facts we most often
got wrong or left out. The note goes when the guide is in `READ` there and its corrections (`facts.must_do`) are live.

## Entry dates for other sites

`/races/entry-dates-table/` (`entrytable.mjs`) offers the 2027 entry dates as an embed, a copy or a CSV. Other sites point at `/races/embed/entry-dates.html` and
`/races/data/ultra-entry-dates-2027.csv`: never remove or rename those two. The embed must stay free of trackers, forms and requests to other servers.

## Open race data

`/races/data/` (`racedata.mjs`, test 433) offers every ultra we cover as a table and as `/races/data/ultra-race-data-2027.csv`, under CC BY 4.0. Never remove or rename that file: other sites may point at it.
Race day, climb, time limit and finish rate are only published with the page they came from: the race's own page first, then its sign-up page, then another list (`facts.sources`; for 95 to 110 miles the list in `climbing.mjs`;
finish rates from `tools/100-mile-finish-rates-2026.csv`). A source note that names another figure is no source, and a figure without one stays empty.

## Tests

`guidecheck.mjs` warns in the build log about guides that contradict themselves, show an earlier year's cutoffs as this year's, or never answer refunds, gear, poles, headphones, crew, pacers and drop bags. The guide writer (`races-engine`) carries a copy of the part between the `<guide-rules>` marks.
`node --test entrystatus.test.mjs tests/*.test.mjs` builds the whole site from made-up races (`tests/fixtures/export.mjs`) and checks the pages.
`python3 tests/test_reels_read.py` checks how the Reel robot reads its job list.
It never calls the live export: any request that leaves the computer stops the test. GitHub runs it on every pull request.

`tests/browser/pages.test.mjs` opens every made-up page in Chrome at 390 and 1366 px and fails on sideways scrolling, low contrast, small taps,
headings out of order and controls without a name. It needs `npm install --no-save playwright-core@1.66.1` first (set `CHROME` to use another Chrome).

## The app sentence

`appline.mjs` puts one sentence and one App Store link for 100 Mile Coach after the training part of every race guide, on the first 50K list, and on each how-to guide with
`app_lead:` in its front matter. Clicks are counted as `line:<slug>`. Android phones don't see it. **Switch it off:** set `on: false` in `appline.mjs`.

`smartBar` in the same file is Apple's install bar at the top of Safari on an iPhone (one head tag, test 431), on every page with the site's header except the paid plan, help, unsubscribed and not-found pages (list: `tests/appline.test.mjs`). We can't count its taps: read App Store Connect > Analytics > Acquisition > Campaigns > `smartbanner`, which shows from 5 downloads on. `raceLead`, `stateLead` and `HUB_LEAD` hold the words before the app's name on the most opened pages. `janLine` is the
"100 miles in January" line on race guides; it leaves by itself after January 10, 2027. Four race guides have a hand-picked search title (`TITLES` in `search.mjs`, test 434).

## Shop help

`assets/shop.js` adds an arrival date, a size check against a shirt you own and a way to write to us on the shop's product pages. Those pages are on Netlify and in no repo;
they load `planbox.js` from here, which loads this file when there is a buy form. Days and sizes are read from the page itself. `shopline.mjs` puts one line on a race guide
when a shirt fits that race's weather and can arrive a week before it (`on: false` takes it away). Shirts never carry a race's name or logo.

## Own miles on the January page

On `/races/100-miles-in-january/` a runner can tap a day ahead and set its miles (`S.p` in `assets/tool-january.js`). The other running days share what is left, so the month still adds up to the goal.
The link gets a 7th part only when a day is set. Counted as `plan_jan_start` with the label `own`.

## Crews on the January page

`assets/tool-friends.js` lets 2 to 12 friends share one mile board on `/races/100-miles-in-january/` (link `?crew=<code>`, noindex). It listens to `tool-january.js` (event `jan:save`, `window.JAN`) and
changes nothing for somebody alone. Server: edge function `races-crew` in the private repo, tables `races_crews` and `races_crew_people`. **Switch:** `races_settings` key `crews` = `on`, `no_new` (running crews go on)
or `off`. To take the button out, remove the `tool-friends.js` line from the page. Tests: `tests/browser/crews.test.mjs`.
