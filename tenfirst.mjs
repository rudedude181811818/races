// /races/first-50k-races/ : the ten races first, then the plan, the app line and the email box (answerFirst skips this page because its first box is not a list).
// Nothing is rewritten, four blocks change places. Safe to run twice, other pages come back byte for byte. Use: html = tenFirst(html) after answerFirst.
const PAGE = '<link rel="canonical" href="https://100milesupply.com/races/first-50k-races/">';
export function tenFirst(html) {
  if (!html.includes(PAGE)) return html;
  const ten = html.indexOf("<h2>The top 10 for a first 50K</h2>"), all = html.indexOf('<h2 id="all">'), plan = html.indexOf('<div class="card nyplan'), end = html.indexOf("</section>");
  if (ten < 0 || all < ten || end < 0) throw new Error("tenfirst: the top 10 or the full list not found, page left alone");
  if (plan > ten) return html; // done already
  const box = /<div class="capture noprint"><p>(?:(?!<div)[\s\S])*?data-src="hub:first50k:top"(?:(?!<div)[\s\S])*?<p class="note" data-signup-msg><\/p><\/div>/.exec(html.slice(0, ten));
  const head = html.slice(0, end + 10), mid = html.slice(end + 10, ten), list = html.slice(ten, all), rest = html.slice(all);
  if (plan > 0 && plan < end) throw new Error("tenfirst: plan box inside the head, page left alone");
  const cap = box ? box[0].replace('class="capture noprint"', 'class="capture noprint" style="margin-top:26px"').replace(":top\"", ":mid\"") + "\n" : "";
  return (box ? head.replace(box[0], "") : head) + "\n" + list + mid.trim() + "\n" + cap + "\n" + rest;
}
