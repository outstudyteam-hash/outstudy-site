import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SITE_URL } from "../config";
import { C, F } from "../tokens";
import { Backdrop } from "./Backdrop";
import { Icon, Wordmark } from "./Logo";

export const EndCard: React.FC<{ siteUrl?: string; landscape?: boolean }> = ({ siteUrl = SITE_URL, landscape }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: f, fps, config: { damping: 200 } });
  const o = (d: number) => interpolate(f, [d, d + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const k = landscape ? 0.72 : 1;
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: landscape ? 160 : 560, gap: 40 * k }}>
        <div style={{ transform: `scale(${0.85 + 0.15 * pop})`, opacity: pop, display: "flex", alignItems: "center", gap: 34 * k }}>
          <Icon size={170 * k} /><Wordmark size={120 * k} />
        </div>
        <div style={{ opacity: o(8), background: C.red, color: "#fff", font: `700 ${56 * k}px ${F.body}`, padding: `${30 * k}px ${64 * k}px`, borderRadius: 24 * k,
          boxShadow: "0 20px 60px rgba(255,59,48,.35)", letterSpacing: "-0.01em" }}>Get early access</div>
        <div style={{ opacity: o(14), font: `600 ${44 * k}px ${F.body}`, color: C.txt }}>{siteUrl || (landscape ? "Link below" : "Link in bio")}</div>
        <div style={{ opacity: o(17), font: `600 ${36 * k}px ${F.body}`, color: C.txt }}>
          Free to play · <span style={{ color: C.gold }}>Pro $2.99/month</span> <span style={{ color: C.mut, fontSize: 28 * k }}>(planned)</span>
        </div>
        <div style={{ opacity: o(22), display: "flex", alignItems: "center", gap: 14, font: `600 ${30 * k}px ${F.body}`, color: C.mut,
          border: `2px solid ${C.line}`, borderRadius: 999, padding: `${10 * k}px ${26 * k}px`, background: C.s1 }}>
          <span style={{ width: 14 * k, height: 14 * k, borderRadius: 99, background: C.green, display: "inline-block" }} />Not out yet · iPhone and Android
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
