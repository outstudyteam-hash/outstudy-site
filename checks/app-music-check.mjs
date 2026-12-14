// Checks for Outstudy Web's Music tab, weekly recap, laptop mode and Spotify connection.
// Spotify's and YouTube's player scripts are swapped for test doubles (checks/fakes/), and the extension and Spotify's
// servers are simulated, so this runs offline and on a fake clock.
// Run: node checks/app-music-check.mjs   (writes screenshots into checks/)
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import path from "node:path";
import http from "node:http";
import fs from "node:fs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteDir = path.resolve(root, process.env.SITE_DIR || "site"); // SITE_DIR=_check tests the built, minified copy
const types = { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".jpg": "image/jpeg", ".zip": "application/zip" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  const file = path.join(siteDir, rel);
  if (!file.startsWith(siteDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;
const out = path.join(root, "checks");
const results = [];
const ok = (name, pass, info = "") => { results.push({ name, pass, info }); console.log((pass ? "PASS " : "FAIL ") + name + (info ? "  (" + info + ")" : "")); };
const fake = f => fs.readFileSync(path.join(root, "checks", "fakes", f), "utf8");

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
await ctx.route("https://open.spotify.com/embed/iframe-api/v1", r => r.fulfill({ contentType: "text/javascript", body: fake("spotify-iframe-api.js") }));
await ctx.route("https://www.youtube.com/iframe_api", r => r.fulfill({ contentType: "text/javascript", body: fake("youtube-iframe-api.js") }));
await ctx.route("https://open.spotify.com/oembed**", r => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ title: "Weightless" }) }));
await ctx.route(/gc\.zgo\.at|goatcounter/, r => r.abort());
const page = await ctx.newPage(); const errs = [];
page.on("pageerror", e => errs.push(String(e)));
page.on("console", m => { if (m.type() === "error" && !/net::ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
await page.clock.install({ time: new Date("2026-12-14T10:00:00") }); // a Monday morning
await page.goto(base + "app.html", { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("outstudy.web.v1") || "{}"));

// ---- Music tab: add, validate, play
await page.click("#t-music");
ok("music: tab opens with starter playlists", await page.isVisible("#mStarters button"));
await page.fill("#mUrl", "https://example.com/not-music"); await page.click("#mAdd button[type=submit]");
ok("music: a non-music link is refused with a reason", (await page.textContent("#mErr")).includes("doesn't look like"));
await page.fill("#mUrl", "https://open.spotify.com/intl-de/playlist/37i9dQZF1DX8NTLI2TtZa6?si=abc123"); await page.fill("#mName", "Instrumental study");
await page.click("#mAdd button[type=submit]");
let st = await state();
ok("music: Spotify link (with intl path and ?si) saved clean", st.music.lib.length === 1 && st.music.lib[0].url === "https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6" && st.music.lib[0].name === "Instrumental study");
ok("music: adding a playlist doesn't pick the soundtrack for you", st.music.auto === "");
await page.fill("#mUrl", "https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6"); await page.click("#mAdd button[type=submit]");
ok("music: duplicates refused", (await page.textContent("#mErr")).includes("already"));
await page.fill("#mUrl", "javascript:alert(1)//open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6"); await page.click("#mAdd button[type=submit]");
ok("music: javascript: links refused", (await state()).music.lib.length === 1);
await page.fill("#mUrl", "https://music.apple.com/ie/playlist/pure-focus/pl.f54198ad42404535be13eabf3835fb22"); await page.click("#mAdd button[type=submit]");
await page.waitForFunction(() => JSON.parse(localStorage.getItem("outstudy.web.v1")).music.lib.length === 2);
await page.route("https://www.youtube.com/oembed**", r => r.abort());
await page.fill("#mUrl", "https://youtu.be/jfKfPfyJRdk"); await page.click("#mAdd button[type=submit]");
await page.waitForFunction(() => document.querySelector("#mErr").textContent.length > 0);
ok("music: a link without a readable title asks for a name", (await page.textContent("#mErr")).includes("Give it a name") && (await state()).music.lib.length === 2);
await page.fill("#mName", "Lofi radio"); await page.click("#mAdd button[type=submit]");
await page.waitForFunction(() => JSON.parse(localStorage.getItem("outstudy.web.v1")).music.lib.length === 3);
st = await state();
ok("music: Apple Music and YouTube links saved", st.music.lib.length === 3 && st.music.lib[1].prov === "apple" && st.music.lib[2].prov === "youtube" && st.music.lib[2].ref === "jfKfPfyJRdk");
ok("music: an Apple Music link without a name takes its title from the link", st.music.lib[1].name === "Pure Focus", st.music.lib[1].name);
await page.click("#mList .mi:nth-of-type(1) .play");
await page.waitForSelector("#dock:not([hidden])");
await page.waitForFunction(() => window.__sp && window.__sp.calls.includes("play"));
ok("music: play opens the player dock and plays", await page.isVisible("#dock") && (await page.getAttribute("#dPlay", "aria-label")) === "Pause");
await page.waitForFunction(() => document.querySelector("#dTitle").textContent === "Weightless");
ok("music: dock shows the song playing", (await page.textContent("#dSub")).includes("Instrumental study"));
await page.screenshot({ path: path.join(out, "app-music.png") });
await page.clock.fastForward("10:00");
await page.click("#dPlay");
ok("music: dock pause button pauses", (await page.evaluate(() => window.__sp.calls.slice(-1)[0])) === "pause" && (await page.getAttribute("#dPlay", "aria-label")) === "Play");
st = await state();
const listened = st.ml.reduce((a, x) => a + x.d, 0);
ok("music: 10 minutes of playing are logged for the recap", Math.abs(listened - 600000) < 20000, Math.round(listened / 1000) + " s");
await page.clock.fastForward("05:00");
ok("music: nothing logged while paused", Math.abs((await state()).ml.reduce((a, x) => a + x.d, 0) - listened) < 1000);
// edit: rename, move, filter
await page.click("#mList .mi:nth-of-type(1) .x");
await page.fill(".mx.on input[type=text]", "Deep work"); await page.press(".mx.on input[type=text]", "Enter");
await page.selectOption(".mx.on select", "Revision");
ok("music: rename and retag", (await state()).music.lib[0].name === "Deep work" && (await state()).music.lib[0].tag === "Revision");
await page.click(".mx.on button:has-text('Move down')");
ok("music: reorder", (await state()).music.lib[1].name === "Deep work");
const smallM = await page.evaluate(() => [...document.querySelectorAll("#v-music button, #v-music input, #v-music select, #v-music a, #dock button")].filter(el => { const r = el.getBoundingClientRect(); return r.width && r.height < 40 && el.type !== "checkbox"; }).map(el => (el.textContent || el.id).trim().slice(0, 20) + " " + Math.round(el.getBoundingClientRect().height)));
ok("music: tap targets >= 40px", smallM.length === 0, smallM.join(", "));
await page.selectOption("#mAuto", (await state()).music.lib.find(x => x.name === "Deep work").id);

// ---- the soundtrack starts with a lock-in and pauses when it ends
await page.click("#t-lock");
ok("dock stays visible on other tabs", await page.isVisible("#dock"));
await page.click("#go");
await page.waitForFunction(() => window.__sp.calls.slice(-1)[0] === "play");
ok("music: lock-in starts the soundtrack", true);
ok("music: player usable over the lock screen", await page.evaluate(() => { const r = document.querySelector("#dPlay").getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest("#dPlay") !== null; }));
await page.screenshot({ path: path.join(out, "app-music-lock.png") });
await page.clock.runFor("25:01");
await page.waitForSelector("#resWrap.on");
ok("music: lock-in ends, music pauses", (await page.textContent("#resBig")).trim() === "+25" && (await page.evaluate(() => window.__sp.calls.slice(-1)[0])) === "pause");
await page.click("#resDone");
// a lock-in in silence, then YouTube with song names
await page.click("#dClose");
ok("music: closing the player hides the dock", !(await page.isVisible("#dock")));
await page.click("#t-music"); await page.selectOption("#mAuto", ""); await page.click("#t-lock");
await page.click("#go"); await page.clock.runFor("02:00"); await page.click("#quit"); await page.click("#resDone");
ok("music: with no soundtrack chosen, a lock-in stays silent", !(await page.isVisible("#dock")));
await page.click("#t-music"); await page.click("#mList .mi:has-text('Lofi radio') .play");
await page.waitForFunction(() => window.__yt && window.__yt.calls.includes("play"));
ok("music: YouTube plays in the privacy-enhanced player", (await page.evaluate(() => window.__yt.opts.host)) === "https://www.youtube-nocookie.com" && (await page.textContent("#dTitle")) === "lofi hip hop radio");
await page.clock.fastForward("20:00"); await page.click("#dPlay");

// ---- weekly recap
await page.click("#mvRecap");
ok("recap: total for the week", (await page.textContent("#rTotal")).trim() === "55m", await page.textContent("#rTotal"));
ok("recap: 7 days of columns, each with music and lock-in bars", (await page.$$("#rDays .g")).length === 7 && (await page.$$("#rDays .g:first-of-type i")).length === 2);
ok("recap: top playlist ranked first", (await page.textContent("#rPl li:first-child")).includes("Deep work"));
ok("recap: song names from YouTube", (await page.textContent("#rSongs")).includes("lofi hip hop radio") && (await page.textContent("#rArtists")).includes("Lofi Girl"));
ok("recap: music vs silence compares finished lock-ins", (await page.textContent("#rFocus")).includes("100% · 1 of 1") && (await page.textContent("#rFocus")).includes("0% · 0 of 1"));
ok("recap: share of listening during lock-ins", (await page.textContent("#rDuring")).trim() === "45%", await page.textContent("#rDuring"));
await page.focus("#rDays .g:first-of-type");
ok("recap: focusing a day shows its tooltip", await page.isVisible("#rDays .tt") && (await page.textContent("#rDays .tt")).includes("Music: 55m"));
await page.screenshot({ path: path.join(out, "app-recap.png"), fullPage: true });
const [img] = await Promise.all([page.waitForEvent("download"), page.click("#rShare")]);
const png = fs.readFileSync(await img.path());
ok("recap: share image is a real PNG", png.length > 20000 && png.subarray(1, 4).toString() === "PNG", png.length + " bytes");
fs.copyFileSync(await img.path(), path.join(out, "app-recap-story.png"));
await page.click("#rPrev");
ok("recap: last week is empty and says so", (await page.textContent("#rLine")).includes("No music this week") && (await page.textContent("#rWeek")) === "Last week");
await page.click("#rNext");
const smallR = await page.evaluate(() => [...document.querySelectorAll("#mRecap button")].filter(el => { const r = el.getBoundingClientRect(); return r.width && r.height < 40; }).map(el => el.textContent.trim()));
ok("recap: tap targets >= 40px", smallR.length === 0, smallR.join(", "));
const sw = await page.evaluate(() => document.documentElement.scrollWidth);
ok("recap: no horizontal scroll", sw <= 390, "scrollWidth " + sw);

// ---- a small phone, locked in, with the YouTube player open: the ring fits and Quit can be tapped
await page.setViewportSize({ width: 375, height: 667 });
await page.click("#t-lock"); await page.click("#go"); await page.waitForTimeout(500);
const fit = await page.evaluate(() => {
  const ring = document.querySelector(".ringw").getBoundingClientRect(), q = document.querySelector("#quit").getBoundingClientRect(), dock = document.querySelector("#dock").getBoundingClientRect();
  const hit = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
  return { ringTop: Math.round(ring.top), quitBottom: Math.round(q.bottom), dockTop: Math.round(dock.top), tappable: !!(hit && hit.closest("#quit")), yt: !!document.querySelector("#dEmbed iframe, #dEmbed [id]") };
});
ok("small phone: lock screen ring fully on screen with the player open", fit.ringTop >= 0, JSON.stringify(fit));
ok("small phone: Quit early sits above the player and can be tapped", fit.tappable && fit.quitBottom <= fit.dockTop, JSON.stringify(fit));
await page.screenshot({ path: path.join(out, "app-music-lock-small.png") });
await page.click("#quit"); await page.click("#resDone");
await page.setViewportSize({ width: 390, height: 844 });

// ---- backups carry the library and the recap data; a tampered backup can't inject a player URL
await page.click("#t-me");
const [bk] = await Promise.all([page.waitForEvent("download"), page.click("#exp")]);
const backup = JSON.parse(fs.readFileSync(await bk.path(), "utf8"));
ok("backup: includes playlists and listening", backup.data.music.lib.length === 3 && backup.data.ml.length > 0);
backup.data.music.lib.push({ id: "evil", url: "https://evil.example/playlist/37i9dQZF1DX8NTLI2TtZa6", name: "<img src=x onerror=window.pwned=1>", prov: "spotify", ref: "x" });
const evilPath = path.join(out, "tmp-evil-backup.json"); fs.writeFileSync(evilPath, JSON.stringify(backup));
await page.setInputFiles("#impFile", evilPath); await page.waitForTimeout(300); fs.rmSync(evilPath);
ok("backup: restore drops links that aren't real music links", (await state()).music.lib.length === 3 && !(await page.evaluate(() => window.pwned)));

// ---- laptop mode, with the extension simulated over the same messages its bridge sends
const fromExt = d => page.evaluate(d => window.postMessage(Object.assign({ src: "outstudy-ext", v: "0.1.0" }, d), location.origin), d);
const sent = () => page.evaluate(() => window.__sent || []);
await page.evaluate(() => { window.__sent = []; addEventListener("message", e => { if (e.data && e.data.src === "outstudy-web") window.__sent.push(e.data); }); });
await page.click("#t-lock");
await page.click("#modeSeg [data-mode=laptop]");
ok("laptop: without the extension, it offers the extension", await page.isVisible("#extGet") && (await page.textContent("#goTxt")).includes("Get the extension"));
await fromExt({ type: "hello" }); await page.waitForTimeout(50);
ok("laptop: extension detected, rules explain tab switching", !(await page.isVisible("#extGet")) && (await page.textContent("#rules")).includes("Only your distracting sites stop the clock") && (await page.textContent("#goTxt")) === "Lock in for 25 focused min");
ok("laptop: an older extension (0.1.0) is asked to update", await page.isVisible("#extUpd") && (await page.textContent("#extUpd")).includes("You have version 0.1.0"));
await fromExt({ type: "hello", v: "0.2.0" }); await page.waitForTimeout(50);
ok("laptop: the latest extension isn't nagged", !(await page.isVisible("#extUpd")));
await fromExt({ type: "hello", v: "0.1.0" }); await page.waitForTimeout(50);
await page.click("#go"); await page.waitForTimeout(50);
const startMsg = (await sent()).find(m => m.type === "start");
ok("laptop: Lock in asks the extension to start", startMsg && startMsg.len === 25);
ok("laptop: no full-screen lock, so other tabs stay usable", !(await page.isVisible("#lock.on")));
const t0 = await page.evaluate(() => Date.now());
await fromExt({ type: "state", sess: { id: "xabc", start: t0, len: 25, subj: "", status: "run", cat: "study", counting: true, focus: 60000, acc: {}, at: t0 }, pending: [] });
await page.clock.fastForward("00:30");
ok("laptop: live session card shows focused time", await page.isVisible("#lap") && (await page.textContent("#lapClk")) === "01:30" && (await page.textContent("#lapSt")) === "Counting");
await fromExt({ type: "state", sess: { id: "xabc", start: t0, len: 25, subj: "", status: "run", cat: "distract", counting: false, focus: 90000, acc: {}, at: t0 + 30000 }, pending: [] });
await page.clock.fastForward("00:30");
ok("laptop: distracting site stops the clock", (await page.textContent("#lapClk")) === "01:30" && (await page.textContent("#lapSt")) === "Stopped");
await page.click("#lapPause"); await page.waitForTimeout(50);
ok("laptop: pause goes to the extension", (await sent()).some(m => m.type === "pause"));
ok("laptop: breaks can't start mid-session", await page.isDisabled(".brk button[data-b='5']"));
const ptsBefore = +(await page.textContent("#hPts"));
await fromExt({ type: "state", sess: null, pending: [{ id: "xabc", t: t0, e: t0 + 1800000, m: 25, s: "", ok: true, why: "", study: 20, other: 5, distract: 4 }] });
await page.waitForSelector("#resWrap.on");
ok("laptop: finished session banks its points once", (await page.textContent("#resBig")).trim() === "+25" && +(await page.textContent("#hPts")) === ptsBefore + 25 && (await page.textContent("#resTxt")).includes("4m on distracting sites didn't count"));
ok("laptop: the extension is told it's banked", (await sent()).some(m => m.type === "ack" && m.ids.includes("xabc")));
await page.click("#resDone");
await fromExt({ type: "state", sess: null, pending: [{ id: "xabc", t: t0, e: t0 + 1800000, m: 25, ok: true, study: 20, other: 5, distract: 4 }] });
await page.waitForTimeout(50);
ok("laptop: the same session is never counted twice", +(await page.textContent("#hPts")) === ptsBefore + 25);
await page.click("#t-me");
ok("laptop: history marks laptop sessions", (await page.textContent("#hist")).includes("laptop"));
await page.screenshot({ path: path.join(out, "app-laptop.png") });
ok("music/laptop: no console errors", errs.length === 0, errs.join(" | "));
await ctx.close();

// ---- Spotify account connection (Spotify's servers simulated), with a client ID filled in.
// Needs the readable source to swap the client ID in, so it runs on site/ only, not on the minified build.
if (!process.env.SITE_DIR) {
  const c2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await c2.newPage(); const e2 = []; p2.on("pageerror", e => e2.push(String(e)));
  await c2.route(/gc\.zgo\.at/, r => r.abort());
  await c2.route(/\/app\.html(\?|#|$)/, async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('const SPOTIFY_CLIENT_ID = "";', 'const SPOTIFY_CLIENT_ID = "test-client";') }); });
  let auth = null, tokenBody = null;
  await c2.route("https://accounts.spotify.com/authorize**", r => { auth = new URL(r.request().url()); r.fulfill({ contentType: "text/html", body: "<script>location.replace(" + JSON.stringify(auth.searchParams.get("redirect_uri") + "?code=abc&state=" + auth.searchParams.get("state")) + ")</script>" }); }); // Spotify's page sends you back
  await c2.route("https://accounts.spotify.com/api/token", r => { tokenBody = new URLSearchParams(r.request().postData()); r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ access_token: "AT", refresh_token: "RT", expires_in: 3600 }) }); });
  const api = { "/v1/me": { display_name: "Dan" },
    "/v1/me/playlists": { items: [{ id: "37i9dQZF1DWZeKCadgRdKQ", name: "My focus mix", items: { total: 40 } }, { id: "bad", name: "x" }] },
    "/v1/me/player/recently-played": { items: [{ played_at: "2026-12-14T09:30:00Z", track: { uri: "spotify:track:1", name: "Nuvole Bianche", duration_ms: 357000, artists: [{ name: "Ludovico Einaudi" }] }, context: { uri: "spotify:playlist:37i9dQZF1DWZeKCadgRdKQ" } }] } };
  let authHeader = "";
  await c2.route("https://api.spotify.com/**", r => { const u = new URL(r.request().url()); authHeader = r.request().headers().authorization; const b = api[u.pathname]; r.fulfill({ status: b ? 200 : 404, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b || { error: { status: 404 } }) }); });
  await p2.goto(base + "app.html#music");
  ok("spotify: connect button shows once a client ID is set", await p2.isVisible("#spBox button:has-text('Connect Spotify')"));
  await p2.click("#spBox button:has-text('Connect Spotify')");
  await p2.waitForFunction(() => document.querySelector("#spBox") && document.querySelector("#spBox").textContent.includes("Connected as Dan"));
  ok("spotify: PKCE sign-in (S256, state, exact redirect)", auth.searchParams.get("code_challenge_method") === "S256" && auth.searchParams.get("code_challenge").length === 43 && auth.searchParams.get("redirect_uri") === base + "app.html" && tokenBody.get("code_verifier").length === 64 && tokenBody.get("grant_type") === "authorization_code");
  ok("spotify: the code is cleared from the address bar", !p2.url().includes("code="));
  ok("spotify: API calls carry the token", authHeader === "Bearer AT");
  const s2 = await p2.evaluate(() => ({ app: JSON.parse(localStorage.getItem("outstudy.web.v1")), sp: JSON.parse(localStorage.getItem("outstudy.spotify.v1")) }));
  ok("spotify: token kept apart from app data (so never in backups)", s2.sp.rt === "RT" && !JSON.stringify(s2.app).includes("RT\""));
  ok("spotify: listening history imported for the recap", s2.app.ml.some(x => x.k === "spotify:track:1" && x.d === 357000) && s2.app.mt["spotify:track:1"].a === "Ludovico Einaudi");
  await p2.click("#spBox button:has-text('Import my playlists')");
  await p2.waitForSelector("#spBox input[type=checkbox]");
  ok("spotify: only valid playlists offered", (await p2.$$("#spBox input[type=checkbox]")).length === 1);
  await p2.check("#spBox input[type=checkbox]"); await p2.click("#spBox button:has-text('Add selected')");
  ok("spotify: imported playlist joins the library", (await p2.textContent("#mList")).includes("My focus mix"));
  await p2.click("#mvRecap");
  ok("spotify: recap shows songs and artists from Spotify", (await p2.textContent("#rSongs")).includes("Nuvole Bianche") && (await p2.textContent("#rArtists")).includes("Ludovico Einaudi"));
  await p2.click("#mvLib"); await p2.click("#spBox button:has-text('Disconnect')");
  ok("spotify: disconnect forgets the token", (await p2.evaluate(() => localStorage.getItem("outstudy.spotify.v1"))) === null);
  ok("spotify: no console errors", e2.length === 0, e2.join(" | "));
  await c2.close();
}

