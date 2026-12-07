import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { markInBeat, screenTrim, tapsInBeat } from "../assets";
import { SCREENS } from "../script";
import { C, F } from "../tokens";
import { PhoneFrame, ScreenClip } from "./PhoneFrame";

// Camera inside the phone screen: moves to the part that matters, per SCREENS in script.ts.
const useScreenCamera = (file: string, cueAt?: number) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  let s = 1, fx = 0.5, fy = 0.5;
  for (const z of SCREENS[file]?.zooms ?? []) {
    const at = z.mark ? markInBeat(file, z.mark, cueAt) : z.at;
    if (at === undefined) continue;
    const start = at + (z.dt ?? 0);
    const k = interpolate(t, [start, start + (z.ramp ?? 0.45)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
    s += (1 + (z.scale - 1) * 0.15 - s) * k; fx += (z.fx - fx) * k; fy += (z.fy - fy) * k;
  }
  return { s, fx, fy };
};

// A finger tap: a soft white ring that grows and fades where the demo was tapped.
const Taps: React.FC<{ file: string; cueAt?: number; size: number; color: string }> = ({ file, cueAt, size, color }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  return (
    <>
      {tapsInBeat(file, cueAt).filter((p) => t >= p.t - 0.15 && t <= p.t + 0.6).map((p, i) => {
        const k = interpolate(t, [p.t - 0.15, p.t + 0.6], [0, 1]);
        const r = size * (0.5 + k * 0.9);
        return (
          <div key={i} style={{ position: "absolute", left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: r, height: r, marginLeft: -r / 2, marginTop: -r / 2,
            borderRadius: 999, background: `rgba(255,255,255,${0.3 * (1 - k)})`, border: `${size * 0.06}px solid ${color}`, opacity: 1 - k,
            boxShadow: `0 0 ${size * 0.4}px ${color}` }} />
        );
      })}
    </>
  );
};

// The phone with a demo clip, camera moves, taps, and the "Prototype · sample data" label pinned on top.
export const PhoneScreen: React.FC<{ file: string; width: number; cueAt?: number; enter?: boolean; color?: string }> = ({ file, width, cueAt, enter = true, color = C.red }) => {
  const f = useCurrentFrame();
  const cam = useScreenCamera(file, cueAt);
  const rise = enter ? interpolate(f, [0, 10], [60, 0], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }) : 0;
  const o = enter ? interpolate(f, [0, 6], [0, 1], { extrapolateRight: "clamp" }) : 1;
  return (
    <div style={{ position: "relative", transform: `translateY(${rise}px)`, opacity: o }}>
      <div style={{ position: "absolute", inset: "-8% -30%", background: `radial-gradient(50% 50% at 50% 50%, ${color}40, transparent 70%)`, filter: "blur(20px)" }} />
      <PhoneFrame width={width}>
        <div style={{ position: "absolute", inset: 0, transform: `scale(${cam.s})`, transformOrigin: `${cam.fx * 100}% ${cam.fy * 100}%` }}>
          <ScreenClip file={file} trim={screenTrim(file, cueAt)} />
          <Taps file={file} cueAt={cueAt} size={width * 0.16} color={color} />
        </div>
        <ProtoLabel width={width} />
      </PhoneFrame>
    </div>
  );
};

export const ProtoLabel: React.FC<{ width: number }> = ({ width }) => (
  <div style={{ position: "absolute", top: width * 0.03, left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap",
    font: `600 ${width * 0.028}px ${F.body}`, letterSpacing: ".08em", textTransform: "uppercase", color: C.mut,
    background: "rgba(18,18,23,.94)", border: `${Math.max(1, width * 0.003)}px solid ${C.line}`, borderRadius: width * 0.016, padding: `${width * 0.006}px ${width * 0.02}px` }}>
    Prototype · sample data
  </div>
);
