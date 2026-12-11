/* JSON config loading with CLI overrides. */

import { readFile } from "node:fs/promises";
import path from "node:path";

export async function loadConfig(options = {}) {
  const file = options.config ? path.resolve(options.config) : null;
  let config = {};

  if (file) {
    const raw = await readFile(file, "utf8");
    config = JSON.parse(raw);
    const base = path.dirname(file);
    if (config.root) config.root = path.resolve(base, config.root);
    if (config.config) delete config.config;
  }

  for (const key of ["root", "out", "format", "globalName", "cachePrefix", "hashLength", "prefix"]) {
    if (options[key] !== undefined) config[key] = options[key];
  }
  if (options.include) config.include = options.include;
  if (options.exclude) config.exclude = options.exclude;
  if (options.extra) config.extra = options.extra;

  return config;
}
