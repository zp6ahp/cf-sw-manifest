import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildManifest, checkManifest, collectAssets, writeManifest } from "../src/manifest.js";

async function fixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "sw-manifest-"));
  await mkdir(path.join(root, "js"));
  await mkdir(path.join(root, "icons"));
  await writeFile(path.join(root, "index.html"), "<h1>Hello</h1>");
  await writeFile(path.join(root, "js/app.js"), "console.log('app')");
  await writeFile(path.join(root, "js/app.js.map"), "{}");
  await writeFile(path.join(root, "icons/icon.png"), "png");
  return root;
}

test("collects assets with include, exclude, prefix and extra entries", async () => {
  const root = await fixture();
  try {
    const result = await collectAssets({
      root,
      include: ["**/*.js", "**/*.html", "icons/*.png"],
      exclude: ["**/*.map"],
      prefix: "./",
      extra: ["./admin"],
    });
    assert.deepEqual(result.files, ["icons/icon.png", "index.html", "js/app.js"]);
    assert.deepEqual(result.assets, ["./admin", "./icons/icon.png", "./index.html", "./js/app.js"]);
    assert.match(result.version, /^app-[0-9a-f]{12}$/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("builds JS and JSON manifests and detects stale output", async () => {
  const root = await fixture();
  try {
    const js = await buildManifest({ root });
    assert.match(js, /self\.__SW_PRECACHE__ = \{/);
    assert.match(js, /"\.\/index\.html"/);
    assert.match(js, /version: "app-/);

    const json = await buildManifest({ root, format: "json" });
    const parsed = JSON.parse(json);
    assert.ok(parsed.assets.includes("./js/app.js"));
    assert.match(parsed.version, /^app-/);

    const first = await writeManifest({ root, out: "sw-manifest.js" });
    assert.equal(first.changed, true);
    assert.equal((await checkManifest({ root, out: "sw-manifest.js" })).ok, true);

    await writeFile(path.join(root, "js/app.js"), "console.log('changed')");
    const current = await writeManifest({ root, out: "sw-manifest.js" });
    assert.equal(current.changed, true);
    await writeFile(path.join(root, "index.html"), "<h1>Changed</h1>");
    assert.equal((await checkManifest({ root, out: "sw-manifest.js" })).ok, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("missing manifest is reported as missing", async () => {
  const root = await fixture();
  try {
    const result = await checkManifest({ root, out: "missing.js" });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "missing");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("custom global name and cache prefix are respected", async () => {
  const root = await fixture();
  try {
    const js = await buildManifest({ root, globalName: "__SHELL__", cachePrefix: "site-" });
    assert.match(js, /self\.__SHELL__/);
    assert.match(js, /version: "site-/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
