import manifest from "./assets.generated.json";
import { SCREENS } from "./script";

// Written by scripts/prepare.mjs: which files exist in public/, with durations, plus the demo clip markers.
type Tap = { t: number; x: number; y: number };
type Manifest = {
  files: Record<string, { duration?: number }>;
  markers: Record<string, { duration: number; marks: Record<string, number>; taps?: Tap[] }>;
};
const m = manifest as unknown as Manifest;

export const has = (p: string) => p in m.files;
export const duration = (p: string) => m.files[p]?.duration ?? 0;

// Where a recorded moment happens in the clip (seconds), or undefined.
export const markIn = (file: string, mark: string) => m.markers?.[file]?.marks?.[mark];

// Seconds to trim off the start of a demo clip so its key moment lands at `cueAt` (default from SCREENS).
export const screenTrim = (file: string, cueAt?: number) => {
  const cue = SCREENS[file];
  const t = cue && markIn(file, cue.mark);
  if (t === undefined || t === null) return 0;
  return Math.max(0, t - (cueAt ?? cue.at));
};

// When a recorded moment happens in the beat (seconds from the beat's start), given the trim.
export const markInBeat = (file: string, mark: string, cueAt?: number) => {
  const t = markIn(file, mark);
  return t === undefined ? undefined : t - screenTrim(file, cueAt);
};

// Taps in beat time, with their position on the screen (0 to 1).
export const tapsInBeat = (file: string, cueAt?: number) => {
  const trim = screenTrim(file, cueAt);
  return (m.markers?.[file]?.taps ?? []).map((p) => ({ ...p, t: p.t - trim }));
};