// ---- the extension download page and package
{
  const c3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p3 = await c3.newPage(); const e3 = []; p3.on("pageerror", e => e3.push(String(e)));
  await c3.route(/gc\.zgo\.at/, r => r.abort());
  await p3.goto(base + "extension.html");
  const sw3 = await p3.evaluate(() => document.documentElement.scrollWidth);
  ok("extension.html: loads, no horizontal scroll", e3.length === 0 && sw3 <= 390, e3.join(" | ") || "scrollWidth " + sw3);
  const href = await p3.getAttribute("#dl", "href");
  const zip = await (await fetch(base + href)).arrayBuffer().catch(() => null);
  ok("extension.html: download link serves the extension zip", href === "outstudy-extension.zip" && zip && Buffer.from(zip).subarray(0, 2).toString() === "PK");
  await p3.screenshot({ path: path.join(out, "extension-page.png"), fullPage: true }).catch(() => {});
  await c3.close();
  const man = JSON.parse(fs.readFileSync(path.join(root, "extension", "manifest.json"), "utf8"));
  const files = [man.background.service_worker, man.action.default_popup, man.options_page, ...man.content_scripts.flatMap(c => c.js), ...Object.values(man.icons), "blocked.html", "lib.js"];
  ok("extension: manifest v3, every file it names exists", man.manifest_version === 3 && files.every(f => fs.existsSync(path.join(root, "extension", f))), files.filter(f => !fs.existsSync(path.join(root, "extension", f))).join(", "));
  ok("extension: asks for no access to the content of sites", !man.host_permissions && !(man.permissions || []).some(p => /<all_urls>|webRequest|scripting|history|cookies/.test(p)));
}

await browser.close();
server.close();
const failed = results.filter(r => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} music, recap, laptop and Spotify checks passed`);
process.exit(failed ? 1 : 0);
