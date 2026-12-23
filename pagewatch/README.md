# Race page check
Once a month per race: read the race's own page, keep its facts about dates, cutoffs, fees and gear, and write it in a report when they changed. It changes no guide, opens no issue and sends nothing.

- **Which page:** `pages.json`, one address per race. Rules on a second page, in a PDF or behind a sign-in are not seen.
- **Polite:** one page per race a month (each race has its own day), robots.txt first, ten seconds between requests to one host, at least 25 days between two readings, a name that says it is a program, no second try. A redirect to another site is not followed.
- **What is kept:** the facts of each rule line (`fees $140 d:6-15 refund`), not the page's text: only numbers and words from our own lists. They are on the branch `page-watch`.
- **Where to look:** `reports/<year-month>.md` on the branch `page-watch`. No file means nothing changed that month. The branch is public like this repo, but no page links to it.
- **What is not reported:** a new layout, another order, reworded lines with the same facts, counters, "last updated", amounts of $2,000 and more (fund-raising totals).
- **"Perhaps only new wording":** no number or gear line changed, only words such as "no" or "must". Read these last.
- **When a page can't be read:** the last good reading stays. The report says so when the page is gone, forbidden or moved to another site, or after two months without an answer.
- **Not seen:** a new edition under a new address (UltraSignup gives each year its own number). Put the new address in `pages.json`.
- **The first reading** only saves. It can't tell whether our guide was right, so read a guide against the page first.
- **After a report:** open the race's page, compare the guide and correct it. To start a race over, delete its file on the branch.
- Both Pikes Peak races share one page, listed under `pikes-peak-marathon`.

Try it: `node pagewatch/watch.mjs --state /tmp/readings --dry`. Test: `node --test tests/pagewatch.test.mjs`.
Off: remove the schedule in `.github/workflows/page-watch.yml`.
