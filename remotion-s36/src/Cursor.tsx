import React from "react";
import { C } from "./tokens";
import { easeOut, ramp } from "./anim";

export type Click = { t: number; x: number; y: number };

// Cursor rule (Fixed Template v2.3 #9): it exists and moves ONLY around a click. Park point is empty
// space: the gap between the upper CV panel (ends y=920) and the lower Teal panel (starts y=980).
// PARK (860,925): the 32x35 cursor spans (860-892, 925-960), entirely inside the empty gap.
const PARK = { x: 860, y: 925 };

export const Cursor: React.FC<{ t: number; clicks: Click[] }> = ({ t, clicks }) => {
  for (const c of clicks) {
    const a0 = c.t - 0.35, d0 = c.t + 0.12, d1 = c.t + 0.45;
    if (t < a0 || t > d1) continue;
    const p = t < c.t ? easeOut(ramp(t, a0, c.t - a0)) : t < d0 ? 1 : 1 - easeOut(ramp(t, d0, d1 - d0));
    const x = PARK.x + (c.x - PARK.x) * p;
    const y = PARK.y + (c.y - PARK.y) * p;
    return (
      <svg width={32} height={35} viewBox="0 0 40 44" style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
        <path d="M0 0 L0 28 L7 21 L12 33 L17 31 L12 19 L22 19 Z" fill={C.ink} stroke={C.bg} strokeWidth={2} strokeLinejoin="round" />
      </svg>
    );
  }
  return null;
};
