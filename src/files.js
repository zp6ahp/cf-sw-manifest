/* Directory walking and asset collection. */

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { matchesAny } from "./glob.js";

const SKIP_DIRS = new Set(["node_modules", ".git", ".wrangler", ".DS_Store"]);

export async function walk(root, exclude = [], prefix = "") {
  const out = [];
  const entries = await readdir(path.join(root, prefix), { withFileTypes: true });

  for (const entry of entries) {
    const rel = prefix ? prefix + "/" + entry.name : entry.name;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || matchesAny(rel + "/", exclude)) continue;
      out.push(...await walk(root, exclude, rel));
    } else if (entry.isFile()) {
      if (!matchesAny(rel, exclude)) out.push(rel);
    }
  }

  return out;
}

export async function fileDigest(root, file) {
  return readFile(path.join(root, file));
}
