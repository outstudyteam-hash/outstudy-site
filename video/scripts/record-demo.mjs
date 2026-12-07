// Records the playable demo from ../site into public/screens/*.mp4, plus public/screens/markers.json.
//
// Phone viewport 430x932 @3x. The page is restyled so the phone screen fills the viewport (that is the crop),
// and zoomed 1.3x so the UI reads at video size. The "Prototype · sample data" label is part of the screen,
// so it stays visible in every clip.
//
// Sturdy by design: every step waits for the page to reach a state (not a fixed delay), and each clip saves
// "markers" (the second in the clip when a key moment happens: tap, result, zero...). The video lines its
// scenes and punch-ins up to those markers, so a change to the site never needs timings re-tuned by hand.
//
// Run: npm run record   (needs ffmpeg on PATH)   ·   ONLY=coach,plan npm run record  re-records some clips
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import http from "node:http";
import { execFileSync } from "node:child_process";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const siteDir = path.resolve(root, "../site");
const outDir = path.join(root, "public/screens");
const tmp = path.join(root, ".rec-tmp");
fs.mkdirSync(outDir, { recursive: true });
fs.rmSync(tmp, { recursive: true, force: true });
const W = 430, H = 932, DSF = 3;

// Serve the site over http so its self-hosted fonts load (browsers block font requests from file://)
const types = { ".html": "text/html", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  const file = path.join(siteDir, rel);
  if (!file.startsWith(siteDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const site = `http://127.0.0.1:${server.address().port}/index.html`;

const CROP_CSS = `
  header, section:not(.hero), footer, .stick, .tryit, .hero .wrap > div:first-child { display:none !important; }
  body { padding:0 !important; overflow:hidden !important; background:#121217 !important; }
  .hero { padding:0 !important; background:none !important; } .hero::before { display:none !important; }
  .hero .wrap { display:block !important; padding:0 !important; max-width:none !important; }
  .phone { zoom:1.3; position:fixed !important; inset:0 !important; width:calc(100vw / 1.3) !important; height:calc(100vh / 1.3) !important; aspect-ratio:auto !important;
           padding:0 !important; border-radius:0 !important; box-shadow:none !important; margin:0 !important; background:#121217 !important; }
  .scr { border-radius:0 !important; font-size:15px; }
  .notch { display:none !important; }
  .proto { display:none !important; } /* the video pins its own "Prototype · sample data" label over every clip */
  .view { padding-top:54px !important; }
  .view::-webkit-scrollbar { display:none; }
  *:focus, *:focus-visible { outline:none !important; }
`;

const browser = await chromium.launch();
const wait = ms => new Promise(r => setTimeout(r, ms));
const markers = fs.existsSync(path.join(outDir, "markers.json")) ? JSON.parse(fs.readFileSync(path.join(outDir, "markers.json"), "utf8")) : {};

// Playwright's own video recorder captures at 1x, so we use the Chrome DevTools screencast instead:
// it delivers device-pixel frames (1290x2796) with timestamps, which ffmpeg stitches into a 30 fps mp4.
async function record(name, steps) {
  if (process.env.ONLY && !process.env.ONLY.split(",").includes(name)) return;
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF });
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto(site, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: CROP_CSS });
  await page.evaluate(() => document.fonts.ready);
  const fontsOk = await page.evaluate(() => document.fonts.check('800 20px "Inter Tight"') && [...document.fonts].some(f => f.family.includes("Inter Tight") && f.status === "loaded"));
  if (!fontsOk) throw new Error("Inter Tight did not load for " + name);
  await wait(300);
  const dir = path.join(tmp, name); fs.mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", f => {
    frames.push({ ts: f.metadata.timestamp, data: f.data });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W * DSF, maxHeight: H * DSF, everyNthFrame: 1 });
  // the screencast only sends frames when pixels change, so force one repaint at the start
  await page.evaluate(() => { document.body.style.outline = "0 solid transparent"; });
  await wait(400);
  const marks = {};
  const taps = [];
  const mark = key => { marks[key] = Date.now() / 1000; };
  // tap: click an element and remember where (as a share of the screen) and when, so the video can draw a touch ripple
  const tap = async (sel, key) => {
    const box = await page.locator(sel).first().boundingBox();
    await wait(250);
    await page.click(sel);
    const t = Date.now() / 1000;
    if (box) taps.push({ t, x: +((box.x + box.width / 2) / W).toFixed(4), y: +((box.y + box.height / 2) / H).toFixed(4) });
    if (key) marks[key] = t;
  };
  await steps(page, mark, tap);
  const endTs = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  await ctx.close();
  if (!frames.length) throw new Error("no frames for " + name);
  const t0 = frames[0].ts;
  let list = "";
  frames.forEach((f, i) => {
    const file = path.join(dir, String(i).padStart(5, "0") + ".jpg");
    fs.writeFileSync(file, Buffer.from(f.data, "base64"));
    const next = i + 1 < frames.length ? frames[i + 1].ts : Math.max(endTs, f.ts + 0.04);
    list += `file '${file}'\nduration ${Math.max(0.001, next - f.ts).toFixed(4)}\n`;
  });
  list += `file '${path.join(dir, String(frames.length - 1).padStart(5, "0") + ".jpg")}'\n`;
  fs.writeFileSync(path.join(dir, "list.txt"), list);
  const mp4 = path.join(outDir, name + ".mp4");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(dir, "list.txt"),
    "-vf", "scale=1080:-2:flags=lanczos,fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-an", mp4]);
  const rel = Object.fromEntries(Object.entries(marks).map(([k, v]) => [k, +(v - t0).toFixed(3)]));
  markers[name + ".mp4"] = { duration: +(endTs - t0).toFixed(3), marks: rel, taps: taps.map(p => ({ ...p, t: +(p.t - t0).toFixed(3) })) };
  console.log("recorded", name + ".mp4", (endTs - t0).toFixed(1) + "s,", frames.length, "frames, marks", JSON.stringify(rel));
}

