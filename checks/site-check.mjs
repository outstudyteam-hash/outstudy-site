// Site checks: screenshots, demo play-through, console errors, horizontal scroll, tap targets, focus states.
// Run: node checks/site-check.mjs   (writes screenshots into checks/)
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Serve site/ over http (fonts are CORS requests, which file:// blocks)
import http from "node:http";
import fs from "node:fs";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  const file = path.join(root, "site", rel);
  if (!file.startsWith(path.join(root, "site")) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const url = process.env.SITE_URL || `http://127.0.0.1:${server.address().port}/index.html`;
const out = path.join(root, "checks");
const results = [];
const ok = (name, pass, info = "") => { results.push({ name, pass, info }); console.log((pass ? "PASS " : "FAIL ") + name + (info ? "  (" + info + ")" : "")); };

const browser = await chromium.launch();
for (const [w, h, tag] of [[1440, 1000, "desktop"], [390, 844, "phone"]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: tag === "phone" ? 2 : 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", m => { if (m.type() === "error" && !/net::ERR_(TUNNEL_CONNECTION_FAILED|NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|PROXY)/.test(m.text())) errors.push(m.text()); }); // blocked third-party hosts (offline/sandboxed runs) are not site errors
  page.on("pageerror", e => errors.push(String(e)));
  const requests = []; page.on("request", r => requests.push(r.url()));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, `site-${tag}.png`) });
  await page.screenshot({ path: path.join(out, `site-${tag}-full.png`), fullPage: true });
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(`${tag}: no horizontal scroll`, sw <= w, `scrollWidth ${sw}`);

  // tap targets: every visible button/link/input at least 40px tall (inline text links inside paragraphs excluded)
  const small = await page.evaluate(() => [...document.querySelectorAll("button, a, input, .task")].filter(el => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || cs.visibility === "hidden" || cs.display === "none" || el.closest("[style*='display:none']")) return false;
    if (el.tagName === "INPUT" && el.closest("label.task")) return false; // the whole row is the target
    return r.height < 40;
  }).map(el => (el.textContent || el.tagName).trim().slice(0, 30) + " " + Math.round(el.getBoundingClientRect().height) + "px"));
  ok(`${tag}: tap targets >= 40px`, small.length === 0, small.join(", "));

  // focus state: tab through, every focused element must show an outline or border change
  const noFocus = await page.evaluate(async () => {
    const els = [...document.querySelectorAll("a[href], button, input, [tabindex]")].filter(e => e.offsetParent);
    const bad = [];
    for (const el of els) {
      el.focus({ focusVisible: true });
      const cs = getComputedStyle(el);
      const focusRule = el.matches(":focus-visible") ? cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 : true;
      const within = el.closest(".task") ? getComputedStyle(el.closest(".task")).borderColor === "rgb(255, 255, 255)" : false;
      if (!focusRule && !within) bad.push((el.textContent || el.tagName).trim().slice(0, 30));
    }
    return bad;
  });
  ok(`${tag}: visible focus states`, noFocus.length === 0, noFocus.join(", "));

  if (tag === "desktop") {
    // Demo: 25 min lock-in, +25, points 340 -> 365
    await page.click(".chip[data-m='25']");
    await page.click("#lockBtn");
    await page.waitForSelector("#resWrap[style*='flex']", { timeout: 45000 });
    const res = await page.textContent("#resBig");
    await page.screenshot({ path: path.join(out, "demo-result.png"), clip: await page.locator(".phone").boundingBox() });
    await page.click("#endBtn");
    const pts = await page.textContent("#pts");
    ok("demo: 25-min lock-in shows +25", res.trim() === "+25", res);
    ok("demo: points 340 -> 365", pts.trim() === "365", pts);
    // Quit early -> 0
    await page.click("#lockBtn");
    await page.waitForSelector("#timerWrap[style*='flex']");
    await page.click("#endBtn");
    const zero = await page.textContent("#resBig");
    await page.screenshot({ path: path.join(out, "demo-zero.png"), clip: await page.locator(".phone").boundingBox() });
    ok("demo: quit early shows 0", zero.trim() === "0", zero);
    await page.click("#endBtn");
    // Coach
    await page.click(".tabs button[data-v='coach']");
    ok("demo: coach second reply hidden at first", !(await page.isVisible("#coachMore")));
    await page.click("#coachAdd");
    ok("demo: coach second reply shows", await page.isVisible("#coachMore"));
    ok("demo: button says Added", (await page.textContent("#coachAdd")).includes("Added"));
    await page.screenshot({ path: path.join(out, "demo-coach.png"), clip: await page.locator(".phone").boundingBox() });
    // Battle length chip reacts
    await page.click(".tabs button[data-v='battles']");
    ok("demo: tabs expose aria-selected", (await page.getAttribute("#t-battles", "aria-selected")) === "true");
    await page.click("#lenChips .chip:nth-child(5)");
    ok("demo: battle length shows a message", (await page.textContent("#battleMsg")).includes("30-day study battle"));
    // Empty form ID shows a fallback, never a blank box
    ok("sign-up box embeds the Tally form, with a button to the form as backup", (await page.$$('#formBox iframe[data-tally-src*="tally.so/embed/"]')).length === 1 && (await page.textContent("#formBox")).includes("Open the sign-up form") && (await page.getAttribute("#formBox a.btn", "href")).startsWith("https://tally.so/r/o9yyAx"));
    await page.waitForSelector('#formBox iframe[src*="tally.so/embed/"]', { state: "attached", timeout: 6000 }).catch(() => {});
    ok("sign-up iframe gets its src even when Tally's script can't load", (await page.$$('#formBox iframe[src*="tally.so/embed/"]')).length === 1);
    // Download never downloads
    await page.click("#dl");
    ok("download opens 'Not out yet.'", await page.isVisible("#modal.on") && (await page.textContent("#mt")) === "Not out yet.");
    // Prototype label always visible
    ok("'Prototype · sample data' label visible", await page.isVisible(".proto"));
  }
  if (tag === "phone") ok("phone: 'Try the demo' link visible", await page.isVisible(".trydemo"));
  ok(`${tag}: no console errors`, errors.length === 0, errors.join(" | "));
  ok(`${tag}: no Google Fonts requests`, !requests.some(u => /fonts\.(googleapis|gstatic)\.com/.test(u)), requests.filter(u => /fonts\./.test(u)).join(", "));
  await ctx.close();
}
// Other pages load cleanly
for (const f of ["privacy.html", "404.html"]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); const errs = [];
  page.on("pageerror", e => errs.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await page.goto(url.replace(/index\.html$/, f));
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(`${f}: loads, no horizontal scroll`, errs.length === 0 && sw <= 390, errs.join(" | ") || `scrollWidth ${sw}`);
  await page.screenshot({ path: path.join(out, f.replace(".html", "") + "-phone.png"), fullPage: true });
  await ctx.close();
}
await browser.close();
server.close();
const failed = results.filter(r => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
