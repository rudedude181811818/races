// Loaded first in every build the tests start (node --import). Any request that is not to this computer stops the build,
// so a test can never reach the live export, the tracker or the mail functions.
const real = globalThis.fetch;
globalThis.fetch = (url, opt) => {
  const { hostname } = new URL(typeof url === "string" ? url : url.url || url);
  if (hostname !== "127.0.0.1") { console.error(`OFFLINE TEST tried to reach ${hostname}`); process.exit(97); }
  return real(url, opt);
};
