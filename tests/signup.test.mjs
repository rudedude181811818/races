// What a visitor reads after typing an address into a sign-up form. The engine answers {ok, already, say, error}; each page has to repeat the
// truth: nothing was sent to somebody who is on the list, and a fault on our side is not a fault in the address.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { read } from "./helpers.mjs";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const PAGES = ["assets/race.js", "tools/100-mile-pace-calculator.html", "tools/when-to-start-training-for-a-100-miler.html"];
const ROOT = new URL("..", import.meta.url).pathname;

/** The script that holds the sign-up form, cut down to that form: a small made-up page around it. */
function script(src) {
  const text = read(ROOT, src);
  if (src.endsWith(".js")) return text;
  const from = text.indexOf("var API="), to = text.indexOf("})();", from), nm = 'function nm(){return "Bear 100"}';
  return `(function(){var $=function(i){return document.getElementById(i)},TEST=false,sel=$("race"),SLUG={bear:"bear-100"},pick=function(){return{s:"bear-100",n:"Bear 100"}},sync=function(){};${text.includes("function nm(") ? nm : ""}
    ${text.slice(from, to).replace(/^.*(?:function nm\(|TEST=|sel=\$).*$/gm, "").replace(/^function sync[\s\S]*?^sel\.addEventListener.*$/m, "")}})();`;
}
async function press(src, answer) {
  const els = {}, events = [], offers = []; let submit, resets = 0;
  const el = (id) => (els[id] ??= { id, value: id === "race" ? "bear" : "runner@example.com", textContent: "", addEventListener(t, f) { if (t === "submit") submit = f; }, reset() { resets++; } });
  const msg = { textContent: "" };
  const form = { dataset: { slug: "bear-100" }, email: { value: "runner@example.com" }, nextElementSibling: msg, addEventListener(_t, f) { submit = f; }, reset() { resets++; } };
  const document = { getElementById: (id) => (src.endsWith(".js") ? null : el(id)), querySelectorAll: (q) => (q.includes("data-signup") ? [form] : []) };
  const window = { axEv: (...a) => events.push(a), msPlanOffer: (...a) => offers.push(a) };
  vm.runInNewContext(script(src), { document, window, localStorage: {}, JSON, fetch: async () => ({ json: async () => answer }) });
  assert.ok(submit, `${src}: the form listens`);
  submit({ preventDefault() {} });
  await new Promise((r) => setTimeout(r, 5));
  return { text: src.endsWith(".js") ? msg.textContent : els.emsg.textContent, events, offers, resets };
}

test("every page with a sign-up form is checked here", () => {
  const files = ["assets", "tools"].flatMap((d) => readdirSync(join(ROOT, d)).map((f) => `${d}/${f}`)).filter((f) => /\.(js|html|mjs)$/.test(f) && read(ROOT, f).includes("route=subscribe"));
  assert.deepEqual(files.sort(), PAGES.sort());
});
for (const src of PAGES) {
  test(`${src}: a new sign-up is told it was sent, and counts once`, async () => {
    const r = await press(src, { ok: true });
    assert.match(r.text, /^Sent!/); assert.equal(r.events.length, 1); assert.equal(r.resets, 1);
  });
  test(`${src}: already on the list, so not "Sent!" and no second sign-up`, async () => {
    const r = await press(src, { ok: true, already: true, say: "You're already on the list." });
    assert.equal(r.text, "You're already on the list."); assert.equal(r.events.length, 0); assert.equal(r.offers.length, 0);
  });
  test(`${src}: an address that unsubscribed reads why`, async () => {
    const r = await press(src, { error: "unsubscribed", say: "This address unsubscribed." });
    assert.equal(r.text, "This address unsubscribed."); assert.equal(r.events.length, 0);
  });
  test(`${src}: a fault on our side does not blame the address`, async () => {
    assert.doesNotMatch((await press(src, { error: "not saved, please try again" })).text, /email didn't work/);
    assert.match((await press(src, { error: "bad email" })).text, /email didn't work/);
  });
}
