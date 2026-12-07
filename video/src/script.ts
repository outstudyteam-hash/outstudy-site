// The explainer as data: one source of truth for timings, on-screen text, voiceover lines and sounds.
// Times are in seconds. `npm run prepare-assets` writes out/outstudy-master.srt from the voiceover lines below,
// so record the voiceover from this file and the captions will match.
//
// Structure (66 s): hook, the problem, meet Outstudy, the home screen, then one chapter per feature
// (lock in, the zero rule, points, battles, leagues, planner, AI coach), a recap, and the ask.


export const FPS = 30;
// Music tempo. Every scene lasts a whole number of seconds, so each cut lands on a beat of the music (120 BPM = 2 beats a second).
export const BPM = 120;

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
  vo: string; // voiceover line (public/voice/vo-XX.wav is made from it by scripts/make-voice.py, and the .srt)
  voShort?: string; // shorter line for cuts where the scene is shorter than in the master
  color: string; // the chapter color: label, highlights, glow and tap rings
  sfx: Sfx[];
};

export const BEATS: Beat[] = [
  { id: 1, start: 0, end: 3, color: "#FF3B30", headline: "Your phone's been winning.", footage: "01-phone-grab.mp4", shot: "Close-up: phone buzzing on open notes, a hand grabs it",
    vo: "Be honest. Your phone's been winning.", sfx: [{ file: "buzz.wav", at: 0.15, volume: 0.9 }] },
  { id: 2, start: 3, end: 7, color: "#FF3B30", headline: "Focus apps are easy to ignore.", sub: "So we made studying a game you can win.", footage: "02-face-down.mp4", shot: "Phone goes face down on the desk",
    vo: "Focus apps? Easy to ignore. So we made studying a game.", sfx: [{ file: "low-hit.wav", at: 1.9, volume: 0.6 }] },
  { id: 3, start: 7, end: 9, color: "#FF3B30", headline: "The competitive study app.",
    vo: "This is Outstudy.", sfx: [{ file: "lock-click.wav", at: 0.5 }] },
  { id: 4, start: 9, end: 13, color: "#F4F4F6", chapter: "The app", headline: "Your home screen.", sub: "Your streak, your daily goal, and the friend you're battling.", screen: "home.mp4",
    vo: "Here's your home. Your streak, your goal, and your rival.", sfx: [] },
  { id: 5, start: 13, end: 19, color: "#FF3B30", chapter: "01 · Lock in", headline: "Lock in. Apps blocked.", sub: "Pick 25, 50 or 90 minutes. TikTok and the rest get blocked.", screen: "lockin.mp4",
    vo: "Pick 25, 50 or 90 minutes and lock in. Your distracting apps? Blocked.", voShort: "Lock in, and your apps get blocked.", sfx: [{ file: "tick.wav", mark: "pick", volume: 0.5 }, { file: "countdown.wav", mark: "start", dt: 0.05, volume: 0.6 }] },
  { id: 6, start: 19, end: 23, color: "#FF8A1F", chapter: "02 · The rule", headline: "Quit early = zero.", sub: "All or nothing. No half sessions.", screen: "zero.mp4",
    vo: "But quit early, and the whole session scores zero.", voShort: "Quit early? You score zero.", sfx: [{ file: "low-hit.wav", mark: "zero" }] },
  { id: 7, start: 23, end: 30, color: "#F5C451", chapter: "03 · Points", headline: "Study time = points.", sub: "Every minute you study earns a point. Spend points to unlock an app for 15 min.", screen: "points.mp4",
    vo: "Every minute you study earns a point. Spend points to unlock TikTok for fifteen minutes.", voShort: "Every minute earns a point. Spend them on screen time.", sfx: [{ file: "coin.wav", mark: "result" }, { file: "tick.wav", mark: "unlock", volume: 0.5 }, { file: "coin.wav", mark: "spend", volume: 0.7 }] },
  { id: 8, start: 30, end: 37, color: "#3B8BFF", chapter: "04 · Study battles", headline: "Study battles.", sub: "Challenge a friend. Whoever studies more in 1 to 30 days wins.", screen: "battle.mp4",
    footage: "08-library-rivals.mp4", shot: "You and a friend at the library, glancing at each other's phones",
    vo: "Then challenge a friend to a study battle. Whoever studies more, wins.", voShort: "Challenge a friend. Most study wins.", sfx: [{ file: "tick.wav", mark: "pick", volume: 0.5 }, { file: "tick.wav", mark: "challenge", volume: 0.5 }] },
  { id: 9, start: 37, end: 43, color: "#34D07F", chapter: "05 · Ranked", headline: "Study more, rank up.", sub: "Your study minutes earn your rank, from Wood to Diamond.", screen: "leagues.mp4",
    vo: "Your study time ranks you up, all the way from Wood to Diamond.", sfx: [{ file: "rise.wav", at: 2.6, volume: 0.5 }] },
  { id: 10, start: 43, end: 49, color: "#2FD3C7", chapter: "06 · Planner", headline: "Your day, planned.", sub: "Check off today's tasks. Deadlines color-coded by how close they are.", screen: "plan.mp4",
    vo: "There's a planner too. Check off today's tasks and see every deadline coming.", sfx: [{ file: "tick.wav", mark: "tick", volume: 0.5 }, { file: "tick.wav", mark: "tick2", volume: 0.5 }, { file: "tick.wav", mark: "tick3", volume: 0.5 }] },
  { id: 11, start: 49, end: 56, color: "#A774FF", chapter: "07 · AI coach", headline: "Tell it your exam.", sub: "The AI coach turns it into a day-by-day plan.", screen: "coach.mp4",
    vo: "Got an exam? Tell the AI coach, and it builds your plan, day by day.", voShort: "Tell the AI coach your exam. It builds your plan.", sfx: [{ file: "tick.wav", mark: "add", volume: 0.6 }] },
  { id: 12, start: 56, end: 60, color: "#FF3B30", headline: "Study more. Scroll less.",
    vo: "Study more. Scroll less. And beat your friends doing it.", sfx: [] },
  { id: 13, start: 60, end: 66, color: "#FF3B30", headline: "Get early access.",
    vo: "Outstudy is free to play. Get early access at the link.", voShort: "Get early access at the link.", sfx: [{ file: "lock-click.wav", at: 0.3 }] },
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
    { at: 0, scale: 1.3, fx: 0.5, fy: 0.42 }, { mark: "home", dt: -0.1, scale: 1.4, fx: 0.5, fy: 0.1 }, { mark: "unlock", dt: -0.6, scale: 1.45, fx: 0.5, fy: 0.74 }] },
  "battle.mp4": { mark: "home", at: 0.3, zooms: [
    { at: 0, scale: 1.5, fx: 0.5, fy: 0.22 }, { mark: "tab", dt: 0.1, scale: 1, fx: 0.5, fy: 0.5 }, { mark: "pick", dt: -0.5, scale: 1.4, fx: 0.5, fy: 0.38 }, { mark: "challenge", dt: 0.3, scale: 1.3, fx: 0.5, fy: 0.45 }] },
  "leagues.mp4": { mark: "tab", at: 0.3, zooms: [
    { mark: "tab", dt: 0.4, scale: 1.4, fx: 0.5, fy: 0.15 }, { mark: "majors", dt: -0.4, scale: 1.25, fx: 0.5, fy: 0.45 }] },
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
    { id: 1, seconds: 3 }, { id: 3, seconds: 2 }, { id: 5, seconds: 5, cueAt: 0.5 }, { id: 6, seconds: 3 },
    { id: 7, seconds: 6, cueAt: 0.6 }, { id: 8, seconds: 5 }, { id: 13, seconds: 6 },
  ],
  // YouTube Shorts: the logo line first (so it's clearly a study app), then the red 0, lock in, points, study battles, AI coach, ask
  Shorts30: [
    { id: 3, seconds: 2 }, { id: 6, seconds: 3, cueAt: 0.3 }, { id: 5, seconds: 4, cueAt: 0.4 }, { id: 7, seconds: 6, cueAt: 0.6 },
    { id: 8, seconds: 5 }, { id: 11, seconds: 4, cueAt: 0.2 }, { id: 13, seconds: 6 },
  ],
  // 15 s ad: what it is, lock in, points = screen time, study battles, ask (short ads keep the most viewers to the end)
  Cut15: [
    { id: 3, seconds: 2 }, { id: 5, seconds: 3, cueAt: 0.3 }, { id: 7, seconds: 4, cueAt: -0.7 }, { id: 8, seconds: 3, cueAt: 0.1 }, { id: 13, seconds: 3 },
  ],
};

export const cutFrames = (items: CutItem[]) => items.reduce((n, i) => n + Math.round(i.seconds * FPS), 0);

// Words shown in red
export const HIGHLIGHT = ["zero", "friends", "battles", "rank", "points", "outstudy", "blocked", "study", "planned", "exam", "early", "win", "less"];

// Voiceover lines split into short caption chunks (2 to 5 words), spread evenly over the beat.
export const voChunks = (b: Beat, seconds = b.end - b.start) => {
  const words = b.vo.split(" ");
  const chunks: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 5 || (/[.,?!]$/.test(w) && cur.length >= 2)) { chunks.push(cur.join(" ")); cur = []; }
  }
  if (cur.length) {
    if (cur.length === 1 && chunks.length) chunks[chunks.length - 1] += " " + cur[0];
    else chunks.push(cur.join(" "));
  }
  // Time each chunk by its length, roughly how long it takes to say.
  const total = chunks.reduce((a, c) => a + c.length + 4, 0);
  let t = 0;
  return chunks.map((text) => { const start = t; t += ((text.length + 4) / total) * seconds; return { text, start, end: t }; });
};
