import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { ramp } from "./anim";

// The tailored-copy rail: the master CV (source, static) over the tailored copy (gains the 7 terms
// your experience supports, one by one, in sync with the green checks in the Scanner).
// Terms are the VERIFIED overlap (missing in baseline, matched in rescan, 2026-12-03).
// The 3 baseline-matched terms (PowerPoint, Filing, Excel) are already in the master CV.
// Administrative systems is NOT added (rescan status UNKNOWN) - never claimed either way.
// Until Chapter 4 the tailored card shows the honest baseline gap (11 hard / 13 soft missing),
// not an empty box: the gap IS the content while the viewer waits for the rewrite.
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

const Card: React.FC<{ y: number; title: string; children: React.ReactNode }> = ({ y, title, children }) => (
  <div style={{ position: "absolute", left: 0, top: y, width: L.railCardW, height: L.railCardH, background: C.surface, borderRadius: 28,
    border: "1px solid rgba(30,42,38,0.12)", overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: L.railCardW, height: L.titleBar, background: C.lineSoft, display: "flex", alignItems: "center",
      paddingLeft: 20, fontFamily: FONT_U, fontWeight: 500, fontSize: 30, color: C.inkDim }}>
      {title}
    </div>
    <div style={{ position: "absolute", left: 0, top: L.titleBar, width: L.railCardW, height: L.railCardH - L.titleBar }}>
      {children}
    </div>
  </div>
);

export const CvRail: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const placeholder = 1 - ramp(t, A.skills_w, 0.2);
  return (
    <div style={{ position: "absolute", left: L.rail.x, top: L.rail.y, width: L.rail.w, height: L.rail.h }}>
      {/* Master CV - the source. One file, all experience. Static from frame 0.
          Layout fix 2026-12-03 (Defect A): the card body is only 234px tall
          (290 minus the 56px title bar), so "One file" cannot sit at top 244 -
          it would render past the card bottom and clip. Compact stack instead:
          matched rows 20px on a 25px pitch (Excel bottom 202), badge at 166
          (bottom 202), "One file" at 206 (206-230, 4px clear of both). */}
      <Card y={0} title="Master CV">
        <div style={{ position: "absolute", left: 20, top: 8, fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink }}>Alex Morgan</div>
        <div style={{ position: "absolute", left: 20, top: 46, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.muted }}>Administrative Assistant</div>
        <div style={{ position: "absolute", left: 20, top: 88, width: 480, height: 2, background: C.lineSoft }} />
        <div style={{ position: "absolute", left: 20, top: 100, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted }}>Already matched</div>
        {MATCHED.map((m, i) => (
          <div key={m} style={{ position: "absolute", left: 20, top: 128 + i * 25, display: "flex", alignItems: "center", gap: 10 }}>
            <Check />
            <div style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 20, color: C.ink }}>{m}</div>
          </div>
        ))}
        <div style={{ position: "absolute", left: 20, top: 206, fontFamily: FONT_M, fontWeight: 500, fontSize: 20, color: C.muted, whiteSpace: "nowrap" }}>
          One file · all experience
        </div>
        {/* The pristine twin: the CV as it was before any edit (stashed at twin_w, Ch1). */}
        <div style={{ position: "absolute", left: 268, top: 166, width: 240, height: 36, borderRadius: 18, background: C.ochre,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: FONT_U, fontWeight: 700, fontSize: 20, color: C.ink, whiteSpace: "nowrap", opacity: ramp(t, A.twin_w, 0.2) }}>
          Pristine twin saved
        </div>
      </Card>
      {/* Tailored copy - starts with the honest baseline gap, gains the 7 supported terms one by one
          (skills_w, 0.6s apart, in sync with the Scanner's green checks). Nothing is added that
          experience does not support. */}
      <Card y={L.railCardH + L.railGap} title="Tailored copy v2">
        <div style={{ position: "absolute", left: 20, top: 8, width: 488, textAlign: "center", fontFamily: FONT_U, fontWeight: 500, fontSize: 26, lineHeight: 1.35, color: C.muted, opacity: placeholder }}>
          Baseline gap: 11 hard · 13 soft terms missing
        </div>
        <div style={{ position: "absolute", left: 20, top: 52, width: 488, textAlign: "center", fontFamily: FONT_U, fontWeight: 500, fontSize: 22, lineHeight: 1.35, color: C.muted, opacity: placeholder }}>
          Add only terms your experience supports
        </div>
        {ADD_TERMS.map((term, i) => (
          <div key={term} style={{ position: "absolute", left: 20, top: 8 + i * 30, display: "flex", alignItems: "center", gap: 10, opacity: ramp(t, A.skills_w + i * 0.6, 0.2) }}>
            <Check />
            <div style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 24, color: C.ink, whiteSpace: "nowrap" }}>{term}</div>
          </div>
        ))}
      </Card>
    </div>
  );
};
