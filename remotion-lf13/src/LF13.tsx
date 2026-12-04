import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT_M } from "./tokens";
import { L } from "./layout";
import { FontGate } from "./FontGate";
import { REQUIRED, LF13Props, guard } from "./timeline";
import { Headlines } from "./Headlines";
import { TealPanel, TIPS as TEAL_TIPS } from "./TealPanel";
import { SurveyPlane, TIPS as SURVEY_TIPS } from "./SurveyPlane";
import { Cursor, Click } from "./Cursor";
import { EndCard } from "./EndCard";

// LF13 Teal AI Professional Summary for Job Seekers: Create 6 Steps. Composition: diagonal two-plane
// stage. Ground: warm sand #F4EAD8. Story: survey-to-signal (generic summary surveyed,
// then the signal: which claims survive the evidence audit).
// Mock UI: Teal AI summary generator + evidence audit matrix.
// Every time below is an anchor from timeline.json (whisper words.json aligned to the locked script).
export const LF13: React.FC<LF13Props> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const A = React.useMemo(() => guard(tl.anchors), [tl]);
  REQUIRED.forEach((k) => A[k]); // fail-fast on any missing anchor at frame 0

  const clicks: Click[] = [
    { t: A.add_click, ...TEAL_TIPS.add },
    { t: A.suggest_click, ...TEAL_TIPS.suggest },
    { t: A.use_click, ...TEAL_TIPS.use },
    { t: A.sub_click, ...SURVEY_TIPS.sub },
  ];

  return (
    <FontGate>
      <AbsoluteFill style={{ background: C.bg }}>
        <Headlines t={t} A={A} />
        <SurveyPlane t={t} A={A} />
        <TealPanel t={t} A={A} />
        {/* Diagonal connector: an ochre rule between the two planes, from the survey to the signal. */}
        <div style={{ position: "absolute", left: 898, top: 320, width: 60, height: 6, background: C.ochre,
          transform: "rotate(24deg)", transformOrigin: "left center", borderRadius: 3 }} />
        <div style={{ position: "absolute", left: 0, top: L.disclY, width: 1920, textAlign: "center",
          fontFamily: FONT_M, fontWeight: 500, fontSize: 24, color: C.inkDim }}>
          Fictional demo profiles · Teal UI recreated from Help Center docs · Some labels not yet live-verified · tealhq.com
        </div>
        <Cursor t={t} clicks={clicks} />
        <EndCard t={t} A={A} />
      </AbsoluteFill>
    </FontGate>
  );
};
