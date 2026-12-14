# Outstudy

A demand test for a student startup. The app is not out yet.
The website measures real interest; the video explains the idea. No fake users, reviews, download counts or results anywhere.

```
site/      landing page + playable demo (single index.html, no build step), privacy page, 404, share image, fonts
video/     Remotion project: 66 s explainer (9:16 and 16:9), 30 s and 15 s cuts, original score, thumbnails, with and without filmed footage
checks/    site and video check scripts and their screenshots
reference/ the approved design, logo and caption file this was built from
.github/   GitHub Actions: runs the site checks on every push, then publishes the site to GitHub Pages
```

## Website (`site/`)

To look at it locally, serve the folder (fonts don't load from `file://`): `npx serve site`, then open the address it prints.

**Settings** at the top of the script in `site/index.html` (all optional; the page works with them empty):

```js
const GOATCOUNTER_CODE = "outstudyteam";  // from https://<code>.goatcounter.com
const TALLY_FORM_ID   = "o9yyAx";   // from https://tally.so/r/<id>
const YOUTUBE_VIDEO_ID = "";  // from the YouTube link
const CONTACT_EMAIL   = "outstudy.team@gmail.com";   // shown as "Email to join" while there's no Tally form
```

The contact address (outstudy.team@gmail.com) is also on the privacy page and in the footer.

**Live address.** `index.html`, `privacy.html`, `404.html`, `sitemap.xml`, `robots.txt` and `manifest.webmanifest` (its `id`) contain `__SITE_URL__` / `__SITE_PATH__`.
The GitHub workflow fills these in with the real Pages address on every deploy, so link previews (the share image) work, then minifies the inline scripts and styles of the deployed copy (`site/tools/minify.mjs`, esbuild; Outstudy Web goes from about 145 KB to 111 KB). The source in `site/` stays readable.
Deploying somewhere else? Run `npm run set-url -- https://your.address` and upload the `dist/` folder it makes.

**Tracking.** GoatCounter (no cookies, no IP addresses stored) counts page views plus these events:
`nav-features`, `nav-how`, `nav-leagues`, `nav-waitlist`, `hero-waitlist`, `hero-try-demo`, `download-click`, `download-to-waitlist`,
`sticky-waitlist`, `demo-tab-{home|battles|ranks|plan|coach}`, `demo-length-{25|50|90}`, `demo-lockin-start`, `demo-lockin-complete`,
`demo-lockin-ended-early`, `demo-unlock-{app}`, `demo-leaderboard-{friends|college|world}`, `demo-task-tick`, `demo-challenge-friend`,
`demo-random-rival`, `demo-battle-length`, `demo-coach-add-plan`, `scroll-50`, `scroll-90`, and the funnel events (once per visit):
`demo-engaged` (first tap in the demo), `waitlist-view` (the sign-up form came into view), `waitlist-signup` (the embedded form was submitted), `waitlist-open-form` (opened the form in a new tab; those sign-ups show only in Tally), `waitlist-email-click` (fallback email button).

**Sign-up rate** = Tally submissions ÷ GoatCounter unique visitors for the same dates (Tally is the true count; `waitlist-signup` lets you see it next to visits in GoatCounter).
`?utm_source=` (or `?ref=`) goes to the Tally form as hidden field `source`.

**Results tracker:** the "Outstudy demand test results" Claude Sheet (funnel, sign-ups by source, survey answers). Type the counts in; the rates work themselves out.

**Tally form fields** (changed and published 14 Dec 2026, launch audit B7, H1, H5, H6). Required: **Email** (Tally's email block, which checks the format) and the consent tick-box "I'm 16 or older and happy to get launch emails from Outstudy" (one option, Yes).
Optional: First name · School or University · **Year of study** (dropdown: Secondary school / University 1st, 2nd, 3rd, 4th year or later / Postgraduate / Not a student) ·
"Which would you use the most?" (Study battles / Points for screen time / Ranked / Planner / AI coach) · "Would you pay for Pro at €2.99 a month?" (Yes / Maybe / No) · hidden field `source` (added 14 Dec; sign-ups before that have no source).
The old free-text "Year" question is hidden, not deleted, so earlier answers stay in Tally. The submit button reads "Get early access", like the site.

## Outstudy Web (`site/app.html`)

A working browser version of the core loop, no sign-up, everything stored in the visitor's own `localStorage` (key `outstudy.web.v1`):

- **Lock-in:** 25/50/90 min or custom (1 to 180; anything else says so and can't start). Leaving the page (tab hidden, app switched, page closed) for more than 15 s scores the session zero, as does quitting.
  On a computer (fine pointer) in Phone mode, another window in front counts as leaving too; focus inside the page's own music player doesn't (`document.hasFocus()` stays true for the page's frames).
  Every check of the away rule runs before the timer may finish a session: a hidden page never banks a lock-in in the background, and a page reopened after the end scores zero unless it was seen within 15 s of the end (launch audit B1, B2, B3).
  **Completion rates recorded before 14 Dec 2026 are inflated** (closing or hiding the page still earned full points until then) and shouldn't be compared with later ones.
  Timing uses end timestamps, so throttled background tabs can't cheat it. Screen Wake Lock keeps a phone screen on. Sessions of 60+ min ask "Still here?" 50–70 min in, then hourly, with a 2-minute window.
- **Planner:** deadlines + hours needed become 50-minute lock-ins (10-minute breaks), earliest deadline first, spread evenly, ending the day before each deadline; status On track / Tight / Short by.
  Today's capacity counts the lock-ins already finished today. "Start at" goes up to 22:00.
  Exports an RFC 5545 `.ics` file with a 5-minute reminder per block, lines folded at 75 bytes, one stable `UID` per deadline and block number (`<deadline id>-<n>@outstudy`) with a rising `SEQUENCE`, and a note to delete old events before re-importing (calendar apps differ). Rules-based on purpose (see the "Why it works this way" section).
- **Challenge links:** `app.html?c=<base64url {v,n,m}>&utm_source=challenge`, carrying a first name and last-7-days minutes. The receiver sees the challenge;
  its sign-up buttons go to `./?ref=challenge#waitlist`, so those sign-ups arrive in Tally with `source=challenge`. Names are stripped of `<>` and rendered as text.
- **Breaks:** points buy timed breaks at 2 points a minute (5, 10 or 15 min), so points have a use, as they will in the app.
- **Adaptive plan:** a lock-in named after a deadline (or started from the plan) counts towards it, so remaining blocks shrink as you study and grow if you fall behind.
- **You tab:** daily goal (line on the 7-day chart), rules-based insights after 3 finished sessions (best time of day, finish rate, what ends sessions, one tip), a 1080×1920 story image drawn on a canvas, backup and restore as a JSON file.
- **PWA:** `manifest.webmanifest` (stable `id`, separate `any` and `maskable` icons; the maskable ones keep the mark inside the safe zone) + `sw.js` (network-first pages cached by path without the query string, cached fonts and icons; offline, a page that was never cached gets a short notice with a link to the app), so it installs to a home screen and works offline. Every page links the manifest and the apple-touch-icon.
- **Events:** `app-tab-*`, `app-lockin-start`, `app-length-{n}`, `app-lockin-complete`, `app-lockin-failed`, `app-still-here-shown`, `app-still-here-yes`,
  `app-deadline-add`, `app-deadline-remove`, `app-plan-lockin`, `app-plan-ics`, `app-challenge-make`, `app-challenge-shared`, `app-challenge-open`, `app-challenge-accept`, `app-break-{5|10|15}`, `app-break-complete`, `app-break-ended-early`, `app-story-image`, `app-story-shared`, `app-goal-{min}`, `app-backup-save`, `app-backup-restore`, `app-install-{accepted|dismissed}`, `app-waitlist-top`, `app-reset`;
  on the landing page `web-open`, `web-open-plan`, `hero-try-web`, `nav-web`, `nav-why`. The hero's "Download" fake door (`download-click`, `download-to-waitlist`) was retired on 14 Dec 2026, when "Try it free" started opening the working web version. **Completion rate** = `app-lockin-complete` ÷ `app-lockin-start`. **Invite rate** = `app-challenge-open` ÷ `app-challenge-make`.

### Music, weekly recap, laptop mode (added 14 Dec 2026)

- **Music tab → Playlists.** Paste a Spotify, Apple Music or YouTube link (playlist, album, track or video). Links are parsed into a canonical form and re-checked on every load and restore, so a tampered backup can't inject a player URL. Name, tag (Deep focus / Light focus / Revision / Breaks), filter, reorder, remove. Two starter picks, both Spotify playlists ("Deep Focus" and "lofi beats"); the Lofi Girl YouTube stream was dropped because YouTube refused to embed it (error 150). Play both starters on a phone and a laptop before each release. A link added without a name takes its title from Spotify's or YouTube's public oEmbed (Apple Music: from the link itself); if that fails, the form asks for a name. Adding a playlist never picks the lock-in soundtrack: the student chooses it.
- **One player for the whole app** (`#dock`, outside `main`, so it stays usable over the lock screen): Spotify through its official [iFrame API](https://developer.spotify.com/documentation/embeds/references/iframe-api) (play, pause, track URI events), YouTube through the IFrame Player API on `youtube-nocookie.com` at 200 px tall (YouTube's minimum player size), Apple Music as its plain embed (Apple's embed has no API, so its own controls are used and it isn't counted in the recap). Spotify plays full tracks only for people signed in to Spotify in that browser; otherwise 30-second previews, which the dock detects and explains.
- **Lock-in soundtrack:** a chosen playlist starts when a lock-in starts; "Pause the music when a lock-in ends" (default on).
- **Listening log** (`ml` in `localStorage`: start, ms, playlist, track key): time only counts while actually playing; contiguous chunks merge; kept 16 weeks. Track names: YouTube's `getVideoData()`, Spotify's public oEmbed (best effort), or a connected Spotify account.
- **Music tab → Weekly recap** (Monday–Sunday, browse back 15 weeks): total and change on the week before, share during lock-ins, top day, peak hour, music vs locked-in minutes per day (grouped columns, one axis, tooltip on hover and keyboard focus), **"Does music help you focus?"** (finish rate of lock-ins with music for at least half their length vs in silence, last 4 weeks, with a small-numbers caveat and your best focus playlist once it has 3+ sessions), top playlists, songs and artists, 6-week trend, and a 1080×1920 share image.
- **Extension updates:** the bridge sends its version; when it's older than `EXT_LATEST` in `app.html` (keep it in step with `extension/manifest.json`), the Lock in tab shows "Update the Outstudy extension" with a link to the update steps on `extension.html#update`.
- **Laptop mode** (needs the extension): the app sends `start/pause/resume/end` to the extension through `window.postMessage` and its content script; a live card shows focused time on every tab; finished sessions come back as totals, are banked once by id (`ack`), and show the result. Phone mode keeps the original 15-second rule. The mode switch shows on computers (fine pointer) or once the extension is seen.
- **Spotify account (optional, hidden until set up):** Authorization Code with PKCE, no secret; the token is kept under its own `localStorage` key (`outstudy.spotify.v1`), never in backups. Imports your playlists, pulls `recently-played` into the recap every 15 minutes, and can play on your Spotify app (Spotify Connect, Premium). **Setup:** at developer.spotify.com create an app (Web API), add the redirect URI `https://outstudyteam-hash.github.io/outstudy-site/app.html`, add up to 5 testers under User Management, then paste the Client ID into `SPOTIFY_CLIENT_ID` at the top of the script in `site/app.html`. Since February 2026 Spotify's development mode needs Premium, allows one client ID per developer and 5 authorised users; a wider launch needs Spotify's extended quota approval.
- **New events:** `app-tab-music`, `app-music-add-{spotify|apple|youtube}`, `app-music-play-{…}`, `app-music-next`, `app-music-remove`, `app-music-auto`, `app-recap-view`, `app-recap-share`, `app-mode-{phone|laptop}`, `app-ext-detected`, `app-ext-get`, `app-ext-update`, `app-ext-start`, `app-ext-complete`, `app-ext-failed`, `app-spotify-connect`, `app-spotify-connected`, `app-spotify-import`; `ext-download` on `extension.html`, `web-extension` on the landing page.

## Browser extension (`extension/`)

Manifest V3 for Chrome, Edge and Brave (120+). Version 0.2.0. Permissions: `storage`, `tabs` (to read the active tab's address), `idle`, `alarms`, `notifications`. No host permissions and no network requests.

- **A session is a target of focused minutes.** Study sites, other sites and other apps count (or only study sites, in strict mode); distracting sites, pauses and 10+ minutes without keyboard or mouse don't. Reach the target and it scores its minutes; end early, or don't reach it within 3× its length (at least 2 hours), and it scores zero.
- **Timing is event-sourced:** at every tab switch, URL change, window focus change, idle change and a 30-second alarm, the time since the last event is added to whatever you were doing; gaps over 2 minutes (sleep) count as away. Safe across MV3 service-worker restarts.
- Lists are domains or domain/path rules; the longest matching rule wins (`youtube.com/shorts` distracting, YouTube lectures not). Default lists in `extension/lib.js` (no university's own domain in the defaults; students add theirs).
- Toolbar popup (start, live clock, pause/resume, end, "this site is study / distracts me"), badge with minutes left, `Alt+Shift+P` to pause from any tab, a 30-second distraction alert, optional blocking to a "Not now" page with "I need it for study" (allowed for the rest of that session), settings page.
- `bridge.js` runs only on Outstudy Web (and on localhost for testing) and passes only totals to the page.
- **Install for the beta:** `site/extension.html` offers `outstudy-extension.zip` (built by `npm run ext:zip`, and by the deploy workflow) with Load-unpacked steps. Chrome Web Store listing: needs a developer account ($5 one-off) and review; once it's there, updates reach everyone automatically. Before submitting: bump the version, update the install steps on `extension.html`, and if the site moves to its own domain, add that domain to the content-script `matches` in `manifest.json` and to `APP_URL` in `lib.js` (both name `outstudyteam-hash.github.io/outstudy-site` today).
- `npm run check:ext` loads the real extension into Chromium and drives it end to end with Outstudy Web (about 2 minutes, real time, so it's not in the deploy checks).

**Privacy page** covers GDPR basics: who's responsible (D. Roberts, operating Outstudy as a student project), legal basis (consent for emails, legitimate interest for anonymous counts),
who processes data (Tally in the EU, GoatCounter, GitHub Pages, Google for the Gmail inbox; the launch-email tool is to be named there before the first send), the form's real questions and which are required, retention (deleted 12 months after launch), rights and the Data Protection Commission.
It's a student project's honest best effort, not legal advice.

**Checks:** `npm install && npx playwright install chromium && npm run check` (also runs `checks/app-music-check.mjs`: Music tab, player, recap, laptop mode, Spotify sign-in and the extension package, with Spotify, YouTube, the extension and Spotify's servers simulated): screenshots at 1440x1000 and 390x844, plays the demo
(+25 and 340→365, quit early → 0, coach reply, battle length), checks the empty-form fallback, runs Outstudy Web on a fake clock (finish = points, a 20 s leave = 0, "Still here?", 6 h → 8 planned blocks and an 8-event .ics, challenge link round trip and HTML injection), console errors, no Google Fonts requests,
horizontal scroll, tap targets ≥ 40px, focus states, and the privacy and 404 pages. Since the launch audit it also checks: hidden for a whole session → 0, closed 1 minute in and reopened after the end → 0,
another window in front for 20 s → 0 (focus in the music player isn't leaving), custom length out of range, calendar folding and stable IDs, the extension update prompt, and the lock screen on a 375×667 phone with the YouTube player open.
Present time is simulated tick by tick (`clock.runFor`), because a page that sees a 15 s gap treats it as time away.
`npm run check:built` runs the same checks on a built, minified copy (`SITE_DIR=_check`), which is what gets deployed (the Spotify sign-in part needs the readable source, so it runs on `site/` only).
The GitHub workflow runs both and won't deploy if either fails. Lighthouse: `npx lighthouse <url> --form-factor=mobile`.

**Share image:** `npm run og` re-renders `site/og-image.png` from `site/tools/og-template.html`.

**Deploy (GitHub Pages, free):**
1. Create a **public** repo `outstudy-site` on GitHub and push this folder to `main`.
2. Repo Settings → Pages → Source: **GitHub Actions**. Every push to `main` runs the checks and, if they pass, publishes `site/`.
3. The live URL is `https://<your-username>.github.io/outstudy-site/`.
4. Custom domain (optional): add a `site/CNAME` file containing the domain, then at your registrar add four `A` records
   for the apex to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   (or a `CNAME` record for `www` to `<your-username>.github.io`), and check "Enforce HTTPS".

**Git author:** commits are by "D. Roberts" <outstudy.team@gmail.com>.

## Video (`video/`)

```bash
cd video
npm install
npm run studio          # live preview
npm run record          # re-records the demo clips from ../site into public/screens (needs ffmpeg)
npm run sfx             # regenerates the UI sounds and the placeholder beat
npm run render:all      # renders everything into video/out/ and sets loudness to -14 LUFS
npm run render:nofootage   # only the no-footage set
npm run check           # saves check frames into ../checks/video/
```

| File | Use |
|---|---|
| `outstudy-master-916.mp4` | TikTok, Reels, LinkedIn (66 s) |
| `outstudy-master-169.mp4` | YouTube main. Upload `outstudy-master.srt` as the captions |
| `outstudy-cut30.mp4` | TikTok/Reels 30 s: hook, lock in, zero, points, battles, sign-up |
| `outstudy-shorts30.mp4` | YouTube Shorts 30 s: opens on the red 0 |
| `outstudy-cut15.mp4` | 15 s ad: "the competitive study app", lock in, points, study battles, sign-up |
| `*-nofootage.mp4` | The same four, with animated scenes in place of the three filmed clips: postable now |
| `outstudy-thumbnail.png` | YouTube thumbnail (uses `public/footage/thumbnail.jpg` if you add one, otherwise the logo) |

**Structure (66 s):** hook (0–3), the problem (3–7), meet Outstudy (7–9), the home screen, then one chapter per feature:
01 Lock in, 02 The rule (quit early = zero), 03 Points (= screen time), 04 Study battles, 05 Ranked, 06 Planner, 07 AI coach; a recap and the sign-up.
Every scene has a chapter label, a headline and one plain line that explains it. The text has its own area (top in 9:16, left in 16:9)
and never sits on the phone. Each feature has its own color and a 7-step progress bar shows where you are.
No names and no founder scene. Why it's built this way, with sources: `video/RESEARCH.md`.

**Music:** an original score composed in code for each cut (`npm run music`, also part of `render:all`), so there's nothing to license.
To use a different track, put it at `video/public/music/bed.mp3`.

- Shot list, on-screen text, timings, voiceover lines and sounds: `src/script.ts` (one source of truth).
- **Voiceover:** generated with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (Apache 2.0, runs offline), US English voice
  `af_heart`, from the `vo` lines (and the shorter `voShort` lines for the 30 s and 15 s cuts). `npm run voice` rebuilds
  `public/voice/vo-XX.wav`; it needs `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases in the folder named by
  `KOKORO_DIR`. Each line is fitted to its scene and starts 0.2 s after the cut; the music ducks under it. To use your own voice or
  a paid voice (e.g. ElevenLabs), drop `vo-01.wav` ... `vo-13.wav` into `public/footage/`: those win over the generated files.
  `npm run prepare-assets` writes `out/outstudy-master.srt`, timed to the voice.
- **Demo clips line up by themselves.** `npm run record` waits for each state in the demo (never fixed delays) and saves
  `public/screens/markers.json`: the second in each clip when a key moment happens (the tap, the +25, the red 0). Scenes, punch-in zooms and
  sound effects are placed by those markers (`SCREENS` in `src/script.ts`), so changing the site never means re-tuning timings by hand.
- Demo clips are recorded slowly, one feature at a time, with a finger-tap ring wherever the demo is tapped. A gentle camera push
  inside the phone follows the key part of each screen; the "Prototype · sample data" label stays pinned at the top of the phone.
- Loudness: every render is normalised to -14 LUFS integrated, -1.5 dBTP (`scripts/loudnorm.mjs`), the level TikTok, Reels and YouTube play at.
- Your footage and voiceover: see `public/footage/README.md`. Music: `public/music/README.md`.
- End-card URL: `src/config.ts` (`SITE_URL`). Empty shows "Link below".
- Fonts (Inter Tight, Inter; SIL Open Font Licence) are bundled in `public/fonts` so renders work offline.
- Remotion is free for individuals and small teams; check https://www.remotion.dev/license for the current terms.
- On a locked-down machine that can't download Remotion's browser, set `REMOTION_BROWSER=/path/to/chrome-headless-shell`.
- On Windows, `npm run render:nofootage` needs Git Bash or WSL (it sets an environment variable the Unix way); `render:all` works everywhere.
