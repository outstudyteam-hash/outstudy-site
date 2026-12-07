// The explainer as data: one source of truth for timings, on-screen text, voiceover lines and sounds.
// Times are in seconds. `npm run prepare-assets` writes out/outstudy-master.srt from the voiceover lines below,
// so record the voiceover from this file and the captions will match.
//
// Structure (72 s): hook, the problem, meet Outstudy, the home screen, then one chapter per feature
// (lock in, the zero rule, points, battles, leagues, planner, AI coach), a recap, and the ask.

export const FPS = 30;

export type BeatId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

// at: seconds into the beat. Or mark (+ dt): when that moment happens in the beat's demo clip.
export type Sfx = { file: string; at?: number; mark?: string; dt?: number; volume?: number };

export type Beat = {
  id: BeatId;
  start: number;
  end: number;
  chapter?: string; // small red label above the headline, e.g. "01 · Lock in"
  headline: string; // the big line. Words in HIGHLIGHT turn red
  sub?: string; // one plain sentence that explains it
  footage?: string; // file in public/footage (your filmed clips; animated scenes stand in without them)
  shot?: string; // what the footage shows (for the placeholder)
  screen?: string; // demo clip in public/screens
  vo: string; // voiceover line (for recording, and the .srt)
  sfx: Sfx[];
};

export const BEATS: Beat[] = [
  { id: 1, start: 0, end: 3.5, headline: "Your phone's been winning.", footage: "01-phone-grab.mp4", shot: "Close-up: phone buzzing on open notes, a hand grabs it",
    vo: "Be honest. Your phone's been winning.", sfx: [{ file: "buzz.wav", at: 0.15, volume: 0.9 }] },
  { id: 2, start: 3.5, end: 7.5, headline: "Focus apps are easy to ignore.", sub: "So we made studying a game you can win.", footage: "02-face-down.mp4", shot: "Phone goes face down on the desk",
    vo: "Focus apps are easy to ignore. So we made studying a game you can actually win.", sfx: [{ file: "low-hit.wav", at: 1.9 }] },
  { id: 3, start: 7.5, end: 11, headline: "Studying, but competitive.",
    vo: "This is Outstudy. Studying, but competitive.", sfx: [{ file: "lock-click.wav", at: 0.55 }] },
  { id: 4, start: 11, end: 15, chapter: "The app", headline: "Your home screen.", sub: "Your streak, your points, and the mate you're battling.", screen: "home.mp4",
    vo: "Here's your home screen. Your streak, your points, and the mate you're battling.", sfx: [{ file: "tick.wav", at: 1.0, volume: 0.5 }, { file: "tick.wav", at: 2.4, volume: 0.5 }] },
  { id: 5, start: 15, end: 22, chapter: "01 · Lock in", headline: "Lock in. Apps blocked.", sub: "Pick 25, 50 or 90 minutes. TikTok and co. get blocked.", screen: "lockin.mp4",
    vo: "Pick a session, 25, 50 or 90 minutes, and lock in. Your distracting apps get blocked.", sfx: [{ file: "tick.wav", mark: "pick", volume: 0.5 }, { file: "countdown.wav", mark: "start", dt: 0.05, volume: 0.7 }] },
  { id: 6, start: 22, end: 26, chapter: "02 · The rule", headline: "Quit early = zero.", sub: "All or nothing. No half sessions.", screen: "zero.mp4",
    vo: "Quit early? The whole session scores zero.", sfx: [{ file: "low-hit.wav", mark: "zero" }] },
  { id: 7, start: 26, end: 33.5, chapter: "03 · Points", headline: "Study earns points.", sub: "1 minute = 1 point. Spend them to unlock an app for 15 min.", screen: "points.mp4",
    vo: "Finish, and every minute earns a point. Spend points to unlock TikTok or Instagram for 15 minutes.", sfx: [{ file: "coin.wav", mark: "result" }, { file: "coin.wav", mark: "unlock", volume: 0.6 }] },
  { id: 8, start: 33.5, end: 41, chapter: "04 · Battles", headline: "Beat your mates.", sub: "1 day to 30 days. Most minutes locked in wins.", screen: "battle.mp4",
    footage: "08-library-rivals.mp4", shot: "You and a mate at the library, glancing at each other's phones",
    vo: "Challenge a mate, or a random rival, for a day or up to a month. Most minutes locked in wins.", sfx: [{ file: "tick.wav", mark: "pick", volume: 0.5 }, { file: "tick.wav", mark: "challenge", volume: 0.5 }] },
  { id: 9, start: 41, end: 47, chapter: "05 · Leagues", headline: "Climb your league.", sub: "Mates, course, world. Wood to Diamond.", screen: "leagues.mp4",
    vo: "Climb the leagues against your mates, your course and the world. Wood, all the way to Diamond.", sfx: [{ file: "rise.wav", at: 3.2, volume: 0.6 }] },
  { id: 10, start: 47, end: 53, chapter: "06 · Planner", headline: "Your day, sorted.", sub: "Today's tasks, colour-coded deadlines. Unfinished stuff rolls over.", screen: "plan.mp4",
    vo: "It's a planner too. Today's tasks, deadlines colour-coded, and anything unfinished rolls over.", sfx: [{ file: "tick.wav", mark: "tick", volume: 0.5 }, { file: "tick.wav", mark: "tick2", volume: 0.5 }] },
  { id: 11, start: 53, end: 60, chapter: "07 · AI coach", headline: "Tell it your exam.", sub: "The AI coach turns it into a day-by-day plan.", screen: "coach.mp4",
    vo: "Stuck? Tell the AI coach about your exam, and it builds your plan, day by day.", sfx: [{ file: "tick.wav", mark: "add", volume: 0.6 }] },
  { id: 12, start: 60, end: 64.5, headline: "One app. Two sides.",
    vo: "Compete with your mates. Plan with the coach. All in one app.", sfx: [{ file: "rise.wav", at: 0.1, volume: 0.5 }] },
  { id: 13, start: 64.5, end: 72, headline: "Get early access.",
    vo: "Outstudy isn't out yet. Get early access. Link below.", sfx: [{ file: "lock-click.wav", at: 0.3 }] },
];

