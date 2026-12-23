// The Long Run podcast (AI Max idea #87): each weekly newsletter issue as a short AI-voiced audio episode.
// Static files only: podcast/episodes.json + podcast/episodes/NNN.mp3 + NNN.txt (transcript) + podcast/cover.jpg.
// Builds /races/podcast/ (episode list with players + transcripts) and /races/podcast/feed.xml (Apple/Spotify RSS).
// Apple requires synthetic-voice disclosure: every episode opens with "I'm an AI voice" and the
// show + episode descriptions say so. Voice: Chatterbox (MIT), Max picked it Dec 20. New episodes: podcast_tick in Supabase writes + fact-checks, .github/workflows/podcast-bot.yml renders and appends episodes.json.
import { readFileSync, copyFileSync, mkdirSync, existsSync } from "node:fs";

import { APP_LINE, appLine } from "./appline.mjs";

export const PODCAST_PATH = "/podcast/";
const SHOW = {
  title: "The Long Run: ultra running tips, races and gear",
  short: "The Long Run",
  author: "100 Mile Supply",
  email: "support@100milesupply.com",
  desc: "The Long Run is a podcast for trail and ultra runners from 100 Mile Supply. Two AI hosts, Jess and Mike, break down one race at a time: the course, how to get in, the cutoffs and what to train for, plus a weekly episode of our free newsletter. This show is voiced by AI (synthetic voices); every fact comes from official race information and is checked before an episode goes out.",
  credit: "Voice: Chatterbox open-source text-to-speech (Resemble AI, MIT licence).",
};

// The app was only the menu word "App" here, and nowhere in the episode notes (db-1700-e, Dec 23 2026). Own App Store campaign "podcast". Off with APP_LINE.
// Where the show is listed. Both were opened and showed the episodes on Dec 23, 2026.
const LISTEN = {
  apple: "https://podcasts.apple.com/us/podcast/the-long-run-ultra-running-tips-races-and-gear/id6849943031",
  pocketcasts: "https://pca.st/uvv9bu0s",
};
const APP_AD = "https://apps.apple.com/app/id6773119878?pt=128939698&ct=podcast&mt=8";

