import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { resolve } from "node:path";

const rootDir = resolve(import.meta.dirname, "..");
const srcDir = resolve(rootDir, "src");
const distDir = resolve(rootDir, "dist");

rmSync(distDir, { recursive: true, force: true });
mkdirSync(resolve(distDir, "css"), { recursive: true });

// Copy root HTML, manifest, SEO files, .htaccess, static js/assets, and route folders
for (const rootFile of ["index.html", "404.html", "sitemap.xml", "robots.txt", "site.webmanifest", ".htaccess"]) {
  const srcPath = resolve(srcDir, rootFile);
  if (existsSync(srcPath)) {
    cpSync(srcPath, resolve(distDir, rootFile));
  }
}

cpSync(resolve(srcDir, "js"), resolve(distDir, "js"), { recursive: true });
cpSync(resolve(srcDir, "assets"), resolve(distDir, "assets"), { recursive: true });

const routeDirs = readdirSync(srcDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !["css", "js", "assets"].includes(entry.name))
  .map((entry) => entry.name);

for (const dir of routeDirs) {
  if (existsSync(resolve(srcDir, dir, "index.html"))) {
    cpSync(resolve(srcDir, dir), resolve(distDir, dir), { recursive: true });
  }
}

const cvPath = resolve(distDir, "assets/files/my-cv.pdf");
const cvSize = statSync(cvPath).size;
console.log(
  `Copied index.html, 404.html, SEO files + ${routeDirs.length} route folders (${routeDirs.join(", ")}) and assets to dist/ (CV PDF: ${cvSize} bytes)`
);