export const beat = (id: BeatId) => BEATS.find((b) => b.id === id)!;

// How each demo clip lines up with its beat. Times come from public/screens/markers.json, written by
// `npm run record` (the second in the clip when each key moment happens), so nothing is hand-tuned.
//   mark/at: the clip is trimmed so that `mark` lands `at` seconds into the beat.
//   zooms: the camera moves inside the phone screen to the part that matters. fx/fy = focus point (0 to 1),
//          scale 1 = whole screen. at = seconds into the beat, or mark (+ dt).
export type Zoom = { at?: number; mark?: string; dt?: number; scale: number; fx: number; fy: number; ramp?: number };
export type ScreenCue = { mark: string; at: number; zooms: Zoom[] };
export const SCREENS: Record<string, ScreenCue> = {
  "home.mp4": { mark: "start", at: 0.1, zooms: [
    { at: 0.5, scale: 1.55, fx: 0.5, fy: 0.08 }, { at: 1.8, scale: 1.5, fx: 0.5, fy: 0.22 }, { at: 3.1, scale: 1.2, fx: 0.5, fy: 0.4 }] },
  "lockin.mp4": { mark: "pick", at: 1.0, zooms: [
    { mark: "pick", dt: -0.6, scale: 1.4, fx: 0.5, fy: 0.5 }, { mark: "start", dt: 0.3, scale: 1, fx: 0.5, fy: 0.5 }, { mark: "timer", dt: 0.3, scale: 1.3, fx: 0.5, fy: 0.37 }] },
  "zero.mp4": { mark: "zero", at: 1.0, zooms: [{ mark: "zero", dt: 0, scale: 1.75, fx: 0.5, fy: 0.41, ramp: 0.17 }] },
  "points.mp4": { mark: "result", at: 1.3, zooms: [
    { at: 0, scale: 1.3, fx: 0.5, fy: 0.42 }, { mark: "home", dt: -0.1, scale: 1.4, fx: 0.5, fy: 0.1 }, { mark: "unlock", dt: -0.7, scale: 1.5, fx: 0.5, fy: 0.7 }] },
  "battle.mp4": { mark: "home", at: 0.3, zooms: [
    { at: 0, scale: 1.5, fx: 0.5, fy: 0.22 }, { mark: "tab", dt: 0.1, scale: 1, fx: 0.5, fy: 0.5 }, { mark: "pick", dt: -0.5, scale: 1.4, fx: 0.5, fy: 0.38 }, { mark: "challenge", dt: 0.3, scale: 1.3, fx: 0.5, fy: 0.45 }] },
  "leagues.mp4": { mark: "tab", at: 0.3, zooms: [
    { mark: "tab", dt: 0.4, scale: 1.4, fx: 0.5, fy: 0.15 }, { mark: "courses", dt: -0.4, scale: 1.25, fx: 0.5, fy: 0.45 }] },
  "plan.mp4": { mark: "tab", at: 0.3, zooms: [
    { mark: "tab", dt: 0.3, scale: 1.4, fx: 0.5, fy: 0.22 }, { mark: "tick2", dt: 0.9, scale: 1.35, fx: 0.5, fy: 0.5 }] },
  "coach.mp4": { mark: "tab", at: 0.3, zooms: [
    { mark: "tab", dt: 0.4, scale: 1.35, fx: 0.5, fy: 0.2 }, { mark: "add", dt: 0.2, scale: 1.35, fx: 0.5, fy: 0.42 }] },
};

