// Loaded first (node --import) in scripts that talk to the internet: every request gets a made-up answer from FAKE_NET,
// {"start of the address": [answer, answer...]}, the last one repeats. An answer is {status, body} or "down" (no connection).
// Requests are added to FAKE_LOG. An address that is not listed stops the script, so nothing real is ever called.
import { appendFileSync } from "node:fs";
const net = JSON.parse(process.env.FAKE_NET);
globalThis.fetch = async (url, opt = {}) => {
  appendFileSync(process.env.FAKE_LOG, `${JSON.stringify({ url: String(url), body: opt.body && JSON.parse(opt.body), timed: !!opt.signal })}\n`);
  const list = Object.entries(net).find(([start]) => String(url).startsWith(start))?.[1];
  if (!list) { console.error(`TEST tried to reach ${url}`); process.exit(97); }
  const a = list.length > 1 ? list.shift() : list[0];
  if (a === "down") throw new TypeError("fetch failed", { cause: { code: "ECONNRESET" } });
  return new Response(typeof a.body === "string" ? a.body : JSON.stringify(a.body ?? {}), { status: a.status || 200 });
};
