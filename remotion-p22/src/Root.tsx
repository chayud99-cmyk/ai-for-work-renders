import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { P22 } from "./P22";
import { P22Props, Timeline } from "./timeline";
import { FPS, H, W } from "./timeline";

const EMPTY: Timeline = { fps: FPS, duration_s: 22, anchors: {}, words: [] };

// Duration is FIXED at 22.00 s (528 frames @ 24fps) — the PhysicAI spec for
// Part 22 (relaxed doctrine: duration follows the explanation; narration
// ends 21.08 s + 0.92 s living tail). It comes from the timeline file,
// never from an estimate. Input props (e.g. a verification camera override
// passed via --props) are preserved through the metadata calculation.
const calc: CalculateMetadataFunction<P22Props> = async ({ props }) => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  if (Math.abs(tl.duration_s - 22) > 1e-9) throw new Error(`timeline duration ${tl.duration_s} != 22.00`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { ...props, tl } };
};

export const Root: React.FC = () => (
  <Composition id="P22" component={P22} width={W} height={H} fps={FPS} durationInFrames={FPS * 22}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
