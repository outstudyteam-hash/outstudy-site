import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import { duration, has, markInBeat } from "./assets";
import { SCENES } from "./Scenes";
import { BEATS, CutItem, FPS, beat } from "./script";

// noFootage: text visuals stand in for the three filmed clips (postable before anything is filmed).
// No captions are burned in: every scene already carries its headline and one explaining line, and
// out/outstudy-master.srt (from the voiceover lines) is for YouTube's caption upload.
// track: which score to play (public/music/score-<track>.wav, composed for this cut by scripts/make-music.py).
// A music/bed.mp3 you add yourself (e.g. from TikTok's Commercial Music Library) replaces it in every cut.
export type VideoProps = { cut: CutItem[]; landscape: boolean; siteUrl?: string; noFootage?: boolean; track?: string };

const VO_LEAD = 6; // frames: the voice comes in 0.2 s after each cut

const pad2 = (n: number) => String(n).padStart(2, "0");

export const OutstudyVideo: React.FC<VideoProps> = ({ cut, landscape, siteUrl, noFootage = false, track = "master" }) => {
  let at = 0;
  const items = cut.map((c) => { const from = at; const frames = Math.round(c.seconds * FPS); at += frames; return { ...c, from, frames }; });
  const total = at;
  const fullVo = has("footage/voiceover.wav");
  // Per-beat voice: a file you record (footage/vo-XX.wav) wins over the generated one (voice/vo-XX.wav, scripts/make-voice.py).
  // A shortened scene uses the generated -short take when there is one.
  const voFor = (id: CutItem["id"], seconds: number) => {
    const b = beat(id);
    if (has(`footage/vo-${pad2(id)}.wav`)) return `footage/vo-${pad2(id)}.wav`;
    const short = `voice/vo-${pad2(id)}-short.wav`;
    if (seconds < b.end - b.start - 0.01 && has(short)) return short;
    return has(`voice/vo-${pad2(id)}.wav`) ? `voice/vo-${pad2(id)}.wav` : null;
  };
  const voices = items.map((it) => { const f = voFor(it.id, it.seconds); return f ? { file: f, from: it.from + VO_LEAD, frames: Math.min(Math.ceil(duration(f) * FPS), it.frames - VO_LEAD) } : null; });
  const anyVo = fullVo || voices.some(Boolean);
  // Music sits at 0.42 and ducks to 0.13 while the voice speaks, with short ramps either side.
  const duck = (f: number) => {
    if (fullVo) return 0.14;
    let k = 0;
    for (const v of voices) {
      if (!v) continue;
      k = Math.max(k, interpolate(f, [v.from - 6, v.from, v.from + v.frames, v.from + v.frames + 9], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
    }
    return 0.42 - k * (0.42 - 0.13);
  };
  const isMaster = cut.length === BEATS.length && cut.every((c, i) => c.id === BEATS[i].id && c.seconds === +(BEATS[i].end - BEATS[i].start).toFixed(2));
  const music = has("music/bed.mp3") ? "music/bed.mp3" : has(`music/score-${track}.wav`) ? `music/score-${track}.wav` : has("sfx/bed-placeholder.wav") ? "sfx/bed-placeholder.wav" : null;
  const end = items.find((i) => i.id === 13);

  return (
    <AbsoluteFill style={{ background: "#0A0A0D" }}>
      {items.map((it) => {
        const b = beat(it.id);
        const Scene = SCENES[it.id];
        const vo = voices[items.indexOf(it)];
        return (
          <Sequence key={it.id + "-" + it.from} from={it.from} durationInFrames={it.frames} name={`Beat ${it.id}`}>
            <Scene landscape={landscape} frames={it.frames} siteUrl={siteUrl} noFootage={noFootage} cueAt={it.cueAt} />
            {b.sfx.map((s) => ({ ...s, t: s.mark && b.screen ? (markInBeat(b.screen, s.mark, it.cueAt) ?? -1) + (s.dt ?? 0) : s.at ?? 0 }))
              .filter((s) => s.t >= 0 && s.t < it.seconds && has("sfx/" + s.file)).map((s, i) => (
              <Sequence key={i} from={Math.round(s.t * FPS)}><Audio src={staticFile("sfx/" + s.file)} volume={(s.volume ?? 0.8) * 0.7} /></Sequence>
            ))}
            {vo ? <Sequence from={VO_LEAD} name="Voice"><Audio src={staticFile(vo.file)} volume={1} /></Sequence> : null}
            {!vo && fullVo && !isMaster ? (
              <Audio src={staticFile("footage/voiceover.wav")} trimBefore={Math.round(b.start * FPS)} trimAfter={Math.round(b.start * FPS) + it.frames} />
            ) : null}
          </Sequence>
        );
      })}
      {fullVo && isMaster ? <Audio src={staticFile("footage/voiceover.wav")} /> : null}
      {music ? (
        <Audio src={staticFile(music)} loop={duration(music) * FPS < total}
          volume={(f) => {
            const v = anyVo ? duck(f) : 0.42;
            const fadeIn = interpolate(f, [0, 2], [0, 1], { extrapolateRight: "clamp" });
            const fadeOut = interpolate(f, [total - 12, total], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return v * fadeIn * fadeOut;
          }} />
      ) : null}
    </AbsoluteFill>
  );
};
