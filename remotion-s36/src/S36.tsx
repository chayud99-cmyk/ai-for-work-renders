import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "./tokens";
import { FontGate } from "./FontGate";
import { REQUIRED, S36Props, guard } from "./timeline";
import { Headlines } from "./Headlines";
import { CvTimer } from "./CvTimer";
import { TealMock, TIPS } from "./TealMock";
import { Cursor, Click } from "./Cursor";
import { EndCard } from "./EndCard";

// S36 Teal CV Target Title: Job Seekers Add It in 3 Steps. Composition: split-screen-vertical.
// Ground: oxide #8C3B2F. Story: countdown-flip (3 step chips flip + skim bar drains).
// Mock UI: Teal target-title field + AI summary generator + recruiter-skim timer.
// Every time below is an anchor from timeline.json (whisper words.json aligned to the locked script).
export const S36: React.FC<S36Props> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const A = React.useMemo(() => guard(tl.anchors), [tl]);
  REQUIRED.forEach((k) => A[k]); // fail-fast on any missing anchor at frame 0

  const clicks: Click[] = [
    { t: A.save_click, ...TIPS.save },
    { t: A.suggest_click, ...TIPS.suggest },
    { t: A.save2_click, ...TIPS.save2 },
    { t: A.sub_click, ...TIPS.sub },
  ];

  return (
    <FontGate>
      <AbsoluteFill style={{ background: C.bg }}>
        <Headlines t={t} A={A} />
        <CvTimer t={t} A={A} />
        <TealMock t={t} A={A} />
        <Cursor t={t} clicks={clicks} />
        <EndCard t={t} A={A} />
      </AbsoluteFill>
    </FontGate>
  );
};
