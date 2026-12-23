// One line on a race guide for a shirt from our shop that fits the weather of that race (nd-0915-g, Dec 23 2026). A test: read the clicks on January 20, 2027.
// Never the race's name or logo on a product: the shirts carry only our own mark, and the line says so.
// Only when the weather gives a reason, the race day is confirmed, and an order today is there a week before the race. No price here, so no price can go stale.
// Switch off: on: false.
import "./assets/shop.js";
export const SHOP_LINE = { on: true };
const MAX_DAYS = 12; // the shop's longest time, business days: ms-store catalog.js, shipping.max_business_days
const TRY_DAYS = 7;  // days to run in it before race day
const COLD = 45, WARM = 75;

export function lastOrderDay(raceDay) { // the last day an order still arrives TRY_DAYS before the race
  const by = Date.parse(`${raceDay}T12:00:00Z`) - TRY_DAYS * 864e5;
  if (!Number.isFinite(by)) return "";
  for (let d = by, n = 0; n < 60; d -= 864e5, n++) if (globalThis.MSShop.arrive(new Date(d), 1, MAX_DAYS).last.getTime() <= by) return new Date(d).toISOString().slice(0, 10);
  return "";
}
export function shopLine(r, { esc, fmtDate, today }) {
  const w = r.weather;
  if (!SHOP_LINE.on || !w || !r.edition_date || r.date_estimated) return "";
  const cold = w.avg_low_f != null && w.avg_low_f <= COLD, warm = w.avg_high_f != null && w.avg_high_f >= WARM;
  if (!cold && !warm) return "";
  const by = lastOrderDay(r.edition_date);
  if (!by || by < today) return "";
  const [slug, words] = cold ? ["tech-long-sleeve", `The average low is ${w.avg_low_f}°F. Our <a href="URL">light long sleeve</a> is a thin layer for a cool start; it is not a warm one.`]
    : ["tech-tee", `The average high is ${w.avg_high_f}°F. Our <a href="URL">light running tee</a> is thin and wicks sweat.`];
  return `<p class="note noprint" id="shop-line">${words.replace("URL", `/products/${slug}/?utm_source=races&amp;utm_medium=guide_shop&amp;utm_content=${esc(r.slug)}`)} It has our own logo, not the race's. Made to order, US addresses only: order by ${esc(fmtDate(by))} to have a week to run in it before race day.</p>`;
}
