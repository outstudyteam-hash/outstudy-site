import React from "react";
import { C, F } from "../tokens";

// The icon, drawn in parts so the logo scene can animate the shackle and chevron.
export const Icon: React.FC<{ size: number; shackleY?: number; chevronY?: number; chevronOpacity?: number; field?: string }> = ({
  size, shackleY = 0, chevronY = 0, chevronOpacity = 1, field = C.red,
}) => (
  <svg width={size} height={size} viewBox="0 0 512 512">
    <rect width="512" height="512" rx="114" fill={field} />
    <path d="M184 250 V178 a72 72 0 0 1 144 0 V250" fill="none" stroke="#fff" strokeWidth="46" strokeLinecap="round" transform={`translate(0 ${shackleY})`} />
    <circle cx="256" cy="318" r="124" fill="#fff" />
    <path d="M198 348 L256 290 L314 348" fill="none" stroke={C.red} strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" transform={`translate(0 ${chevronY})`} opacity={chevronOpacity} />
  </svg>
);

export const Wordmark: React.FC<{ size: number; color?: string }> = ({ size, color = C.txt }) => (
  <span style={{ font: `700 ${size}px ${F.head}`, letterSpacing: "-0.03em", color }}>outstudy</span>
);

export const Lockup: React.FC<{ icon: number; text: number; gap?: number }> = ({ icon, text, gap = 0.3 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: icon * gap }}>
    <Icon size={icon} />
    <Wordmark size={text} />
  </div>
);
