import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const distDir = resolve(import.meta.dirname, "..", "dist");
const errors = [];

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walkFiles(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

function resolveDistTarget(rawPath) {
  const clean = rawPath.split("#")[0].split("?")[0];
  if (!clean || !clean.startsWith("/")) return true;
  if (clean === "/") return existsSync(resolve(distDir, "index.html"));

  const rel = clean.slice(1);
  const direct = resolve(distDir, rel);
  if (existsSync(direct) && statSync(direct).isFile()) return true;

  const indexFile = resolve(distDir, rel, "index.html");
  if (existsSync(indexFile)) return true;

  const htmlFile = resolve(distDir, `${rel}.html`);
  if (existsSync(htmlFile)) return true;

  return false;
}

// 1. Required root files
for (const reqFile of [
  "index.html",
  "404.html",
  "sitemap.xml",
  "robots.txt",
  "site.webmanifest",
  "css/styles.css",
  "assets/files/my-cv.pdf",
  "assets/images/og-card.png",
  "assets/icons/apple-touch-icon.png",
  "assets/fonts/inter-latin.woff2",
  "assets/fonts/jetbrains-mono-latin.woff2",
]) {
  const p = resolve(distDir, reqFile);
  if (!existsSync(p) || statSync(p).size === 0) {
    errors.push(`Missing or empty required dist file: ${reqFile}`);
  }
}

const allFiles = walkFiles(distDir);
const htmlFiles = allFiles.filter((f) => f.endsWith(".html"));

if (htmlFiles.length < 18) {
  errors.push(`Expected at least 18 HTML files (17 routes + 404.html), found ${htmlFiles.length}`);
}

const forbiddenRe = /\b(shubash\.online|portfolio\.example\.com|ielts|cefr)\b/i;

// 2. Inspect every HTML file
for (const file of htmlFiles) {
  const relFile = file.slice(distDir.length + 1);
  const html = readFileSync(file, "utf8");

  if (forbiddenRe.test(html)) {
    errors.push(`Forbidden legacy token found in ${relFile}`);
  }

  // Canonical + OG checks
  if (!/<link rel="canonical" href="https:\/\/shubash\.me\//.test(html)) {
    errors.push(`Missing https://shubash.me canonical link in ${relFile}`);
  }
  if (!/<meta property="og:image" content="https:\/\/shubash\.me\/assets\/images\/[^"]+\.(png|jpg)">/.test(html)) {
    errors.push(`Missing absolute raster og:image in ${relFile}`);
  }

  // JSON-LD syntax check
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!ldMatch) {
    errors.push(`Missing JSON-LD structured data in ${relFile}`);
  } else {
    try {
      JSON.parse(ldMatch[1].replace(/<\\\//g, "</"));
    } catch (e) {
      errors.push(`Invalid JSON-LD in ${relFile}: ${e.message}`);
    }
  }

  // Asset cache-busting stamp check
  if (!/\/css\/styles\.css\?v=[a-f0-9]{8}/.test(html)) {
    errors.push(`Missing ?v= hash on styles.css in ${relFile}`);
  }

  // Internal href/src/srcset link resolution
  for (const attrMatch of html.matchAll(/\b(?:href|src|srcset)="(\/[^"]*)"/g)) {
    const val = attrMatch[1];
    if (val.startsWith("/projects/") && val.includes("?")) continue;
    if (!resolveDistTarget(val)) {
      errors.push(`Broken internal reference "${val}" in ${relFile}`);
    }
  }

  // Verify every static <img> has alt and width/height (skip Alpine dynamic :src bindings)
  for (const imgMatch of html.matchAll(/<img\b([^>]*)>/g)) {
    const attrs = imgMatch[1];
    if (attrs.includes(":src=")) continue;
    if (!/\balt="[^"]*"/.test(attrs)) {
      errors.push(`Missing alt attribute on <img> in ${relFile}`);
    }
    if (!/\bwidth="/.test(attrs) || !/\bheight="/.test(attrs)) {
      errors.push(`Missing width/height attribute on <img> in ${relFile}`);
    }
  }
}

// 3. Sitemap and JS data checks
const sitemap = readFileSync(resolve(distDir, "sitemap.xml"), "utf8");
const locCount = (sitemap.match(/<loc>https:\/\/shubash\.me\//g) || []).length;
if (locCount !== 17) {
  errors.push(`Expected 17 <loc> entries in sitemap.xml, found ${locCount}`);
}

const projectsJs = readFileSync(resolve(distDir, "js/projects-data.js"), "utf8");
if (forbiddenRe.test(projectsJs)) {
  errors.push("Forbidden legacy token found in js/projects-data.js");
}

if (errors.length > 0) {
  console.error("Verification failed with errors:");
  for (const err of errors) {
    console.error(` - ${err}`);
  }
  process.exit(1);
}

console.log(`Verified ${htmlFiles.length} HTML files, ${locCount} sitemap routes, JSON-LD, cache-busted assets, and internal links cleanly.`);
