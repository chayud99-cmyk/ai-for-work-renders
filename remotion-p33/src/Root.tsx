import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { P33 } from "./P33";
import { P33Props, Timeline } from "./timeline";
import { DURATION_S, FPS, H, W } from "./timeline";

const EMPTY: Timeline = { fps: FPS, duration_s: DURATION_S, anchors: {}, words: [] };

// Duration is PROVISIONAL at 20.5 s (492 frames @ 24fps) — ESTIMATED
// anchors (last word ~19.85 + 0.58 s tail). NO TTS TAKE EXISTS YET
// (both Gemini keys 429 on 9 Dec 2026 ~07:55 WIB). It comes from the
// timeline file, never from an estimate. When the locked take lands,
// update DURATION_S here AND in build_timeline_p33.py, then re-push.
// Input props (e.g. a verification camera override passed via --props)
// are preserved through the metadata calculation.
const calc: CalculateMetadataFunction<P33Props> = async ({ props }) => {
  const res = await fetch(staticFile("timeline.json"));
  if (!res.ok) throw new Error("public/timeline.json missing: run build_timeline_p33.py on a real words.json first");
  const tl = (await res.json()) as Timeline;
  if (tl.fps !== FPS) throw new Error(`timeline fps ${tl.fps} != ${FPS}`);
  if (Math.abs(tl.duration_s - DURATION_S) > 1e-9) throw new Error(`timeline duration ${tl.duration_s} != ${DURATION_S}`);
  return { durationInFrames: Math.round(tl.duration_s * FPS), props: { ...props, tl } };
};

export const Root: React.FC = () => (
  <Composition id="P33" component={P33} width={W} height={H} fps={FPS} durationInFrames={FPS * DURATION_S}
    defaultProps={{ tl: EMPTY }} calculateMetadata={calc} />
);
