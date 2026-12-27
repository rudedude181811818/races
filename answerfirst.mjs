// Answer first, ask second: on list pages the email box moves from the head of the page to behind the first section.
// A page changes only if it has a box with data-src="hub:<name>:top"; all others come back unchanged. Safe to run twice.
// Use in the build:  html = answerFirst(html)   Or on built files:  node answerfirst.mjs <folder>
import fs from "node:fs";
import path from "node:path";
const BOX = /<div class="capture noprint"><p>(?:(?!<div)[\s\S])*?data-src="hub:[a-z0-9-]+:top"(?:(?!<div)[\s\S])*?<p class="note" data-signup-msg><\/p><\/div>/;
export function answerFirst(html) {
  const m = BOX.exec(html);
  if (!m) return html;
  const rest = html.slice(m.index + m[0].length), heads = [...rest.matchAll(/<h2[\s>]/g)];
  if (heads.length < 2) return html;
  const at = heads[1].index, first = rest.slice(heads[0].index, at);
  // the first section has to be whole: never cut into an open block
  for (const t of ["div", "section", "table", "ul", "form", "details"]) if ((first.match(new RegExp("<" + t + "[\\s>]", "g")) || []).length !== (first.match(new RegExp("</" + t + ">", "g")) || []).length) return html;
  const box = m[0].replace('class="capture noprint"', 'class="capture noprint" style="margin-top:26px"').replace(/(data-src="hub:[a-z0-9-]+):top"/, '$1:mid"');
  return html.slice(0, m.index) + rest.slice(0, at) + box + "\n\n" + rest.slice(at);
}
export function walk(dir) {
  const done = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) done.push(...walk(p));
    else if (f.name.endsWith(".html")) { const a = fs.readFileSync(p, "utf8"), b = answerFirst(a); if (a !== b) { fs.writeFileSync(p, b); done.push(p) } }
  }
  return done;
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1])) && process.argv[2]) { const d = walk(process.argv[2]); console.log(d.length + " pages changed\n" + d.join("\n")); }
