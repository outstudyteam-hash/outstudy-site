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
  if (!/\.(html|xml|txt)$/.test(f)) continue;
  const p = path.join(out, f);
  const before = fs.readFileSync(p, "utf8");
  const after = before.replaceAll("__SITE_URL__", url).replaceAll("__SITE_PATH__", sitePath);
  if (after !== before) { fs.writeFileSync(p, after); n++; }
}
console.log(`Wrote ${out} for ${url} (${n} files updated)`);

// The laptop extension only talks to Outstudy Web at the address it was built for. On any other address
// (a custom domain), rebuild the downloadable zip with that address, so Laptop mode keeps working.
const EXT_DEFAULT = "https://outstudyteam-hash.github.io/outstudy-site";
const extDir = path.join(siteDir, "..", "extension");
if (url !== EXT_DEFAULT && fs.existsSync(extDir)) {
  const { execFileSync } = await import("node:child_process");
  const os = await import("node:os");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "outstudy-ext-"));
  fs.cpSync(extDir, tmp, { recursive: true });
  const bare = u => u.replace(/^https:\/\//, "");
  for (const f of ["manifest.json", "lib.js"]) {
    const p = path.join(tmp, f);
    fs.writeFileSync(p, fs.readFileSync(p, "utf8").replaceAll(EXT_DEFAULT, url).replaceAll(bare(EXT_DEFAULT), bare(url)));
  }
  const zip = path.join(out, "outstudy-extension.zip");
  fs.rmSync(zip, { force: true });
  execFileSync("zip", ["-qrX", zip, ".", "-x", ".*"], { cwd: tmp });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`Rebuilt outstudy-extension.zip for ${url}`);
}
