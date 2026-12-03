import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { breathe, pulse, ramp } from "./anim";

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
          <div key={i} style={{ position: "absolute", left: 150, top: L.headY, width: 780, height: 290, opacity: op * breathe(t),
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start" }}>
            {h.lines.map((ln, j) => (
              <div key={j} style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: h.size, lineHeight: 1.05,
                letterSpacing: h.size > 90 ? "-0.03em" : "-0.02em", color: C.onInfo, textAlign: "center", whiteSpace: "nowrap",
                // FIX 2026-12-03 (QC Defect 3): the hook's second line ("cost you interviews") was fully
                // visible at frame 0, so t=0->1 had only karaoke+pulse motion (0.07, dead). The line now
                // fades in over 0.15-0.55s: a ~4.5 big beat in the first second (line 1 + 42%/50% still
                // carry frame 0, so the frame-0 content check still passes) and the 9s no-big-beat run
                // is broken at its start. breathe(t) above is the continuous motion that lifts the
                // other dead seconds (t=6->7, 12->13, 21->22) above the 0.10 floor.
                opacity: i === 0 && j === 1 ? ramp(t, 0.15, 0.4) : 1 }}>
                {ln}
              </div>
            ))}
            {h.sub ? (
              <div style={{ marginTop: 22, fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: C.onInfo,
                // FIX 2026-12-03 (QC Defect 3, big-beat gap): the sub was fully visible at frame 0, so
                // t=0->1 had only the line-2 fade-in (1.09, not a big beat) and the first big beat stayed
                // at t=9->10 (9s run, gate allows max 6s). The sub now fades in over 0.15-0.55s alongside
                // line 2, adding ~0.74 motion at s=1 (line 2 1.09 + sub 0.74 + breathing 0.27 = ~2.1, a big
                // beat). Frame 0 still carries line 1 + panel + rail, so the frame-0 content check passes.
                opacity: ramp(t, 0.15, 0.4) * pulse(t) }}>
                {h.sub}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
};
