// Real screenshots of Outstudy Web for the landing page: node checks/shot-web.mjs
// Writes site/media/web-lock.jpg (mid-session) and site/media/web-plan.jpg (planner). Uses a fake clock, no real waiting.
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "site");
const types = { ".html": "text/html", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".js": "text/javascript", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/app.html`;
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await page.clock.install({ time: new Date("2026-12-14T09:00:00") });
await page.goto(base); await page.evaluate(() => document.fonts.ready);
await page.click("#t-plan");
await page.fill("#dlName", "Stats final"); await page.fill("#dlDate", "2026-12-21"); await page.fill("#dlHours", "6"); await page.click("#dlForm button[type=submit]");
await page.fill("#dlName", "Marketing essay"); await page.fill("#dlDate", "2026-12-23"); await page.fill("#dlHours", "4"); await page.click("#dlForm button[type=submit]");
await page.click("#t-lock"); await page.fill("#subj", "Stats final"); await page.click(".chip[data-m='50']"); await page.click("#go");
await page.clock.fastForward("50:01"); await page.waitForSelector("#resWrap.on"); await page.click("#resDone");
await page.click("#t-plan"); await page.waitForTimeout(400);
await page.evaluate(() => { const y = document.querySelector("#dlCard").getBoundingClientRect().top + scrollY - 76; scrollTo(0, y); });
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(root, "media", "web-plan.jpg"), type: "jpeg", quality: 80 });
await page.evaluate(() => scrollTo(0, 0));
await page.click("#t-lock"); await page.fill("#subj", "Stats final"); await page.click("#go");
await page.clock.fastForward("18:42"); await page.waitForTimeout(400);
await page.screenshot({ path: path.join(root, "media", "web-lock.jpg"), type: "jpeg", quality: 80 });
await b.close(); server.close();
console.log("wrote site/media/web-lock.jpg and site/media/web-plan.jpg");
