import React from "react";
import { C } from "./tokens";
import { easeOut, ramp } from "./anim";

export type Click = { t: number; x: number; y: number };

// Cursor rule (Fixed Template v2.3 #9): it exists and moves ONLY around a click. Park point is empty
// space (the gap between the match-report panel and the tailored-copy rail). Tip lands in a button's empty padding.
// FIX 2026-12-03 (QC Defect 5, Gemini 1): PARK was (880,1020) with a 40x44 cursor, so the cursor body
// (880-920, 1020-1064) overlapped the Tailored copy v2 card's title bar (rail starts y=1040) and sat
// 10px from its right border. Cursor is now 32x35 and PARK is (860,1002): the parked cursor spans
// (860-892, 1002-1037), entirely inside the empty panel/rail gap (y=1000-1040, x=150-930).
const PARK = { x: 860, y: 1002 };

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
