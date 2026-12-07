import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { has } from "./assets";
import { Backdrop } from "./components/Backdrop";
import { EndCard } from "./components/EndCard";
import { FootageOrPlaceholder } from "./components/FootageOrPlaceholder";
import { Icon, Wordmark } from "./components/Logo";
import { PhoneScreen } from "./components/PhoneScreen";
import { ScoreBar } from "./components/ScoreBar";
import { TEXT_169, TEXT_916, TextBlock, Words } from "./components/TextBlock";
import { BattleBoard, FaceDownVs, NotificationPile, ShieldRow } from "./components/TextScenes";
import { Beat, BeatId, FPS, beat } from "./script";
import { C, F } from "./tokens";

export type SceneProps = {
  landscape: boolean;
  frames: number;
  noFootage: boolean; // text visuals in place of the filmed clips
  cueAt?: number;
  sub?: string; // the explaining line (or the live voiceover caption, when there's a voiceover)
  siteUrl?: string;
};

// The "visual" area: below the text in 9:16, right of it in 16:9. The phone is big on purpose: only its tab bar dips into
// the bottom strip where TikTok/Reels put their caption, and the caption sits on the left, clear of the centered phone.
const VISUAL_916: React.CSSProperties = { position: "absolute", left: 0, right: 0, top: 460, height: 1460, display: "flex", justifyContent: "center", alignItems: "flex-start" };
const VISUAL_169: React.CSSProperties = { position: "absolute", left: 1040, right: 0, top: 0, bottom: 0, display: "flex", justifyContent: "center", alignItems: "center" };
const PHONE_W = { portrait: 580, landscape: 460 };

const Visual: React.FC<{ landscape: boolean; children: React.ReactNode; top?: number }> = ({ landscape, children, top }) => (
  <div style={landscape ? VISUAL_169 : top ? { ...VISUAL_916, top, height: 1920 - top } : VISUAL_916}>{children}</div>
);

// A filmed clip in a rounded 9:16 card (or a labelled placeholder until it's filmed).
const FootageCard: React.FC<{ b: Beat; landscape: boolean; children?: React.ReactNode }> = ({ b, landscape, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 6], [0, 1], { extrapolateRight: "clamp" });
  const h = landscape ? 900 : 960;
  return (
    <div style={{ position: "relative", height: h, aspectRatio: "9 / 16", borderRadius: 40, overflow: "hidden", opacity: o, boxShadow: "0 40px 100px rgba(0,0,0,.6)", border: `2px solid ${C.line}` }}>
      {has("footage/" + b.footage) ? <FootageOrPlaceholder file={b.footage!} shot={b.shot ?? ""} /> : (
        <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(135deg, ${C.s1} 0 24px, #15151B 24px 48px)`, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: 18, padding: 44, textAlign: "center" }}>
          <div style={{ font: `600 22px ${F.body}`, letterSpacing: ".16em", color: C.mut }}>FOOTAGE PLACEHOLDER</div>
          <div style={{ font: `800 40px/1.1 ${F.head}`, color: C.txt, overflowWrap: "anywhere" }}>DROP {b.footage} HERE</div>
          <div style={{ font: `500 26px/1.4 ${F.body}`, color: C.mut }}>{b.shot}</div>
        </div>
      )}
      {children}
    </div>
  );
};

const textStyle = (landscape: boolean) => (landscape ? TEXT_169 : TEXT_916);

// 1. Hook
const Hook: React.FC<SceneProps> = (p) => {
  const b = beat(1);
  return (
    <AbsoluteFill>
      <Backdrop glow="rgba(255,59,48,.12)" />
      <TextBlock landscape={p.landscape} headline={b.headline} sub={p.sub} headlineSize={p.landscape ? 120 : 112} style={textStyle(p.landscape)} />
      <Visual landscape={p.landscape}>
        {p.noFootage ? <div style={{ marginTop: p.landscape ? 0 : 80 }}><NotificationPile width={p.landscape ? 760 : 900} /></div> : <FootageCard b={b} landscape={p.landscape} />}
      </Visual>
    </AbsoluteFill>
  );
};

