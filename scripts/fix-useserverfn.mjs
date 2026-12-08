import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", ".next", "dist", "routes"].includes(entry.name)) continue;
      walk(full, acc);
    } else if (/\.(jsx|js|tsx|ts)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

let count = 0;
for (const file of walk(path.join(root, "src"))) {
  let source = fs.readFileSync(file, "utf8");
  const original = source;
  source = source.replace(
    /import\s*\{\s*useServerFn\s*\}\s*from\s*["']@tanstack\/react-start["'];?/g,
    'import { useServerFn } from "@/lib/useServerFn";',
  );
  if (source !== original) {
    fs.writeFileSync(file, source);
    count += 1;
    console.log(path.relative(root, file));
  }
}
console.log(`Updated ${count} files`);
