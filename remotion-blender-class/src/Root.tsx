import React from "react";
import { Composition } from "remotion";
import { BlenderClass, FPS, W, H } from "./BlenderClass";

export const Root: React.FC = () => (
  <>
    <Composition
      id="BlenderClass"
      component={BlenderClass}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={120}
      defaultProps={{}}
    />
  </>
);
