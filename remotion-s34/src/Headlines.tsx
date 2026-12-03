import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { pulse, ramp } from "./anim";

type Hd = { t0: number; t1: number; lines: string[]; size: number; sub?: string };

// Every headline matches what the voice says at that second (narration = subtitle = picture).
export const Headlines: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const list: Hd[] = [
    // Frame 0 = the conflict with named proof (real measured Jobscan numbers, 2026-12-03)
    { t0: 0, t1: A.upload_w, lines: ["Jobscan flags", "this CV layout"], size: 104, sub: "Match Rate 42% · Formatting 50%" },
    { t0: A.upload_w, t1: A.check_start, lines: ["Upload your CV and", "job description"], size: 72 },
    { t0: A.check_start, t1: A.rebuild_start, lines: ["Check the findings"], size: 72 },
    { t0: A.rebuild_start, t1: A.rescan_w, lines: ["Rebuild in one", "clean column"], size: 72 },
    { t0: A.rescan_w, t1: A.ex_start, lines: ["Scan again"], size: 72 },
    { t0: A.ex_start, t1: A.plan_start, lines: ["Three moves"], size: 72 },
    { t0: A.plan_start, t1: A.clean_start, lines: ["Free plan:", "5 scans a month"], size: 72 },
    { t0: A.clean_start, t1: A.not_promise, lines: ["Cleaner file,", "easier to parse"], size: 72 },
    { t0: A.not_promise, t1: A.sub_w, lines: ["Not an interview", "promise"], size: 72 },
    { t0: A.sub_w, t1: A.next_start, lines: ["Subscribe for the", "full keyword test"], size: 72 },
  ];
  return (
    <>
      {list.map((h, i) => {
        if (t < h.t0 || t >= h.t1) return null;
        const op = i === 0 ? 1 : ramp(t, h.t0, 0.12); // frame 0 is fully visible
        return (
          <div key={i} style={{ position: "absolute", left: 150, top: L.headY, width: 780, height: 290, opacity: op,
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start" }}>
            {h.lines.map((ln, j) => (
              <div key={j} style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: h.size, lineHeight: 1.05,
                letterSpacing: h.size > 90 ? "-0.03em" : "-0.02em", color: C.ink, textAlign: "center", whiteSpace: "nowrap" }}>
                {ln}
              </div>
            ))}
            {h.sub ? (
              <div style={{ marginTop: 22, fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: C.inkDim, opacity: pulse(t) }}>
                {h.sub}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
};
