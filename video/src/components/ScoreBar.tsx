import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, F } from "../tokens";

// You (red) vs rival (blue) split bar, like the battle card. Sample data only.
export const ScoreBar: React.FC<{ width: number; you?: string; rival?: string; share?: number }> = ({ width, you = "6h 10m", rival = "5h 40m", share = 0.52 }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 20], [0.5, share], { extrapolateRight: "clamp" });
  const u = width / 900;
  return (
    <div style={{ width, background: C.s1, border: `${2 * u}px solid ${C.line}`, borderRadius: 32 * u, padding: 32 * u, fontFamily: F.body }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div><div style={{ color: C.mut, font: `600 ${24 * u}px ${F.body}`, letterSpacing: ".1em" }}>■ YOU</div><div style={{ font: `800 ${64 * u}px ${F.head}`, color: C.txt, fontVariantNumeric: "tabular-nums" }}>{you}</div></div>
        <div style={{ color: C.mut, font: `700 ${26 * u}px ${F.body}`, paddingBottom: 14 * u }}>VS</div>
        <div style={{ textAlign: "right" }}><div style={{ color: C.mut, font: `600 ${24 * u}px ${F.body}`, letterSpacing: ".1em" }}>MARK ■</div><div style={{ font: `800 ${64 * u}px ${F.head}`, color: C.txt, fontVariantNumeric: "tabular-nums" }}>{rival}</div></div>
      </div>
      <div style={{ display: "flex", gap: 4 * u, height: 14 * u, marginTop: 18 * u, borderRadius: 8 * u, overflow: "hidden" }}>
        <div style={{ width: `${s * 100}%`, background: C.red }} /><div style={{ flex: 1, background: C.blue }} />
      </div>
    </div>
  );
};
