import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const distDir = resolve(import.meta.dirname, "..", "dist");

const stampedTargets = [
  "/css/styles.css",
  "/js/theme-init.js",
  "/js/projects-data.js",
  "/js/main.js",
  "/js/alpine.min.js",
];

const hashMap = new Map();
for (const urlPath of stampedTargets) {
  const filePath = resolve(distDir, urlPath.slice(1));
  const content = readFileSync(filePath);
  const hash = createHash("sha256").update(content).digest("hex").slice(0, 8);
  hashMap.set(urlPath, `${urlPath}?v=${hash}`);
}

function collectHtmlFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      collectHtmlFiles(full, out);
    } else if (entry.endsWith(".html")) {
      out.push(full);
    }
  }
  return out;
}

const htmlFiles = collectHtmlFiles(distDir);
for (const file of htmlFiles) {
  let html = readFileSync(file, "utf8");
  for (const [plainPath, versionedPath] of hashMap.entries()) {
    html = html.split(`"${plainPath}"`).join(`"${versionedPath}"`);
  }
  writeFileSync(file, html, "utf8");
}

console.log(`Stamped ${hashMap.size} static assets across ${htmlFiles.length} HTML files in dist/`);