// 2. The problem
const Problem: React.FC<SceneProps> = (p) => {
  const b = beat(2);
  return (
    <AbsoluteFill>
      <Backdrop />
      <TextBlock landscape={p.landscape} logo headline={b.headline} sub={p.sub ?? b.sub} subDelay={Math.round(1.7 * FPS)} style={textStyle(p.landscape)} />
      <Visual landscape={p.landscape}>
        {p.noFootage ? <FaceDownVs width={p.landscape ? 780 : 900} flipAt={4} /> : <FootageCard b={b} landscape={p.landscape} />}
      </Visual>
    </AbsoluteFill>
  );
};

// 3. Meet Outstudy: red field, the shackle drops shut, the chevron rises, the wordmark and the line fade in.
const Intro: React.FC<SceneProps> = (p) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = beat(3);
  const shut = interpolate(f, [1, 9], [-70, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const chev = spring({ frame: f - 9, fps, config: { damping: 14, stiffness: 160 } });
  const word = interpolate(f, [12, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const s = p.landscape ? 0.72 : 1;
  return (
    <AbsoluteFill style={{ background: C.red, alignItems: "center", justifyContent: "center", paddingBottom: p.landscape ? 0 : 260 }}>
      <AbsoluteFill style={{ background: "radial-gradient(60% 50% at 50% 40%, rgba(255,255,255,.16), transparent 70%)" }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 * s }}>
        <div style={{ filter: "drop-shadow(0 30px 60px rgba(0,0,0,.25))" }}>
          <Icon size={320 * s} shackleY={shut} chevronY={(1 - chev) * 60} chevronOpacity={Math.min(1, chev * 1.5)} field={C.red} />
        </div>
        <div style={{ opacity: word, transform: `translateY(${(1 - word) * 20}px)` }}><Wordmark size={140 * s} color="#fff" /></div>
        <div style={{ font: `800 ${(p.landscape ? 84 : 74) * s}px/1.05 ${F.head}`, letterSpacing: "-0.03em", color: "#fff", textAlign: "center", marginTop: 10 * s }}>
          <Words text={b.headline} delay={18} hotColor={C.bg} stagger={1} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 4 to 11. A feature: chapter, headline, one explaining line, and the demo in the phone.
const Feature: React.FC<SceneProps & { id: BeatId; extra?: React.ReactNode; phoneFrames?: number; after?: React.ReactNode; top?: number; phoneW?: number }> = (p) => {
  const b = beat(p.id);
  const phoneFrames = p.phoneFrames ?? p.frames;
  return (
    <AbsoluteFill>
      <Backdrop color={b.color} />
      <TextBlock landscape={p.landscape} chapter={b.chapter} headline={b.headline} sub={p.sub ?? b.sub} extra={p.extra} style={textStyle(p.landscape)}
        color={b.color === "#F4F4F6" ? C.red : b.color} step={p.id - 4} />
      <Visual landscape={p.landscape} top={p.top}>
        <Sequence durationInFrames={phoneFrames} layout="none"><PhoneScreen file={b.screen!} width={p.landscape ? PHONE_W.landscape : p.phoneW ?? PHONE_W.portrait} cueAt={p.cueAt} color={b.color === "#F4F4F6" ? "#FFFFFF" : b.color} /></Sequence>
        {p.after && <Sequence from={phoneFrames} layout="none">{p.after}</Sequence>}
      </Visual>
    </AbsoluteFill>
  );
};

// 8. Battles: the demo, then (in the 60 s+ cuts) the library clip with the live score, or the score board.
const Battles: React.FC<SceneProps> = (p) => {
  const b = beat(8);
  const phoneFrames = p.frames > 6.5 * FPS ? Math.round(5.4 * FPS) : p.frames;
  const after = p.noFootage ? <BattleBoard width={p.landscape ? 760 : 900} /> : (
    <FootageCard b={b} landscape={p.landscape}>
      <div style={{ position: "absolute", left: 24, right: 24, top: 30 }}><ScoreBar width={p.landscape ? 492 : 503} /></div>
    </FootageCard>
  );
  return <Feature {...p} id={8} phoneFrames={phoneFrames} after={phoneFrames < p.frames ? after : undefined} />;
};

// 9. Ranked: the shields light up under the headline.
const Leagues: React.FC<SceneProps> = (p) => (
  <Feature {...p} id={9} top={640} phoneW={480} extra={<div style={{ marginTop: 10 }}><ShieldRow width={p.landscape ? 760 : 840} delay={24} /></div>} />
);

// 12. Recap: Compete and Plan, side by side.
const Recap: React.FC<SceneProps> = (p) => {
  const f = useCurrentFrame();
  const b = beat(12);
  const cols: [string, string, string, [string, string][]][] = [
    ["Compete", "The reason you open it.", C.red, [["Lock in", "#FF3B30"], ["Quit early = 0", "#FF8A1F"], ["Points = screen time", "#F5C451"], ["Study battles", "#3B8BFF"], ["Ranked", "#34D07F"]]],
    ["Plan", "The reason you keep it.", "#2FD3C7", [["Planner", "#2FD3C7"], ["AI coach", "#A774FF"]]],
  ];

  const k = p.landscape ? 0.9 : 1;
  let n = 0;
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: p.landscape ? 110 : 200, gap: 60 * k }}>
        <div style={{ font: `800 ${p.landscape ? 100 : 96}px/1.02 ${F.head}`, letterSpacing: "-0.035em", color: C.txt, textAlign: "center" }}><Words text={b.headline} delay={2} /></div>
        {p.sub && <div style={{ font: `500 38px/1.3 ${F.body}`, color: "#C9C9D1", textAlign: "center", maxWidth: 860 }}>{p.sub}</div>}
        <div style={{ display: "flex", gap: 36 * k, flexDirection: p.landscape ? "row" : "column", width: p.landscape ? 1500 : 860 }}>
          {cols.map(([name, line, color, items]) => (
            <div key={name} style={{ flex: 1, background: C.s1, border: `2px solid ${C.line}`, borderTop: `5px solid ${color}`, borderRadius: 32 * k, padding: `${34 * k}px ${40 * k}px` }}>
              <div style={{ font: `800 ${54 * k}px ${F.head}`, letterSpacing: "-0.02em", color: C.txt }}>{name}</div>
              <div style={{ font: `500 ${30 * k}px ${F.body}`, color: C.mut, marginBottom: 18 * k }}>{line}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 14 * k }}>
                {items.map(([it, dot]) => {
                  const d = 10 + n++ * 4;
                  const o = interpolate(f, [d, d + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
                  return (
                    <div key={it} style={{ opacity: o, transform: `scale(${0.9 + 0.1 * o})`, display: "flex", alignItems: "center", gap: 12 * k, font: `600 ${32 * k}px ${F.body}`,
                      color: C.txt, background: C.s2, border: `2px solid ${C.line}`, borderRadius: 16 * k, padding: `${12 * k}px ${20 * k}px` }}>
                      <span style={{ width: 14 * k, height: 14 * k, borderRadius: 99, background: dot, display: "inline-block" }} />{it}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const End: React.FC<SceneProps> = (p) => <EndCard landscape={p.landscape} siteUrl={p.siteUrl} />;

// Points in one glance: what you earn, what you spend it on.
const PointsRule: React.FC<{ landscape: boolean }> = ({ landscape }) => {
  const f = useCurrentFrame();
  const pill = (d: number, label: string, value: string, color: string) => {
    const o = interpolate(f, [d, d + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <div style={{ opacity: o, transform: `translateY(${(1 - o) * 10}px)`, display: "flex", alignItems: "center", gap: 14, background: C.s1, border: `2px solid ${C.line}`,
        borderRadius: 18, padding: "12px 18px", font: `600 ${landscape ? 30 : 30}px ${F.body}`, color: C.txt }}>
        <span style={{ color: C.mut }}>{label}</span><span style={{ color }}>{value}</span>
      </div>
    );
  };
  return (
    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 4 }}>
      {pill(18, "Study 50 min", "+50", C.green)}
      {pill(30, "15 min TikTok", "−60", C.gold)}
    </div>
  );
};

export const SCENES: Record<BeatId, React.FC<SceneProps>> = {
  1: Hook, 2: Problem, 3: Intro,
  4: (p) => <Feature {...p} id={4} />, 5: (p) => <Feature {...p} id={5} />, 6: (p) => <Feature {...p} id={6} />,
  7: (p) => <Feature {...p} id={7} top={560} phoneW={520} extra={<PointsRule landscape={p.landscape} />} />,
  8: Battles, 9: Leagues,
  10: (p) => <Feature {...p} id={10} />, 11: (p) => <Feature {...p} id={11} />,
  12: Recap, 13: End,
};
