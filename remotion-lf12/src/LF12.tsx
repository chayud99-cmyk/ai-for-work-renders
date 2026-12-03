import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "./tokens";
import { FontGate } from "./FontGate";
import { REQUIRED, LF12Props, guard } from "./timeline";
import { Headlines } from "./Headlines";
import { Scanner, TIPS } from "./Scanner";
import { CvRail } from "./CvRail";
import { Cursor, Click } from "./Cursor";
import { EndCard } from "./EndCard";

// LF12 Jobscan CV Keyword Match: 6 Steps. Composition: full-bleed landscape. Ground: dark-surface #2B3631.
// Story: conflict-arc (baseline 42% vs rescan 76%, same vacancy frozen).
// Mock UI: Jobscan before/after Match Report + keyword gap list.
// Every time below is an anchor from timeline.json (whisper words.json aligned to the locked script).
export const LF12: React.FC<LF12Props> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const A = React.useMemo(() => guard(tl.anchors), [tl]);
  REQUIRED.forEach((k) => A[k]); // fail-fast on any missing anchor at frame 0

  const clicks: Click[] = [
    { t: A.stash_click, ...TIPS.stash },
    { t: A.upload_click, ...TIPS.upload },
    { t: A.jd_click, ...TIPS.jd },
    { t: A.run_click, ...TIPS.run },
    { t: A.save_click, ...TIPS.save },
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
