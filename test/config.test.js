import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { loadConfig } from "../src/config.js";
import { writeManifest } from "../src/manifest.js";

test("config root is resolved from the config file, out stays relative to root", async () => {
  const base = await mkdtemp(path.join(os.tmpdir(), "sw-manifest-config-"));
  try {
    const dist = path.join(base, "dist");
    await mkdir(dist);
    await writeFile(path.join(dist, "index.html"), "<h1>Hello</h1>");
    const configPath = path.join(base, "sw-manifest.config.json");
    await writeFile(configPath, JSON.stringify({ root: "dist", out: "sw-manifest.js" }));

    const config = await loadConfig({ config: configPath });
    assert.equal(config.root, dist);
    assert.equal(config.out, "sw-manifest.js");

    const result = await writeManifest(config);
    assert.equal(result.output, path.join(dist, "sw-manifest.js"));
    assert.match(await readFile(result.output, "utf8"), /__SW_PRECACHE__/);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});
