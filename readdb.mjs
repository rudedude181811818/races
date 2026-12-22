// The one way the build and its scripts read the database: ask once, and when it is busy wait longer before each new try.
// Every read has a time limit, and after the last try there is one clear line about what failed instead of a stack trace.
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const MAX_WAIT_MS = 5 * 60000;

/** Milliseconds before the next try: doubles each time, up to 5 minutes, and up to 20% shorter so jobs that failed together don't come back together. */
export const waitFor = (tryNo, firstMs, random = Math.random()) => Math.round(Math.min(firstMs * 2 ** (tryNo - 1), MAX_WAIT_MS) * (1 - random * 0.2));

/** A wrong address or key gives the same answer every time. Everything else (busy, too many requests, server error) may pass. */
export const worthRetry = (status) => status >= 500 || [408, 425, 429].includes(status) || status < 400;

/** How long a busy server asked to be left alone (Retry-After in seconds or as a date), 0 when it did not say, 5 minutes at most. */
export const askedFor = (header, now = Date.now()) => { const ms = /^\d+$/.test(header || "") ? header * 1000 : Date.parse(header || "") - now; return ms > 0 ? Math.min(ms, MAX_WAIT_MS) : 0; };

/**
 * Reads JSON. problem(json) says why an answer cannot be used, or null when it is fine; a bad answer is tried again too.
 * settled(json) = the database is fine and this really is its answer (a full list that is refused). It is asked once more and not six
 * times: the whole export is a heavy read, and the answer will not change by asking.
 * With 6 tries and 15 seconds this waits about 8 minutes in total.
 */
export async function readJson(url, { what, problem = () => null, settled = () => false, headers, tries = 6, waitMs = 15000, timeoutMs = 90000 }) {
  for (let i = 1, sure = 0; ; i++) {
    let why, again = true, asked = 0;
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) {
        const json = await res.json();
        why = problem(json);
        if (!why) return json;
        if (settled(json) && ++sure > 1) again = false;
      } else { why = `HTTP ${res.status}`; again = worthRetry(res.status); asked = askedFor(res.headers.get("retry-after")); await res.body?.cancel(); }
    } catch (e) { why = [e.message || e, e.cause?.code].filter(Boolean).join(" ").replace(/\s+/g, " ").slice(0, 200); }
    if (!again || i >= tries) throw new Error(`${what} failed after ${i} ${i === 1 ? "try" : "tries"}: ${why}`);
    const ms = Math.max(waitFor(i, waitMs), asked);
    console.log(`${what}, try ${i} of ${tries}: ${why}. Trying again in ${Math.round(ms / 1000)} s`);
    await sleep(ms);
  }
}

/** Ends a script with one red line in the GitHub run. */
export function stop(message) { console.error(`::error::${message}`); process.exit(1); }
