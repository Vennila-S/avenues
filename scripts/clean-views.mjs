import fs from "node:fs";
import path from "node:path";
function walk(d, a = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, a);
    else if (p.endsWith(".tsx")) a.push(p);
  }
  return a;
}
for (const f of walk("D:/avenues/src/views")) {
  let s = fs.readFileSync(f, "utf8");
  const o = s;
  s = s.replace(/function \w+Route\(\) \{\s*return <\w+ \/>;\s*\}\s*/g, "");
  if (s !== o) {
    fs.writeFileSync(f, s);
    console.log("cleaned", f);
  }
}
