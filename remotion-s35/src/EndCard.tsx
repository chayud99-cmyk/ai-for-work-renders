import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { Anch } from "./timeline";
import { ramp } from "./anim";

// Dark end card (DESIGN.md: dark ground for end cards). Hook callback line on top,
// then "Next", then the next-video title (exact locked title, one word per spoken word, anchors nt_*).
export const EndCard: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  if (t < A.next_start) return null;
  const w = (k: string, text: string) => (
    <span key={k} style={{ opacity: ramp(t, A[k], 0.12), marginRight: 22 }}>{text}</span>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: C.dark, opacity: ramp(t, A.next_start, 0.25) }}>
      <div style={{ position: "absolute", left: 150, top: 520, width: 780, textAlign: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 36, lineHeight: 1.3, color: C.darkMuted }}>
        The words that cost you interviews
      </div>
      <div style={{ position: "absolute", left: 150, top: 640, width: 780, textAlign: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: C.darkMuted }}>Next</div>
      <div style={{ position: "absolute", left: 150, top: 710, width: 780, textAlign: "center", fontFamily: FONT_U, fontWeight: 700, fontSize: 72, lineHeight: 1.1,
        letterSpacing: "-0.02em", color: C.onDark }}>
        <div>{w("nt_jobscan", "Jobscan")}{w("nt_cv", "CV")}{w("nt_keyword", "Keyword")}</div>
        <div>{w("nt_match", "Match:")}{w("nt_six", "6")}{w("nt_steps", "Steps")}</div>
      </div>
    </div>
  );
};
