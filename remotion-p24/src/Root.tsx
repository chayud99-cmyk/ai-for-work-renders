import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { P24 } from "./P24";
import { P24Props, Timeline } from "./timeline";
import { FPS, H, W } from "./timeline";

const EMPTY: Timeline = { fps: FPS, duration_s: 21.0, anchors: {}, words: [] };

// Duration is FIXED at 21.00 s (504 frames @ 24fps) — VOICE FIX v2 2026-12-06 (was 22.50 s).
// It comes from the timeline file, never from an estimate.
// Input props (e.g. a verification camera override passed via --props)
// are preserved through the metadata calculation.
const calc: CalculateMetadataFunction<P24Props> = async ({ props }) => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  if (Math.abs(tl.duration_s - 21.0) > 1e-9) throw new Error(`timeline duration ${tl.duration_s} != 21.00`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { ...props, tl } };
};

export const Root: React.FC = () => (
  <Composition id="P24" component={P24} width={W} height={H} fps={FPS} durationInFrames={FPS * 21.0}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
