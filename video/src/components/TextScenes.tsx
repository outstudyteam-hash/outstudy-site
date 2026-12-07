import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../tokens";
import { ScoreBar } from "./ScoreBar";

// Visuals that stand in for the filmed clips, so the video works before anything is filmed.
// Each one fills the "visual" area of a scene (below the text in 9:16, right of it in 16:9). No people, no invented numbers.

const ease = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const, easing: Easing.out(Easing.cubic) };

// The phone keeps buzzing: notifications pile up and shake.
const NOTES: [string, string, string][] = [
  ["Group chat", "14 new messages", "#34D07F"],
  ["TikTok", "New videos from accounts you follow", "#F4F4F6"],
  ["Instagram", "Someone added to their story", "#E1306C"],
  ["Snapchat", "You have new Snaps", "#F5C451"],
  ["YouTube", "Recommended for you", "#FF3B30"],
];
// App-style icons in each app's brand colors: simple generic glyphs (note, camera, bubble, play), not the apps' actual logos.
const AppIcon: React.FC<{ app: string; size: number }> = ({ app, size }) => {
  const tile = (bg: string, glyph: React.ReactNode) => (
    <div style={{ width: size, height: size, borderRadius: size * 0.24, background: bg, display: "grid", placeItems: "center", flex: "none",
      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)" }}>
      <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62}>{glyph}</svg>
    </div>
  );
  const note = (c: string, dx: number, dy: number) => (
    <path transform={`translate(${dx} ${dy})`} fill={c} d="M13 3h3c.3 2 1.8 3.4 4 3.6v3c-1.5 0-2.9-.5-4-1.3V15a5 5 0 1 1-5-5v3.1a2 2 0 1 0 2 1.9z" />
  );
  switch (app) {
    case "Group chat":
      return tile("linear-gradient(180deg,#5BE06F,#25B83E)", <path fill="#fff" d="M12 3C6.5 3 2 6.8 2 11.4c0 2.5 1.3 4.7 3.4 6.2L4.6 21l4-2.1c1.1.3 2.2.5 3.4.5 5.5 0 10-3.8 10-8.4S17.5 3 12 3z" />);
    case "TikTok":
      return tile("#000", <>{note("#25F4EE", -0.9, -0.6)}{note("#FE2C55", 0.9, 0.6)}{note("#fff", 0, 0)}</>);
    case "Instagram":
      return tile("radial-gradient(circle at 30% 107%,#fdf497 0%,#fd5949 45%,#d6249f 60%,#285AEB 90%)",
        <g fill="none" stroke="#fff" strokeWidth={2.2}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="0.6" fill="#fff" /></g>);
    case "Snapchat":
      return tile("#FFFC00", <path fill="#fff" stroke="#111" strokeWidth={1.6} strokeLinejoin="round" d="M12 4C7 4 3 7.2 3 11.2c0 2.3 1.3 4.3 3.4 5.6L5.8 20l3.7-1.9c.8.2 1.6.3 2.5.3 5 0 9-3.2 9-7.2S17 4 12 4z" />);
    case "YouTube":
      return tile("#FF0000", <path fill="#fff" d="M8.5 5.5v13l10.5-6.5z" />);
    default:
      return tile("#24242C", <circle cx="12" cy="12" r="6" fill="#888" />);
  }
};