// A cut is a list of beats with their length in that cut (seconds).
// cueAt: override where the demo clip's key moment lands in this cut.
export type CutItem = { id: BeatId; seconds: number; cueAt?: number };

export const CUTS: Record<string, CutItem[]> = {
  Master: BEATS.map((b) => ({ id: b.id, seconds: +(b.end - b.start).toFixed(2) })),
  // TikTok and Reels: hook, meet Outstudy, lock in, zero, points, battles, ask
  Cut30: [
    { id: 1, seconds: 3 }, { id: 3, seconds: 2.5 }, { id: 5, seconds: 5, cueAt: 0.5 }, { id: 6, seconds: 3 },
    { id: 7, seconds: 5.5, cueAt: 0.6 }, { id: 8, seconds: 5.5 }, { id: 13, seconds: 5.5 },
  ],
  // YouTube Shorts: opens right on the red 0 as the hook, then lock in, points, battles, AI coach, ask
  Shorts30: [
    { id: 6, seconds: 3, cueAt: 0.3 }, { id: 5, seconds: 5, cueAt: 0.5 }, { id: 7, seconds: 5.5, cueAt: 0.6 },
    { id: 8, seconds: 5.5 }, { id: 11, seconds: 5.5, cueAt: 0.2 }, { id: 13, seconds: 5.5 },
  ],
};

export const cutFrames = (items: CutItem[]) => items.reduce((n, i) => n + Math.round(i.seconds * FPS), 0);

// Words shown in red
export const HIGHLIGHT = ["zero", "mates", "league", "points", "outstudy", "blocked", "competitive", "sorted", "exam", "early", "win"];

// Voiceover lines split into short caption chunks (2 to 5 words), spread evenly over the beat.
export const voChunks = (b: Beat, seconds = b.end - b.start) => {
  const words = b.vo.split(" ");
  const chunks: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 5 || (/[.,?!]$/.test(w) && cur.length >= 2)) { chunks.push(cur.join(" ")); cur = []; }
  }
  if (cur.length) chunks.push(cur.join(" "));
  const each = seconds / chunks.length;
  return chunks.map((text, i) => ({ text, start: i * each, end: (i + 1) * each }));
};
