import React from "react";
import { Composition } from "remotion";
import { CoinSample, FPS, W, H } from "./CoinSample";
import { DebugFace } from "./Debug";

export const Root: React.FC = () => (
  <>
    <Composition
      id="CoinSample"
      component={CoinSample}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={120}
      defaultProps={{}}
    />
    <Composition
      id="DebugFace"
      component={DebugFace}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={1}
      defaultProps={{}}
    />
  </>
);
