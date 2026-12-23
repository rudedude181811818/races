// Tests must leave nothing behind: on Dec 22 2026 the folders of 2,420 built sites filled 28 GB.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

test("the folder is there during the test and gone after it, also when the test fails", () => {
  const url = JSON.stringify(new URL("./tmp.mjs", import.meta.url).href);
  for (const end of ["", "process.exit(1);", "throw new Error('x');"]) {
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", `import { tempDir } from ${url}; import { writeFileSync, existsSync } from "node:fs"; const d = tempDir("gone"); writeFileSync(d + "/f", "x"); console.log(d, existsSync(d + "/f")); ${end}`], { encoding: "utf8" });
    const [d, was] = r.stdout.trim().split(" ");
    assert.equal(was, "true", r.stderr); assert.match(d, /gone-/); assert.equal(existsSync(d), false);
  }
});
test("no test makes a temporary folder any other way", () => {
  const dir = fileURLToPath(new URL(".", import.meta.url));
  const bad = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".mjs") && !/^tmp(\.test)?\.mjs$/.test(f) && /mkdtemp/.test(readFileSync(dir + f, "utf8")));
  assert.deepEqual(bad, []);
});
