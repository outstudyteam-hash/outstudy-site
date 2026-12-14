// Minifies the inline <script> and <style> blocks of every page in a built copy of the site, so phones parse less code.
// The source in site/ stays readable; this runs on the copy that gets deployed (and that the built checks test).
// Usage: node site/tools/minify.mjs _site
import fs from "node:fs";
import path from "node:path";
import { transformSync } from "esbuild";
const dir = path.resolve(process.argv[2] || "_site");
let before = 0, after = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".html"))) {
  const p = path.join(dir, f), src = fs.readFileSync(p, "utf8");
  let out = src.replace(/<script>([\s\S]*?)<\/script>/g, (m, js) => {
    const code = transformSync(js, { loader: "js", minify: true, target: "es2020", legalComments: "none" }).code.trim();
    if (/<\/script/i.test(code)) throw new Error(f + ": minified script would close its own tag");
    return "<script>" + code + "</script>";
  });
  out = out.replace(/<style>([\s\S]*?)<\/style>/g, (m, css) => "<style>" + transformSync(css, { loader: "css", minify: true }).code.trim() + "</style>");
  before += src.length; after += out.length;
  fs.writeFileSync(p, out);
}
console.log(`Minified pages in ${dir}: ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
