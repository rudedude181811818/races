// Prints the RSS feed exactly as build.mjs would publish it, from podcast/episodes.json and the files next to it. publish.py checks this
// before anything is committed. No network, no race export (tests/podcast.test.mjs checks that it equals the feed of a full build).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildPodcast } from "../../podcast.mjs";

const OUT = mkdtempSync(join(tmpdir(), "feed-"));
let feed = "";
try {
  buildPodcast({
    BASE: "/races", ORIGIN: "https://100milesupply.com", OUT,
    esc: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    write: (path, s) => { if (path.endsWith("feed.xml")) feed = s; }, writeDir: () => {}, page: () => "", fmtDate: (d) => d,
  });
} finally { rmSync(OUT, { recursive: true, force: true }); }
process.stdout.write(feed);
