import React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "../tokens";

// Near-black with the faint 56px grid fading out, under a soft red glow (the website hero look).
export const Backdrop: React.FC<{ glow?: string; scale?: number; color?: string }> = ({ color, glow = color ? color + "30" : "rgba(255,59,48,.22)", scale = 2 }) => (
  <AbsoluteFill style={{ background: C.bg }}>
    <AbsoluteFill style={{ background: `radial-gradient(55% 45% at 70% 40%, ${glow}, transparent 70%), radial-gradient(45% 40% at 0% 100%, rgba(59,139,255,.10), transparent 70%)` }} />
    <AbsoluteFill style={{ backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
      backgroundSize: `${56 * scale}px ${56 * scale}px`, opacity: 0.3,
      WebkitMaskImage: "radial-gradient(70% 60% at 50% 40%, #000, transparent)", maskImage: "radial-gradient(70% 60% at 50% 40%, #000, transparent)" }} />
  </AbsoluteFill>
);
