import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "./tokens";
import { FontGate } from "./FontGate";
import { REQUIRED, S37Props, guard } from "./timeline";
import { Headlines } from "./Headlines";
import { StepLedger } from "./StepLedger";
import { TealEditor, TIPS } from "./TealEditor";
import { Cursor, Click } from "./Cursor";
import { EndCard } from "./EndCard";

// S37 Teal Improve CV Bullets: Job Seekers Fix Them in 3 Steps. Composition: full-bleed.
// Ground: pine #0F2E2B. Story: 3-step-ledger (Improve, Audit, Save).
// Mock UI: Teal AI bullet generator + evidence audit rail.
// Every time below is an anchor from timeline.json (whisper words.json aligned to the locked script).
export const S37: React.FC<S37Props> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const A = React.useMemo(() => guard(tl.anchors), [tl]);
  REQUIRED.forEach((k) => A[k]); // fail-fast on any missing anchor at frame 0

  const clicks: Click[] = [
    { t: A.select_click, ...TIPS.select },
    { t: A.improve_click, ...TIPS.improve },
    { t: A.save_click, ...TIPS.save },
    { t: A.sub_click, ...TIPS.sub },
  ];

  return (
    <FontGate>
      <AbsoluteFill style={{ background: C.bg }}>
        <Headlines t={t} A={A} />
        <StepLedger t={t} A={A} />
        <TealEditor t={t} A={A} />
        <Cursor t={t} clicks={clicks} />
        <EndCard t={t} A={A} />
      </AbsoluteFill>
    </FontGate>
  );
};
