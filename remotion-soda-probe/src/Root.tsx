import React from "react";
import { Composition } from "remotion";
import { SodaProbe, LivingLiquid, FPS, W, H } from "./SodaProbe";

export const Root: React.FC = () => (
  <>
    <Composition
      id="SodaProbe"
      component={SodaProbe}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={120}
      defaultProps={{}}
    />
    <Composition
      id="LivingLiquid"
      component={LivingLiquid}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={240}
      defaultProps={{}}
    />
  </>
);
