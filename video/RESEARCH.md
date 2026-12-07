# Why the video is built this way

Short notes on the research behind the edit, and what each finding changed.

| Finding | What it changed |
|---|---|
| The first 3 seconds decide whether people keep watching. Don't open on a logo; open on a bold line, direct address or a pattern interrupt. Hook text: 6–10 words. ([MB Adv, TikTok creative best practices](https://www.mbadv.agency/tiktok-ads/creative-best-practices)) | Frame 1 is "Your phone's been winning." with buzzing notifications, no logo. The Shorts and 15 s cuts open on "The competitive study app", so nobody has to guess what it is. |
| App-install ads: show the app UI between seconds 3 and 10. (same source) | The app is on screen from 0:09 in the master, and by 0:05 in the 30 s cuts. |
| 9–15 s ads keep the most viewers to the end; 21–34 s is a tested variant. (same source) | Added a 15 s cut (`outstudy-cut15.mp4`) beside the 30 s cuts and the 66 s master. |
| Keep text out of the top and bottom edges of a 1080×1920 frame (platform UI). (same source) | Text sits in its own area at the top, the phone below, and nothing is in the bottom 380 px or the right-hand 140 px. |
| CTA: action words ("Get…"), short, in the last seconds, and the landing page must match. (same source) | The end card says "Get early access", and the site's main button says the same. "Link in bio" on vertical, "Link below" on YouTube. |
| Multimedia learning: segment the content, signal what matters, cut anything that doesn't support the point. Don't show too much at once. ([UC San Diego, multimedia learning](https://multimedia.ucsd.edu/best-practices/multimedia-learning.html)) | There is one feature per chapter, with one headline and one plain line. Each feature has its own colour, used for its label, highlighted words, the glow behind the phone and the tap rings. A 7-step progress bar shows where you are, so you don't get lost. |
| Explainers: one idea per scene, one or two visuals per scene, simple language, open on the problem and get to the point fast. ([Vyond](https://www.vyond.com/blog/explainer-video-best-practices/)) | The order is problem, then the promise, then the product. Plain words ("Quit early = zero"). Only the phone and the text are on screen during the features. |
| Gen Z spots inauthentic ads fast. Real, relatable, unpolished content beats wow-factor ads. ([Kantar](https://www.kantar.com/north-america/inspiration/consumer/marketing-to-the-mindless-gen-z-scroller)) | The real prototype is shown, labelled "Prototype · sample data". There are no fake users or numbers. Your own filmed clips (library, phone face down) are the most native-feeling part, so film them when you can. |
| Sound: most TikTok viewers have sound on. Plan the audio as part of the ad. Paid ads need cleared music (TikTok's Commercial Music Library). (MB Adv) | There is an original score, composed in code for each cut so the music follows the edit (see below). You own it, so it is safe for paid ads too. |
| Music tempo changes how ads land. Fast music suits promotion-focused, "gain" messages. ([JAR / ARF](https://thearf.org/access-knowledge-2/publications/journal-of-advertising-research/when-fast-music-makes-ads-more-persuasive-and-when-it-doesnt/), title and abstract) | The score is upbeat (120 BPM) for a "win" message. Every scene lasts whole seconds, so every cut lands on a beat. |

## The score

`scripts/make-music.py` writes one track per cut into `public/music/score-<cut>.wav`. It runs automatically in `npm run render:all`, or on its own with `npm run music`.

- **Hook:** tense, filtered, ticking.
- **Problem:** the pulse comes in.
- **Logo:** the drop (full groove and a crash).
- **Features:** a bright groove, with a short fill into every new chapter.
- **"Quit early = zero":** the music cuts out.
- **Recap:** a lift with a melody.
- **End card:** the final chord rings out.

The score is made from synthesised instruments only, with no samples, so there's nothing to license. To use a different track, put it at `public/music/bed.mp3` and it replaces the score in every cut. For paid TikTok ads, pick a track from TikTok's Commercial Music Library.

## Assumptions (made without asking)

- Sample names are Mark (the rival), Emma, Jake and Sophie: common in the UK, Ireland and the US.
- The master is 66 s (was 72 s). Each feature still gets 4–7 s, and the shorter length should hold more viewers.
- No voiceover yet. The on-screen text carries the message. If you record one, read the `vo` lines in `src/script.ts`.
