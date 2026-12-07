import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { LF05 } from "./LF05";
import { LF05Props, Timeline } from "./timeline";
import { FPS, H, W } from "./timeline";

const EMPTY: Timeline = { fps: FPS, duration_s: 413.333, anchors: {}, words: [] };

// Duration comes from the measured timeline (last whisper word + tail), never from an estimate.
const calc: CalculateMetadataFunction<LF05Props> = async () => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline_lf05.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { tl } };
};

export const Root: React.FC = () => (
  <Composition id="LF05" component={LF05} width={W} height={H} fps={FPS} durationInFrames={FPS * 413.333}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
