import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { breathe, pulse, ramp } from "./anim";

type Hd = { t0: number; t1: number; lines: string[]; size: number; sub?: string };

// Every headline matches what the voice says at that second (narration = subtitle = picture).
// Ground is oxide, so headlines are onOxide white (white on oxide ~7.6:1; ink on oxide fails).
export const Headlines: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const list: Hd[] = [
    // Frame 0 = the conflict with named proof (locked hook words, "At 8 a.m." + no target title)
    { t0: 0, t1: A.teal_open, lines: ["Maya sent your CV", "with no target title"], size: 72, sub: "At 8 a.m. · role unclear" },
    { t0: A.teal_open, t1: A.type_start, lines: ["Open your resume", "in Teal"], size: 72 },
    { t0: A.type_start, t1: A.summary_w, lines: ["Add the exact role", "you are applying for"], size: 68 },
    { t0: A.summary_w, t1: A.review_w, lines: ["Generate a summary", "from your resume"], size: 72 },
    { t0: A.review_w, t1: A.credits_w, lines: ["Review every claim", "before saving"], size: 72 },
    { t0: A.credits_w, t1: A.recap_w, lines: ["Free Teal includes", "two AI summary credits"], size: 68 },
    { t0: A.recap_w, t1: A.sub_w, lines: ["A clear target title", "tells the reader the role"], size: 68 },
    { t0: A.sub_w, t1: A.next_start, lines: ["Subscribe for the", "complete summary workflow"], size: 58 }, // S36 fix 2026-12-04: 64px measured 810px wide in the render (x 135..945), overflowed the 20:9 safe zone (x 150..930) and failed qc_phone_sim at t=30.5; 58px PIL-measures ~740px rendered, ~23px margin per side.
  ];
  return (
    <>
      {list.map((h, i) => {
        if (t < h.t0 || t >= h.t1) return null;
        const op = i === 0 ? 1 : ramp(t, h.t0, 0.12); // frame 0 is fully visible
        return (
          <div key={i} style={{ position: "absolute", left: 150, top: L.headY, width: 780, height: 290, opacity: op * breathe(t),
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start" }}>
            {h.lines.map((ln, j) => (
              <div key={j} style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: h.size, lineHeight: 1.05,
                letterSpacing: h.size > 90 ? "-0.03em" : "-0.02em", color: C.onOxide, textAlign: "center", whiteSpace: "nowrap",
                // FIX LOOP #3 (2026-12-04, checklist first_frame FAIL): line 2 is fully
                // visible at t=0. The old S35-lesson fade (0.15-0.55s) left frame 0 with 1
                // headline line, and the checklist requires the full composition at n=0.
                // The headline container's breathe(t) still carries the first second's
                // motion (no dead frame 0).
                opacity: 1 }}>
                {ln}
              </div>
            ))}
            {h.sub ? (
              <div style={{ marginTop: 22, fontFamily: FONT_M, fontWeight: 500, fontSize: 36, color: C.onOxide,
                // FIX LOOP #3: sub-line fully visible at t=0 (same reason); pulse(t) alone keeps it alive.
                opacity: pulse(t) }}>
                {h.sub}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
};
