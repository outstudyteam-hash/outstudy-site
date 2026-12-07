import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile } from "remotion";
import { has } from "../assets";
import { C, F } from "../tokens";

// Your filmed clips live in public/footage. A missing file shows a labelled placeholder, never a crash.
export const FootageOrPlaceholder: React.FC<{ file: string; shot: string; landscape?: boolean }> = ({ file, shot, landscape }) => {
  const rel = "footage/" + file;
  if (has(rel)) {
    const v = <OffthreadVideo src={staticFile(rel)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />;
    if (!landscape) return <AbsoluteFill>{v}</AbsoluteFill>;
    // 16:9: vertical clip centered, blurred copy behind
    return (
      <AbsoluteFill style={{ background: C.bg }}>
        <AbsoluteFill style={{ filter: "blur(40px) brightness(.45)", transform: "scale(1.15)" }}>{v}</AbsoluteFill>
        <AbsoluteFill style={{ alignItems: "center" }}>
          <div style={{ height: "100%", aspectRatio: "9 / 16" }}>
            <OffthreadVideo src={staticFile(rel)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: `repeating-linear-gradient(135deg, ${C.s1} 0 28px, #15151B 28px 56px)`, alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: landscape ? "34%" : "80%", aspectRatio: landscape ? "9 / 16" : undefined, height: landscape ? undefined : "62%",
        border: `4px dashed #3A3A45`, borderRadius: 32, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        gap: 24, padding: 40, textAlign: "center", marginTop: landscape ? 0 : -260 }}>
        <div style={{ font: `600 ${landscape ? 22 : 30}px ${F.body}`, letterSpacing: "0.16em", color: C.mut, textTransform: "uppercase" }}>Footage placeholder</div>
        <div style={{ font: `800 ${landscape ? 34 : 54}px/1.1 ${F.head}`, color: C.txt, letterSpacing: "-0.02em" }}>DROP {file} HERE</div>
        <div style={{ font: `500 ${landscape ? 20 : 30}px/1.4 ${F.body}`, color: C.mut, maxWidth: 760 }}>{shot}</div>
        <div style={{ font: `500 ${landscape ? 18 : 26}px ${F.body}`, color: "#6C6C78" }}>video/public/footage/{file}</div>
      </div>
    </AbsoluteFill>
  );
};
