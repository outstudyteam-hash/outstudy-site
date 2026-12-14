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

**Live address.** `index.html`, `privacy.html`, `404.html`, `sitemap.xml` and `robots.txt` contain `__SITE_URL__` / `__SITE_PATH__`.
The GitHub workflow fills these in with the real Pages address on every deploy, so link previews (the share image) work.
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

**Tally form fields** (as of 14 Dec 2026, after the launch audit): Email (Tally's Email block, required) · First name · School or University · "Year of study" (dropdown) (all optional; the old free-text Year question is hidden, kept for earlier answers) ·
"Which would you use the most?" (Study battles / Points for screen time / Ranked / Planner / AI coach, optional) ·
consent "I'm 16 or older and happy to get launch emails from Outstudy" (required checkbox, "Yes" only) ·
"Would you pay for Pro at €2.99 a month?" (Yes / Maybe / No, optional) · hidden field `source` (added 14 Dec; sign-ups before that have no source).
The submit button says "Get early access". The privacy page lists these questions: update it whenever the form changes.

## Outstudy Web (`site/app.html`)

A working browser version of the core loop, no sign-up, everything stored in the visitor's own `localStorage` (key `outstudy.web.v1`):

- **Lock-in:** 25/50/90 min or custom (1 to 180). Leaving the page (tab hidden, app switched, page closed; in Phone mode on a computer, another window in front) for more than 15 s scores the session zero, as does quitting.
  Timing uses end timestamps, and the away rule always runs first: a hidden page never finishes a session, and reopening a closed page applies the rule before anything else.
  **Completion rates recorded before this fix shipped (launch audit, Dec 2026) are inflated:** closing or hiding the page used to score full points. Don't compare them with later ones. Screen Wake Lock keeps a phone screen on. Sessions of 60+ min ask "Still here?" 50–70 min in, then hourly, with a 2-minute window.
- **Planner:** deadlines + hours needed become 50-minute lock-ins (10-minute breaks), earliest deadline first, spread evenly, ending the day before each deadline; status On track / Tight / Short by.
  Exports an RFC 5545 `.ics` file with a 5-minute reminder per block. Rules-based on purpose (see the "Why it works this way" section).
- **Challenge links:** `app.html?c=<base64url {v,n,m}>&utm_source=challenge`, carrying a first name and last-7-days minutes. The receiver sees the challenge;
  its sign-up buttons go to `./?ref=challenge#waitlist`, so those sign-ups arrive in Tally with `source=challenge`. Names are stripped of `<>` and rendered as text.
- **Breaks:** points buy timed breaks at 2 points a minute (5, 10 or 15 min), so points have a use, as they will in the app.
- **Adaptive plan:** a lock-in named after a deadline (or started from the plan) counts towards it, so remaining blocks shrink as you study and grow if you fall behind.
- **You tab:** daily goal (line on the 7-day chart), rules-based insights after 3 finished sessions (best time of day, finish rate, what ends sessions, one tip), a 1080×1920 story image drawn on a canvas, backup and restore as a JSON file.
- **PWA:** `manifest.webmanifest` + `sw.js` (network-first pages, cached fonts and icons), so it installs to a home screen and works offline.
- **Events:** `app-tab-*`, `app-lockin-start`, `app-length-{n}`, `app-lockin-complete`, `app-lockin-failed`, `app-still-here-shown`, `app-still-here-yes`,
  `app-deadline-add`, `app-deadline-remove`, `app-plan-lockin`, `app-plan-ics`, `app-challenge-make`, `app-challenge-shared`, `app-challenge-open`, `app-challenge-accept`, `app-break-{5|10|15}`, `app-break-complete`, `app-break-ended-early`, `app-story-image`, `app-story-shared`, `app-goal-{min}`, `app-backup-save`, `app-backup-restore`, `app-install-{accepted|dismissed}`, `app-waitlist-top`, `app-reset`;
  on the landing page `web-open`, `web-open-plan`, `hero-try-web`, `nav-web`, `nav-why`. The hero's "Download" fake door (`download-click`, `download-to-waitlist`) was retired on 14 Dec 2026, when "Try it free" started opening the working web version. **Completion rate** = `app-lockin-complete` ÷ `app-lockin-start`. **Invite rate** = `app-challenge-open` ÷ `app-challenge-make`.

### Music, weekly recap, laptop mode (added 14 Dec 2026)

- **Music tab → Playlists.** Paste a Spotify, Apple Music or YouTube link (playlist, album, track or video). Links are parsed into a canonical form and re-checked on every load and restore, so a tampered backup can't inject a player URL. Name, tag (Deep focus / Light focus / Revision / Breaks), filter, reorder, remove. Two starter picks (Spotify "Deep Focus" and "lofi beats"; the Lofi Girl YouTube stream was dropped because YouTube refuses to embed it, error 150). Play both on a phone and a laptop before each release. Links added without a name take the real title (Spotify oEmbed, Apple's address, or YouTube's player on first play).
- **One player for the whole app** (`#dock`, outside `main`, so it stays usable over the lock screen): Spotify through its official [iFrame API](https://developer.spotify.com/documentation/embeds/references/iframe-api) (play, pause, track URI events), YouTube through the IFrame Player API on `youtube-nocookie.com` at 200 px tall (YouTube's minimum player size), Apple Music as its plain embed (Apple's embed has no API, so its own controls are used and it isn't counted in the recap). Spotify plays full tracks only for people signed in to Spotify in that browser; otherwise 30-second previews, which the dock detects and explains.
- **Lock-in soundtrack:** a chosen playlist starts when a lock-in starts; "Pause the music when a lock-in ends" (default on).
- **Listening log** (`ml` in `localStorage`: start, ms, playlist, track key): time only counts while actually playing; contiguous chunks merge; kept 16 weeks. Track names: YouTube's `getVideoData()`, Spotify's public oEmbed (best effort), or a connected Spotify account.
- **Music tab → Weekly recap** (Monday–Sunday, browse back 15 weeks): total and change on the week before, share during lock-ins, top day, peak hour, music vs locked-in minutes per day (grouped columns, one axis, tooltip on hover and keyboard focus), **"Does music help you focus?"** (finish rate of lock-ins with music for at least half their length vs in silence, last 4 weeks, with a small-numbers caveat and your best focus playlist once it has 3+ sessions), top playlists, songs and artists, 6-week trend, and a 1080×1920 share image.
- **Laptop mode** (needs the extension): the app sends `start/pause/resume/end` to the extension through `window.postMessage` and its content script; a live card shows focused time on every tab; finished sessions come back as totals, are banked once by id (`ack`), and show the result. Phone mode keeps the original 15-second rule. The mode switch shows on computers (fine pointer) or once the extension is seen.
- **Spotify account (optional, hidden until set up):** Authorization Code with PKCE, no secret; the token is kept under its own `localStorage` key (`outstudy.spotify.v1`), never in backups. Imports your playlists, pulls `recently-played` into the recap every 15 minutes, and can play on your Spotify app (Spotify Connect, Premium). **Setup:** at developer.spotify.com create an app (Web API), add the redirect URI `https://outstudyteam-hash.github.io/outstudy-site/app.html`, add up to 5 testers under User Management, then paste the Client ID into `SPOTIFY_CLIENT_ID` at the top of the script in `site/app.html`. Since February 2026 Spotify's development mode needs Premium, allows one client ID per developer and 5 authorised users; a wider launch needs Spotify's extended quota approval.
- **New events:** `app-tab-music`, `app-music-add-{spotify|apple|youtube}`, `app-music-play-{…}`, `app-music-next`, `app-music-remove`, `app-music-auto`, `app-recap-view`, `app-recap-share`, `app-mode-{phone|laptop}`, `app-ext-detected`, `app-ext-get`, `app-ext-start`, `app-ext-complete`, `app-ext-failed`, `app-spotify-connect`, `app-spotify-connected`, `app-spotify-import`; `ext-download` on `extension.html`, `web-extension` on the landing page.

## Browser extension (`extension/`)

Manifest V3 for Chrome, Edge and Brave (120+). Permissions: `storage`, `tabs` (to read the active tab's address), `idle`, `alarms`, `notifications`. No host permissions and no network requests.

- **A session is a target of focused minutes.** Study sites, other sites and other apps count (or only study sites, in strict mode); distracting sites, pauses and 10+ minutes without keyboard or mouse don't. Reach the target and it scores its minutes; end early, or don't reach it within 3× its length (at least 2 hours), and it scores zero.
- **Timing is event-sourced:** at every tab switch, URL change, window focus change, idle change and a 30-second alarm, the time since the last event is added to whatever you were doing; gaps over 2 minutes (sleep) count as away. Safe across MV3 service-worker restarts.
- Lists are domains or domain/path rules; the longest matching rule wins (`youtube.com/shorts` distracting, YouTube lectures not). Default lists in `extension/lib.js`.
- Toolbar popup (start, live clock, pause/resume, end, "this site is study / distracts me"), badge with minutes left, `Alt+Shift+P` to pause from any tab, a 30-second distraction alert, optional blocking to a "Not now" page with "I need it for study" (allowed for the rest of that session), settings page.
- `bridge.js` runs only on Outstudy Web (and on localhost for testing) and passes only totals to the page.
- **Install for the beta:** `site/extension.html` offers `outstudy-extension.zip` (built by `npm run ext:zip`, and by the deploy workflow) with Load-unpacked steps. Chrome Web Store listing: needs a developer account ($5 one-off) and review.
  Unpacked installs never update themselves, so Outstudy Web compares the version the bridge sends with `EXT_LATEST` in `site/app.html` and shows "Update the extension" to older ones. **Bump `version` in `extension/manifest.json` and `EXT_LATEST` together** (a check fails if they differ).
- **Custom domain:** the bridge match in `manifest.json` and `APP_URL` in `lib.js` name the github.io address. `set-url.mjs` rebuilds the zip for any other address on deploy; for the Chrome Web Store, put the final domain in both files before submitting.
- `npm run check:ext` loads the real extension into Chromium and drives it end to end with Outstudy Web (about 2 minutes, real time, so it's not in the deploy checks).

**Privacy page** covers GDPR basics: who's responsible (D. Roberts, operating Outstudy as a student project), legal basis (consent for emails, legitimate interest for anonymous counts),
who processes data (Tally in the EU, GoatCounter, GitHub Pages), retention (deleted 12 months after launch), rights and the Data Protection Commission.
It's a student project's honest best effort, not legal advice.

**Checks:** `npm install && npx playwright install chromium && npm run check` (also runs `checks/app-music-check.mjs`: Music tab, player, recap, laptop mode, Spotify sign-in and the extension package, with Spotify, YouTube, the extension and Spotify's servers simulated): screenshots at 1440x1000 and 390x844, plays the demo
(+25 and 340→365, quit early → 0, coach reply, battle length), checks the empty-form fallback, runs Outstudy Web on a fake clock (finish = points, a 20 s leave = 0, "Still here?", 6 h → 8 planned blocks and an 8-event .ics, challenge link round trip and HTML injection), console errors, no Google Fonts requests,
horizontal scroll, tap targets ≥ 40px, focus states, and the privacy and 404 pages. The GitHub workflow runs the same checks and won't
deploy if they fail. Lighthouse: `npx lighthouse <url> --form-factor=mobile`.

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
