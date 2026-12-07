// Screenshot of the early access section: node checks/shot-waitlist.mjs -> /tmp/wl.png
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
const site = "file://" + path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../site/index.html");
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.goto(site);
await p.locator("#waitlist").scrollIntoViewIfNeeded();
await p.waitForTimeout(1500);
await p.screenshot({ path: "/tmp/wl.png", clip: await p.locator("#waitlist").boundingBox() });
await b.close();
