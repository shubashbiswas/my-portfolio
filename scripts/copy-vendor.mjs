import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const rootDir = resolve(import.meta.dirname, "..");
const srcAlpine = resolve(rootDir, "node_modules/alpinejs/dist/cdn.min.js");
const destAlpine = resolve(rootDir, "src/js/alpine.min.js");

mkdirSync(dirname(destAlpine), { recursive: true });
copyFileSync(srcAlpine, destAlpine);
console.log("Synced Alpine.js runtime -> src/js/alpine.min.js");
