// Quick look at demo states: node checks/shot-demo.mjs  -> /tmp/demo-*.png
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
const site = "file://" + path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../site/index.html");
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.goto(site); await p.waitForTimeout(500);
const ph = async (n) => p.screenshot({ path: `/tmp/demo-${n}.png`, clip: await p.locator(".phone").boundingBox() });
await p.locator(".phone").scrollIntoViewIfNeeded();
await p.click("#apps .app:nth-child(1) button"); await p.waitForTimeout(500); await ph("sheet");
await p.click("#shGo"); await p.waitForTimeout(250); await ph("spending"); await p.waitForTimeout(900); await ph("unlocked");
await p.click(".tabs button[data-v='coach']"); await p.waitForTimeout(500); await ph("coach");
await p.click("#coachAdd"); await p.waitForTimeout(300); await ph("coach2");
await b.close();
