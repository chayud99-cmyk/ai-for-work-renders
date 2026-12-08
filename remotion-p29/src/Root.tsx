import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { P29 } from "./P29";
import { P29Props, Timeline } from "./timeline";
import { DURATION_S, FPS, H, W } from "./timeline";

const EMPTY: Timeline = { fps: FPS, duration_s: DURATION_S, anchors: {}, words: [] };

// Duration is FIXED at 24.125 s (579 frames @ 24fps) — provisional take 9
// (last word 23.60 + 0.525 s tail). It comes from the timeline file, never
// from an estimate. If the final take changes the duration, update
// DURATION_S here AND in build_timeline_p29.py, then re-push.
// Input props (e.g. a verification camera override passed via --props)
// are preserved through the metadata calculation.
const calc: CalculateMetadataFunction<P29Props> = async ({ props }) => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline_p29.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  if (Math.abs(tl.duration_s - DURATION_S) > 1e-9) throw new Error(`timeline duration ${tl.duration_s} != ${DURATION_S}`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { ...props, tl } };
};

export const Root: React.FC = () => (
  <Composition id="P29" component={P29} width={W} height={H} fps={FPS} durationInFrames={FPS * DURATION_S}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
