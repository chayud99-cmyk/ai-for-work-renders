import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "./tokens";
import { FontGate } from "./FontGate";
import { REQUIRED, S35Props, guard } from "./timeline";
import { Headlines } from "./Headlines";
import { Scanner, TIPS } from "./Scanner";
import { CvRail } from "./CvRail";
import { Cursor, Click } from "./Cursor";
import { EndCard } from "./EndCard";

// S35 Jobscan CV Tailoring for Jobs: 5 Scans. Composition: centered-panel. Ground: info #2563EB.
// Story: assemble-sort (terms are sorted from the missing list into the tailored copy).
// Mock UI: Jobscan CV-to-job Match Report + tailored-copy rail.
// Every time below is an anchor from timeline.json (whisper words.json aligned to the locked script).
export const S35: React.FC<S35Props> = ({ tl }) => {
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
        <CvRail t={t} A={A} />
        <Cursor t={t} clicks={clicks} />
        <EndCard t={t} A={A} />
      </AbsoluteFill>
    </FontGate>
  );
};