const shown = (page, sel) => page.waitForSelector(sel, { state: "visible", timeout: 60000 });

// Each flow is slow on purpose: a beat to look, a tap, a beat to read the result.
await record("home", async (p, mark) => {
  await wait(600); mark("start"); await wait(6500);
});
await record("lockin", async (p, mark, tap) => {
  await wait(1200); await tap(".chip[data-m='50']", "pick"); await wait(1000);
  await tap("#lockBtn", "start");
  await shown(p, "#timerWrap[style*='flex']"); mark("timer");
  await wait(3800);
});
await record("zero", async (p, mark, tap) => {
  await wait(600); await tap("#lockBtn", "start");
  await shown(p, "#timerWrap[style*='flex']"); await wait(1800);
  await tap("#endBtn"); await p.waitForFunction(() => document.querySelector("#resBig").textContent.trim() === "0"); mark("zero");
  await wait(3200);
});
await record("points", async (p, mark, tap) => {
  await wait(600); await tap(".chip[data-m='25']"); await wait(500);
  await tap("#lockBtn", "start");
  await shown(p, "#timerWrap[style*='flex']"); await wait(1300);
  await p.clock.runFor(15000); // skip the rest of the 25 min (the demo runs at 120x)
  await p.waitForFunction(() => document.querySelector("#resBig").textContent.trim() === "+25"); mark("result");
  await wait(1300);
  await tap("#endBtn"); await shown(p, "#v-home.on"); mark("home"); await wait(900);
  // Spending points: tap Unlock, the sheet shows your points, the cost and what's left, then tap Spend.
  await tap("#apps .app:nth-child(1) button", "unlock"); await shown(p, "#sheet.on");
  await wait(1100); await tap("#shGo", "spend"); await p.waitForFunction(() => document.querySelector("#apps .app button").textContent.startsWith("Open"));
  await wait(2400);
});
await record("battle", async (p, mark, tap) => {
  await wait(1800); mark("home");
  await tap(".tabs button[data-v='battles']", "tab"); await shown(p, "#v-battles.on");
  await wait(1500); await tap("#lenChips .chip:nth-child(5)", "pick"); await p.waitForFunction(() => document.querySelector("#battleMsg").textContent.length > 0);
  await wait(1900); await tap("[data-demo='challenge-friend']", "challenge");
  await wait(2600);
});
await record("leagues", async (p, mark, tap) => {
  await wait(700); await tap(".tabs button[data-v='ranks']", "tab"); await shown(p, "#v-ranks.on");
  await wait(2000); await tap("[data-lb='college']", "majors");
  await wait(2000); await tap("[data-lb='world']", "world");
  await wait(2400);
});
await record("plan", async (p, mark, tap) => {
  await wait(700); await tap(".tabs button[data-v='plan']", "tab"); await shown(p, "#v-plan.on");
  await wait(1500); await tap("#tasks label:nth-child(1) input", "tick");
  await wait(1000); await tap("#tasks label:nth-child(2) input", "tick2");
  await wait(1000); await tap("#tasks label:nth-child(3) input", "tick3");
  await wait(2600);
});
await record("coach", async (p, mark, tap) => {
  await wait(700); await tap(".tabs button[data-v='coach']", "tab"); await shown(p, "#v-coach.on");
  await wait(2600); await tap("#coachAdd", "add"); await shown(p, "#coachMore");
  await wait(3200);
});

fs.writeFileSync(path.join(outDir, "markers.json"), JSON.stringify(markers, null, 2));
await browser.close();
server.close();
fs.rmSync(tmp, { recursive: true, force: true });
