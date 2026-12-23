import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const made = [];
const sweep = () => { for (const d of made.splice(0)) rmSync(d, { recursive: true, force: true }); };
process.on("exit", sweep);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(s, () => { sweep(); process.kill(process.pid, s); });  // Ctrl-C or a time limit

/** A new empty folder that is removed when this test file ends, also when it fails or is stopped. One built site is about 12 MB, so never call mkdtemp in a test directly. */
export const tempDir = (name) => { const d = mkdtempSync(join(tmpdir(), `${name}-`)); made.push(d); return d; };
