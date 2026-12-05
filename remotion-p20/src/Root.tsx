import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { P20 } from "./P20";
import { P20Props, Timeline } from "./timeline";
import { FPS, H, W } from "./timeline";

const EMPTY: Timeline = { fps: FPS, duration_s: 20.25, anchors: {}, words: [] };

// Duration comes from public/timeline.json, NEVER from a hardcoded number
// here: v3 natural pace is 20.25 s (486 frames @ 24fps) per the Bos decision
// 2026-12-05 09:20 WIB (extend duration, natural voice — overrides the 20 s
// lock for Part 20 ONLY). calculateMetadata reads timeline.json and returns
// durationInFrames from it; the static Composition prop below must equal
// round(timeline.json duration_s * FPS) and is verified by that same check
// (the GitHub matrix workflow fails the render otherwise).
// Input props (e.g. a verification camera override passed via --props)
// are preserved through the metadata calculation.
const calc: CalculateMetadataFunction<P20Props> = async ({ props }) => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  if (!(tl.duration_s > 0) || !Number.isFinite(tl.duration_s)) throw new Error(`timeline duration_s invalid: ${tl.duration_s}`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { ...props, tl } };
};

export const Root: React.FC = () => (
  <Composition id="P20" component={P20} width={W} height={H} fps={FPS} durationInFrames={486}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
