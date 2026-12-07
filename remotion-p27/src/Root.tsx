import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { P27 } from "./P27";
import { P27Props, Timeline } from "./timeline";
import { FPS, H, W } from "./timeline";

const EMPTY: Timeline = { fps: FPS, duration_s: 23.25, anchors: {}, words: [] };

// Duration is FIXED at 23.25 s (558 frames @ 24fps) — narration-final v3
// 22.76 s + 0.49 s tail. It comes from the timeline file, never from an estimate.
// Input props (e.g. a verification camera override passed via --props)
// are preserved through the metadata calculation.
const calc: CalculateMetadataFunction<P27Props> = async ({ props }) => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline_p27.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  if (Math.abs(tl.duration_s - 23.25) > 1e-9) throw new Error(`timeline duration ${tl.duration_s} != 23.25`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { ...props, tl } };
};

export const Root: React.FC = () => (
  <Composition id="P27" component={P27} width={W} height={H} fps={FPS} durationInFrames={FPS * 23.25}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
