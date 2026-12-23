// Tests must leave nothing behind: on Dec 22 2026 the folders of 2,420 built sites filled 28 GB.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

test("the folder is there during the test and gone after it, also when the test fails or is stopped", () => {
  const url = JSON.stringify(new URL("./tmp.mjs", import.meta.url).href);
  for (const end of ["", "process.exit(1);", "throw new Error('x');", "process.kill(process.pid, 'SIGTERM'); setInterval(() => {}, 1000);"]) {
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", `import { tempDir } from ${url}; import { writeFileSync, existsSync } from "node:fs"; const d = tempDir("gone"); writeFileSync(d + "/f", "x"); console.log(d, existsSync(d + "/f")); ${end}`], { encoding: "utf8", timeout: 20000 });
    const [d, was] = r.stdout.trim().split(" ");
    assert.equal(was, "true", r.stderr); assert.match(d, /gone-/); assert.equal(existsSync(d), false);
  }
});
test("no test makes a temporary folder any other way", () => {
  const dir = fileURLToPath(new URL(".", import.meta.url));
  const bad = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".mjs") && !/^tmp(\.test)?\.mjs$/.test(f) && /mkdtemp/.test(readFileSync(dir + f, "utf8")));
  assert.deepEqual(bad, []);
});
test("the Python and shell tests clean up too", () => {
  const dir = fileURLToPath(new URL(".", import.meta.url)), read = (end) => readdirSync(dir).filter((f) => f.endsWith(end)).map((f) => [f, readFileSync(dir + f, "utf8")]);
  // mkdtemp in Python only inside a folder that addClassCleanup removes; a shell test has one mktemp folder and a trap
  for (const [f, t] of read(".py")) if (/mkdtemp\((?!dir=)/.test(t)) assert.match(t, /addClassCleanup\(shutil\.rmtree/, f);
  for (const [f, t] of read(".sh")) { assert.doesNotMatch(t, /\/tmp\//, f); if (/mktemp/.test(t)) assert.match(t, /trap 'rm -rf/, f); }
});
