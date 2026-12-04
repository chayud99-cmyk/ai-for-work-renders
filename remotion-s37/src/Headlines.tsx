import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { breathe, pulse, ramp } from "./anim";

type Hd = { t0: number; t1: number; lines: string[]; size: number; sub?: string };

// Every headline matches what the voice says at that second (narration = subtitle = picture).
// Ground is pine, so headlines are white (pine never carries ink text).
// Widths measured with PIL (Urbanist 700): longest line "Open a work-experience" is 764px at
// 68px, inside the 780px safe zone; every other line is <= 639px at its size.
export const Headlines: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const list: Hd[] = [
    // Frame 0 = the conflict with named proof (1 bullet, 5 free credits, verified 2026-12-04)
    { t0: 0, t1: A.open_w, lines: ["Stop listing duties", "on your CV"], size: 80, sub: "1 bullet · 5 free credits" },
    { t0: A.open_w, t1: A.suggest1, lines: ["Open a work-experience", "bullet in Teal"], size: 68 },
    { t0: A.suggest1, t1: A.metric_w, lines: ["Review the", "suggested versions"], size: 72 },
    { t0: A.metric_w, t1: A.credit_w, lines: ["Add a metric", "only if verified"], size: 72 },
    { t0: A.credit_w, t1: A.save_w, lines: ["Free Teal includes", "5 bullet credits"], size: 72 },
    { t0: A.save_w, t1: A.sub_w, lines: ["Save the version", "you can explain"], size: 72 },
    { t0: A.sub_w, t1: A.next_start, lines: ["Subscribe for the", "complete workflow"], size: 72 },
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
                letterSpacing: h.size > 90 ? "-0.03em" : "-0.02em", color: "#FFFFFF", textAlign: "center", whiteSpace: "nowrap",
                // FIX LOOP #1 continued (2026-12-04, frame-0 literal issue): the old code faded
                // line 2 in over 0.15-0.55s, so t=0 showed 1 headline line. Frame 0 is now
                // COMPLETE at t=0: both lines fully visible. The breathe(t) on the container
                // still gives the first second its motion (no dead frame 0). The stamp keeps
                // its 1.14s entrance on the spoken "duties" - it is a payoff arrival, not
                // frame-0 content, and it is the C2 beat in interval 1-2s.
                opacity: 1 }}>
                {ln}
              </div>
            ))}
            {h.sub ? (
              <div style={{ marginTop: 22, fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: "#FFFFFF",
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
