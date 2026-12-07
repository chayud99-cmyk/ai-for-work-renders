import React from "react";
import { Composition } from "remotion";
import { EarthMoon, FPS, W, H, DURATION_FRAMES } from "./EarthMoon";

export const Root: React.FC = () => (
  <Composition
    id="EarthMoon"
    component={EarthMoon}
    width={W}
    height={H}
    fps={FPS}
    durationInFrames={DURATION_FRAMES}
    defaultProps={{}}
  />
);
