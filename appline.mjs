// One sentence about the 100 Mile Coach app, where a reader has just read about training (nd-0700-b, Dec 23 2026).
// Before this, the app stood only at the very end of a race guide (screen 29 of 31 on a phone) and not at all in the first 50K guide.
// iPhone only, so Android phones never see it. It promises what the app does today: a weekly plan to a goal race that eases off after two hard runs.
// It does NOT react to a missed run, and the full plan is paid. tests/appline.test.mjs keeps every app text on the site to that.
// SWITCH IT OFF: set on to false (or build with APP_LINE=off).
export const APP_LINE = { on: process.env.APP_LINE !== "off", check: "2027-01-16" };
export const APP_FACT = "builds a week-by-week plan from your current running to your goal race, and eases it off after two hard runs. Free to download; the full plan is a paid subscription.";
/** label: our name for this spot (stored in meta.app from aimax-track v20 on, see README). ct: the App Store campaign. lead: the few words before the app's name. */
export const appLine = ({ esc, appUrl, ct, label, lead }) => !APP_LINE.on ? "" : `<script>if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add("android");</script><style>.android .appline{display:none}.appline{margin:18px 0}.appline p{margin:0}.appline a{display:inline-flex;align-items:center;min-height:44px;font-weight:700}</style>
<div class="appline noprint"><p>${esc(lead)} Our iPhone app, 100 Mile Coach, ${APP_FACT}</p><a data-ax-app="${esc(label)}" href="${esc(appUrl(ct))}" rel="noopener">See 100 Mile Coach on the App Store</a></div>`;

// The app is iPhone only, so no page sends an Android phone to the App Store (job 1279, Dec 26 2026). This stands in the header of every page, also of the finished tools: what has class "ios" is not there for
// Android phones, what has class "droid" is there only for them. Their "App" in the menu is the comparison of training apps, which starts with Android chosen. tests/browser/android.test.mjs opens every page as an Android phone.
export const APPS_URL = "/races/ultramarathon-training-apps/";
export const navApp = (url) => `<a class="ios" href="${url}">App</a><a class="droid" href="${APPS_URL}">App</a>`;
export const PHONES = `<script>if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add("android");</script><style>html:not(.android) .droid,.android .ios,.android .appline{display:none}</style>`;

// The race list and the planner (nd-1000-d, Dec 23 2026): on a phone the list's first screen only asked for an email, and the planner never named the app.
// Read taps by page path and the link's words: the name in data-ax-app is only stored from aimax-track v20 on (see README). It goes off with APP_LINE too.
// SWITCH IT OFF: set on to false (or build with HUB_APP=off).
export const HUB_APP = { on: APP_LINE.on && process.env.HUB_APP !== "off", check: "2027-01-20" };
/** First card of the race list. Everybody gets the free score (scoreUrl); everybody but Android phones also gets the app. */
export const hubStart = ({ esc, appUrl, scoreUrl, scoreText }) => !HUB_APP.on ? "" : `<div class="capture noprint hubstart"><p><b>Picked a race, or still wondering if you can?</b></p>
<p><a href="${esc(scoreUrl)}">${esc(scoreText)}</a><br>Three questions about your running, free, no email. An estimate, not a promise.</p>
${appLine({ esc, appUrl, ct: "races-hub", label: "hub:app", lead: HUB_LEAD })}</div>`;

// Apple's own install bar at the top of Safari on an iPhone (test 431, job 1151, Dec 23 2026). Safari draws it above the page, so it covers nothing;
// other browsers and Android ignore the tag. On every page made by page() in build.mjs, except the ones with noindex (paid plan, help, unsubscribed, not found). Crew cards and
// small state pages are noindex too but real readers use them, so they ask for it with smart: true. tests/appline.test.mjs lists both groups. It goes off with APP_LINE too.
// Apple says to add the pt and ct tokens but not where; affiliate-data comes from its developer forum (thread 803466). Our site can't see a tap on the bar. Read it in App Store
// Connect > Analytics > Acquisition > Campaigns > "smartbanner" (first-time downloads); Apple shows a campaign only from 5 downloads on, so nothing there does not mean zero.
// SWITCH IT OFF: set on to false (or build with SMART_BAR=off).
export const SMART_BAR = { on: APP_LINE.on && process.env.SMART_BAR !== "off", check: "2027-03-31" };
export const smartBar = ({ appId, pt }) => !SMART_BAR.on ? "" : `<meta name="apple-itunes-app" content="app-id=${appId}, affiliate-data=pt=${pt}&amp;ct=smartbanner&amp;mt=8">`;

// The New Year line on every race guide (tests 436 and job 1455): both New Year pages while there is still time to join January, then only the year page until the middle of the year,
// when 1,000 miles would ask for 38 a week and more. It changes and ends by itself with the build's date. For 2028: new dates and a new year in the words.
export const JAN100 = { until: "2027-01-10", url: "/races/100-miles-in-january/" };
export const YEAR1000 = { until: "2027-06-30", url: "/races/1000-miles-in-a-year/" };
export const janLine = ({ esc, today }) => today > YEAR1000.until ? "" : `<p class="note noprint" style="margin-top:12px">${today > JAN100.until
  ? `<b>This year:</b> <a href="${esc(YEAR1000.url)}">run 1,000 miles in 2027</a>. Start any week, the free tracker spreads the miles over the weeks that are left. No sign-up.`
  : `<b>New Year:</b> <a href="${esc(YEAR1000.url)}">run 1,000 miles in 2027</a> with a free tracker that sets the miles for each week, or <a href="${esc(JAN100.url)}">100 miles in January</a> with a plan for each day. No sign-up.`}</p>`;

// The words before the app's name on the pages most people opened (Dec 9 to 23 2026, db-2500-b): they say what THAT page is about and where the app takes over.
// They promise nothing about the app; only APP_FACT does. A race's words come from its own facts, and without the fact the guide keeps the general line. Read with job 1125.
export const HUB_LEAD = "Picked a race? Its guide has the entry dates and cutoffs. The weeks of training are the other half.";
export const stateLead = (code, name) => code === "CA" ? `Picked a ${name} race? The table shows the pace its time limit asks for. The weeks of training come next.` : "";
const RACE_LEADS = {
  "rocky-raccoon-100": (n, f, year) => year && f.registration?.status === "full" ? `Didn't get into ${n} for ${year}? It is full, so start on your next race.` : "",
  "san-diego-100": (n, f) => f.time_limit_hours && /qualifier required/i.test(f.entry || "") ? `${n} asks for a qualifying race first and gives you ${f.time_limit_hours} hours. Training for either one?` : "",
};
/** year: the edition's year while race day is still ahead, else "". */
export const raceLead = (r, name, today) => RACE_LEADS[r.slug]?.(name, r.facts || {}, !r.date_estimated && r.edition_date >= today ? r.edition_date.slice(0, 4) : "") || `Training for ${name} and running all year?`;