export const NotificationPile: React.FC<{ width: number }> = ({ width }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = width / 900;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 * k, width }}>
      {NOTES.map((n, i) => {
        const d = i * 8;
        const s = spring({ frame: f - d, fps, config: { damping: 18, stiffness: 180 } });
        const shake = f >= d ? Math.sin((f - d) * 2.6) * 7 * Math.max(0, 1 - (f - d) / 8) : 0;
        return (
          <div key={n[0]} style={{ opacity: s, transform: `translateY(${(1 - s) * -40}px) translateX(${shake}px)`,
            display: "flex", alignItems: "center", gap: 22 * k, background: "rgba(26,26,33,.95)", border: `2px solid ${C.line}`, borderRadius: 28 * k,
            padding: `${24 * k}px ${28 * k}px`, boxShadow: "0 20px 50px rgba(0,0,0,.4)" }}>
            <AppIcon app={n[0]} size={68 * k} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", font: `700 ${32 * k}px ${F.body}`, color: C.txt }}>
                <span>{n[0]}</span><span style={{ font: `500 ${24 * k}px ${F.body}`, color: C.mut }}>now</span>
              </div>
              <div style={{ font: `500 ${28 * k}px ${F.body}`, color: C.mut, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n[1]}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// The phone flips face down, then it's you vs your friend.
export const FaceDownVs: React.FC<{ width: number; flipAt?: number }> = ({ width, flipAt = 0 }) => {
  const f = useCurrentFrame();
  const flip = interpolate(f, [flipAt, flipAt + 14], [0, 180], ease);
  const vs = interpolate(f, [flipAt + 40, flipAt + 52], [0, 1], ease);
  const k = width / 900;
  return (
    <div style={{ position: "relative", width, height: 700 * k, display: "grid", placeItems: "center" }}>
      <div style={{ position: "absolute", width: 300 * k, height: 600 * k, perspective: 1600, opacity: 1 - vs, transform: `scale(${1 - vs * 0.3})` }}>
        <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `rotateY(${flip}deg)` }}>
          <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", borderRadius: 48 * k, background: "#16161C", border: `6px solid #2E2E38`,
            display: "flex", flexDirection: "column", gap: 14 * k, padding: 26 * k, paddingTop: 70 * k }}>
            {[0, 1, 2, 3].map((i) => <div key={i} style={{ height: 70 * k, borderRadius: 18 * k, background: "#24242C" }} />)}
          </div>
          <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateY(180deg)", borderRadius: 48 * k, background: "#0E0E12",
            border: `6px solid #2E2E38`, display: "grid", placeItems: "center" }}>
            <div style={{ width: 70 * k, height: 70 * k, borderRadius: 99, border: `6px solid #2E2E38` }} />
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", display: "flex", alignItems: "center", gap: 50 * k, opacity: vs, transform: `scale(${0.9 + vs * 0.1})` }}>
        <Side name="You" color={C.red} k={k} />
        <div style={{ font: `800 ${70 * k}px ${F.head}`, color: C.mut }}>VS</div>
        <Side name="Your friend" color={C.blue} k={k} />
      </div>
    </div>
  );
};
const Side: React.FC<{ name: string; color: string; k: number }> = ({ name, color, k }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 * k }}>
    <div style={{ width: 230 * k, height: 230 * k, borderRadius: 999, background: `radial-gradient(circle at 50% 35%, ${color}, ${color}55)`, border: `6px solid ${color}`,
      boxShadow: `0 0 120px ${color}55` }} />
    <div style={{ font: `800 ${50 * k}px ${F.head}`, color: C.txt, letterSpacing: "-0.02em" }}>{name}</div>
  </div>
);

// The live battle score with the battle lengths ticking through.
export const BattleBoard: React.FC<{ width: number }> = ({ width }) => {
  const f = useCurrentFrame();
  const lens = ["1d", "3d", "7d", "14d", "30d"];
  const on = Math.min(lens.length - 1, Math.floor(interpolate(f, [6, 50], [0, lens.length - 1], ease)));
  const k = width / 900;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 * k, width }}>
      <div style={{ font: `600 ${28 * k}px ${F.body}`, color: C.red, letterSpacing: ".16em" }}>LIVE STUDY BATTLE · SAMPLE DATA</div>
      <ScoreBar width={width} />
      <div style={{ display: "flex", gap: 18 * k }}>
        {lens.map((l, i) => (
          <div key={l} style={{ font: `700 ${40 * k}px ${F.body}`, padding: `${18 * k}px ${30 * k}px`, borderRadius: 18 * k,
            background: i === on ? "#fff" : "transparent", color: i === on ? C.bg : "#D6D6DD", border: `3px solid ${i === on ? "#fff" : C.line}` }}>{l}</div>
        ))}
      </div>
    </div>
  );
};

// Rank shields light up one by one, Wood to Diamond.
const RANKS: [string, string, string][] = [
  ["Wood", "#8A6A4F", "#5E4632"], ["Bronze", "#C98B5A", "#8F5C35"], ["Silver", "#C3CAD3", "#8C96A3"], ["Gold", "#E8C15A", "#B08D2E"],
  ["Platinum", "#9ED9D3", "#5BA39C"], ["Emerald", "#4CC98A", "#2A8A5A"], ["Diamond", "#9CC2FF", "#3B8BFF"],
];
export const Shield: React.FC<{ a: string; b: string; size: number }> = ({ a, b, size }) => (
  <svg width={size} height={size} viewBox="0 0 64 64">
    <path d="M32 4l24 10v18c0 14-10 24-24 28C18 56 8 46 8 32V14z" fill={a} />
    <path d="M32 11l18 8v13c0 11-8 19-18 22-10-3-18-11-18-22V19z" fill={b} />
    <path d="M23 35l9-9 9 9" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const ShieldRow: React.FC<{ width: number; delay?: number }> = ({ width, delay = 10 }) => {
  const f = useCurrentFrame();
  const size = Math.min(96, width / 8.6);
  return (
    <div style={{ display: "flex", justifyContent: "space-between", width }}>
      {RANKS.map((r, i) => {
        const o = interpolate(f, [delay + i * 7, delay + 6 + i * 7], [0.12, 1], ease);
        return (
          <div key={r[0]} style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity: o, transform: `scale(${0.85 + 0.15 * o})` }}>
            <Shield a={r[1]} b={r[2]} size={size} />
            <div style={{ font: `700 ${size * 0.24}px ${F.head}`, color: "#fff", marginTop: 4 }}>{r[0]}</div>
          </div>
        );
      })}
    </div>
  );
};
