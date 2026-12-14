// End-to-end check of the real extension, loaded into Chromium, talking to Outstudy Web.
// Uses real time (about 2 minutes), so it isn't part of the deploy checks. Run: npm run check:ext
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import path from "node:path";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteDir = path.resolve(root, process.env.SITE_DIR || "site"); // SITE_DIR=_check tests the built, minified copy
const extDir = path.join(root, "extension");
const types = { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  const file = path.join(siteDir, rel);
  if (!file.startsWith(siteDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const app = `http://127.0.0.1:${server.address().port}/app.html`;
const results = [];
const ok = (name, pass, info = "") => { results.push({ name, pass, info }); console.log((pass ? "PASS " : "FAIL ") + name + (info ? "  (" + info + ")" : "")); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "outstudy-ext-"));
const ctx = await chromium.launchPersistentContext(dir, { channel: "chromium", headless: true, viewport: { width: 1280, height: 900 },
  args: [`--disable-extensions-except=${extDir}`, `--load-extension=${extDir}`] });
await ctx.route(/gc\.zgo\.at/, r => r.abort());
await ctx.route(/^https:\/\/(www\.)?(instagram\.com|docs\.google\.com|example\.org)\//, r => r.fulfill({ contentType: "text/html", body: "<title>site</title><h1>" + new URL(r.request().url()).hostname + "</h1>" }));
let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent("serviceworker");
const extId = sw.url().split("/")[2];
const store = k => sw.evaluate(k => chrome.storage.local.get(k).then(o => o[k]), k);
ok("extension: loads, background worker runs", /^[a-p]{32}$/.test(extId));
await sleep(800);
ok("extension: welcome settings page opens on install", ctx.pages().some(p => p.url().includes("options.html?welcome=1")));
const cfg = await store("cfg");
ok("extension: default lists saved", cfg && cfg.distract.includes("instagram.com") && cfg.study.includes("scholar.google.com") && !cfg.study.includes("tcd.ie") && cfg.counts === "all");

// Outstudy Web finds the extension and switches to laptop mode
const page = await ctx.newPage(); const errs = [];
page.on("pageerror", e => errs.push(String(e)));
await page.goto(app); await page.bringToFront();
await page.waitForFunction(() => document.querySelector("#modeSeg [data-mode=laptop]").getAttribute("aria-checked") === "true", null, { timeout: 5000 }).catch(() => {});
ok("app: detects the extension and picks Laptop mode", (await page.getAttribute("#modeSeg [data-mode=laptop]", "aria-checked")) === "true" && !(await page.isVisible("#extGet")));

// A 1-minute laptop session started from the app, finished by the extension, banked by the app
await page.fill("#subj", "Stats final"); await page.fill("#cust", "1");
await page.click("#go");
await page.waitForSelector("#lap:not([hidden])", { timeout: 5000 });
let sess = await store("sess");
ok("app -> extension: session started", sess && sess.len === 1 && sess.subj === "Stats final" && sess.from === "web");
ok("app: live card shows the session", (await page.textContent("#lapOf")).includes("01:00"));
// switching to a study tab and a distracting tab
const t2 = await ctx.newPage(); await t2.goto("https://docs.google.com/document/d/1"); await t2.bringToFront(); await sleep(700);
sess = await store("sess");
ok("extension: a study site is classed as study", sess.cat === "study" || sess.cat === "away", sess.cat);
await t2.goto("https://www.instagram.com/"); await sleep(700);
sess = await store("sess");
const sawDistract = sess.cat === "distract" || sess.cat === "away";
ok("extension: a distracting site is classed as distracting", sawDistract, sess.cat + (sess.cat === "away" ? " (headless window not focused)" : ""));
const headlessAway = sess.cat === "away";
await sleep(5000);
const f1 = (await store("sess")).focus;
await t2.goto("https://docs.google.com/document/d/2"); await sleep(400);
const f2 = (await store("sess")).focus;
if (!headlessAway) ok("extension: time on the distracting site didn't count", f2 - f1 < 1500, (f2 - f1) + " ms");
// pause from the app, then resume
await page.bringToFront(); await page.click("#lapPause"); await sleep(500);
ok("app -> extension: pause", (await store("sess")).status === "pause" && (await page.textContent("#lapSt")) === "Paused");
const badge = await sw.evaluate(() => chrome.action.getBadgeText({}));
ok("extension: badge shows the pause", badge === "II", badge);
await page.click("#lapPause"); await sleep(500);
ok("app -> extension: resume", (await store("sess")).status === "run");
await t2.bringToFront();
// wait for the minute to fill (the worker's 30 s tick, or any tab event, settles it)
const ptsBefore = +(await page.textContent("#hPts"));
for (let i = 0; i < 24 && await store("sess"); i++) { await sleep(5000); if (i % 2) { await t2.goto("https://docs.google.com/document/d/" + i); } }
const log = await store("log");
ok("extension: session finished at 1 focused minute", !(await store("sess")) && log[0] && log[0].ok && log[0].m === 1 && log[0].s === "Stats final", JSON.stringify(log[0] || {}).slice(0, 160));
await page.bringToFront(); await sleep(1500);
ok("app: points banked from the extension", +(await page.textContent("#hPts")) === ptsBefore + 1, await page.textContent("#hPts"));
ok("extension: told the session is banked", (await store("log"))[0].synced === true);
const last = await store("last");
ok("extension: keeps site names for the last session only, on this computer", Array.isArray(last.hosts) && !JSON.stringify(await page.evaluate(() => localStorage.getItem("outstudy.web.v1"))).includes("docs.google.com"));
if (await page.isVisible("#resWrap.on")) await page.click("#resDone");

// Ending early scores zero
await page.click("#go"); await page.waitForSelector("#lap:not([hidden])");
await page.click("#lapEnd"); await page.click("#lapEnd"); await sleep(1200);
ok("app -> extension: ending early scores zero", (await store("log"))[0].ok === false && (await store("log"))[0].why === "You quit early.");
if (await page.isVisible("#resWrap.on")) { ok("app: shows the zero", (await page.textContent("#resBig")).trim() === "0"); await page.click("#resDone"); }

// Blocking: distracting sites open the "Not now" page; "I need it for study" lets one through for this session
await sw.evaluate(() => chrome.storage.local.get("cfg").then(o => chrome.storage.local.set({ cfg: Object.assign(o.cfg, { block: true }) })));
await page.click("#go"); await page.waitForSelector("#lap:not([hidden])");
await t2.bringToFront(); await t2.goto("https://www.instagram.com/explore").catch(() => {});
await t2.waitForURL(/blocked\.html/, { timeout: 5000 }).catch(() => {});
ok("extension: blocking sends a distracting site to the Not now page", t2.url().includes("blocked.html"), t2.url());
if (t2.url().includes("blocked.html")) {
  await t2.waitForSelector("#why");
  ok("block page: names the site", (await t2.textContent("#why")).includes("instagram.com"));
  await t2.click("#allow"); await t2.waitForURL(/^https:\/\/www\.instagram\.com\//, { timeout: 5000 }).catch(() => {}); await sleep(700);
  ok("block page: 'I need it for study' lets it through for this session", /instagram\.com\/explore/.test(t2.url()) && (await store("sess")).allow.includes("instagram.com"));
}
// popup renders the running session
const pop = await ctx.newPage(); await pop.goto(`chrome-extension://${extId}/popup.html`); await sleep(600);
ok("popup: shows the running session with pause and end", await pop.isVisible("#run") && (await pop.textContent("#pause")) === "Pause");
await pop.screenshot({ path: path.join(root, "checks", "ext-popup.png") });
await pop.click("#end"); await pop.click("#end"); await sleep(600);
ok("popup: end early from the toolbar", !(await store("sess")));
await pop.goto(`chrome-extension://${extId}/options.html`); await sleep(400);
await pop.click("input[name=counts][value=study]"); await sleep(400);
ok("settings: switch to study-only counting", (await store("cfg")).counts === "study");
await pop.screenshot({ path: path.join(root, "checks", "ext-options.png"), fullPage: true });
ok("app: no errors", errs.length === 0, errs.join(" | "));

await ctx.close(); server.close(); fs.rmSync(dir, { recursive: true, force: true });
const failed = results.filter(r => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} extension checks passed`);
process.exit(failed ? 1 : 0);
