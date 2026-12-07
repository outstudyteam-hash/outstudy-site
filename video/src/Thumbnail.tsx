import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { has } from "./assets";
import { Backdrop } from "./components/Backdrop";
import { Icon, Lockup } from "./components/Logo";
import { C, F } from "./tokens";

// 1280x720. Left: footage/thumbnail.jpg if you add one (any photo; it doesn't need a face), otherwise the big icon on a red glow.
export const Thumbnail: React.FC<{ noFootage?: boolean }> = ({ noFootage = false }) => {
  const face = !noFootage && has("footage/thumbnail.jpg") ? (
    <Img src={staticFile("footage/thumbnail.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
  ) : (
    <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", background: "radial-gradient(60% 60% at 50% 50%, rgba(255,59,48,.35), transparent 70%)" }}>
      <div style={{ filter: "drop-shadow(0 30px 60px rgba(255,59,48,.35))" }}><Icon size={300} /></div>
    </div>
  );
  return (
    <AbsoluteFill>
      <Backdrop scale={0.8} glow="rgba(255,59,48,.3)" />
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 540, overflow: "hidden" }}>
        {face}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, transparent 60%, #0A0A0D)" }} />
      </div>
      <div style={{ position: "absolute", left: 540, top: 0, bottom: 0, width: 10, background: C.red }} />
      <div style={{ position: "absolute", left: 600, right: 50, top: 70, bottom: 60, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <Lockup icon={64} text={44} />
        <div style={{ font: `800 104px/0.98 ${F.head}`, letterSpacing: "-0.04em", color: C.txt }}>
          Beat your <span style={{ color: C.red }}>mates</span> at studying
        </div>
        <div style={{ font: `600 26px ${F.body}`, color: C.mut }}>Battles · Leagues · AI coach</div>
      </div>
    </AbsoluteFill>
  );
};
