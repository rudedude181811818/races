import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const made = [];
process.on("exit", () => { for (const d of made) rmSync(d, { recursive: true, force: true }); });

/** A new empty folder that is removed when this test file ends. One built site is about 12 MB, so never call mkdtemp in a test directly. */
export const tempDir = (name) => { const d = mkdtempSync(join(tmpdir(), `${name}-`)); made.push(d); return d; };
