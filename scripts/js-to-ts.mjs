/**
 * Rename src JS/JSX files to TS/TSX (skip legacy / excluded).
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const src = path.join(root, "src");

const SKIP_DIRS = new Set(["routes", "routes.legacy", "node_modules"]);
const SKIP_FILES = new Set([
  "legacy-admin-fns.js",
  "legacy-client-fns.js",
  "auth-middleware.js",
  "error-capture.js",
  "error-capture.server.js",
  "ai.server.js",
]);

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), acc);
      continue;
    }
    if (SKIP_FILES.has(entry.name)) continue;
    if (/\.(js|jsx)$/.test(entry.name)) acc.push(path.join(dir, entry.name));
  }
  return acc;
}

const files = walk(src);
let renamed = 0;

for (const file of files) {
  const ext = path.extname(file);
  const nextExt = ext === ".jsx" ? ".tsx" : ".ts";
  const dest = file.slice(0, -ext.length) + nextExt;
  if (fs.existsSync(dest)) {
    console.warn("skip exists:", path.relative(root, dest));
    continue;
  }
  fs.renameSync(file, dest);
  renamed += 1;
  console.log(path.relative(root, file), "→", path.extname(dest));
}

console.log(`Renamed ${renamed} files`);
