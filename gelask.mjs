// The gel question with the gel list under it (assets/gelask.js says why and how it is counted). Switch off everywhere: on: false.
// It stands where somebody has just thought about a long race: under a finish time, a pace plan, the race-day tips of a race of 45 miles and up, and the fueling guides.
// Not on the January and 1,000 miles pages: most people there run 10 to 20 miles a week and don't buy gels, so their yes would make the list look better than it is.
export const GEL_ASK = { on: true };
export const GEL_MIN_MI = 45;
/** A mile late in this race: 80 in a 100, 50 in a 100K, 40 in a 50. */
export const lateMile = (mi) => (mi >= 95 ? 80 : mi >= 60 ? 50 : 40);
const say = (src) => `https://100milesupply.com/gel/?utm_source=races&amp;utm_medium=gel_ask&amp;utm_content=${src}`;
export const gelAsk = (src, { mile = 80, version = "" } = {}) => {
  if (!GEL_ASK.on) return "";
  if (!/^[a-z0-9-]{2,70}$/.test(src)) throw new Error(`gelask: "${src}" is no name we can count`);
  return `<div class="card noprint gelask" data-gel-ask="${src}" style="margin:20px 0"><h3 style="margin-top:0">What could you still eat at mile ${mile}?</h3>
<p style="margin-bottom:0">We're working on our own running gel. It's not for sale yet, and runners pick the first flavor.</p>
<p data-gel-link style="margin-bottom:0"><a href="${say(src)}">Pick a flavor</a></p></div>
<script src="/races/assets/gelask.js${version ? `?v=${version}` : ""}" defer></script>`;
};
