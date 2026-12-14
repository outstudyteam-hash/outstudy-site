// Copies site/ to an output folder with the real address filled in, so link previews (og:image),
// the canonical link, the sitemap and the 404 page all point at the live site.
// Usage: node site/tools/set-url.mjs https://yourname.github.io/outstudy-site [outDir=dist]
// The GitHub Pages workflow runs this automatically with the Pages address.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = (process.argv[2] || "").replace(/\/+$/, "");
if (!/^https:\/\/[^\s"<>]+$/.test(url)) { console.error("Give the full https:// address, e.g. https://yourname.github.io/outstudy-site"); process.exit(1); }
const sitePath = new URL(url).pathname.replace(/\/+$/, ""); // "" or "/outstudy-site"
const out = path.resolve(process.argv[3] || path.join(siteDir, "..", "dist"));
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(siteDir, out, { recursive: true, filter: src => !src.includes(path.sep + "tools") });
let n = 0;
for (const f of fs.readdirSync(out)) {
  if (!/\.(html|xml|txt|webmanifest)$/.test(f)) continue;
  const p = path.join(out, f);
  const before = fs.readFileSync(p, "utf8");
  const after = before.replaceAll("__SITE_URL__", url).replaceAll("__SITE_PATH__", sitePath);
  if (after !== before) { fs.writeFileSync(p, after); n++; }
}
console.log(`Wrote ${out} for ${url} (${n} files updated)`);
