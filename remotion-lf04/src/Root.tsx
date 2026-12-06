import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { LF04 } from "./LF04";
import { LF04Props, Timeline } from "./timeline";
import { FPS, H, W } from "./timeline";

const EMPTY: Timeline = { fps: FPS, duration_s: 429.667, anchors: {}, words: [] };

// Duration comes from the measured timeline (last whisper word + tail), never from an estimate.
const calc: CalculateMetadataFunction<LF04Props> = async () => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline_lf04.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { tl } };
};

export const Root: React.FC = () => (
  <Composition id="LF04" component={LF04} width={W} height={H} fps={FPS} durationInFrames={FPS * 429.667}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
