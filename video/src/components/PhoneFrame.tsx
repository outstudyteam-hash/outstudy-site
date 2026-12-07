import React from "react";
import { Freeze, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { duration, has } from "../assets";
import { C, F } from "../tokens";

// A phone bezel around a recorded demo clip (the clip already shows "Prototype · sample data").
// The clip holds its last frame if the beat runs longer than the recording.
export const ScreenClip: React.FC<{ file: string; trim: number }> = ({ file, trim }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rel = "screens/" + file;
  if (!has(rel)) {
    return (
      <div style={{ width: "100%", height: "100%", background: C.s1, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
        color: C.mut, font: `600 34px/1.3 ${F.body}`, padding: 40 }}>
        Missing screens/{file}<br />Run npm run record
      </div>
    );
  }
  const avail = Math.max(1, Math.floor((duration(rel) - trim) * fps) - 2);
  return (
    <Freeze frame={avail - 1} active={f >= avail}>
      <OffthreadVideo src={staticFile(rel)} muted trimBefore={Math.round(trim * fps)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </Freeze>
  );
};

export const PhoneFrame: React.FC<{ width: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ width, children, style }) => {
  const pad = width * 0.032;
  return (
    <div style={{ width, aspectRatio: "430 / 932", padding: pad, borderRadius: width * 0.14, background: "#050507",
      boxShadow: `0 60px 140px rgba(0,0,0,.7), 0 0 0 ${Math.max(2, width * 0.004)}px #2E2E38, 0 0 200px rgba(255,59,48,.16)`, boxSizing: "content-box", ...style }}>
      <div style={{ width: "100%", height: "100%", borderRadius: width * 0.115, overflow: "hidden", background: C.s1, position: "relative" }}>{children}</div>
    </div>
  );
};
