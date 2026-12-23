# Race page check
Once a month per race: read the race's own page, keep its facts about dates, cutoffs, fees and gear, and open one issue (label `page-watch`) when they changed.

- **Which page:** `pages.json`, one address per race. Rules on a second page, in a PDF or behind a sign-in are not seen.
- **Polite:** one page per race a month (each race has its own day), robots.txt first, ten seconds between requests to one host, an honest name, no second try.
- **What is kept:** the facts of each rule line (`fees $140 d:6-15 refund`), not the page's text. They are on the branch `page-watch`.
- **What opens no issue:** a new layout, another order, reworded lines with the same facts, counters, "last updated".
- **When a page can't be read:** the last good reading stays. An issue opens when the page is gone or forbidden, or after two months without an answer.
- **The first reading** only saves. It can't tell whether our guide was right, so read a guide against the page first.
- **After an issue:** compare the guide, correct it, close the issue. While it is open, new changes are added to it.

Try it: `node pagewatch/watch.mjs --state /tmp/readings --dry`. Test: `node --test tests/pagewatch.test.mjs`.
Off: remove the schedule in `.github/workflows/page-watch.yml`.
