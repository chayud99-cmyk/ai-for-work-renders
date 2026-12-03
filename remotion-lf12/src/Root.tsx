import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { LF12 } from "./LF12";
import { LF12Props, Timeline } from "./timeline";
import { FPS, H, W } from "./tokens";

const EMPTY: Timeline = { fps: FPS, duration_s: 420, anchors: {}, words: [] };

// Duration comes from the measured timeline (last whisper word + tail), never from an estimate.
const calc: CalculateMetadataFunction<LF12Props> = async () => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline_lf12.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { tl } };
};

export const Root: React.FC = () => (
  <Composition id="LF12" component={LF12} width={W} height={H} fps={FPS} durationInFrames={FPS * 420}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
