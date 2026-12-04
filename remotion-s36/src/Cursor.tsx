import React from "react";
import { C } from "./tokens";
import { easeOut, ramp } from "./anim";

export type Click = { t: number; x: number; y: number };

// Cursor rule (Fixed Template v2.3 #9): it exists and moves ONLY around a click. Park point is empty
// space: the oxide gap between the headline text (ends y~809) and the CV panel (starts y=920).
// FIX LOOP #2 (2026-12-04): panels reordered, so PARK moved from the old inter-panel gap (860,925)
// to the new gap below the headline. PARK (860,855): the 32x35 cursor spans (860-892, 855-890),
// entirely inside the empty gap (headline text ends ~809 for every headline; CV panel starts 920).
const PARK = { x: 860, y: 855 };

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
