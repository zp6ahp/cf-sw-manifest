#!/usr/bin/env node
/* CLI: sw-manifest [options] */

import { checkManifest, writeManifest } from "./manifest.js";
import { loadConfig } from "./config.js";

const HELP = `sw-manifest — content-hashed service-worker precache manifest

Usage:
  sw-manifest [options]

Options:
  --root <dir>          Asset root (default: dist)
  --out <file>          Output relative to root (default: sw-manifest.js)
  --config <file>       JSON config file
  --format <js|json>    Output format (default: js)
  --global <name>       Global variable for JS output (default: __SW_PRECACHE__)
  --include <glob>      Include pattern; repeatable
  --exclude <glob>      Exclude pattern; repeatable
  --extra <asset>       Extra asset entry; repeatable
  --check               Exit 1 when the manifest is stale
  --help                Show this help
  --version             Show package version
`;

function readArgs(argv) {
  const options = {};
  const lists = { include: [], exclude: [], extra: [] };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--version" || arg === "-v") options.version = true;
    else if (arg === "--check") options.check = true;
    else if (arg === "--root") options.root = argv[++index];
    else if (arg === "--out") options.out = argv[++index];
    else if (arg === "--config") options.config = argv[++index];
    else if (arg === "--format") options.format = argv[++index];
    else if (arg === "--global") options.globalName = argv[++index];
    else if (arg === "--include") lists.include.push(argv[++index]);
    else if (arg === "--exclude") lists.exclude.push(argv[++index]);
    else if (arg === "--extra") lists.extra.push(argv[++index]);
    else throw new Error(`Unknown option: ${arg}`);
  }

  for (const [key, list] of Object.entries(lists)) {
    if (list.length) options[key] = list;
  }
  return options;
}

async function main() {
  const args = readArgs(process.argv.slice(2));
  if (args.help) {
    console.log(HELP);
    return;
  }
  if (args.version) {
    const pkg = JSON.parse(await import("node:fs/promises").then((fs) => fs.readFile(new URL("../package.json", import.meta.url), "utf8")));
    console.log(pkg.version);
    return;
  }

  const config = await loadConfig(args);
  if (args.check) {
    const result = await checkManifest(config);
    if (!result.ok) {
      console.error(result.reason === "missing"
        ? `Manifest missing: ${result.output}`
        : `Manifest is stale: ${result.output}`);
      process.exit(1);
    }
    console.log(`Manifest is current: ${result.output}`);
    return;
  }

  const result = await writeManifest(config);
  console.log((result.changed ? "Manifest written: " : "Manifest unchanged: ") + result.output);
}

main().catch((error) => {
  console.error(`sw-manifest: ${error.message}`);
  process.exit(1);
});
