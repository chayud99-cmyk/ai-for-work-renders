import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { P19 } from "./P19";
import { P19Props, Timeline } from "./timeline";
import { FPS, H, W } from "./timeline";

const EMPTY: Timeline = { fps: FPS, duration_s: 20, anchors: {}, words: [] };

// Duration is FIXED at 20.00 s (480 frames @ 24fps) — the PhysicAI spec.
// It comes from the timeline file, never from an estimate.
const calc: CalculateMetadataFunction<P19Props> = async () => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  if (Math.abs(tl.duration_s - 20) > 1e-9) throw new Error(`timeline duration ${tl.duration_s} != 20.00`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { tl } };
};

export const Root: React.FC = () => (
  <Composition id="P19" component={P19} width={W} height={H} fps={FPS} durationInFrames={FPS * 20}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
