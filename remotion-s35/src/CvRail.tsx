import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { ramp } from "./anim";

// The tailored-copy rail: the master CV (source, static) next to the tailored copy (gains the 7 terms
// your experience supports, one by one, in sync with the green checks in the Scanner).
// Terms are the VERIFIED overlap (missing in baseline, matched in rescan, 2026-12-03).
// The 3 baseline-matched terms (PowerPoint, Filing, Excel) are already in the master CV.
// Administrative systems is NOT added (rescan status UNKNOWN) - never claimed either way.
const ADD_TERMS = [
  "Greets visitors",
  "Inventory management",
  "Maintaining Records",
  "Managing calendars",
  "Microsoft Office",
  "Expense Reports",
  "Reconciliation",
];
const MATCHED = ["PowerPoint", "Filing", "Excel"];

const Check: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" style={{ flex: "none" }}>
    <circle cx={14} cy={14} r={14} fill={C.success} />
    <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Card: React.FC<{ x: number; title: string; children: React.ReactNode }> = ({ x, title, children }) => (
  <div style={{ position: "absolute", left: x, top: 0, width: L.railCardW, height: L.rail.h, background: C.surface, borderRadius: 28,
    border: "1px solid rgba(30,42,38,0.12)", overflow: "hidden" }}>
    {/* FIX 2026-12-03 (QC phone sim): boxShadow removed - same 12px-blur bleed as the Scanner
        panel (see Scanner.tsx); the rail cards sit on the same blue ground, so the shadow could
        escape the x=150-930 safe zone the same way. 0.10 alpha, visually negligible. */}
    <div style={{ position: "absolute", left: 0, top: 0, width: L.railCardW, height: L.titleBar, background: C.lineSoft, display: "flex", alignItems: "center",
      paddingLeft: 20, fontFamily: FONT_U, fontWeight: 500, fontSize: 30, color: C.inkDim }}>
      {title}
    </div>
    <div style={{ position: "absolute", left: 0, top: L.titleBar, width: L.railCardW, height: L.rail.h - L.titleBar }}>
      {children}
    </div>
  </div>
);

export const CvRail: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const placeholder = 1 - ramp(t, A.add_start, 0.2);
  return (
    <div style={{ position: "absolute", left: L.rail.x, top: L.rail.y, width: L.rail.w, height: L.rail.h }}>
      {/* Master CV - the source. One file, all experience. Static from frame 0. */}
      <Card x={0} title="Master CV">
        <div style={{ position: "absolute", left: 20, top: 12, fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink }}>Alex Morgan</div>
        <div style={{ position: "absolute", left: 20, top: 52, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.muted }}>Administrative Assistant</div>
        <div style={{ position: "absolute", left: 20, top: 96, width: 320, height: 2, background: C.lineSoft }} />
        <div style={{ position: "absolute", left: 20, top: 110, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted }}>Already matched</div>
        {MATCHED.map((m, i) => (
          <div key={m} style={{ position: "absolute", left: 20, top: 142 + i * 38, display: "flex", alignItems: "center", gap: 10 }}>
            <Check />
            <div style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 26, color: C.ink }}>{m}</div>
          </div>
        ))}
        {/* FIX 2026-12-03 (QC Defect 3): this line sat at top=256 with 22px text and its
            descenders were cut off at the card's bottom edge (overflow hidden). Moved up to
            top=248, 20px, nowrap so it fits inside the 288px body with room to spare. */}
        <div style={{ position: "absolute", left: 20, top: 248, fontFamily: FONT_M, fontWeight: 500, fontSize: 20, color: C.muted, whiteSpace: "nowrap" }}>
          One file · all experience
        </div>
      </Card>
      {/* Tailored copy - starts empty, gains the 7 supported terms one by one (add_start, 0.6s apart,
          in sync with the Scanner's green checks). Nothing is added that experience does not support.
          (Was 0.3s: all 7 landed by 17.6s, so the card was pixel-identical 19-24s. At 0.6s the last
          term lands at 20.0s, so t=19 shows 6 terms and t=24 shows 7.) */}
      <Card x={L.railCardW + L.railGap} title="Tailored copy v2">
        <div style={{ position: "absolute", left: 20, top: 110, width: 320, textAlign: "center", fontFamily: FONT_U, fontWeight: 500, fontSize: 26, lineHeight: 1.35, color: C.muted, opacity: placeholder }}>
          Add only terms your experience supports
        </div>
        {ADD_TERMS.map((term, i) => (
          <div key={term} style={{ position: "absolute", left: 20, top: 12 + i * 38, display: "flex", alignItems: "center", gap: 10, opacity: ramp(t, A.add_start + i * 0.6, 0.2) }}>
            <Check />
            <div style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 26, color: C.ink, whiteSpace: "nowrap" }}>{term}</div>
          </div>
        ))}
      </Card>
    </div>
  );
};
