import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["routes", "node_modules", ".next", "dist"].includes(entry.name)) continue;
      walk(full, acc);
    } else if (/\.(jsx|js|tsx|ts)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

const dirs = ["src/components", "src/lib", "src/views", "src/api", "src/hooks"].map((d) => path.join(root, d));
let count = 0;

for (const dir of dirs) {
  if (!fs.existsSync(dir)) continue;
  for (const file of walk(dir)) {
    let source = fs.readFileSync(file, "utf8");
    const original = source;
    source = source.replace(/from ["']@tanstack\/react-router["']/g, 'from "@/lib/router"');
    if (source !== original) {
      fs.writeFileSync(file, source);
      count += 1;
      console.log(path.relative(root, file));
    }
  }
}

console.log(`Updated ${count} files`);
