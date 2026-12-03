import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "./tokens";
import { FontGate } from "./FontGate";
import { REQUIRED, S34Props, guard } from "./timeline";
import { Headlines } from "./Headlines";
import { Scanner, TIPS } from "./Scanner";
import { CvView } from "./CvView";
import { Cursor, Click } from "./Cursor";
import { EndCard } from "./EndCard";

// S34 Jobscan ATS CV Format. Composition: split-screen-horizontal. Ground: cream #FFF6E8.
// Story: problem-alert-order (alert first, then the order of fixes). Mock UI: Jobscan layout scanner + CV parse-order view.
// Every time below is an anchor from timeline.json (whisper words.json aligned to the locked script).
export const S34: React.FC<S34Props> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const A = React.useMemo(() => guard(tl.anchors), [tl]);
  REQUIRED.forEach((k) => A[k]); // fail-fast on any missing anchor at frame 0

  const clicks: Click[] = [
    { t: A.upload_click, ...TIPS.upload },
    { t: A.jd_click, ...TIPS.jd },
    { t: A.scan_click, ...TIPS.scan },
    { t: A.rescan_click, ...TIPS.rescan },
    { t: A.sub_click, ...TIPS.sub },
  ];

  return (
    <FontGate>
      <AbsoluteFill style={{ background: C.bg }}>
        <Headlines t={t} A={A} />
        <Scanner t={t} A={A} />
        <CvView t={t} A={A} />
        <Cursor t={t} clicks={clicks} />
        <EndCard t={t} A={A} />
      </AbsoluteFill>
    </FontGate>
  );
};
