import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { S34 } from "./S34";
import { S34Props, Timeline } from "./timeline";
import { FPS, H, W } from "./tokens";

const EMPTY: Timeline = { fps: FPS, duration_s: 40, anchors: {}, words: [] };

// Duration comes from the measured timeline (last whisper word + tail), never from an estimate.
const calc: CalculateMetadataFunction<S34Props> = async () => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { tl } };
};

export const Root: React.FC = () => (
  <Composition id="S34" component={S34} width={W} height={H} fps={FPS} durationInFrames={FPS * 40}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
