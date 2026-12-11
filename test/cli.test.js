import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";

const run = promisify(execFile);
const cli = path.resolve("src/cli.js");

test("CLI writes, checks and fails on a stale manifest", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "sw-manifest-cli-"));
  try {
    await writeFile(path.join(root, "index.html"), "<h1>Hello</h1>");
    const write = await run(process.execPath, [cli, "--root", root]);
    assert.match(write.stdout, /Manifest written/);

    const manifest = await readFile(path.join(root, "sw-manifest.js"), "utf8");
    assert.match(manifest, /__SW_PRECACHE__/);

    const check = await run(process.execPath, [cli, "--root", root, "--check"]);
    assert.match(check.stdout, /Manifest is current/);

    await writeFile(path.join(root, "index.html"), "<h1>Changed</h1>");
    await assert.rejects(
      () => run(process.execPath, [cli, "--root", root, "--check"]),
      (error) => error.code === 1 && /stale/.test(error.stderr),
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
