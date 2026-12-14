// Site checks: screenshots, demo play-through, console errors, horizontal scroll, tap targets, focus states.
// Run: node checks/site-check.mjs   (writes screenshots into checks/)
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteDir = path.resolve(root, process.env.SITE_DIR || "site"); // SITE_DIR=_check tests the built, minified copy
// Serve site/ over http (fonts are CORS requests, which file:// blocks)
import http from "node:http";
import fs from "node:fs";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain", ".webmanifest": "application/manifest+json", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".vtt": "text/vtt" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  const file = path.join(siteDir, rel);
  if (!file.startsWith(siteDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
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
    ok("sign-up box embeds the Tally form, with a link to the full-page form as backup", (await page.$$('#formBox iframe[data-tally-src*="tally.so/embed/"]')).length === 1 && (await page.textContent("#formBox")).includes("Prefer a full page?") && (await page.getAttribute("#formBox a.btn", "href")).startsWith("https://tally.so/r/o9yyAx"));
    await page.waitForSelector('#formBox iframe[src*="tally.so/embed/"]', { state: "attached", timeout: 6000 }).catch(() => {});
    ok("sign-up iframe gets its src even when Tally's script can't load", (await page.$$('#formBox iframe[src*="tally.so/embed/"]')).length === 1);
    // The hero's second button opens the working web version
    ok("hero 'Try it free' opens Outstudy Web", (await page.getAttribute(".hero .ctas a.ghost", "href")) === "app.html");
    // Prototype label always visible
    ok("'Prototype · sample data' label visible", await page.isVisible(".proto"));
  }
  if (tag === "phone") ok("phone: 'Try the demo' link visible", await page.isVisible(".trydemo"));
  ok(`${tag}: no console errors`, errors.length === 0, errors.join(" | "));
  ok(`${tag}: no Google Fonts requests`, !requests.some(u => /fonts\.(googleapis|gstatic)\.com/.test(u)), requests.filter(u => /fonts\./.test(u)).join(", "));
  await ctx.close();
}
// Outstudy Web (app.html): a real lock-in on a fake clock. Finish -> points; leave the page > 15 s -> 0;
// "Still here?" on long sessions; planner -> blocks + calendar file; challenge links round-trip and stay safe.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
  const page = await ctx.newPage(); const errs = [];
  page.on("pageerror", e => errs.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/net::ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await page.clock.install({ time: new Date("2026-12-14T10:00:00") }); // fixed morning, so today has planner slots
  const appUrl = url.replace(/index\.html$/, "app.html");
  await page.goto(appUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, "app-phone.png") });
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok("app: no horizontal scroll", sw <= 390, `scrollWidth ${sw}`);
  const small = await page.evaluate(() => [...document.querySelectorAll("button, a, input, select")].filter(el => {
    const r = el.getBoundingClientRect(); return r.width && getComputedStyle(el).visibility !== "hidden" && r.height < 40;
  }).map(el => (el.textContent || el.id || el.tagName).trim().slice(0, 30) + " " + Math.round(el.getBoundingClientRect().height) + "px"));
  ok("app: tap targets >= 40px", small.length === 0, small.join(", "));
  const setVis = v => page.evaluate(v => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v }); document.dispatchEvent(new Event("visibilitychange")); }, v);

  await page.click("#go");
  ok("app: lock screen opens", await page.isVisible("#lock.on"));
  await page.clock.runFor("25:01");
  await page.waitForSelector("#resWrap.on");
  ok("app: finished 25-min lock-in shows +25", (await page.textContent("#resBig")).trim() === "+25");
  await page.screenshot({ path: path.join(out, "app-result.png") });
  await page.click("#resDone");
  ok("app: points 0 -> 25", (await page.textContent("#hPts")).trim() === "25");

  await page.click("#go"); await page.clock.runFor("02:00");
  await setVis("hidden"); await page.clock.fastForward("00:05"); await setVis("visible");
  ok("app: a 5-second leave keeps the session going", await page.isVisible("#runWrap"));
  await setVis("hidden"); await page.clock.fastForward("00:20"); await setVis("visible");
  await page.waitForSelector("#resWrap.on");
  ok("app: leaving for 20 s scores zero", (await page.textContent("#resBig")).trim() === "0" && (await page.textContent("#resTxt")).includes("left the page"));
  await page.screenshot({ path: path.join(out, "app-zero.png") });
  await page.click("#resDone");

  // B2: hidden for the whole session, the timer can't bank it in the background
  await page.click("#go"); await setVis("hidden"); await page.clock.fastForward("26:00");
  ok("app: a hidden page never finishes a lock-in in the background", await page.isVisible("#runWrap"));
  await setVis("visible"); await page.waitForSelector("#resWrap.on");
  ok("app: hidden for the whole session scores zero", (await page.textContent("#resBig")).trim() === "0" && (await page.textContent("#resTxt")).includes("about 26 minutes"), await page.textContent("#resTxt"));
  await page.click("#resDone");

  // B3: on a computer, another window in front counts as leaving; focus in the page's own player doesn't
  const setFocus = f => page.evaluate(f => { document.hasFocus = () => f; window.dispatchEvent(new Event(f ? "focus" : "blur")); }, f);
  await page.click("#go"); await page.clock.runFor("01:00");
  await page.evaluate(() => window.dispatchEvent(new Event("blur"))); await page.clock.runFor("00:30");
  ok("app: a click into the music player (page keeps focus) isn't leaving", await page.isVisible("#runWrap"));
  await setFocus(false); await page.clock.fastForward("00:20"); await setFocus(true);
  await page.waitForSelector("#resWrap.on");
  ok("app: another window in front for 20 s scores zero", (await page.textContent("#resBig")).trim() === "0" && (await page.textContent("#resTxt")).includes("left the page"));
  await page.evaluate(() => { delete document.hasFocus; });
  await page.click("#resDone");

  // B1: close the page 1 minute in, reopen after the end: zero, not full points
  await page.click("#go"); await page.clock.runFor("01:00");
  await setVis("hidden"); await page.goto("about:blank");
  await page.clock.fastForward("30:00");
  await page.goto(appUrl); await page.waitForSelector("#resWrap.on");
  ok("app: closed 1 min in and reopened after the end scores zero", (await page.textContent("#resBig")).trim() === "0" && /closed for about 3[01] minutes/.test(await page.textContent("#resTxt")), await page.textContent("#resTxt"));
  await page.click("#resDone");
  ok("app: points unchanged by the three zero sessions", (await page.textContent("#hPts")).trim() === "25");

  // A1: an out-of-range custom length says so and can't start
  await page.fill("#cust", "500");
  ok("app: a custom length over 180 shows why and disables Lock in", (await page.textContent("#custErr")).includes("1 to 180") && await page.isDisabled("#go"));
  await page.fill("#cust", ""); await page.click(".chip[data-m='25']");
  ok("app: picking a length clears the error", (await page.textContent("#custErr")) === "" && !(await page.isDisabled("#go")));

  await page.click(".chip[data-m='90']"); await page.click("#go");
  let chkMin = 0;
  while (chkMin < 71 && !(await page.isVisible("#check.on"))) { await page.clock.runFor(60000); chkMin++; }
  ok("app: 'Still here?' shows within 70 min of a 90-min session", await page.isVisible("#check.on") && chkMin >= 50, chkMin + " min");
  await page.click("#chkYes"); await page.clock.runFor((90 - chkMin) * 60000 + 1000);
  await page.waitForSelector("#resWrap.on");
  ok("app: answered check, 90-min session scores +90", (await page.textContent("#resBig")).trim() === "+90");
  await page.click("#resDone");

  await page.click("#t-plan");
  await page.fill("#dlName", "Stats final"); await page.fill("#dlHours", "6");
  await page.click("#dlForm button[type=submit]");
  ok("app: 6 h before a deadline a week away -> 8 lock-ins", (await page.$$(".blk")).length === 8, String((await page.$$(".blk")).length));
  await page.screenshot({ path: path.join(out, "app-plan.png"), fullPage: true });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#ics")]);
  const ics = fs.readFileSync(await dl.path(), "utf8");
  ok("app: calendar file has 8 events", ics.startsWith("BEGIN:VCALENDAR") && (ics.match(/BEGIN:VEVENT/g) || []).length === 8 && ics.includes("\r\n"));
  const long = ics.split("\r\n").filter(l => Buffer.byteLength(l) > 75);
  ok("app: calendar lines are folded at 75 bytes (RFC 5545)", long.length === 0, long[0]);
  const uids = (ics.match(/^UID:.*$/gm) || []).map(u => u.trim());
  ok("app: calendar events have one stable ID per deadline and block number", uids.length === 8 && uids.every((u, i) => u.endsWith("-" + (i + 1) + "@outstudy")), uids.slice(0, 2).join(" "));

  await page.click("#t-me");
  await page.fill("#myName", "Dan"); await page.click("#chalMake");
  const link = await page.inputValue("#shareLink");
  ok("app: challenge link made", /app\.html\?c=[\w-]+&utm_source=challenge$/.test(link), link);
  await page.screenshot({ path: path.join(out, "app-you.png"), fullPage: true });
  const p2 = await ctx.newPage(); await p2.goto(link);
  ok("app: challenge link shows the sender and their minutes", (await p2.textContent("#chal")).includes("Dan challenged you") && (await p2.textContent("#chalTxt")).includes("1h 55m"));
  ok("app: challenge sends sign-ups with source=challenge", (await p2.getAttribute("#eaTop", "href")).includes("ref=challenge"));
  const evil = Buffer.from(JSON.stringify({ n: "<img src=x onerror=window.pwned=1>", m: 5 })).toString("base64url");
  await p2.goto(appUrl + "?c=" + evil);
  ok("app: challenge name can't inject HTML", (await p2.$$("#chal img")).length === 0 && !(await p2.evaluate(() => window.pwned)));
  await p2.close();
  // Points buy breaks; the lock screen makes the page behind it inert
  await page.click("#t-lock");
  const ptsBefore = +(await page.textContent("#hPts"));
  await page.click(".brk button[data-b='10']");
  ok("app: a 10-min break costs 20 points and opens the break timer", await page.isVisible("#lock.on.brk") && +(await page.textContent("#hPts")) === ptsBefore - 20);
  ok("app: page behind the lock screen is inert", await page.evaluate(() => document.querySelector("main").inert === true));
  await page.clock.fastForward("10:01"); await page.waitForSelector("#resWrap.on");
  ok("app: break ends with 'Lock in again'", (await page.textContent("#resMain")).includes("Lock in again"));
  await page.click("#resDone");
  ok("app: page usable again after the lock screen", await page.evaluate(() => !document.querySelector("main").inert));
  // The plan adapts: a lock-in started from the plan counts towards that deadline
  await page.click("#t-plan");
  await page.click(".blk .btn"); await page.clock.runFor("50:01"); await page.waitForSelector("#resWrap.on");
  ok("app: result shows progress on the deadline", (await page.textContent("#resTxt")).includes("Stats final: 50m of 6h done"));
  await page.click("#resDone");
  ok("app: plan shrinks to 7 lock-ins after one is done", (await page.$$(".blk")).length === 7, String((await page.$$(".blk")).length));
  // Insights, backup, story image
  await page.click("#t-me");
  ok("app: insights appear after 3 finished lock-ins", (await page.textContent("#ins")).includes("Finish rate") && await page.isVisible("#tip"));
  const [bk] = await Promise.all([page.waitForEvent("download"), page.click("#exp")]);
  const bkPath = await bk.path(), backup = JSON.parse(fs.readFileSync(bkPath, "utf8"));
  ok("app: backup file holds the sessions", backup.app === "outstudy-web" && backup.data.hist.length === 7 && backup.data.spent.length === 1);
  const ptsNow = await page.textContent("#sPts");
  await page.click("#reset"); await page.click("#reset");
  ok("app: clear data empties it", (await page.textContent("#sPts")).trim() === "0");
  await page.setInputFiles("#impFile", bkPath); await page.waitForTimeout(300);
  ok("app: restore brings it back", (await page.textContent("#sPts")).trim() === ptsNow.trim());
  const [img] = await Promise.all([page.waitForEvent("download"), page.click("#story")]);
  const png = fs.readFileSync(await img.path());
  ok("app: story image is a real PNG", png.length > 20000 && png.subarray(1, 4).toString() === "PNG", png.length + " bytes");
  fs.copyFileSync(await img.path(), path.join(out, "app-story.png"));
  await page.screenshot({ path: path.join(out, "app-you-full.png"), fullPage: true });
  ok("app: no console errors", errs.length === 0, errs.join(" | "));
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
  // The screenshot is a visual record only. CI runners occasionally fail to capture one, so retry once and never fail the build on it.
  const shotPath = path.join(out, f.replace(".html", "") + "-phone.png");
  await page.screenshot({ path: shotPath, fullPage: true }).catch(async () => { await page.waitForTimeout(500); await page.screenshot({ path: shotPath, fullPage: true }).catch(e => console.log("note: no screenshot of " + f + " (" + e.message.split("\n")[0] + ")")); });
  await ctx.close();
}
await browser.close();
server.close();
const failed = results.filter(r => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
