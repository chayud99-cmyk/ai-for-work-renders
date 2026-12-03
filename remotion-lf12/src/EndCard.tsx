import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { Anch } from "./timeline";
import { ramp } from "./anim";

// Dark end card. Hook callback as a STATEMENT (never a question - S35 Agnes defect):
// "The score is a hint, not a hiring pledge." Then the next video's title, word by word,
// each word landing on its own nt_* anchor.
export const EndCard: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  if (t < A.next_start) return null;
  const words: { text: string; at: number }[] = [
    { text: "Jobscan", at: A.nt_jobscan },
    { text: "ATS", at: A.nt_ats },
    { text: "CV", at: A.nt_cv },
    { text: "Format:", at: A.nt_format },
    { text: "3", at: A.nt_3 },
    { text: "Fixes", at: A.nt_fixes },
  ];
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: C.dark, opacity: ramp(t, A.next_start, 0.25) }}>
      <div style={{ position: "absolute", left: 96, top: 300, fontFamily: FONT_M, fontWeight: 500, fontSize: 34, color: C.onDark, opacity: ramp(t, A.next_start, 0.25) }}>
        The score is a hint, not a hiring pledge.
      </div>
      <div style={{ position: "absolute", left: 96, top: 400, fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: C.ochre, opacity: ramp(t, A.next_start, 0.25) }}>
        Next
      </div>
      <div style={{ position: "absolute", left: 96, top: 480, display: "flex", flexDirection: "row" }}>
        {words.map((w) => (
          <div key={w.text} style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: 84, lineHeight: 1.1, letterSpacing: "-0.02em", color: C.onDark,
            marginRight: 22, opacity: ramp(t, w.at, 0.15) }}>
            {w.text}
          </div>
        ))}
      </div>
    </div>
  );
};
