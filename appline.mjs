// One sentence about the 100 Mile Coach app, where a reader has just read about training (nd-0700-b, Dec 23 2026).
// Before this, the app stood only at the very end of a race guide (screen 29 of 31 on a phone) and not at all in the first 50K guide.
// iPhone only, so Android phones never see it. It promises what the app does today: a weekly plan to a goal race that eases off after two hard runs.
// It does NOT react to a missed run, and the full plan is paid. tests/appline.test.mjs keeps every app text on the site to that.
// SWITCH IT OFF: set on to false (or build with APP_LINE=off).
export const APP_LINE = { on: process.env.APP_LINE !== "off", check: "2027-01-16" };
export const APP_FACT = "builds a week-by-week plan from your current running to your goal race, and eases it off after two hard runs. Free to download; the full plan is a paid subscription.";
/** label: what the click counter calls this spot. ct: the App Store campaign. lead: the few words before the app's name. */
export const appLine = ({ esc, appUrl, ct, label, lead }) => !APP_LINE.on ? "" : `<script>if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add("android");</script><style>.android .appline{display:none}.appline{margin:18px 0}.appline p{margin:0}.appline a{display:inline-flex;align-items:center;min-height:44px;font-weight:700}</style>
<div class="appline noprint"><p>${esc(lead)} Our iPhone app, 100 Mile Coach, ${APP_FACT}</p><a data-ax-app="${esc(label)}" href="${esc(appUrl(ct))}" rel="noopener">See 100 Mile Coach on the App Store</a></div>`;