const rfc822 = (iso) => new Date(iso).toUTCString().replace("GMT", "+0000");
const hms = (s) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
// Enclosures go through the AI Max download counter (302 to the same MP3 under /races/podcast/episodes/), so listens land in Supabase
// public.podcast_downloads. Undo: set the enclosure back to `${url}episodes/${e.file}`.
const POD_TRACK = "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/aimax-track?route=pod&amp;f=";
const cdata = (s) => `<![CDATA[${String(s).replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;

// Episodes that are live now, newest first (also used by build.mjs to link the podcast from the hubs and race guides).
export function liveEpisodes() {
  const dir = new URL("./podcast/", import.meta.url);
  return JSON.parse(readFileSync(new URL("episodes.json", dir), "utf8"))
    .filter((e) => Date.parse(e.pub) <= Date.now() && existsSync(new URL(`episodes/${e.file}`, dir))).sort((a, b) => b.n - a.n);
}

export function buildPodcast({ BASE, ORIGIN, OUT, esc, page, writeDir, write, fmtDate }) {
  const dir = new URL("./podcast/", import.meta.url);
  const eps = liveEpisodes();
  const root = `${BASE}${PODCAST_PATH}`, url = `${ORIGIN}${root}`;
  const outDir = `${OUT}${PODCAST_PATH}`;
  mkdirSync(`${outDir}episodes`, { recursive: true });
  copyFileSync(new URL("cover.jpg", dir), `${outDir}cover.jpg`);
  for (const e of eps) copyFileSync(new URL(`episodes/${e.file}`, dir), `${outDir}episodes/${e.file}`);
  const tx = (e) => e.transcript && existsSync(new URL(`episodes/${e.transcript}`, dir)) ? readFileSync(new URL(`episodes/${e.transcript}`, dir), "utf8").trim() : "";
  const notes = (e) => `${e.summary}\n\n${e.correction ? `${e.correction}\n\n` : ""}This episode is voiced by AI. ${e.race_slug ? `Race guide: ${ORIGIN}${BASE}/${e.race_slug}/\n` : ""}Free race guides and a free 12-week 50K plan: ${ORIGIN}${BASE}/\n${APP_LINE.on ? `100 Mile Coach, our iPhone app (free to download, the full plan is a paid subscription): ${APP_AD}\n` : ""}\n${SHOW.credit}`;

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(SHOW.title)}</title>
<link>${url}</link>
<atom:link href="${url}feed.xml" rel="self" type="application/rss+xml"/>
<language>en-us</language>
<copyright>© ${new Date().getUTCFullYear()} 100 Mile Supply</copyright>
<description>${cdata(`${SHOW.desc} ${SHOW.credit}`)}</description>
<itunes:summary>${cdata(SHOW.desc)}</itunes:summary>
<itunes:author>${esc(SHOW.author)}</itunes:author>
<itunes:owner><itunes:name>${esc(SHOW.author)}</itunes:name><itunes:email>${SHOW.email}</itunes:email></itunes:owner>
<itunes:image href="${url}cover.jpg"/>
<image><url>${url}cover.jpg</url><title>${esc(SHOW.title)}</title><link>${url}</link></image>
<itunes:category text="Sports"><itunes:category text="Running"/></itunes:category>
<itunes:category text="Health &amp; Fitness"><itunes:category text="Fitness"/></itunes:category>
<itunes:explicit>false</itunes:explicit>
<itunes:type>episodic</itunes:type>
${eps.map((e) => `<item>
<title>${esc(e.title)}</title>
<description>${cdata(notes(e))}</description>
<content:encoded>${cdata(`<p>${esc(e.summary)}</p><p>This episode is voiced by AI.</p>${e.race_slug ? `<p><a href="${ORIGIN}${BASE}/${e.race_slug}/">Race guide</a></p>` : ""}<p><a href="${ORIGIN}${BASE}/">Free race guides and a free 12-week 50K plan</a></p>${APP_LINE.on ? `<p><a href="${esc(APP_AD)}">100 Mile Coach, our iPhone app</a>: free to download, the full plan is a paid subscription.</p>` : ""}<p>${esc(SHOW.credit)}</p>`)}</content:encoded>
<enclosure url="${POD_TRACK}${encodeURIComponent(e.file)}" length="${e.bytes}" type="audio/mpeg"/>
<guid isPermaLink="false">100ms-longrun-ep-${e.n}</guid>
<pubDate>${rfc822(e.pub)}</pubDate>
<itunes:duration>${e.duration_s}</itunes:duration>
<itunes:episode>${e.n}</itunes:episode>
<itunes:episodeType>full</itunes:episodeType>
<itunes:explicit>false</itunes:explicit>
<link>${url}#ep-${e.n}</link>
</item>`).join("\n")}
</channel>
</rss>
`;
  write(`${root}feed.xml`, feed);

  const list = eps.map((e) => `<section class="ep" id="ep-${e.n}"><h2>Episode ${e.n}: ${esc(e.title)}</h2>
<p class="note">${esc(fmtDate(e.pub.slice(0, 10)))} · ${Math.round(e.duration_s / 60)} min · voiced by AI</p>
<p>${esc(e.summary)}</p>${e.correction ? `
<p><b>${esc(e.correction)}</b></p>` : ""}
<audio controls preload="none" aria-label="Episode ${e.n}: ${esc(e.title)}" src="${root}episodes/${e.file}" style="width:100%"></audio>
${e.race_slug ? `<p><a href="${BASE}/${e.race_slug}/">Read the race guide</a></p>` : ""}
${tx(e) ? `<details><summary>Transcript</summary>${tx(e).split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join("")}</details>` : ""}</section>`).join("\n");
  writeDir(root.slice(0, -1), page({
    title: "The Long Run podcast: short weekly ultra running tips | 100 Mile Supply",
    description: "A short show for trail and ultra runners: one race at a time, the course, how to get in, the cutoffs and what to train for. Free, with transcripts.",
    path: root,
    noindex: !eps.length,
    extraHead: `<link rel="alternate" type="application/rss+xml" title="${esc(SHOW.short)}" href="${url}feed.xml">`,
    jsonld: [{ "@context": "https://schema.org", "@type": "PodcastSeries", name: SHOW.title, url, webFeed: `${url}feed.xml`, image: `${url}cover.jpg`, author: { "@type": "Organization", name: SHOW.author } }],
    body: `<section class="hero"><h1>The Long Run podcast</h1><p class="sub">One race at a time: the course, how to get in, the cutoffs and what to train for. Plus a weekly episode of our free newsletter.</p>
<p class="note">Voiced by AI: synthetic voices read each episode. The content is written from official race information and checked before it goes out.</p>
<p><a class="btn" href="${LISTEN.apple}">Apple Podcasts</a> <a class="btn" href="${LISTEN.pocketcasts}">Pocket Casts</a></p>
<p class="note">Another app? Add this address: <a href="${url}feed.xml">${url}feed.xml</a></p></section>
${eps.length ? appLine({ esc, appUrl: () => APP_AD, label: "podcast:app", lead: "Training for a race of your own?" }) : ""}
${list || "<p>The first episode is on its way.</p>"}
<p class="note">${esc(SHOW.credit)}</p>`,
  }));
  return { url, count: eps.length };
}
