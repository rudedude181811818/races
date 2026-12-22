import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BUILD_TIME } from "./fixtures/export.mjs";
const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Runs the real build.mjs against a made-up export served from this computer. answers: one export (or {status, body}) per try; the last one repeats. */
export async function build(answers, { env = {}, root = ROOT, out = join(mkdtempSync(join(tmpdir(), "races-")), "out") } = {}) {
  const list = [answers].flat();
  let calls = 0;
  const server = createServer((_, res) => {
    const a = list[Math.min(calls++, list.length - 1)];
    res.writeHead(a.status || 200, { "content-type": "application/json" });
    res.end(typeof a.body === "string" ? a.body : JSON.stringify(a.body || a));
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  try {
    const child = spawn(process.execPath, ["--import", new URL("./offline.mjs", import.meta.url).href, "build.mjs"], {
      cwd: root, // no inherited EXPORT_URL, LAST_MANIFEST or proxy settings
      env: { PATH: process.env.PATH, EXPORT_URL: `http://127.0.0.1:${server.address().port}/export`, OUT: out, BUILD_TIME, EXPORT_TRIES: "1", EXPORT_WAIT_MS: "5", ...env },
    });
    let log = "";
    child.stdout.on("data", (d) => (log += d)); child.stderr.on("data", (d) => (log += d));
    const code = await new Promise((ok) => child.on("close", ok));
    return { code, log, out, calls };
  } finally { server.close(); }
}

/** Every file of a built site, as paths from the site root ("bear-100/index.html"). */
export const files = (out) => new Set(readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath ?? f.path, f.name).slice(out.length + 1)));
export const read = (out, p) => readFileSync(join(out, p), "utf8");
export const has = (out, p) => existsSync(join(out, p));
export const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&darr;/g, "↓").replace(/&amp;/g, "&");
/** What a visitor reads: no scripts, styles or tags. */
export const words = (html) => unesc(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
