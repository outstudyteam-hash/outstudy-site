import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { HIGHLIGHT } from "../script";
import { C, F } from "../tokens";
import { Lockup } from "./Logo";

const ease = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const, easing: Easing.out(Easing.cubic) };
const hot = (w: string) => HIGHLIGHT.includes(w.toLowerCase().replace(/[^a-z]/g, ""));

// Headline words rise in one after another.
export const Words: React.FC<{ text: string; delay?: number; hotColor?: string; stagger?: number }> = ({ text, delay = 0, hotColor = C.red, stagger = 2 }) => {
  const f = useCurrentFrame();
  return (
    <>
      {text.split(" ").map((w, i) => {
        const k = interpolate(f, [delay + i * stagger, delay + i * stagger + 7], [0, 1], ease);
        return (
          <React.Fragment key={i}>
            {i > 0 && " "}
            <span style={{ display: "inline-block", opacity: k, transform: `translateY(${(1 - k) * 22}px)`, color: hot(w) ? hotColor : undefined }}>{w}</span>
          </React.Fragment>
        );
      })}
    </>
  );
};

// The text of a scene: chapter label (or the logo), headline, one explaining line.
// It lives in its own area of the frame and never sits on top of the phone.
export const TextBlock: React.FC<{
  landscape: boolean; chapter?: string; logo?: boolean; headline: string; sub?: string; subDelay?: number; extra?: React.ReactNode; align?: "left" | "center";
  style?: React.CSSProperties; headlineSize?: number; color?: string; step?: number;
}> = ({ landscape, chapter, logo, headline, sub, subDelay = 12, extra, align = "left", style, headlineSize, color = C.red, step }) => {
  const f = useCurrentFrame();
  const c = interpolate(f, [0, 8], [0, 1], ease);
  const s = interpolate(f, [subDelay, subDelay + 10], [0, 1], ease);
  const hs = headlineSize ?? (landscape ? 96 : 88);
  return (
    <div style={{ position: "absolute", display: "flex", flexDirection: "column", gap: landscape ? 22 : 20, textAlign: align, alignItems: align === "center" ? "center" : "flex-start", ...style }}>
      {logo && <div style={{ opacity: c }}><Lockup icon={landscape ? 54 : 58} text={landscape ? 40 : 42} /></div>}
      {step !== undefined && <Rail step={step} landscape={landscape} />}
      {chapter && (
        <div style={{ opacity: c, transform: `translateX(${(1 - c) * -20}px)`, font: `700 ${landscape ? 28 : 30}px ${F.body}`, letterSpacing: ".16em", textTransform: "uppercase", color }}>
          {chapter}
        </div>
      )}
      <div style={{ font: `800 ${hs}px/1.02 ${F.head}`, letterSpacing: "-0.035em", color: C.txt, textWrap: "balance" }}>
        <Words text={headline} delay={3} hotColor={color} />
      </div>
      {sub && (
        <div style={{ opacity: s, transform: `translateY(${(1 - s) * 12}px)`, font: `500 ${landscape ? 38 : 38}px/1.3 ${F.body}`, color: "#C9C9D1", maxWidth: landscape ? 760 : 900, textWrap: "pretty" }}>
          {sub}
        </div>
      )}
      {extra}
    </div>
  );
};

// Where the text sits. 9:16: the top of the frame, clear of the right-hand 140px TikTok/Reels buttons.
// 16:9: the left column, with the phone on the right.
export const TEXT_916: React.CSSProperties = { left: 70, right: 170, top: 120 };
export const TEXT_169: React.CSSProperties = { left: 130, width: 860, top: 0, bottom: 0, justifyContent: "center" };

// Seven features, seven segments: the current one lights up in its colour, the ones already shown stay lit softly.
export const RAIL_COLORS = ["#FF3B30", "#FF8A1F", "#F5C451", "#3B8BFF", "#34D07F", "#2FD3C7", "#A774FF"];
export const Rail: React.FC<{ step: number; landscape: boolean }> = ({ step, landscape }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [2, 12], [0, 1], ease);
  const w = landscape ? 54 : 60;
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 4 }}>
      {RAIL_COLORS.map((c, i) => {
        const n = i + 1;
        const on = n === step;
        return <div key={c} style={{ width: on ? w * (0.6 + 0.4 * k) : w * 0.6, height: 8, borderRadius: 9, background: n < step ? c + "88" : on ? c : "#2A2A33" }} />;
      })}
    </div>
  );
};
