import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { pulse, ramp } from "./anim";

type Hd = { t0: number; t1: number; lines: string[]; size: number; sub?: string };

// Every headline matches what the voice says at that second (narration = subtitle = picture).
// Ground is info blue, so headlines are onInfo white (blue never carries ink text).
export const Headlines: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const list: Hd[] = [
    // Frame 0 = the conflict with named proof (real measured Jobscan numbers, 2026-12-03)
    { t0: 0, t1: A.upload_w, lines: ["Here's which words", "cost you interviews"], size: 80, sub: "5 scans for $0 · Match Rate 42%" },
    { t0: A.upload_w, t1: A.check_start, lines: ["Paste your CV and", "chosen posting"], size: 72 },
    { t0: A.check_start, t1: A.add_start, lines: ["Read missing", "terms"], size: 72 },
    { t0: A.add_start, t1: A.master_w, lines: ["Add only", "supported terms"], size: 72 },
    { t0: A.master_w, t1: A.plan_start, lines: ["Keep a master CV", "save a tailored copy"], size: 68 },
    { t0: A.plan_start, t1: A.rescan_w, lines: ["Reserve each pass", "for real applications"], size: 72 },
    { t0: A.rescan_w, t1: A.recap_w, lines: ["A targeted CV", "clearer fit"], size: 72 },
    { t0: A.recap_w, t1: A.sub_w, lines: ["Without changing", "your facts"], size: 72 },
    { t0: A.sub_w, t1: A.next_start, lines: ["Subscribe and get", "the full breakdown"], size: 72 },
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
                letterSpacing: h.size > 90 ? "-0.03em" : "-0.02em", color: C.onInfo, textAlign: "center", whiteSpace: "nowrap" }}>
                {ln}
              </div>
            ))}
            {h.sub ? (
              <div style={{ marginTop: 22, fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: C.onInfo, opacity: pulse(t) }}>
                {h.sub}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
};
