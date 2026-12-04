import React from "react";
import { C } from "./tokens";
import { easeOut, ramp } from "./anim";

export type Click = { t: number; x: number; y: number };

// Cursor rule (Fixed Template v2.3 #9): it exists and moves ONLY around a click. Park point is empty
// space: the pine strip BELOW the sheet (sheet ends y=1380, subtitle band 1400-1500 is burned by
// ffmpeg on top), so the parked cursor spans x 880..898, y 1750..1777, clear of every word and of
// the subtitle band. Tip lands in a button's empty padding.
// FIX LOOP #1 (2026-12-04, qc_phone_sim TOLAK): PARK was (16,1000) - the panel's left padding -
// so the cursor transit to/from every click (all tips at x 785..905) crossed the 20:9 phone crop
// band x=10..148 and was flagged at t=10.5 (37 px) and t=28.5 (39 px). S35 precedent: PARK must
// sit INSIDE the safe zone x=150..930 (S35 parks at (860,1002) after its own QC Defect 5).
// The new park keeps every transit inside x 785..905: the subtitle words never extend past
// x~680, so the transit crossing y=1400-1500 stays clear of them. The cursor is invisible
// except around a click (it interpolates from the park point, clicks, then returns); the park
// point is the interpolation start/end, never a resting visible cursor.
const PARK = { x: 880, y: 1750 };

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
